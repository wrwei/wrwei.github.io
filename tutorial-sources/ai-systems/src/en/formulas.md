---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## Concurrency {#concurrency}

| Quantity | Formula | Conditions |
|---|---|---|
| Amdahl's law | $S(p)=\dfrac{1}{(1-f)+f/p}$ | $f$ is the fraction of the time that can be shared among $p$ workers; $S<1/(1-f)$. |
| Gustafson's law | $S_{\rm scaled}(p)=(1-f)+fp$ | The parallel part grows with $p$ while the serial part stays the same. |
| Karp–Flatt metric | $e=\dfrac{1/S-1/p}{1-1/p}$ | The serial fraction implied by a measured speed-up $S$ on $p$ workers. |
| Interleavings | $\binom{m+n}{m}$; $\dfrac{(km)!}{(m!)^k}$ | Two threads of $m$ and $n$ steps; $k$ threads of $m$ steps each. |
| CAS attempts, worst case | $1+2+\cdots+n=\tfrac{n(n+1)}{2}$ | $n$ threads that all load before the first CAS and, after each failure, load again before the next CAS succeeds. |
| Pipeline throughput | $1/\max_k t_k$ | Stage times $t_k$; the slowest stage is the bottleneck. |
| Pipeline latency, unloaded | $\sum_k t_k$ | Every stage free when the item arrives. |
| Little's law | $L=\lambda W$ | Steady state: average items in the system, arrival rate, average time each spends there. |

## Inside the GPU {#gpu}

| Quantity | Formula | Conditions |
|---|---|---|
| Sectors fetched by a warp | the number of distinct 32-byte sectors its 32 addresses touch | 4 for neighbouring 4-byte words; 32 for a stride of 8 words or more. |
| Access efficiency | bytes used / bytes fetched | 100% when coalesced; 12.5% with every lane in its own sector. |
| Occupancy | resident warps / maximum warps | Limited by registers, shared memory, threads and blocks per SM. |
| Threads allowed by registers | $\lfloor65{,}536/(\text{registers per thread}\times\text{block size})\rfloor\times\text{block size}$ | H100 SM, whole blocks only; at most 2,048. |
| Traffic of an $n\times n$ product | $2n^3$ numbers without reuse; $2n^3/b$ with $b\times b$ tiles | Plus $n^2$ to write $C$. |
| Arithmetic intensity | FLOPs / bytes moved | Below about 295 FLOP/byte an H100 kernel is limited by memory. |
| Elementwise $y=ax+b$, bf16 | 2 FLOPs per 4 bytes $=0.5$ FLOP/byte | A chain of $k$ unfused operations moves $4k$ bytes per element; fused, 4. |
| Standard attention, one head | $4N^2+4Nd$ numbers | Writes and reads the score and probability matrices. |
| FlashAttention, one head | $2Nd(1+N/B_r)$ numbers; about $4Nd$ if the re-reads hit the cache | $B_r$ query rows per block. |
| MFU | $\dfrac{\text{model FLOPs per step}/\text{step time}}{\text{devices}\times\text{peak FLOP/s}}$ | Model FLOPs often from the $6ND$ shortcut. |

## Communication and the whole step {#communication}

| Quantity | Formula | Conditions |
|---|---|---|
| One message | $\alpha+n/\beta$ | Latency $\alpha$, bandwidth $\beta$, $n$ bytes. |
| Ring all-reduce | $2(p-1)\,\alpha+\dfrac{2(p-1)}{p}\,\dfrac{n}{\beta}$ | $p$ ranks; $2(p-1)$ steps of $n/p$ bytes. |
| Tree all-reduce, simple | $2\log_2p\,\big(\alpha+n/\beta\big)$ | $p$ a power of two; whole message at each of $2\log_2p$ steps; pipelined trees do better. |
| Crossover | $n^*=\dfrac{\big(2(p-1)-2\log_2p\big)\,\alpha\beta}{2\log_2p-2(p-1)/p}$ | Below $n^*$ the tree is faster. |
| Hierarchical all-reduce | $\dfrac{2(g-1)}{g}\,\dfrac{n}{\beta_{\rm in}}+\dfrac{2(s-1)}{s}\,\dfrac{n/g}{\beta_{\rm out}}$ | $s$ servers of $g$ GPUs: reduce-scatter inside servers, all-reduce of $1/g$ of the data between them, all-gather inside; bandwidth terms only. |
| Reduce-scatter or all-gather | $\dfrac{p-1}{p}\,\dfrac{n}{\beta}$ for a ring; in stages, $\dfrac{g-1}{g}\,\dfrac{n}{\beta_{\rm in}}+\dfrac{s-1}{s}\,\dfrac{n/g}{\beta_{\rm out}}$ | Half the bandwidth terms of an all-reduce; bandwidth terms only. |
| Compute time of a step | $\dfrac{6NT}{G\,P_{\rm peak}\,e}$ | $T$ tokens, $G$ GPUs of peak $P_{\rm peak}$, achieved fraction $e$; the $6ND$ shortcut. |
| Model states per GPU | $\big(4+12/\text{DP}\big)\,\dfrac{N}{\text{TP}\cdot\text{PP}}$ bytes | bf16 weights and gradients; optimiser states sharded across the replicas (ZeRO-1). Gradients kept in fp32 add $2N/(\text{TP}\cdot\text{PP})$. |
| Model states per GPU, ZeRO-2 | $\big(2+14/\text{DP}\big)\,\dfrac{N}{\text{TP}\cdot\text{PP}}$ bytes | Gradients sharded as well; with accumulation, each micro-batch reduce-scatters its gradients. |
| Activations per token per layer | $8d+\dfrac{4d+4h_{kv}+6d_{\rm ff}}{\text{TP}}$ bytes | bf16, FlashAttention, RMSNorm and a SwiGLU MLP, no dropout, no sequence parallelism; $12d+4h_{kv}+6d_{\rm ff}$ at TP 1. In the one-forward-one-backward schedule the first pipeline stage holds one micro-batch's worth for all $L$ layers. |
| Activation checkpointing | $2d$ bytes per token per layer, plus one layer | One more forward pass: compute $\times\tfrac43$; with TP, six all-reduces per layer instead of four. |
| Data-parallel all-reduce | ring, or in stages across servers, of $2N/(\text{TP}\cdot\text{PP})$ bytes per GPU | With sharded optimiser states, a reduce-scatter and then an all-gather of the updated weights. Only the reduce-scatter can hide, and with accumulated gradients only during the last micro-batch's backward pass, about $\tfrac23$ of its compute. |
| Tensor-parallel all-reduces | $4\times(L/\text{PP})\times m$ per step, each of micro-batch tokens × width × 2 bytes | On the critical path in a basic implementation; $m$ micro-batches per replica. |
| Pipeline bubble | $(p-1)/m$ of the busy time; $(p-1)/(m+p-1)$ of the schedule | $p$ stages, $m$ micro-batches; the busy time includes tensor-parallel all-reduces. |
