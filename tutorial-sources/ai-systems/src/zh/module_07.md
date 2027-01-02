---
title: 通信的代价
part: 3
minutes: 85
needs: 模块 3；环形 all-reduce（[AI 系列模块 8](../ai/module_08_ZH.html)，“数据并行、ZeRO 和 FSDP”）
lead: 用延迟和带宽估算集合通信的时间，比较不同的算法和链路。
goals:
  - 定义广播、归约、all-reduce、all-gather、reduce-scatter 和 all-to-all
  - 把一次传输的代价估算为 α + n/β，并比较环形和树形 all-reduce
  - 比较 PCIe、NVLink 和 InfiniBand，并估算分层 all-reduce 的代价
---

## 集合通信 {#collectives}

多块 GPU 训练同一个模型时，会按几种标准模式交换数据，称为**集合通信**（collective）。**Rank** 是通信组内参与者的编号。这里每块 GPU 对应一个进程，也用 rank 指代相应的进程。各进程必须按相同顺序调用集合通信，缓冲区大小与数据类型也要匹配。下面以逐元素求和为例说明归约，归约也可以用逐元素取最大值等运算。

- **广播**（broadcast）：把一个进程的数据复制到所有进程。
- **归约**（reduce）：把各进程的数据求和，放到一个进程上。
- **All-reduce** 让每个进程都得到总和。各进程的样本数相同时，把各自的平均梯度相加再除以进程数，就得到全局平均梯度。样本数不同时，应把各自的梯度总和相加，再除以总样本数。
- **All-gather** 从每个进程收集一块数据，让每个进程都按编号顺序得到全部数据块。分片训练（FSDP、ZeRO-3）在一层运行之前用它聚集权重。
- **Reduce-scatter** 把各进程的输入求和，再按编号顺序把结果分给各进程，每个进程保留一块。分片训练用它处理梯度。
- **All-to-all** 让每个进程为每个目的进程各提供一块数据，其中给自己的一块留在本地。混合专家层用它把词元送到相应的专家。

