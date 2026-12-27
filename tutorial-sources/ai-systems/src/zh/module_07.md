---
title: 通信的代价
part: 3
minutes: 85
needs: 模块 3；环形 all-reduce（AI 系列模块 8，“数据并行、ZeRO 和 FSDP”）
lead: 用一个延迟项和一个带宽项估算任何集合通信的代价，并在不同的算法和链路之间做出选择。
goals:
  - 定义广播、归约、all-reduce、all-gather、reduce-scatter 和 all-to-all
  - 把一次传输的代价估算为 α + n/β，并比较环形和树形 all-reduce
  - 比较 PCIe、NVLink 和 InfiniBand，并估算分层 all-reduce 的代价
---

## 集合通信 {#collectives}

许多 GPU 训练同一个模型时，按几种标准的模式交换数据，这些模式称为**集合通信**（collective）。每个 GPU，或者说每个**进程**（rank），开始时持有一些数据；集合通信规定了每个进程最后得到什么。

- **广播**（broadcast）：把一个进程的数据复制到所有进程。
- **归约**（reduce）：把各进程的数据求和，放到一个进程上。
- **All-reduce**：和最后出现在每个进程上。数据并行用它来平均梯度。
- **All-gather**：每个进程贡献一块数据，每个进程最后都得到所有的块。分片训练（FSDP、ZeRO-3）在一层运行之前用它聚集权重。
- **Reduce-scatter**：把各进程的数据求和，每个进程只保留和的一块。分片训练用它处理梯度。
- **All-to-all**：每个进程向其他每个进程各发送一块不同的数据。混合专家层用它把词元发送给各自的专家。

