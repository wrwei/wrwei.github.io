---
title: The cost of communication
part: 3
minutes: 85
needs: Module 3; the ring all-reduce ([AI Module 8](../ai/module_08_EN.html), "Data parallelism, ZeRO and FSDP")
lead: Estimate collective communication time from latency and bandwidth, and compare algorithms and links.
goals:
  - Define broadcast, reduce, all-reduce, all-gather, reduce-scatter and all-to-all
  - Cost a transfer as α + n/β, and compare ring and tree all-reduce
  - Compare PCIe, NVLink and InfiniBand, and cost a hierarchical all-reduce
---

## The collectives {#collectives}

When many GPUs train one model, they exchange data in standard patterns called **collectives**. A **rank** is a participant's number within a communication group. Here we use one process per GPU and call each participant a rank. Ranks must agree on the order of collectives and use compatible buffer sizes and data types. We'll use elementwise sums for reductions. Other operations, such as maximum, are possible too.

- **Broadcast** copies one rank's data to all ranks.
- **Reduce** adds the ranks' data and leaves the result on one chosen rank.
- **All-reduce** gives every rank the sum. For equal-sized batches, summing the local mean gradients and dividing by the number of ranks gives the global mean. With unequal counts, sum the gradient totals and divide by the global count.
- **All-gather** collects one piece from each rank and gives every rank all the pieces in rank order. Sharded training (FSDP, ZeRO-3) uses it to assemble weights before a layer runs.
- **Reduce-scatter** sums the inputs and distributes the result, one piece per rank in rank order. Sharded training uses it for gradients.
- **All-to-all** lets each rank supply a separate piece to each destination, including a local piece for itself. Mixture-of-experts layers use it to route tokens to experts.

