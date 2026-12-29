---
title: Formula sheet
lead: Identify the quantity, its units and the assumptions before substituting numbers. Each section uses the notation of the corresponding lab.
---

## Concurrency {#concurrency}

The two speed-up laws use different denominators for $f$. Start by identifying which run was timed. See [Module 1](module_01_EN.html#limits).

| Quantity | Formula | Conditions |
|---|---|---|
| Amdahl's law | $S(p)=1/[(1-f)+f/p]$ | Fixed work. Divide fraction $f$ of the single-worker time evenly, with no overhead. For $0<f<1$, speed-up approaches $1/(1-f)$. |
| Gustafson's law | $S_{\rm scaled}(p)=(1-f)+fp$ | Fixed time. Now $f$ is the parallel phase's fraction of the elapsed time on $p$ workers. |
| Karp–Flatt metric | $e=(1/S-1/p)/(1-1/p)$ | For measured speed-up $S$ on $p>1$ workers. Includes overhead and imbalance in the apparent serial fraction. |
| Interleavings | $\binom{m+n}{m}$ or $(km)!/(m!)^k$ | Preserve each thread's order. Two threads of lengths $m,n$, or $k$ threads of length $m$. No blocking or retries. |
| CAS attempts | $n+(n-1)+\cdots+1=n(n+1)/2$ | Worst case for [one increment per thread](module_02_EN.html#atomics). Strong CAS, no wraparound or other writers, all contenders read before each round. |
| Ideal pipeline throughput | $1/\max_k t_k$ | One dedicated worker per stage, constant times $t_k$, sustained input and no stalls beyond the bottleneck. |
| Empty pipeline, $n$ items | $\sum_k t_k+(n-1)\max_k t_k$ | Each item follows the same stages with sufficient buffering. The first item's latency is $\sum_k t_k$. |
| [Little's law](https://www.cs.cmu.edu/~harchol/Probability/chapters/chpt27.pdf) | $L=\lambda W$ | Stable long-run averages. Count the same items and system boundary for occupancy $L$, admitted rate $\lambda$ and mean time $W$. |

## Inside the GPU {#gpu}

Count requests at the memory boundary being studied. Cache hits can change the bytes that reach device memory. See [the CUDA coalescing guide](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html#coalesced-access-to-global-memory).

| Quantity | Formula | Conditions |
|---|---|---|
| Sectors touched | $s=\#\{\lfloor a_i/32\rfloor\}$ | One aligned 4-byte word per active lane, starting at byte address $a_i$. Count distinct indices for one warp instruction. |
| Useful fraction | $128/(32s)$ | All 32 lanes load distinct 4-byte words. Aligned contiguous access needs four sectors. Shifting by one word needs five. |
| Occupancy | $W_{\rm resident}/W_{\max}$ | Per SM. Whole blocks, shared memory, registers and architecture limits constrain residency. |
| Register limit in [Module 4](module_04_EN.html#occupancy) | $R_w=256\lceil32r/256\rceil$, $B_{\rm reg}=\lfloor65536/(wR_w)\rfloor$ | H100 example with $r>0$ registers per thread and $w$ whole warps per block. Upper bound on blocks before other limits. |
| Matrix product traffic | $2n^3/b+n^2$ elements | Square matrices, $b$ divides $n$, full reuse within each output tile, no reuse across tiles, write each result once. Set $b=1$ for no reuse. |
| Roofline | $I=F/Q$, $P\le\min(P_{\rm peak},I\beta)$ | $F$ FLOPs, $Q$ bytes moved, bandwidth $\beta$ in bytes/s. The lower roof bounds attainable throughput. |
| Elementwise $y=ax+b$ | $2/4=0.5$ FLOP/byte | Scalar coefficients already available. One bf16 read and write per element. A chain of $k$ operations moving all intermediates costs $4k$ bytes, ideally 4 after fusion. |
| Materialised attention | $4N^2+4Nd$ elements | One dense forward head. Count a write and a read each for scores and probabilities, plus the four input and output arrays. |
| Tiled attention | $2Nd(1+\lceil N/B_r\rceil)$ elements | [Module 5](module_05_EN.html#flash) counts one pass over keys and values for each group of $B_r$ query rows. Ignores auxiliary statistics. |
| Paired timings | $\operatorname{median}_i(A_i/B_i)$ | Positive times for matched work. Resample whole independent pairs for a paired bootstrap. |
| Model FLOPs utilisation | $\mathrm{MFU}=F_{\rm model}/(tGP_{\rm peak})$ | Step duration $t$, $G$ identical devices, matching precision. Count useful model work once, even with recomputation. |

## Communication and the whole step {#communication}

[Module 7](module_07_EN.html#alpha-beta) models a message of $n$ bytes per rank with start-up time $\alpha$ and effective one-way bandwidth $\beta$. Use seconds, bytes and bytes/s throughout. The simple tree takes $h=\lceil\log_2 p\rceil$ rounds each way for $p\ge2$ ranks.

| Quantity | Formula | Conditions |
|---|---|---|
| One message | $\alpha+n/\beta$ | Constant start-up and sustained rate. |
| Ring all-reduce | $2(p-1)(\alpha+n/(p\beta))$ | Equal chunks, concurrent sends and receives, local addition cost omitted. |
| Simple tree all-reduce | $2h(\alpha+n/\beta)$ | Whole buffer per round on the critical path, without pipelining. |
| Crossover | $n^*=(p-1-h)\alpha\beta/(h-(p-1)/p)$ | For $0<n<n^*$ the simple tree wins. At $p=2,3$ the latency terms tie and the ring wins for any positive size. |
| Hierarchical all-reduce | $\dfrac{2(g-1)n}{g\beta_{\rm in}}+\dfrac{2(s-1)n}{sg\beta_{\rm out}}$ | Bandwidth terms only. $s$ servers of $g$ ranks. Each rank exchanges its shard over a separate inter-server link. |
| Reduce-scatter or all-gather | $(p-1)n/(p\beta)$ | Ring bandwidth term for a full buffer of $n$ bytes. For the symmetric hierarchical model halve each term above. |

In [Module 8](module_08_EN.html#layouts), write $D,H,p$ for the data, tensor and pipeline parallel degrees. There are $G=DHp$ devices. $N$ now counts parameters and $T$ counts tokens per global step. Memory estimates below cover selected tensors per GPU. Check other allocations separately.

| Quantity | Formula | Conditions |
|---|---|---|
| Compute time | $6NT/(GP_{\rm peak}e)$ | Dense model estimate with assumed compute efficiency $e$. Omits the sequence-length-dependent attention term. |
| [ZeRO-1](https://arxiv.org/abs/1910.02054) states | $(4+12/D)N/(Hp)$ bytes | Two bytes each for weights and gradients, twelve sharded bytes for master weights and Adam moments. For fp32 gradients add $2N/(Hp)$ bytes. |
| ZeRO-2 states | $(2+14/D)N/(Hp)$ bytes | Also shard the bf16 gradients. The example reduces and partitions them on each micro-batch. |
| Activations per token per layer | $8d+(4d+4h_{kv}+6d_{\rm ff})/H$ bytes | Saved bf16 tensors for the specified RMSNorm, FlashAttention and SwiGLU block. No dropout or sequence parallelism. |
| Full activation checkpointing | $2d$ bytes per token per layer plus one working layer | Recompute each forward layer once. Compute multiplier $4/3$ if backward costs twice forward. |
| DP gradient payload | $2N/(Hp)$ bytes | Local bf16 buffer before partitioning. Here ZeRO-1 uses gradient reduce-scatter, update and weight all-gather. |
| TP collectives per stage | $4(L/p)m$ | For $H>1$, with $L$ evenly split layers and $m$ micro-batches per replica. Full recomputation changes 4 to 6. Each buffer is two bytes times micro-batch tokens times width. |
| [Pipeline bubble](https://arxiv.org/abs/2104.04473) | $(p-1)/m$ of busy time, $(p-1)/(m+p-1)$ of schedule time | Balanced stages, no interleaving of virtual stages. Busy time here includes exposed tensor-parallel communication. |
| Exposed DP time | $t_{\rm DP}-\min(u\,t_{\rm RS},w)$ | Target overlap fraction $u$, reduce-scatter time $t_{\rm RS}$, available backward window $w$. The example charges the whole all-gather. |