一次 all-reduce 可以拆成一次 reduce-scatter 加上随后的一次 all-gather，[AI 系列模块 8](../ai/module_08_ZH.html#s9) 的环形算法正是这样做的。各操作的缓冲区布局见 [NCCL 集合通信文档](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html)。

例如，进程 0 和 1 起初分别有 $(1,2)$ 和 $(3,4)$。按求和做 reduce-scatter，进程 0 得到 4，进程 1 得到 6。再对这两块数据做 all-gather，两个进程都得到 $(4,6)$。如果直接对原始输入做 all-gather，两者得到的则都是 $(1,2,3,4)$。

## 延迟与带宽 {#alpha-beta}

发送 $n$ 字节需要 $\alpha+n/\beta$ 秒。小消息主要受启动传输的固定**延迟** $\alpha$ 影响，大消息则主要取决于按单向**带宽** $\beta$ 传完这些字节的时间。AI 系列模块 8 把这个速率记为 BW。有些论文写成 $\alpha+n\beta$，其中 $\beta$ 是每字节所需的秒数。

对 all-reduce，$n$ 是**单个进程**的输入大小。要计算**关键路径**上的通信轮数，也就是沿着决定结果何时就绪的那串相互依赖的传输来数。假设各进程可以同时全速收发，彼此不争用带宽，本地计算耗时可忽略。把缓冲区均分时忽略取整的影响。

在 $p$ 个进程上，**环形**（ring）all-reduce 需要 $2(p-1)$ 步，一半用于 reduce-scatter，一半用于 all-gather；每一步中，所有进程同时向各自的邻居发送一个 $n/p$ 字节的数据块。它的时间为
$$
T_{\rm ring}=2(p-1)\,\alpha+\frac{2(p-1)}{p}\,\frac{n}{\beta}.
$$
每个进程发送 $2(p-1)n/p$ 字节。两个进程时发送 $n$ 字节，随着 $p$ 增大，发送量趋近 $2n$ 字节。延迟项随 $p$ 线性增长。

在简单的**树形**（tree）all-reduce 中，每轮把还在参与归约的进程两两配对。一方把整个缓冲区发给另一方，后者把它加到自己的缓冲区里。落单的进程直接进入下一轮。经过 $\lceil\log_2 p\rceil$ 轮，一个进程得到总和。再逆序重复这些轮次，把总和广播回去，耗时为
$$
T_{\rm tree}=2\lceil\log_2 p\rceil\,\Big(\alpha+\frac{n}{\beta}\Big).
$$
两种算法中，**所有进程合计**都发送 $2(p-1)n$ 字节。树的归约和广播各发送 $p-1$ 次完整缓冲区，其中很多次并行进行。$p\ge4$ 时，树在关键路径上付出的启动开销更小，但每一轮都要传整个缓冲区。只有两个或三个进程时，二者轮数相同，在这个模型中，只要消息大小为正，环就更快。实际算法可能很不一样。例如 [NVIDIA 的双二叉树算法](https://developer.nvidia.com/blog/massively-scale-deep-learning-training-nccl-2-4/)把数据分到两棵互补的树上，以提高带宽利用率。

当 $p\ge2$ 时，记 $h=\lceil\log_2 p\rceil$。令两种算法的时间相等并约去公因子 2，得到交点处的消息大小（字节）
$$
n^*=\frac{(p-1-h)\,\alpha\beta}{h-(p-1)/p}.
$$

::: example 环还是树
在 64 块 GPU 上，取 $\alpha=5$ μs、$\beta=50$ GB/s，环的延迟项为 $2\times63\times5=630$ μs，树的延迟项为 $2\times6\times5=60$ μs。令两者的时间相等，得到 $(630-60)\ \mu\text{s}=(12-1.96875)\,n/\beta$。消息小于约 2.84 MB 时树更快，大于这个值时环更快。固定进程数，把延迟或带宽中的任一项加倍，交点处的消息大小也会加倍。
```check
alpha, beta_ = Rational(5, 10**6), 50*10**9
same(2*63*alpha*10**6, 630)
same(2*6*alpha*10**6, 60)
n_ = (2*63 - 2*6)*alpha*beta_/(2*6 - Rational(2*63, 64))
rounds(n_/10**6, "2.84")
same(126*alpha + Rational(126, 64)*n_/beta_, 12*(alpha + n_/beta_))
for ranks in (2, 3, 4, 5, 8, 16, 64):
    h_ = (ranks - 1).bit_length()
    fraction = Rational(ranks - 1, ranks)
    cross = (ranks - 1 - h_)*alpha*beta_/(h_ - fraction)
    same((ranks - 1)*alpha + fraction*cross/beta_, h_*(alpha + cross/beta_))
    if ranks < 4:
        same(cross, 0)
    else:
        holds(cross > 0)
```
:::

::: widget name=allreduce
在 4 或 8 个进程上逐步运行环和树。时间曲线图中的进程数单独设置。试试 64，再试 3 和 4。什么时候会在消息大小为正的地方出现交点？
:::

先看 4 个进程。进程 $i$ 上第 $j$ 块的初值是 $10i+j$，编号都从 0 开始。因此 C0 的目标值为 $0+10+20+30=60$。到下一列，四个加数各增加 1，所以最终每一行都是 $60,64,68,72$。橙色下划线标出本轮收到的数据。等到所有进程都贡献了该块的值，格子才变绿。试着停在归约阶段结束时，比较环和树各把算好的和放在了哪里。

在时间模型中，2 个或 3 个进程时两种算法的延迟项相同，环的带宽开销更小。进程数从 4 开始，树的轮数更少，交点才出现在正的消息大小处。

## 链路 {#links}

用标称速率作乐观估计。[NVIDIA 的 Hopper 架构说明](https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/)列出 PCIe Gen5 ×16 和 H100 SXM 的 NVLink 速率分别为 128 和 900 GB/s，都是**双向合计**。估算单向带宽时各除以二。参照 [DGX H100 的配置](https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html)，假设每块 GPU 独占一条 400 Gb/s 的网络连接。比特数除以八得到字节数。这里的 MB 和 GB 都采用十进制。

| 链路 | 连接对象 | 每个 GPU 每个方向的带宽 |
|---|---|---|
| PCIe 5.0 ×16 | 一个 GPU 与它的主机 | 约 64 GB/s |
| NVLink 4（配合 NVSwitch） | 一台服务器中的 8 个 GPU | 约 450 GB/s |
| InfiniBand NDR（400 Gb/s） | 服务器之间，每个 GPU 一块网卡 | 约 50 GB/s |

忽略延迟，8 个进程各有 2 GB 的数据，做一次环形 all-reduce，在 NVLink 上约需 $2\times\tfrac78\times2\ \text{GB}/450\ \text{GB/s}\approx7.8$ ms，按 InfiniBand 的速度需要 70 ms，按 PCIe 的速度需要 54.7 ms。协议开销、路由和链路争用都可能增加耗时。

设有 $s$ 台服务器，每台有 $g$ 块 GPU 参与**分层**（hierarchical）all-reduce。先在服务器内通过 NVLink 做 reduce-scatter，每块 GPU 得到本机总和中的 $n/g$ 字节。再把这份分片与其他服务器上的对应分片做 all-reduce，让 $g$ 块网卡同时工作。最后在服务器内做 all-gather。三个阶段都用环时，带宽项为
$$
T_{\rm hier}=\frac{2(g-1)}{g}\frac{n}{\beta_{\rm local}}
+\frac{2(s-1)}{s}\frac{n/g}{\beta_{\rm net}}.
$$
每块 GPU 参加跨服务器环形通信的**输入量**只有 $n/g$，但在网络上的**发送量**为 $2(s-1)n/(sg)$ 字节。每台服务器合计发送 $2(s-1)n/s$ 字节。在 $s\ge2$ 时，若用单个大环，依次走完一台服务器的所有 GPU 再进入下一台，且每台服务器只用一条出站链路，那么这一条链路就要发送 $2(sg-1)n/(sg)$ 字节。改变进程顺序或使用多个环，可以利用更多链路。

::: compute 环和树：模拟与估算
在 8 个进程上模拟环形和树形 all-reduce，每个进程持有 8 个数，检查每个进程最后都得到总和；然后在 64 个 GPU 上对几种消息大小比较两者的 α–β 时间，求出交点，并估算 8 个 GPU 通过每种链路对 2 GB 做 all-reduce 所需的时间。
```python
import math


def ring_allreduce(data):
    """Each rank holds p equal chunks. Return results, rounds and buffers sent per rank."""
    p = len(data)
    if not p or any(len(row) != p for row in data):
        raise ValueError("expected p non-empty rows of p chunks")
    buf, steps, sent = [list(v) for v in data], 0, [0] * p
    for s in range(p - 1):                                   # reduce-scatter
        sends = [(i, (i - s) % p) for i in range(p)]
        values = [buf[i][c] for i, c in sends]
        for (i, c), v in zip(sends, values):
            buf[(i + 1) % p][c] += v
            sent[i] += 1                                     # one chunk, 1/p of a buffer
        steps += 1
    # Rank i now holds the complete sum for chunk (i + 1) % p.
    for s in range(p - 1):                                   # all-gather
        sends = [(i, (i + 1 - s) % p) for i in range(p)]
        values = [buf[i][c] for i, c in sends]
        for (i, c), v in zip(sends, values):
            buf[(i + 1) % p][c] = v
            sent[i] += 1
        steps += 1
    return buf, steps, max(sent) / p


def tree_allreduce(data):
    """Reduce to rank 0, then broadcast. Count one whole buffer per critical-path round."""
    p, buf, steps, moved, gap = len(data), [list(v) for v in data], 0, 0.0, 1
    if not p or any(len(row) != p for row in data):
        raise ValueError("expected p non-empty rows of p chunks")
    while gap < p:
        for i in range(0, p - gap, 2 * gap):               # skip any unpaired rank
            buf[i] = [a + b for a, b in zip(buf[i], buf[i + gap])]
        steps, moved, gap = steps + 1, moved + 1, gap * 2
    while gap > 1:
        gap //= 2
        for i in range(0, p - gap, 2 * gap):
            buf[i + gap] = list(buf[i])
        steps, moved = steps + 1, moved + 1
    return buf, steps, moved


p = 8
data = [[10 * i + c for c in range(p)] for i in range(p)]   # device i, chunk c
total = [sum(col) for col in zip(*data)]
for name, algo in (("ring", ring_allreduce), ("tree", tree_allreduce)):
    out, steps, moved = algo(data)
    assert out == [total] * p
    assert steps == (2 * (p - 1) if name == "ring" else 2 * math.ceil(math.log2(p)))
    assert moved == (steps / p if name == "ring" else steps)
    print(f"{name}: {steps} steps, bandwidth term {moved:.2f} n/beta, every device holds the sum: {all(v == total for v in out)}")


def ring_time(n, p, alpha, beta):
    return 2 * (p - 1) * alpha + 2 * (p - 1) / p * n / beta


def tree_time(n, p, alpha, beta):
    return 2 * math.ceil(math.log2(p)) * (alpha + n / beta)


p, alpha, beta = 64, 5e-6, 50e9
for n in (1e3, 64e3, 1e6, 16e6, 256e6, 2e9):
    r, t = ring_time(n, p, alpha, beta), tree_time(n, p, alpha, beta)
    print(f"{n:>13,.0f} bytes: ring {1e3 * r:9.3f} ms, tree {1e3 * t:9.3f} ms, {'tree' if t < r else 'ring'} faster")
depth = math.ceil(math.log2(p))
crossover = (p - 1 - depth) * alpha * beta / (depth - (p - 1) / p)
assert math.isclose(ring_time(crossover, p, alpha, beta), tree_time(crossover, p, alpha, beta))
print(f"crossover at {crossover / 1e6:.2f} MB")
# The last three estimates omit latency.
for link, b in (("NVLink, 450 GB/s", 450e9), ("PCIe, 64 GB/s", 64e9), ("InfiniBand, 50 GB/s", 50e9)):
    print(f"2 GB over 8 GPUs, {link}: {1e3 * 2 * 7 / 8 * 2e9 / b:.1f} ms")
```
```output
ring: 14 steps, bandwidth term 1.75 n/beta, every device holds the sum: True
tree: 6 steps, bandwidth term 6.00 n/beta, every device holds the sum: True
        1,000 bytes: ring     0.630 ms, tree     0.060 ms, tree faster
       64,000 bytes: ring     0.633 ms, tree     0.075 ms, tree faster
    1,000,000 bytes: ring     0.669 ms, tree     0.300 ms, tree faster
   16,000,000 bytes: ring     1.260 ms, tree     3.900 ms, ring faster
  256,000,000 bytes: ring    10.710 ms, tree    61.500 ms, ring faster
2,000,000,000 bytes: ring    79.380 ms, tree   480.060 ms, ring faster
crossover at 2.84 MB
2 GB over 8 GPUs, NVLink, 450 GB/s: 7.8 ms
2 GB over 8 GPUs, PCIe, 64 GB/s: 54.7 ms
2 GB over 8 GPUs, InfiniBand, 50 GB/s: 70.0 ms
```
:::

在模拟的 8 个进程上，环和树的带宽项系数分别为 $2(p-1)/p=1.75$ 和 $2\lceil\log_2 p\rceil=6$。可以把进程数改成 5，测试进程落单的情况。这个环在内部完成归约时，进程 $i$ 持有编号为 $(i+1)\bmod p$ 的数据块，归属关系循环错开了一个进程。随后的 all-gather 也按这个偏移量开始，最终缓冲区里的数据仍按原顺序排列。

在 64 个进程和这里的链路设置下，传一千字节时环的耗时约为树的十倍，因为要付出 126 次启动延迟。传 2 GB 时树的耗时约为环的六倍，因为它的 12 轮通信每轮都传整个缓冲区。因此，对各进程的局部范数平方求和这类小规模归约可以考虑简单树形算法，大的梯度桶则适合用环。输出的最后三行只比较带宽项。

**可选的 CPU 实验。** 把下面的代码保存为 Python 文件，在装有[支持 Gloo 的 PyTorch](https://docs.pytorch.org/docs/2.9/distributed.html) 的单台计算机上运行。每轮先重置数据，让四个进程同步，再分别计时，测量原地求和的耗时。计时结束后取四个进程耗时的最大值，最后报告十轮最大值的中位数。这些时间包括软件和调度开销，无法直接分离出链路延迟，也不能用来预测 NVLink 的性能。

```python norun
import os
import statistics
import tempfile
import time

import torch
import torch.distributed as dist
import torch.multiprocessing as mp


def worker(rank, world, path):
    torch.set_num_threads(1)
    store = dist.FileStore(path, world)
    dist.init_process_group("gloo", store=store, rank=rank, world_size=world)
    try:
        for n in (2 ** 8, 2 ** 14, 2 ** 20, 2 ** 22):      # 1 KiB to 16 MiB
            t = torch.ones(n, dtype=torch.float32)
            dist.all_reduce(t)                              # warm up
            times = []
            for _ in range(10):
                t.fill_(rank + 1)
                dist.barrier()
                start = time.perf_counter()
                dist.all_reduce(t)
                elapsed = time.perf_counter() - start
                slowest = torch.tensor(elapsed, dtype=torch.float64)
                dist.all_reduce(slowest, op=dist.ReduceOp.MAX)
                times.append(slowest.item())
                assert torch.all(t == world * (world + 1) / 2)
            if rank == 0:
                print(f"{4 * n:>10,} bytes: median max {1e3 * statistics.median(times):7.3f} ms")
    finally:
        dist.destroy_process_group()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        mp.spawn(worker, args=(4, os.path.join(folder, "store")), nprocs=4)
```

在一台采用 Arm 架构的 Mac 上，用 Python 3.12 和 PyTorch 2.16 让 Gloo 走本机回环接口，手动运行一次，得到 1 KiB 用时 1.328 ms，64 KiB 用时 1.187 ms，4 MiB 用时 3.449 ms，16 MiB 用时 11.831 ms。两个小消息的耗时顺序甚至颠倒了。拟合直线前先多运行几次，看看中位数的波动有多大。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s9) 推导了环形 all-reduce 的带宽项，并把它用于数据并行、ZeRO 和 FSDP，[它的下一节](../ai/module_08_ZH.html#s10)则把它用于张量并行、流水线并行和上下文并行。[计算机科学基础，模块 11](../cs/module_11_ZH.html#s1) 介绍计算机网络，以及包是如何传递的。[预训练实战，模块 5](../pretrain/module_05_ZH.html#collectives) 在 CPU 进程上通过 `torch.distributed` 调用这些集合通信，并按环形算法估算每个 rank 发送的字节数：4 个 rank 时，每次 all-reduce 发送 1.5 个缓冲区；[该系列的模块 7](../pretrain/module_07_ZH.html#tensor) 统计张量并行每个块的四次 all-reduce，说明它为什么只在节点内部使用。

## 练习 {#exercises}

:::: exercise 服务器内的环 {#ex-7-1} ★
8 个 GPU 通过 NVLink 对 1 GB 数据做 all-reduce，$\alpha=2$ μs，$\beta=450$ GB/s。用环需要多长时间？
::: solution
$T=2\times7\times2\ \mu\text{s}+2\times\tfrac78\times10^9/(450\times10^9)\ \text{s}\approx(0.028+3.889)\ \text{ms}\approx3.92\ \text{ms}$。延迟项不到总时间的 1%。
```check
T_ = 2*7*Rational(2, 10**6) + 2*Rational(7, 8)*Rational(10**9, 450*10**9)
rounds(T_*1000, "3.92")
holds(28 < Rational(1, 100)*T_*10**6)
```
:::
::::

:::: exercise 交点 {#ex-7-2} ★★
对 16 个 GPU，取 $\alpha=5$ μs、$\beta=50$ GB/s，消息多大时，简单形式的环和树所需的时间相同？
::: solution
令 $30\alpha+\tfrac{30}{16}n/\beta$ 与 $8\alpha+8n/\beta$ 相等：$22\alpha=(8-1.875)\,n/\beta$，所以 $n=22\alpha\beta/6.125\approx0.90$ MB。进程更少时，环在延迟上的代价更小，所以交点从 2.84 MB 下移。
```check
alpha, beta_ = Rational(5, 10**6), 50*10**9
n_ = 22*alpha*beta_/(8 - Rational(30, 16))
same(30*alpha + Rational(30, 16)*n_/beta_, 8*(alpha + n_/beta_))
rounds(n_/10**6, "0.898")
```
:::
::::

:::: exercise 分阶段进行 {#ex-7-3} ★★★
4 台服务器，每台 8 个 GPU，对 2 GB 的梯度做 all-reduce。在服务器内部，NVLink 为每个 GPU 提供 450 GB/s；在服务器之间，InfiniBand 为每个 GPU 提供 50 GB/s。忽略延迟，估算分层 all-reduce 的时间，并与穿过全部 32 个 GPU 的单个环比较，后者的速度由它最慢的链路决定。 假设环依次走完每台服务器的所有 GPU 再进入下一台，且每台服务器只用一块出站网卡。
::: solution
本机 reduce-scatter 让每块 GPU 通过 NVLink 发送 $\tfrac78\times2$ GB，用时 3.89 ms。随后每块 GPU 与另三台服务器上对应的 GPU 对 250 MB 的分片做 all-reduce。每块网卡发送 $2\times\tfrac34\times250=375$ MB，用时 7.5 ms。本机 all-gather 再用 3.89 ms，合计 15.3 ms。

单个大环通过每台服务器的一块网卡发送 $2\times\tfrac{31}{32}\times2=3.875$ GB，用时 77.5 ms，约为分层方案的五倍。要单独看多用网卡的效果，可以把缓冲区均分给八个同时运行的 32 进程环，每个环用不同的出站网卡。仅看网络，理想耗时就变为 $2\times\tfrac{31}{32}\times250\ \text{MB}/50\ \text{GB/s}\approx9.69$ ms。本地链路和带宽争用可能限制实际速度。分层还有一个好处，就是把跨服务器的通信轮数从 62 减到 6。
```check
intra = Rational(7, 8)*2*10**9/(450*10**9)
inter = 2*Rational(3, 4)*Rational(2*10**9, 8)/(50*10**9)
rounds(intra*1000, "3.89")
rounds(inter*1000, "7.5")
rounds((2*intra + inter)*1000, "15.3")
rounds(2*Rational(31, 32)*2*10**9/(50*10**9)*1000, "77.5")
rounds(2*Rational(31, 32)*2*10**9/(50*10**9)/(2*intra + inter), "5")
rounds(2*Rational(31, 32)*Rational(2*10**9, 8)/(50*10**9)*1000, "9.69")
rounds(2*Rational(3, 4)*Rational(2*10**9, 8)/10**6, "375")
rounds(2*Rational(31, 32)*2, "3.9")
same(2*Rational(31, 32)*2, Rational(3875, 1000))
same(8*2*Rational(3, 4)*Rational(2*10**9, 8)/10**6, 3000)
rounds(2*Rational(7, 8)*2*10**9/(450*10**9)*1000, "7.8")
same(2*Rational(7, 8)*2*10**9/(50*10**9)*1000, 70)
rounds(2*Rational(7, 8)*2*10**9/(64*10**9)*1000, "54.7")
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪种集合通信让每个进程最后持有和的一块？
- [ ] All-gather
- [x] Reduce-scatter
- [ ] 广播
> Reduce-scatter 把总和分块发给各进程。再做一次 all-gather，每个进程就能得到完整的总和。

? 在许多 GPU 上传送小消息时，为什么树形 all-reduce 胜过环？
- [x] 它的延迟项随 $\log_2 p$ 增长，而不是随 $p$ 增长
- [ ] 它发送的总字节数更少
- [ ] 它使用更快的链路
> 小消息的耗时主要由延迟项决定。在 64 个进程的例子中，树的延迟项为 60 μs，环的延迟项为 630 μs。两种算法的总发送字节数相同。

? 在练习 7.3 中，为什么分层算法胜过单个大环？
- [ ] 网卡不能向其他服务器中的 GPU 发送数据
- [x] 每个 GPU 的网卡都承担一部分流量，而不是每台服务器由一块网卡承载几乎两倍于整个缓冲区的数据
- [ ] NVLink 不能运行 reduce-scatter
> 在练习 7.3 中，每块网卡发送 375 MB，而单个环要通过每台服务器的一块网卡发送 3.9 GB：15.3 ms 对 77.5 ms。
```