An all-reduce can be built as a reduce-scatter followed by an all-gather, as in the ring algorithm of [AI Module 8](../ai/module_08_EN.html#s9). See [NCCL's collective operations](https://docs.nvidia.com/deeplearning/nccl/user-guide/docs/usage/collectives.html) for the buffer layouts.

For example, let ranks 0 and 1 start with $(1,2)$ and $(3,4)$. A sum reduce-scatter leaves 4 on rank 0 and 6 on rank 1. All-gathering those pieces gives $(4,6)$ on both ranks. All-gathering the original inputs instead would give $(1,2,3,4)$ on both.

## Latency and bandwidth {#alpha-beta}

A message of $n$ bytes takes $\alpha+n/\beta$ seconds. The fixed **latency** $\alpha$ dominates small transfers. For large ones, the time to move the bytes at one-way **bandwidth** $\beta$ dominates. AI Module 8 calls this rate BW. Some papers use $\alpha+n\beta$ and define $\beta$ as seconds per byte.

For an all-reduce, $n$ is the input size **on one rank**. Count the rounds on the **critical path**, the sequence of dependent transfers that determines when the result is ready. Assume simultaneous sends and receives at full rate, no contention, and negligible local arithmetic. Ignore rounding when dividing a buffer into equal pieces.

The **ring** all-reduce on $p$ ranks takes $2(p-1)$ steps, half for the reduce-scatter and half for the all-gather, and in each step every rank sends a piece of $n/p$ bytes to its neighbour, all at once. Its time is
$$
T_{\rm ring}=2(p-1)\,\alpha+\frac{2(p-1)}{p}\,\frac{n}{\beta}.
$$
Each rank sends $2(p-1)n/p$ bytes, from $n$ at two ranks towards $2n$ as $p$ grows. The latency term grows linearly with $p$.

In a simple **tree** all-reduce the active ranks pair up. One of each pair sends its whole buffer to the other, which adds it to its own. An unpaired rank advances unchanged. After $\lceil\log_2 p\rceil$ rounds one rank holds the sum. A broadcast reverses these rounds, giving
$$
T_{\rm tree}=2\lceil\log_2 p\rceil\,\Big(\alpha+\frac{n}{\beta}\Big).
$$
Across **all** ranks both algorithms send $2(p-1)n$ bytes. The tree has $p-1$ whole-buffer sends in each direction, many in parallel. It pays fewer start-up costs along the critical path for $p\ge4$ but moves a whole buffer per round. With two or three ranks the round counts tie, so the ring wins for every positive size in this model. Production algorithms can differ substantially. [NVIDIA's double binary trees](https://developer.nvidia.com/blog/massively-scale-deep-learning-training-nccl-2-4/) divide the data between complementary trees to improve bandwidth use.

For $p\ge2$, write $h=\lceil\log_2 p\rceil$. Equating the two times and cancelling the factor of two gives the crossover size in bytes,
$$
n^*=\frac{(p-1-h)\,\alpha\beta}{h-(p-1)/p}.
$$

::: example Ring or tree
With 64 GPUs, $\alpha=5$ μs and $\beta=50$ GB/s, the ring's latency term is $2\times63\times5=630$ μs and the tree's $2\times6\times5=60$ μs. Equating the times gives $(630-60)\ \mu\text{s}=(12-1.96875)\,n/\beta$. Below about 2.84 MB the tree is faster, above it the ring. For fixed rank count, doubling either latency or bandwidth doubles this crossover size.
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
Step through a ring and a tree on 4 or 8 ranks. The timing plot has its own rank count. Try 64, then 3 and 4. When does a positive crossover appear?
:::

Start with four ranks. Rank $i$ starts chunk $j$ at $10i+j$, counting both from zero. So C0 should reach $0+10+20+30=60$. Moving one column right increases each of four contributions by one. Every final row must therefore read $60,64,68,72$. Orange underlines mark arrivals. A cell turns green when every rank has contributed to that chunk. Pause at the end of the reduction phase. Where does each algorithm keep the completed sums?

In the timing model, the latency terms tie for two or three ranks and the ring has the lower bandwidth cost. From four ranks onwards, the tree takes fewer rounds, giving a positive crossover.

## Links {#links}

Use nominal rates as optimistic inputs. [NVIDIA's Hopper description](https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/) gives PCIe Gen5 ×16 and H100 SXM NVLink rates of 128 and 900 GB/s counting **both** directions. Halve them for one direction. For the network assume a dedicated 400 Gb/s connection per GPU, following the [DGX H100](https://docs.nvidia.com/dgx/dgxh100-user-guide/introduction-to-dgxh100.html) design. Divide bits by eight to get bytes. We use decimal MB and GB throughout.

| Link | Connects | Bandwidth per GPU, each direction |
|---|---|---|
| PCIe 5.0 ×16 | a GPU and its host | about 64 GB/s |
| NVLink 4 (with NVSwitch) | the 8 GPUs of a server | about 450 GB/s |
| InfiniBand NDR (400 Gb/s) | servers, one network card per GPU | about 50 GB/s |

Ignoring latency, an 8-rank ring all-reduce of 2 GB per rank takes $2\times\tfrac78\times2\ \text{GB}/450\ \text{GB/s}\approx7.8$ ms over NVLink, 70 ms at InfiniBand speed, or 54.7 ms at PCIe speed. Protocol overheads, routing and shared links can increase these times.

For a **hierarchical** all-reduce on $s$ servers with $g$ participating GPUs per server, start with a local reduce-scatter over NVLink. Each GPU then holds $n/g$ bytes of its server's sum. All-reduce that shard with its counterparts across servers, using all $g$ cards concurrently. Finish with a local all-gather. Using rings in all three phases, the bandwidth cost is
$$
T_{\rm hier}=\frac{2(g-1)}{g}\frac{n}{\beta_{\rm local}}
+\frac{2(s-1)}{s}\frac{n/g}{\beta_{\rm net}}.
$$
The inter-server ring **input** per GPU is only $n/g$, but each GPU **sends** $2(s-1)n/(sg)$ bytes on the network. Each server therefore sends $2(s-1)n/s$. For $s\ge2$, a single flat ring visiting all GPUs of each server consecutively, with one outbound link per server, puts $2(sg-1)n/(sg)$ bytes on that one link. Other rank orders or multiple rings can use more links.

::: compute Ring and tree, simulated and costed
Simulate ring and tree all-reduce on 8 ranks, each holding 8 numbers. Check that every rank ends with the sum. Then compare their α–β times on 64 GPUs for several message sizes, find the crossover, and estimate the time for 2 GB on 8 GPUs over each link.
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

For the 8 simulated ranks, the ring and tree coefficients are $2(p-1)/p=1.75$ and $2\lceil\log_2 p\rceil=6$. Try five ranks to test the unpaired case. Internally, rank $i$ finishes the ring reduction with chunk $(i+1)\bmod p$, a one-rank rotation of the usual ownership. The all-gather starts from that same rotation, so the final buffers are in order.

For 64 ranks and these link settings, the ring takes about ten times as long for a kilobyte because it pays 126 latencies. For 2 GB the tree takes about six times as long because each of its 12 rounds sends a full buffer. That suggests using the simple tree for small reductions such as summing local squared norms, and the ring for large gradient buckets. The last three output lines compare bandwidth alone.

**Optional CPU experiment.** Save this as a Python file and run it on one machine with a [PyTorch build supporting Gloo](https://docs.pytorch.org/docs/2.9/distributed.html). Each trial times the in-place sum on four processes, starting from fresh values after a barrier. Outside the timer, take the maximum of the four local durations. Report the median of ten such maxima. This includes software and scheduling costs. It cannot isolate link latency or predict NVLink performance.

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

One manual run on an Arm Mac with Python 3.12, PyTorch 2.16 and Gloo on loopback gave 1.328 ms for 1 KiB, 1.187 ms for 64 KiB, 3.449 ms for 4 MiB and 11.831 ms for 16 MiB. The two small messages even reversed order. Repeat the run to see how much the medians vary before trying to fit a line.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s9) derives the ring all-reduce's bandwidth term and uses it for data parallelism, ZeRO and FSDP, and [its next section](../ai/module_08_EN.html#s10) for tensor, pipeline and context parallelism. [Computer Science Fundamentals, Module 11](../cs/module_11_EN.html#s1) introduces computer networks and how packets are delivered. [Pretraining in Practice, Module 5](../pretrain/module_05_EN.html#collectives) calls these collectives through `torch.distributed` on CPU processes and models the bytes each rank would send in a ring, 1.5 buffers per all-reduce on four ranks, and [its Module 7](../pretrain/module_07_EN.html#tensor) counts tensor parallelism's four all-reduces per block to show why it stays inside a node.

## Exercises {#exercises}

:::: exercise A ring inside a server {#ex-7-1} ★
Eight GPUs all-reduce 1 GB over NVLink with $\alpha=2$ μs and $\beta=450$ GB/s. How long does a ring take?
::: solution
$T=2\times7\times2\ \mu\text{s}+2\times\tfrac78\times10^9/(450\times10^9)\ \text{s}\approx(0.028+3.889)\ \text{ms}\approx3.92\ \text{ms}$. The latency term is under 1% of the total.
```check
T_ = 2*7*Rational(2, 10**6) + 2*Rational(7, 8)*Rational(10**9, 450*10**9)
rounds(T_*1000, "3.92")
holds(28 < Rational(1, 100)*T_*10**6)
```
:::
::::

:::: exercise The crossover {#ex-7-2} ★★
For 16 GPUs with $\alpha=5$ μs and $\beta=50$ GB/s, at what message size do the simple ring and tree take the same time?
::: solution
Equate $30\alpha+\tfrac{30}{16}n/\beta$ with $8\alpha+8n/\beta$: $22\alpha=(8-1.875)\,n/\beta$, so $n=22\alpha\beta/6.125\approx0.90$ MB. With fewer ranks the ring's latency penalty is smaller, so the crossover moves down from 2.84 MB.
```check
alpha, beta_ = Rational(5, 10**6), 50*10**9
n_ = 22*alpha*beta_/(8 - Rational(30, 16))
same(30*alpha + Rational(30, 16)*n_/beta_, 8*(alpha + n_/beta_))
rounds(n_/10**6, "0.898")
```
:::
::::

:::: exercise In stages {#ex-7-3} ★★★
Four servers of 8 GPUs all-reduce 2 GB of gradients. NVLink gives 450 GB/s per GPU inside a server and InfiniBand 50 GB/s per GPU between servers. Ignoring latency, cost a hierarchical all-reduce, and compare it with a single ring through all 32 GPUs, which is paced by its slowest links. Assume that the ring visits each server's GPUs consecutively and uses one outbound network card per server.
::: solution
The local reduce-scatter sends $\tfrac78\times2$ GB per GPU over NVLink in 3.89 ms. Each GPU then all-reduces its 250 MB shard with three counterparts. Its card sends $2\times\tfrac34\times250=375$ MB in 7.5 ms. The local all-gather takes another 3.89 ms for a total of 15.3 ms.

The single ring sends $2\times\tfrac{31}{32}\times2=3.875$ GB through one card per server in 77.5 ms, about five times as long. To separate the effect of using more cards, split the buffer over eight simultaneous 32-rank rings with a different outbound card per ring. The ideal network term alone becomes $2\times\tfrac{31}{32}\times250\ \text{MB}/50\ \text{GB/s}\approx9.69$ ms. Local links and contention may limit that speed. Staging also cuts the number of inter-server rounds from 62 to 6.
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

## Check yourself {#quiz}

```quiz
? Which collective leaves every rank with one piece of the sum?
- [ ] All-gather
- [x] Reduce-scatter
- [ ] Broadcast
> Reduce-scatter distributes the sum in pieces. An all-gather would then give every rank the whole sum.

? Why does a tree all-reduce beat a ring for small messages on many GPUs?
- [x] Its latency term grows with $\log_2 p$ instead of $p$
- [ ] It sends fewer bytes in total
- [ ] It uses faster links
> For small messages the latency terms dominate. On 64 ranks the example pays 60 μs for the tree and 630 μs for the ring. The aggregate byte counts are equal.

? Why does the hierarchical algorithm beat the single ring in Exercise 7.3?
- [ ] Network cards cannot send to GPUs in other servers
- [x] Every GPU's network card carries part of the traffic, instead of one card per server carrying almost twice the whole buffer
- [ ] NVLink cannot run reduce-scatters
> In Exercise 7.3 each card sends 375 MB, where a single ring sends 3.9 GB through one card per server: 15.3 ms against 77.5 ms.
```