一次 all-reduce 可以拆成一次 reduce-scatter 加上随后的一次 all-gather，[AI 系列模块 8](../ai/module_08_ZH.html#s9) 的环形算法正是这样做的。NCCL 等库为 GPU 实现了所有这些集合通信。

## 延迟与带宽 {#alpha-beta}

通过一条链路发送一条 $n$ 字节的消息，代价是启动传输所需的固定**延迟**（latency）$\alpha$，再加上 $n/\beta$，其中 $\beta$ 是链路的**带宽**（bandwidth，即 AI 系列模块 8 中的 BW；许多论文则写成 $\alpha+n\beta$，其中 $\beta$ 是每字节的时间）：所用时间为 $\alpha+n/\beta$。小消息的时间主要由 $\alpha$ 决定，大消息的时间主要由 $n/\beta$ 决定。任何集合通信算法的代价都可以这样估算：数出它的步数，以及每个进程发送的字节数。

在 $p$ 个进程上，**环形**（ring）all-reduce 需要 $2(p-1)$ 步，一半用于 reduce-scatter，一半用于 all-gather；每一步中，所有进程同时向各自的邻居发送一个 $n/p$ 字节的数据块。它的时间为
$$
T_{\rm ring}=2(p-1)\,\alpha+\frac{2(p-1)}{p}\,\frac{n}{\beta}.
$$
AI 系列模块 8 表明，带宽项几乎与 $p$ 无关：无论有多少个进程，每个进程都发送约 $2n$ 字节。但延迟项与 $p$ 成正比地增长。

**树形**（tree）all-reduce 先把进程两两求和，再把每两对求和，直到汇集到一个进程上，然后沿同样的路径把结果广播回去：共 $2\log_2p$ 步，每一步都发送整条消息，所以在这种简单形式下
$$
T_{\rm tree}=2\log_2p\,\Big(\alpha+\frac{n}{\beta}\Big).
$$
它的延迟项只随 $\log_2p$ 增长，但每一步都要发送整条消息。所以在进程很多时，小消息用树更快，大消息用环更快。实际的库会把树流水线化：把消息切成若干块，让树的各层同时工作，这使它的带宽项接近环的带宽项；NCCL 根据消息大小和进程数在环和树之间做出选择。

::: example 环还是树
在 64 个 GPU 上，取 $\alpha=5$ μs、$\beta=50$ GB/s，环的延迟项为 $2\times63\times5=630$ μs，树的延迟项为 $2\times6\times5=60$ μs。令两者的时间相等，$630-60$ μs $=(12-1.96875)\,n/\beta$，得到交点约为 2.8 MB：小于它时树更快，大于它时环更快。
```check
alpha, beta_ = Rational(5, 10**6), 50*10**9
same(2*63*alpha*10**6, 630)
same(2*6*alpha*10**6, 60)
n_ = (2*63 - 2*6)*alpha*beta_/(2*6 - Rational(2*63, 64))
rounds(n_/10**6, "2.84")
```
:::

::: widget name=allreduce
在 8 个 GPU 上按“走一步”逐步运行环和树，观察哪些数据块在移动。然后改变延迟和带宽：两种算法交点处的消息大小怎样移动？
:::

## 链路 {#links}

带宽取决于消息经过哪一条链路。下表是 H100 系统的典型数字。它们来自 NVIDIA 的 H100 规格表和 InfiniBand NDR 的 400 Gb/s 速率；规格表给出的 PCIe Gen5 为 128 GB/s，NVLink 为 900 GB/s，都是两个方向合计。AI 系列模块 8 使用同样的 NVLink 和 InfiniBand 数字。

| 链路 | 连接对象 | 每个 GPU 每个方向的带宽 |
|---|---|---|
| PCIe 5.0 ×16 | 一个 GPU 与它的主机 | 约 64 GB/s |
| NVLink 4（配合 NVSwitch） | 一台服务器中的 8 个 GPU | 约 450 GB/s |
| InfiniBand NDR（400 Gb/s） | 服务器之间，每个 GPU 一块网卡 | 约 50 GB/s |

NVLink 与 InfiniBand 之间九倍的差距，左右着每一种大规模训练的布局。用环在 8 个 GPU 之间对 2 GB 的梯度做 all-reduce，通过 NVLink 约需 $2\times\tfrac78\times2\ \text{GB}/450\ \text{GB/s}\approx7.8$ ms，按 InfiniBand 的速度则需要 70 ms。在 GPU 之间没有 NVLink 的服务器中，通过 PCIe 最快也要 54.7 ms；如果环还必须经过两个处理器之间的链路，所需时间更长。所以跨许多服务器的集合通信要分阶段进行，这就是**分层**（hierarchical）all-reduce：先在每台服务器内部通过 NVLink 做 reduce-scatter，使每个 GPU 持有本服务器之和的八分之一；再跨服务器对这八分之一做 all-reduce，每个 GPU 通过自己的网卡与其他服务器上对应的 GPU 通信；最后在每台服务器内部做 all-gather。只有八分之一的数据经过慢速链路，而且所有 GPU 同时发送。相比之下，穿过所有 GPU 的单个环只通过一块网卡离开每台服务器：几乎两倍于整个缓冲区的数据都要从这块网卡发出，另外七块网卡却什么也不发送。NCCL 的做法则是构建多个环或多棵树，让每块网卡都承担一部分流量，效果相近。

::: compute 环和树：模拟与估算
在 8 个进程上模拟环形和树形 all-reduce，每个进程持有 8 个数，检查每个进程最后都得到总和；然后在 64 个 GPU 上对几种消息大小比较两者的 α–β 时间，求出交点，并估算 8 个 GPU 通过每种链路对 2 GB 做 all-reduce 所需的时间。
```python
import math


def ring_allreduce(data):
    """Each device holds p chunks; returns every device's chunks after a ring all-reduce, the steps,
    and the most any device sends, in buffers (all send at once: the coefficient of n/beta)."""
    p = len(data)
    buf, steps, sent = [list(v) for v in data], 0, [0] * p
    for s in range(p - 1):                                   # reduce-scatter
        sends = [(i, (i - s) % p) for i in range(p)]
        values = [buf[i][c] for i, c in sends]
        for (i, c), v in zip(sends, values):
            buf[(i + 1) % p][c] += v
            sent[i] += 1                                     # one chunk, 1/p of a buffer
        steps += 1
    for s in range(p - 1):                                   # all-gather
        sends = [(i, (i + 1 - s) % p) for i in range(p)]
        values = [buf[i][c] for i, c in sends]
        for (i, c), v in zip(sends, values):
            buf[(i + 1) % p][c] = v
            sent[i] += 1
        steps += 1
    return buf, steps, max(sent) / p


def tree_allreduce(data):
    """Sum pairs, then pairs of pairs, to device 0, then broadcast back down; p a power of two.
    Also returns each step's message, in buffers, summed over the steps (the coefficient of n/beta)."""
    p, buf, steps, moved, gap = len(data), [list(v) for v in data], 0, 0.0, 1
    while gap < p:
        for i in range(0, p, 2 * gap):
            buf[i] = [a + b for a, b in zip(buf[i], buf[i + gap])]
        steps, moved, gap = steps + 1, moved + len(buf[gap]) / p, gap * 2   # a whole buffer
    while gap > 1:
        gap //= 2
        for i in range(0, p, 2 * gap):
            buf[i + gap] = list(buf[i])
        steps, moved = steps + 1, moved + len(buf[gap]) / p
    return buf, steps, moved


p = 8
data = [[10 * i + c for c in range(p)] for i in range(p)]   # device i, chunk c
total = [sum(col) for col in zip(*data)]
for name, algo in (("ring", ring_allreduce), ("tree", tree_allreduce)):
    out, steps, moved = algo(data)
    print(f"{name}: {steps} steps, bandwidth term {moved:.2f} n/beta, every device holds the sum: {all(v == total for v in out)}")


def ring_time(n, p, alpha, beta):
    return 2 * (p - 1) * alpha + 2 * (p - 1) / p * n / beta


def tree_time(n, p, alpha, beta):
    return 2 * math.log2(p) * (alpha + n / beta)


p, alpha, beta = 64, 5e-6, 50e9
for n in (1e3, 64e3, 1e6, 16e6, 256e6, 2e9):
    r, t = ring_time(n, p, alpha, beta), tree_time(n, p, alpha, beta)
    print(f"{n:>13,.0f} bytes: ring {1e3 * r:9.3f} ms, tree {1e3 * t:9.3f} ms, {'tree' if t < r else 'ring'} faster")
crossover = (2 * (p - 1) - 2 * math.log2(p)) * alpha * beta / (2 * math.log2(p) - 2 * (p - 1) / p)
print(f"crossover at {crossover / 1e6:.2f} MB")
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

在模拟的 8 个进程上，环的带宽项为 1.75 个缓冲区，就是它公式中的 $2(p-1)/p$；树的带宽项为 6，就是它的 $2\log_2p$。在 64 个 GPU 上，对一千字节的消息，环所需的时间是树的十倍，因为它要付出 126 次延迟；对 2 GB 的消息，树所需的时间是环的六倍，因为它在全部 12 步中的每一步都要发送整个缓冲区。几十兆字节的梯度桶适合用环；受延迟限制的 all-reduce，例如在许多 GPU 上求和的梯度范数，或短序列下的张量并行，适合用树。流水线在阶段之间传递的激活根本不是集合通信，而是从一个阶段到下一个阶段的发送。

下面是在一台计算机上跨四个进程的真实 all-reduce，使用 PyTorch 的 `gloo` 后端。它需要 PyTorch，本页没有运行它。Gloo 通过计算机的内存和网络协议栈搬运数据，而不经过 NVLink，所以预计它的 α 比 GPU 链路的大，β 比 GPU 链路的小：最小的消息显示延迟项，最大的消息显示带宽项。

```python norun
import os
import statistics
import time

import torch
import torch.distributed as dist
import torch.multiprocessing as mp


def worker(rank, world):
    os.environ.setdefault("MASTER_ADDR", "127.0.0.1")
    os.environ.setdefault("MASTER_PORT", "29500")
    dist.init_process_group("gloo", rank=rank, world_size=world)
    x = torch.full((4,), float(rank + 1))
    dist.all_reduce(x)                                   # sums across the ranks, in place
    assert torch.all(x == world * (world + 1) / 2)
    for n in (2 ** 8, 2 ** 14, 2 ** 20, 2 ** 22):         # float32 elements: 1 KiB to 16 MiB
        t = torch.ones(n)
        dist.all_reduce(t)                               # warm up at this size
        times = []
        for _ in range(10):
            dist.barrier()
            start = time.perf_counter()
            dist.all_reduce(t)
            times.append(time.perf_counter() - start)
        if rank == 0:
            print(f"{4 * n:>10,} bytes: median {1e3 * statistics.median(times):7.3f} ms")
    dist.destroy_process_group()


if __name__ == "__main__":
    mp.spawn(worker, args=(4,), nprocs=4)
```

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s9) 推导了环形 all-reduce 的带宽项，并把它用于数据并行、ZeRO 和 FSDP，[它的下一节](../ai/module_08_ZH.html#s10)则把它用于张量并行、流水线并行和上下文并行。[计算机科学基础，模块 11](../cs/module_11_ZH.html#s1) 介绍计算机网络，以及包是如何传递的。[预训练实战，模块 5](../pretrain/module_05_ZH.html#collectives) 在 CPU 进程上通过 `torch.distributed` 调用这些集合通信，并统计每个 rank 发送的字节数：4 个 rank 时，每次 all-reduce 发送 1.5 个缓冲区；[该系列的模块 7](../pretrain/module_07_ZH.html#tensor) 统计张量并行每个块的四次 all-reduce，说明它为什么只在节点内部使用。

## 练习 {#exercises}

:::: exercise 服务器内的环 {#ex-7-1} ★
8 个 GPU 通过 NVLink 对 1 GB 数据做 all-reduce，$\alpha=2$ μs，$\beta=450$ GB/s。用环需要多长时间？
::: solution
$T=2\times7\times2\ \mu\text{s}+2\times\tfrac78\times10^9/(450\times10^9)\ \text{s}=0.028+3.889\approx3.92$ ms。延迟项不到总时间的 1%。
```check
T_ = 2*7*Rational(2, 10**6) + 2*Rational(7, 8)*Rational(10**9, 450*10**9)
rounds(T_*1000, "3.92")
```
:::
::::

:::: exercise 交点 {#ex-7-2} ★★
对 16 个 GPU，取 $\alpha=5$ μs、$\beta=50$ GB/s，消息多大时，简单形式的环和树所需的时间相同？
::: solution
令 $30\alpha+\tfrac{30}{16}n/\beta$ 与 $8\alpha+8n/\beta$ 相等：$22\alpha=(8-1.875)\,n/\beta$，所以 $n=22\alpha\beta/6.125\approx0.90$ MB。进程更少时，环在延迟上的代价更小，所以交点从 2.8 MB 下移。
```check
alpha, beta_ = Rational(5, 10**6), 50*10**9
n_ = 22*alpha*beta_/(8 - Rational(30, 16))
rounds(n_/10**6, "0.898")
```
:::
::::

:::: exercise 分阶段进行 {#ex-7-3} ★★★
4 台服务器，每台 8 个 GPU，对 2 GB 的梯度做 all-reduce。在服务器内部，NVLink 为每个 GPU 提供 450 GB/s；在服务器之间，InfiniBand 为每个 GPU 提供 50 GB/s。忽略延迟，估算分层 all-reduce 的时间，并与穿过全部 32 个 GPU 的单个环比较，后者的速度由它最慢的链路决定。
::: solution
每台服务器内部的 reduce-scatter 让每个 GPU 通过 NVLink 发送 $\tfrac78\times2$ GB，用时 3.89 ms。然后每个 GPU 与其他服务器上 3 个对应的 GPU 通过 InfiniBand 对自己那 250 MB 的八分之一做 all-reduce，用环需要 $2\times\tfrac34\times250\ \text{MB}/50\ \text{GB/s}=7.5$ ms。服务器内部的 all-gather 又需要 3.89 ms：总共 15.3 ms。由 32 个 GPU 组成的单个环必须以 50 GB/s 让每个数据块越过服务器边界：$2\times\tfrac{31}{32}\times2\ \text{GB}/50\ \text{GB/s}=77.5$ ms，是分层 all-reduce 的五倍。收益的大部分来自用上全部八块网卡：八个环，每块网卡一个，各承载 250 MB，在网络上需要 $2\times\tfrac{31}{32}\times250\ \text{MB}/50\ \text{GB/s}\approx9.69$ ms。分阶段还把经过网络的步数从 62 减到 6，这在延迟不可忽略时很重要。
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
> All-reduce 就是一次 reduce-scatter 加上随后的一次 all-gather。

? 在许多 GPU 上传送小消息时，为什么树形 all-reduce 胜过环？
- [x] 它的延迟项随 $\log_2 p$ 增长，而不是随 $p$ 增长
- [ ] 它发送的总字节数更少
- [ ] 它使用更快的链路
> 对小消息，延迟项占主导：在 64 个 GPU 上，60 μs 对 630 μs。

? 跨服务器时，为什么分层 all-reduce 胜过单个环？
- [ ] 网卡不能向其他服务器中的 GPU 发送数据
- [x] 每个 GPU 的网卡都承担一部分流量，而不是每台服务器由一块网卡承载几乎两倍于整个缓冲区的数据
- [ ] NVLink 不能运行 reduce-scatter
> 在练习 7.3 中，每块网卡发送 375 MB，而单个环要通过每台服务器的一块网卡发送 3.9 GB：15.3 ms 对 77.5 ms。
```
