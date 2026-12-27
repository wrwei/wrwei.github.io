---
title: 通过分块和融合实现快速内核
part: 2
minutes: 90
needs: 模块 4；在线 softmax（AI 系列模块 6，“FlashAttention 和在线 softmax”）
lead: 少搬运字节。借助共享内存对矩阵乘积分块，融合逐元素运算，并计算 FlashAttention 节省了多少。
goals:
  - 计算矩阵乘积在分块和不分块时的内存流量
  - 解释内核融合，并计算它节省的字节数
  - 计算标准注意力与 FlashAttention 各自的内存流量并加以比较
---

## 分块 {#tiling}

一个内核如果每搬运一个字节都做许多运算，它就快。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 的屋顶线模型把 H100 的脊点定在约 295 FLOP/字节：**算术强度**（arithmetic intensity）更低的内核，不论它的算术如何，都受内存带宽限制。让内核变快的，主要是复用：在需要某些数的期间把它们留在快速内存中，使慢速内存被读取的次数尽可能少。

考虑两个 $n\times n$ 矩阵的乘积 $C=AB$。$n^3$ 次乘加中，每一次都需要 $A$ 的一个数和 $B$ 的一个数。每次都从全局内存取这两个数的内核，要搬运约 $2n^3$ 个数。**分块**（tiling）的内核把矩阵切成 $b\times b$ 的块。一个线程块把 $C$ 的一个块保存在快速内存中，并沿公共维度每前进一步，就把 $A$ 的一个块和 $B$ 的一个块载入共享内存，在那里每个数被使用 $b$ 次。于是 $C$ 的每个块需要 $2b^2\cdot n/b=2bn$ 个数，$(n/b)^2$ 个块合起来需要
$$
\frac{2n^3}{b}\ \text{个数},
$$
少了 $b$ 倍。取 $b=128$，流量就少 128 倍。这些块必须放得下：三个 bf16 的 $128\times128$ 块占 96 KB，在 H100 SM 的 228 KB 共享内存之内。

现在每个取回的数参与 $b$ 次乘加，而每次乘加（2 次 FLOPs）用到两个取回的数，所以内核每取回一个数约做 $b$ 次 FLOPs：在 bf16 下为 $b/2$ FLOP/字节，$b=128$ 时为 64，仍低于脊点。实际生产中的内核走得更远：它们使用 $128\times256$ 这样的矩形块，把正在累加的 $C$ 块保存在寄存器中，为张量核心供给数据，并依靠相邻线程块共享的 L2 缓存，再次减少来自 HBM 的流量。

::: example 放得下的块
三个由 2 字节数组成的 $128\times128$ 块占 $3\times128^2\times2=98{,}304$ 字节，即 96 KB。不复用时，一个 $4096\times4096$ 的乘积要搬运 $2\times4096^3\approx1.37\times10^{11}$ 个数；使用大小为 128 的块时，搬运 $1.07\times10^9$ 个，少 128 倍。
```check
same(3*128**2*2, 98304)
same(Rational(98304, 1024), 96)
rounds(2*4096**3, "1.37e11")
rounds(Rational(2*4096**3, 128), "1.07e9")
```
:::

## 融合 {#fusion}

逐元素运算（elementwise operation），例如加偏置、施加激活函数或缩放，几乎没有复用。对 bf16 数做 $y=ax+b$，每个元素做 2 次 FLOPs，搬运 4 个字节，即读取 $x$、写入 $y$：强度为 0.5 FLOP/字节，比 H100 的脊点低约 590 倍。这样的内核以内存的速度运行，它们的算术几乎是免费的。

一串逐元素运算如果作为各自独立的内核运行，每个中间结果都要写到全局内存，再为下一个运算读回来。连续三个运算在 bf16 下每个元素搬运 12 字节。**内核融合**（kernel fusion）把这一串运算作为一个内核运行，只读一次输入，把中间结果保存在寄存器中，只写一次输出：每个元素 4 字节，流量是原来的三分之一，因而时间也约为三分之一。`torch.compile` 和 XLA 等编译器会自动融合这样的运算链，库也为常见模式提供手工融合的内核，例如偏置后接 GELU，或层归一化的各个步骤。

