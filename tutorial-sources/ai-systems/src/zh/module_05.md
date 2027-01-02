---
title: 通过分块和融合实现快速内核
part: 2
minutes: 90
needs: 模块 4 和在线 softmax（[AI 系列模块 6](../ai/module_06_ZH.html)，“FlashAttention 和在线 softmax”）
lead: 少搬运字节。借助共享内存对矩阵乘积分块，融合逐元素运算，并计算 FlashAttention 节省了多少。
goals:
  - 计算矩阵乘积在分块和不分块时的内存流量
  - 解释内核融合，并计算它节省的字节数
  - 计算标准注意力与 FlashAttention 各自的内存流量并加以比较
---

## 分块 {#tiling}

[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 的屋顶线模型比较两个理想耗时，分别用运算量除以峰值算力、用字节数除以峰值带宽。对 [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) 上的稠密 bf16 张量运算，沿用模块 4 的 989 TFLOP/s 和 3.35 TB/s。两者耗时相等的点叫脊点，对应 $989/3.35\approx295$ FLOP/字节。低于脊点时，模型中搬运数据更耗时。这里的**算术强度**（arithmetic intensity）等于浮点运算量除以经过 HBM 接口的字节数。强度高也不保证内核就快。它可能用的是其他运算单元，也可能因线程块太少而无法充分利用 GPU。

先按内核请求的全局内存数据量计数，暂不考虑缓存、扇区对齐和输出写入。考虑两个 $n\times n$ 矩阵的乘积 $C=AB$。$n^3$ 次乘加中，每一次都需要 $A$ 的一个数和 $B$ 的一个数。每次都从全局内存取这两个数的内核，要读取 $2n^3$ 个数。假设 $b$ 整除 $n$。**分块**（tiling）的内核把矩阵切成 $b\times b$ 的块。一个线程块把 $C$ 的一个块保存在快速内存中，并沿公共维度每前进一步，就把 $A$ 的一个块和 $B$ 的一个块载入共享内存，在那里每个数被使用 $b$ 次。于是 $C$ 的每个块需要 $2b^2\cdot n/b=2bn$ 个数，$(n/b)^2$ 个块合起来需要
$$
\frac{2n^3}{b},
$$
即输入读取量降到原来的 $1/b$。取 $b=128$ 时，读取量降到原来的 1/128。若还计入每个输出的一次写入，两种方案都要加上 $n^2$ 个数。这里假设不需要读取 $C$ 的旧值。

一次乘加计为两次运算，整个乘积需要 $2n^3$ 次运算。若输入和输出均为 bf16，按分块后的读写量计算，强度为 $2n^3/[2(2n^3/b+n^2)]=nb/(2n+b)$ FLOP/字节。忽略写出量便得到 $b/2$，取 $b=128$ 时为 64。若每个字节都经过 HBM，在这个块大小下两者都低于 295。L2 命中可以减少重复读取 HBM 的次数，提高按 HBM 流量计算的强度。[CUTLASS](https://docs.nvidia.com/cutlass/latest/media/docs/cpp/efficient_gemm.html) 还展示了内核怎样使用矩形块、在寄存器中累加，以及让加载与张量核心的计算形成流水线。

::: example 放得下的块
三个 $128\times128$ 的块，每个数占 2 字节，共占 $3\times128^2\times2=98{,}304$ 字节，即 96 KB。若将其中一个换成每个数占 4 字节的累加块，总计 128 KB。暂不计填充和额外缓冲区，在 H100 上[显式申请大容量动态共享内存](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html)后，单个线程块都能容纳这两种方案。对一个 $4096\times4096$ 的乘积，使用边长为 128 的块，读取的输入个数从 $2\times4096^3\approx1.37\times10^{11}$ 降至 $1.07\times10^9$。
```check
same(3*128**2*2, 98304)
same(Rational(98304, 1024), 96)
same(Rational(128**2*(2+2+4), 1024), 128)
rounds(989/Rational(335, 100), "295")
same(Rational(2*4096**3, 2*(2*4096**3//128+4096**2)), Rational(4096*128, 2*4096+128))
rounds(2*4096**3, "1.37e11")
rounds(Rational(2*4096**3, 128), "1.07e9")
```
:::

## 融合 {#fusion}

逐元素计算 $y=ax+b$ 时，若两个标量系数都留在寄存器中，每个元素需做两次运算，读取 $x$、写出 $y$，共搬运 4 字节的 bf16 数据，强度为 0.5 FLOP/字节。标量内核不适用张量核心的脊点。例如把输入转换成 fp32，在 H100 SXM 的 fp32 单元上做这些运算，忽略格式转换的开销，参考脊点也有 $67/3.35=20$ FLOP/字节，仍是这里强度的 40 倍。对从 HBM 流式读入的大数组，可以优先考虑减少流量。

考虑由三个内核组成的运算链，每个内核各读写一个 bf16 数组，每个元素合计搬运 12 字节。若没有别的运算需要两个中间结果，**内核融合**（kernel fusion）就可以把它们留在寄存器中。只读一次、写一次，每个元素只需 4 字节。[`torch.compile` 中的 TorchInductor](https://docs.pytorch.org/tutorials/recipes/recipes/tuning_guide.html#fuse-operations) 和 [XLA](https://openxla.org/xla/gpu_architecture) 都能融合这样的运算链。假设耗时由流量决定且有效带宽不变，请求的字节数降到三分之一就意味着三倍加速。缓存命中、寄存器压力和启动开销都可能改变结果。

::: example 一个内核代替三个
假设全部流量都经过 HBM，且能达到峰值带宽。对 bf16 下的 $10^8$ 个元素，三个独立的内核搬运 1.2 GB，在 3.35 TB/s 下约需 358 μs。融合之后，它们搬运 0.4 GB，约需 119 μs。
```check
rounds(10**8*12/Rational(335, 100)/10**12*10**6, "358")
rounds(10**8*4/Rational(335, 100)/10**12*10**6, "119")
same(67/Rational(335, 100)/Rational(2, 4), 40)
```
:::

## 硬件上的 FlashAttention {#flash}

[AI 系列模块 6](../ai/module_06_ZH.html#s10) 证明了在线 softmax 每次处理一块分数，就能在实数运算下精确地计算注意力。浮点舍入可能使结果略有差别。考虑无因果掩码、无 dropout 的稠密注意力前向传播，下列矩阵均以 bf16 存储。每个阶段的每个输入只计一次读取，每个输出只计一次写入，忽略归一化统计量。对序列长度为 $N$、头宽度为 $d$ 的一个头，直接照公式实现的版本把 $N\times N$ 的分数矩阵 $S$ 写到全局内存，再读回来计算 softmax，写出概率 $P$，然后再读回概率去乘以 $V$。加上读取 $Q$、$K$、$V$ 和写出输出 $O$，它读写的 bf16 元素总数为
$$
4N^2+4Nd.
$$
取 $N=8{,}192$、$d=128$，每个头需搬运 545 MB。假设全部经过 HBM，按 3.35 TB/s 计算需 163 μs。只计两次矩阵乘法，运算量为 $4N^2d\approx34.4$ GFLOP，按峰值算力计算需 35 μs。用这部分运算量除以总字节数，得到 63 FLOP/字节。在这个忽略了缩放和 softmax 运算量的模型中，带宽对应的耗时更长。

FlashAttention 无须把完整的 $S$ 或 $P$ 写到全局内存。[FlashAttention-2 算法 1](https://arxiv.org/pdf/2307.08691) 中，每个线程块取 $Q$ 的 $B_r$ 行，让 $K$ 和 $V$ 逐块经过共享内存，只写一次自己负责的 $O$ 行。若 $B_r$ 整除 $N$，总共搬运 $2Nd(1+N/B_r)$ 个数，其中每个查询块都要读一遍键和值。

取 $B_r=128$，若每个请求的字节都经过 HBM，流量为 273 MB。一个头的 $K$ 和 $V$ 占 4.2 MB，放得进 50 MB 的 L2，但其他头和线程块也会争用缓存。若输入起初不在缓存中，之后又能完全复用，HBM 只需承担 $Q$、$K$、$V$ 各一次读取和 $O$ 的一次写入，共 8.4 MB。这是乐观的流量估计。

[最初的 FlashAttention 论文](https://arxiv.org/pdf/2205.14135) 把键和值放在外层循环，反复读取查询和部分输出。反向传播时重新计算分数块。论文图 2 在 A100 上测量了 $N=1024$、$d=64$、16 个头、批大小为 64 时的**前向和反向总流量**。标准注意力为 40.3 GB，FlashAttention 为 4.4 GB，前者约为后者的九倍。该实验与这里的 H100 前向模型考察的工作负载不同。

::: example 65 从何而来
一个头的 $K$ 和 $V$ 含 $2\times8192\times128$ 个 bf16 数，即 $4.2$ MB。按上面的模型，若标准注意力的全部流量都经过 HBM，它搬运 $4N^2+4Nd$ 个数，而 FlashAttention 在完全复用时搬运 $4Nd$ 个，在 $N=8{,}192$、$d=128$ 时二者之比为 $N/d+1=65$。这是两种缓存假设下的流量比，不能直接当成加速比。
```check
rounds(2*8192*128*2/Integer(10)**6, "4.2")
N_, d_, b_ = 8192, 128, 128
f_ = 4*N_**2*d_
s_ = 2*(4*N_**2 + 4*N_*d_)
r_ = 4*N_*d_*(1+N_//b_)
m_ = 8*N_*d_
same(Rational(s_, m_), 65)
same(Rational(s_, r_), 2)
rounds(Rational(s_, 10**6), "545.3")
rounds(Rational(r_, 10**6), "272.6")
rounds(Rational(m_, 10**6), "8.4")
rounds(Rational(f_, 10**9), "34.4")
rounds(Rational(f_, 989*10**6), "34.7")
rounds(Rational(s_, 335*10**4), "162.8")
rounds(Rational(f_, s_), "63")
holds(Rational(N_, 27) > 989/Rational(335, 100))
holds(Rational(N_, 28) < 989/Rational(335, 100))
rounds(Rational(403, 44), "9")
rounds(Rational(r_, 335*10**4), "81.4")
rounds(Rational(m_, 335*10**4), "2.5")
rounds(Rational(f_, r_), "126")
same(Rational(f_, m_), 4096)
```
:::

::: compute 搬运的字
对一个 $256\times256$ 的乘积，分别统计不复用时和块边长为 16、32、64 时的逻辑读写量，包含输出。这里一个字指一个矩阵元素。用 NumPy 的 float64 验证乘积。再统计三个逐元素运算以及 $N=8{,}192$、$d=128$ 时单个注意力头的 bf16 字节数。以下时间均按峰值估算。
```python
import numpy as np


def naive_words(n):                          # every multiply-add reads one A and one B value
    return 2 * n ** 3 + n * n                # plus writing C once


def tiled_product(A, B, b):                  # b x b tiles brought into fast memory
    n, words = len(A), 0
    assert A.shape == B.shape == (n, n) and b > 0 and n % b == 0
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
    assert words == 2 * n**3 // b + n**2
    assert np.allclose(C, A @ B)
    print(f"tiles of {b:2d}: {words:,} words, reduction factor {naive_words(n) / words:4.1f}")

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
tiles of 16: 2,162,688 words, reduction factor 15.5
tiles of 32: 1,114,112 words, reduction factor 30.2
tiles of 64: 589,824 words, reduction factor 57.0
unfused  12 bytes per element, 1.2 GB,  358 us at 3.35 TB/s
fused     4 bytes per element, 0.4 GB,  119 us at 3.35 TB/s
standard                   545.3 MB,  162.8 us of traffic, intensity     63 FLOP/byte
Flash, K and V re-read     272.6 MB,   81.4 us of traffic, intensity    126 FLOP/byte
Flash, K and V read once     8.4 MB,    2.5 us of traffic, intensity   4096 FLOP/byte
the head's 34.4 GFLOP take 34.7 us at 989 TFLOP/s
```
:::

分块使输入读取量降到原来的 $1/b$。由于还要写出 $n^2$ 个字，总量仍高于 $2n^3/b$。注意力**不必完全复用**也能跨过脊点。若 HBM 为 $K$ 和 $V$ 提供的字节数相当于完整读取 $h$ 遍（这里为 1 至 64 遍），再加上查询的一次读取和输出的一次写入，bf16 流量就是 $4Nd(1+h)$ 字节。每字节对应的矩阵运算量是 $N/(1+h)$。读 26 遍时约为 303 FLOP/字节，高于 295。读 27 遍时约为 293，低于脊点。

下面的可选 CPU 实验比较 NumPy 遍历数组一遍和连续三遍的开销。两个表达式计算的结果不同，只能用来观察遍历成本。要测量融合的收益，应分别用两种方式计算同一个表达式。

```python norun
import time

import numpy as np

x = np.random.default_rng(0).standard_normal(20_000_000).astype(np.float32)   # 80 MB


def best_time(job, repeats=5):
    job()                                    # warm up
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

在一台机器上，各测五次，取最短时间，一遍用了 18.6 ms，三遍用了 70.1 ms。把逻辑读写量 160 MB 和 480 MB 分别除以这两个时间，得到 8.6 和 6.8 GB/s。这些有效速率包含分配开销。NumPy 可以复用临时存储，缓存也能吸收部分流量。若要在 GPU 上测试，可比较同一运算链使用和不使用 `torch.compile` 的情况，核对结果，在编译后预热，并按模块 6 的方法同步。

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s10) 推导了 FlashAttention 背后的在线 softmax，它的实验 3 实现了分块注意力。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型和算术强度。[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中使用融合注意力、`torch.compile` 和融合 AdamW，说明每一项融合了什么、怎样检查其余一切都没有改变，并估算融合 AdamW 的流量。对施加权重衰减的 float32 参数，每个参数的流量从 80 字节减至 28 字节。[用 Triton 编写 GPU kernel，模块 4](../triton/module_04_ZH.html#reuse) 用 `tl.dot` 写出这种分块矩阵乘积，并计算分块的收益。若只计输入，fp16 的 128 × 128 分块为 64 FLOP/字节。[该系列的模块 2](../triton/module_02_ZH.html#bytes) 统计对 $R\times C$ 矩阵写成五个 eager 算子的 softmax 搬运 $8RC+4R$ 个元素，而一个融合内核只搬运 $2RC$ 个。[模块 7](../triton/module_07_ZH.html#cost) 写出 FlashAttention-2 的前向传播并统计字节数。对 124M 模型的一层，处理 64 条各含 1,024 个词元的序列时，计入 log-sum-exp 统计量，因果注意力内核至少搬运 0.406 GB。朴素实现搬运 6.85 GB。

## 练习 {#exercises}

:::: exercise 最大的块 {#ex-5-1} ★
三个由 4 字节数组成的 $b\times b$ 方块共用 96 KB 可用的共享内存。$b$ 取 2 的幂时，最大是多少？
::: solution
由 $3b^2\times4\le98{,}304$ 得 $b^2\le8{,}192$，所以 $b\le\lfloor\sqrt{8192}\rfloor=90$。不超过 90 的 2 的幂中，最大的是 64，占 48 KB。边长为 128 则需 192 KB。
```check
same(3*64**2*4, 49152)
holds(3*128**2*4 > 98304)
same(floor(sqrt(8192)), 90)
```
:::
::::

:::: exercise 融合一串运算 {#ex-5-2} ★★
五个逐元素运算各读取一个 bf16 张量、写出一个，依次作用于 $2^{24}$ 个元素。把它们融合成一个内核能节省多少字节？假设全部流量经过 HBM，按 3.35 TB/s 计算能节省多少传输时间？
::: solution
不融合时，这串运算每个元素搬运 $5\times4=20$ 字节，共 $335{,}544{,}320$ 字节。融合后每个元素 4 字节，共 $67{,}108{,}864$ 字节。融合节省 $268{,}435{,}456$ 字节，即流量的 80%，约 80 μs。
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
一个稠密的 $n\times n$ bf16 矩阵起初在 HBM 中，所有缓存里都没有它。证明无论怎样分块，它与单个向量的乘积的算术强度都低于 H100 SXM 稠密 bf16 屋顶线的脊点。假设存储未经压缩，使用常规的稠密乘法。
::: solution
这个乘积需要 $2n^2$ 次运算，$n^2$ 个矩阵元素各使用一次。仅读取矩阵就需要 $2n^2$ 字节。即使完全复用向量，强度也至多为 1 FLOP/字节。这个[矩阵与向量相乘时的上界](https://docs.nvidia.com/deeplearning/performance/dl-performance-matrix-multiplication/index.html)有助于解释为什么权重很大时，单请求解码常受带宽限制。把请求合成一批，就有机会将多个这样的乘积变成可复用权重的矩阵乘积。这个上界无法预测小内核的实际带宽能有多接近峰值。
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
? 在本课的方阵乘法中，与每次乘加都加载两个操作数相比，采用 $b\times b$ 分块后，原输入读取量是现在的多少倍？
- [ ] 2
- [x] $b$
- [ ] $b^2$
> 载入共享内存的每个数被使用 $b$ 次。

? 为什么把例子中的三个逐元素内核融合，能把请求的字节数降到三分之一？
- [ ] 它减少了 FLOPs 的次数
- [x] 它把两个中间结果留在寄存器中，省去将它们写出再读回的流量
- [ ] 它使用了张量核心
> 三对读写变成一对。实际加速比取决于瓶颈。

? FlashAttention 避免将哪些较大的中间结果写入全局内存？
- [x] $N\times N$ 的分数矩阵和概率矩阵
- [ ] 输出
- [ ] 键和值
> 它借助在线 softmax，每次只在快速内存中保留一块分数。
```