::: example 一个内核代替三个
对 bf16 下的 $10^8$ 个元素，三个独立的内核搬运 1.2 GB，在 3.35 TB/s 下约需 358 μs。融合之后，它们搬运 0.4 GB，约需 119 μs。
```check
rounds(10**8*12/Rational(335, 100)/10**12*10**6, "358")
rounds(10**8*4/Rational(335, 100)/10**12*10**6, "119")
rounds(Rational(989, 1)/Rational(335, 100)/Rational(2, 4), "590")
```
:::

## 硬件上的 FlashAttention {#flash}

[AI 系列模块 6](../ai/module_06_ZH.html#s10) 证明了在线 softmax 每次处理一块分数，就能精确地计算注意力。这里看看它在 GPU 上能换来什么。对序列长度为 $N$、头宽度为 $d$ 的一个头，直接照公式实现的版本把 $N\times N$ 的分数矩阵 $S$ 写到全局内存，再读回来计算 softmax，写出概率 $P$，然后再读回 $P$ 去乘以 $V$。加上读取 $Q$、$K$、$V$ 和写出输出 $O$，它约搬运
$$
4N^2+4Nd\ \text{个数}.
$$
在 bf16 下取 $N=8{,}192$、$d=128$，每个头要搬运 545 MB，在 3.35 TB/s 下需 163 μs，而对应的算术只有 $4N^2d\approx34.4$ GFLOP，张量核心 35 μs 就能做完。强度为 63 FLOP/字节，低于脊点：标准注意力受内存限制，原因在于它写出的那些矩阵。

FlashAttention 从不写出 $S$ 或 $P$。每个线程块取 $Q$ 的 $B_r$ 行，让 $K$ 和 $V$ 一块一块地流过共享内存，并只写一次它负责的 $O$ 行（这是 FlashAttention-2 的循环顺序；原始算法（Dao 等，2022）把 $K$ 和 $V$ 放在外层循环，并重复读取 $Q$ 和 $O$）。它读一次 $Q$、写一次 $O$，但每个查询块都要读一遍 $K$ 和 $V$：总共 $2Nd(1+N/B_r)$ 个数。取 $B_r=128$，如果每次读取都到 HBM，这就是 273 MB，只是标准注意力的一半。但一个头的 $K$ 和 $V$ 只占 4.2 MB，所以重复的读取大部分可以由 50 MB 的 L2 缓存满足。任一时刻正在运行的线程块通常只属于少数几个头，所以在最好的情况下，HBM 只承受对 $Q$、$K$、$V$ 的一次读取和对 $O$ 的一次写入：约 8.4 MB，最多少 65 倍，内核也就转而受算术限制。FlashAttention 论文把每次重复读取都算作 HBM 流量，在 $d=64$ 时仍测得 HBM 访问次数比标准注意力最多少 9 倍。反向传播重算分数块而不保存 $P$，也以同样的方式获益。

::: example 65 从何而来
一个头的 $K$ 和 $V$ 含 $2\times8192\times128$ 个 bf16 数，即 $4.2$ MB。标准注意力搬运 $4N^2+4Nd$ 个数，FlashAttention 在最好的情况下搬运 $4Nd$ 个，在 $N=8{,}192$、$d=128$ 时二者之比为 $N/d+1=65$。
```check
rounds(2*8192*128*2/Integer(10)**6, "4.2")
same(Rational(4*8192**2 + 4*8192*128, 4*8192*128), 65)
```
:::

::: compute 搬运的字
统计一个 $256\times256$ 乘积在不复用时、以及使用大小为 16、32 和 64 的块时搬运多少个字，并检验分块后的乘积仍然正确；然后统计由三个逐元素运算组成的运算链在融合和不融合时搬运的字节数，以及在 bf16 下 $N=8{,}192$、$d=128$ 时一个注意力头的流量。
```python
import numpy as np


def naive_words(n):                          # every multiply-add reads one A and one B value
    return 2 * n ** 3 + n * n                # plus writing C once


def tiled_product(A, B, b):                  # b x b tiles brought into fast memory
    n, words = len(A), 0
    C = np.zeros((n, n))
    for i in range(0, n, b):
        for j in range(0, n, b):
            acc = np.zeros((b, b))           # the C tile stays in fast memory
            for k in range(0, n, b):
                acc += A[i:i + b, k:k + b] @ B[k:k + b, j:j + b]
                words += 2 * b * b           # one tile of A and one of B
            C[i:i + b, j:j + b] = acc
            words += b * b                   # write the C tile once
    return C, words


rng = np.random.default_rng(5)
n = 256
A, B = rng.standard_normal((n, n)), rng.standard_normal((n, n))
print(f"n = {n}, no reuse: {naive_words(n):,} words")
for b in (16, 32, 64):
    C, words = tiled_product(A, B, b)
    print(f"tiles of {b:2d}: {words:,} words, {naive_words(n) / words:4.1f} times fewer, correct: {np.allclose(C, A @ B)}")

elements, chain = 10 ** 8, 3                 # three elementwise operations in bf16
for label, per_element in (("unfused", 4 * chain), ("fused", 4)):
    moved = elements * per_element
    print(f"{label:8s} {per_element:2d} bytes per element, {moved / 1e9:.1f} GB, {1e6 * moved / 3.35e12:4.0f} us at 3.35 TB/s")

N, d, Br, bf16 = 8192, 128, 128, 2           # one attention head
flops = 4 * N * N * d
for label, numbers in (("standard", 4 * N * N + 4 * N * d),
                       ("Flash, K and V re-read", 2 * N * d + 2 * N * d * N // Br),
                       ("Flash, K and V read once", 4 * N * d)):
    moved = numbers * bf16
    print(f"{label:25s} {moved / 1e6:6.1f} MB, {1e6 * moved / 3.35e12:6.1f} us of traffic,"
          f" intensity {flops / moved:6.0f} FLOP/byte")
print(f"the head's {flops / 1e9:.1f} GFLOP take {1e6 * flops / 989e12:.1f} us at 989 TFLOP/s")
```
```output
n = 256, no reuse: 33,619,968 words
tiles of 16: 2,162,688 words, 15.5 times fewer, correct: True
tiles of 32: 1,114,112 words, 30.2 times fewer, correct: True
tiles of 64: 589,824 words, 57.0 times fewer, correct: True
unfused  12 bytes per element, 1.2 GB,  358 us at 3.35 TB/s
fused     4 bytes per element, 0.4 GB,  119 us at 3.35 TB/s
standard                   545.3 MB,  162.8 us of traffic, intensity     63 FLOP/byte
Flash, K and V re-read     272.6 MB,   81.4 us of traffic, intensity    126 FLOP/byte
Flash, K and V read once     8.4 MB,    2.5 us of traffic, intensity   4096 FLOP/byte
the head's 34.4 GFLOP take 34.7 us at 989 TFLOP/s
```
:::

分块后的字数减少的倍数几乎与 $b$ 成正比；输出的 $n^2$ 个字使它们略高于 $2n^3/b$。只有当 $K$ 和 $V$ 只读一次时，注意力才越过脊点：节省来自从不写出分数矩阵，也来自缓存吸收了分块带来的重复读取。

融合所消除的代价在任何计算机上都能看到。每个 NumPy 运算都是对内存的一次单独遍历，就像未融合的 GPU 内核一样：

```python norun
import time

import numpy as np

x = np.random.default_rng(0).standard_normal(20_000_000).astype(np.float32)   # 80 MB


def best_time(job, repeats=5):
    job()                                    # warm up (each call still allocates its 80 MB result)
    times = []
    for _ in range(repeats):
        start = time.perf_counter()
        job()
        times.append(time.perf_counter() - start)
    return min(times)


for label, job, passes in (("x + 1", lambda: x + 1.0, 1),
                           ("(x + 1) * 2 - 3", lambda: (x + 1.0) * 2.0 - 3.0, 3)):
    t = best_time(job)
    moved = passes * 2 * x.nbytes            # each pass reads one array and writes one
    print(f"{label:16s} {1000 * t:6.1f} ms, {moved / t / 1e9:5.1f} GB/s, {passes * x.size / t / 1e9:5.2f} GFLOP/s")
```

在一台机器上运行一次，一个运算用了 18.6 ms，三个运算用了 70.1 ms，在一个核心上达到 7 到 9 GB/s、约 1 GFLOP/s：每个运算都单独遍历一次内存，并为自己的结果分配 80 MB，所以三个运算的耗时是一个的三到四倍，算术速率只是处理器能力的一小部分。会做融合的编译器会在一次遍历中完成全部三个运算。用 PyTorch 时，在 GPU 上比较同一串运算使用和不使用 `torch.compile` 的情况，并像模块 6 所讲的那样，在读取时钟之前先同步。

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s10) 推导了 FlashAttention 背后的在线 softmax，它的实验 3 实现了分块注意力。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型和算术强度。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中使用融合注意力、`torch.compile` 和融合 AdamW，说明每一项融合了什么、怎样检查其余一切都没有改变，并计算融合 AdamW 省下多少：每个参数移动 28 字节，而不是 80 字节。[用 Triton 编写 GPU kernel，模块 4](../triton/module_04_ZH.html#reuse) 用 `tl.dot` 写出这种分块矩阵乘积，并计算一个分块换来什么：fp16 的 128 × 128 分块为 64 FLOP/字节；[该系列的模块 2](../triton/module_02_ZH.html#bytes) 统计对 $R\times C$ 矩阵写成五个 eager 算子的 softmax 搬运 $8RC+4R$ 个元素，而一个融合内核只搬运 $2RC$ 个；[模块 7](../triton/module_07_ZH.html#cost) 写出 FlashAttention-2 的前向传播并统计它的字节数：对 124M 模型的一层、65,536 个词元，它至少搬运 0.406 GB，朴素内核则搬运 6.85 GB。

## 练习 {#exercises}

:::: exercise 最大的块 {#ex-5-1} ★
三个由 4 字节数组成的 $b\times b$ 方块必须放进 96 KB 的共享内存。$b$ 取 2 的幂时，最大是多少？
::: solution
由 $3b^2\times4\le98{,}304$ 得 $b^2\le8{,}192$，所以 $b\le90.5$。最大的 2 的幂是 64，占 48 KB；128 则需要 192 KB。
```check
same(3*64**2*4, 49152)
holds(3*128**2*4 > 98304)
rounds(sqrt(8192), "90.5")
```
:::
::::

:::: exercise 融合一串运算 {#ex-5-2} ★★
五个逐元素运算各读取一个 bf16 张量、写出一个，作用于 $2^{24}$ 个元素。把它们融合成一个内核能节省多少字节？在 3.35 TB/s 下能节省多少时间？
::: solution
不融合时，这串运算每个元素搬运 $5\times4=20$ 字节，共 $335{,}544{,}320$ 字节；融合后每个元素 4 字节，共 $67{,}108{,}864$ 字节。融合节省 $268{,}435{,}456$ 字节，即流量的 80%，约 80 μs。
```check
e_ = 2**24
same(20*e_, 335544320)
same(4*e_, 67108864)
same(16*e_, 268435456)
rounds(16*e_/Rational(335, 100)/10**6, "80")
```
:::
::::

:::: exercise 矩阵乘以向量 {#ex-5-3} ★★★
证明：在 H100 上，$n\times n$ 矩阵与向量的乘积无论怎样分块，都仍受内存带宽限制。
::: solution
这个乘积做 $2n^2$ 次 FLOPs，并且必须把 $n^2$ 个矩阵元素每个至少读一次，因为每个元素只在一次乘加中用到：任何分块都无法复用它。在 bf16 下，这至少是 $2n^2$ 字节，强度至多为 1 FLOP/字节，比脊点低约 295 倍。分块只能让读取向量变得更便宜。这就是为什么一次解码一个词元（一系列矩阵–向量乘积）受带宽限制，如 AI 系列模块 10 所示；这也是为什么服务时要把许多请求合成一批，把它们变成矩阵乘积。
```check
n_ = 4096
flops_, bytes_ = 2*n_**2, 2*n_**2 + 2*2*n_
holds(Rational(flops_, bytes_) < 1)
rounds(295/Rational(flops_, bytes_), "295")
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个矩阵乘积在共享内存中使用 $b\times b$ 的块。分块使来自全局内存的流量减少多少倍？
- [ ] 2
- [x] $b$
- [ ] $b^2$
> 载入共享内存的每个数被使用 $b$ 次。

? 为什么融合三个逐元素运算能让它们快约三倍？
- [ ] 它减少了 FLOPs 的次数
- [x] 它们受内存流量限制，而融合只读一次输入、写一次输出，而不是三次
- [ ] 它使用了张量核心
> 强度为 0.5 FLOP/字节时，时间由搬运的字节数决定。

? FlashAttention 避免把什么写到全局内存？
- [x] $N\times N$ 的分数矩阵和概率矩阵
- [ ] 输出
- [ ] 键和值
> 它借助在线 softmax，每次只在快速内存中保留一块分数。
```
