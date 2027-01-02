---
title: Anatomy of a training step
part: 3
minutes: 100
needs: Modules 4 to 7; memory accounting and parallel layouts ([AI Module 8](../ai/module_08_EN.html), "Memory accounting" and "Tensor, pipeline and context parallelism")
lead: Put compute, memory, communication, overlap and idle time together, and predict the step time of a parallel layout.
goals:
  - Estimate a step's compute time from its FLOPs and an achievable rate
  - Estimate per-GPU memory with and without activation checkpointing
  - Estimate the communication each layout needs and how much overlaps with computation
  - Compare layouts by predicted step time and MFU, against AI Module 8's advice
---

## Compute {#compute}

A training step processes a global batch of $T$ tokens. Applying the $6ND$ shortcut to this batch, a dense model with $N$ parameters needs about $6NT$ FLOPs. This counts the main parameter matrix products. It omits the attention score and value mixing operations, whose work per token grows with sequence length. Assume the work divides evenly among $G$ GPUs. If each sustains a fraction $e$ of its peak $P_{\rm peak}$ during these products, the compute time is
$$
t_{\rm compute}=\frac{6NT}{G\,P_{\rm peak}\,e}.
$$
We hold $e$ fixed to isolate the cost of the layout. In practice, smaller matrices can change $e$. After adding recomputation, communication and idle time, estimate model FLOPs utilisation as $\mathrm{MFU}=6NT/(G\,P_{\rm peak}\,t_{\rm step})$. The numerator counts useful model work once, even if a layer runs again. This uses the simplified FLOP count in the [PaLM discussion of MFU](https://arxiv.org/pdf/2204.02311).

::: example A 13-billion-parameter step
A model of $13\times10^9$ parameters trains on 512 sequences of 4,096 tokens, $T\approx2.1\times10^6$, on 32 H100 SXM GPUs. It needs $6\times13\times10^9\times2{,}097{,}152\approx1.64\times10^{17}$ FLOPs per step. Use the [NVIDIA NeMo dense bf16 peak](https://docs.nvidia.com/nemo/automodel/nightly/performance/performance-summary) of 989 TFLOP/s per GPU. With an assumed $e=0.60$ the compute takes 8.61 s.
```check
T_ = 512*4096
C = 6*13*10**9*T_
rounds(C, "1.64e17")
rounds(C/(32*989*10**12*Rational(6, 10)), "8.61")
```
:::

## Memory {#memory}

A layout is written DP × TP × PP, as in [AI Module 8](../ai/module_08_EN.html#s10). Each data-parallel replica spans TP tensor-parallel ranks at each of PP pipeline stages. A replica processes its share of the global batch in **micro-batches**, here one sequence each, and adds up their gradients before one update (**gradient accumulation**). If a micro-batch contains $b$ tokens and a replica runs $m$ micro-batches, $T=b\,m\,\text{DP}$. For the first memory estimate, count model states and saved activations separately.

- **Model states.** Assume bf16 weights and gradients (4 bytes per parameter), plus an fp32 master weight and Adam's two fp32 moments (12 bytes). Approximate TP and PP as splitting the parameters evenly. Sharding those 12 bytes across replicas with [ZeRO stage 1](https://arxiv.org/pdf/1910.02054) leaves $(4+12/\text{DP})\,N/(\text{TP}\cdot\text{PP})$ bytes per GPU. Keeping accumulated gradients in fp32 instead adds $2N/(\text{TP}\cdot\text{PP})$ bytes per GPU.
- **Activations.** Use AI Module 8's estimate for a bf16 block with RMSNorm, a SwiGLU MLP, [FlashAttention](https://arxiv.org/pdf/2205.14135) and no dropout. Let $d$ be the model width, $h_{kv}$ the width of keys alone (also of values), and $d_{\rm ff}$ the MLP width. Four shared inputs of width $d$ cost $8d$ bytes per token, one for each norm, one shared by the query, key and value projections, and one for the MLP. The query and attention output add $4d$, keys and values $4h_{kv}$, and three MLP intermediates $6d_{\rm ff}$. This gives $12d+4h_{kv}+6d_{\rm ff}$ bytes per token per layer before sharding. TP splits the query, attention output, keys, values and MLP intermediates. With no [sequence parallelism](https://arxiv.org/pdf/2205.05198), the four shared inputs stay replicated, leaving $8d+(4d+4h_{kv}+6d_{\rm ff})/\text{TP}$. Actual saved tensors depend on kernel fusion and recomputation.

Pipeline parallelism splits $L$ layers into $p$ stages of $L/p$ layers. In a [non-interleaved one-forward-one-backward schedule](https://arxiv.org/pdf/2104.04473), each stage alternates forward and backward work after warm-up. The first stage holds activations for up to $\min(m,p)$ micro-batches at once. When $m\ge p$, its peak covers $p\times L/p=L$ layers' worth, as much as one micro-batch through the whole model. Later stages can hold less.

With **activation checkpointing** at every layer, save each layer's input ($2d$ bytes per token) and recompute the layer during the backward pass. Budget for the stored inputs plus one layer's working activations. We count one unit of work for a forward pass and two for a backward pass. One extra forward pass then adds a third to the compute.

We reserve 10% of an [80 GB H100 SXM](https://resources.nvidia.com/en-us-gpu-resources/h100-datasheet-24306?download=1) for buffers, fragmentation and other overheads. “Fits” below means the estimate is within 72 decimal GB per GPU. Check actual peak memory separately. For example, materialising unsharded fp32 logits for a vocabulary of 32,000 adds $4096\times32000\times4\approx0.52$ GB per sequence on the output stage, omitted here.

::: example Does pure data parallelism fit?
The 13B model has 40 layers with $d=h_{kv}=5{,}120$ and $d_{\rm ff}=13{,}824$. With DP 32 and the optimiser states sharded, each GPU holds $(4+12/32)\times13\times10^9$ bytes $\approx56.9$ GB of model states. A layer saves $12\times5{,}120+4\times5{,}120+6\times13{,}824=164{,}864$ bytes per token, so one 4,096-token sequence through 40 layers adds 27.0 GB. The total is 83.9 GB, well over the 72 GB budget. With checkpointing, the stored inputs take $2\times5{,}120\times4{,}096\times40$ bytes $\approx1.68$ GB and one layer 0.68 GB. The total falls to 59.2 GB, within budget. Keeping gradients in fp32 would raise it to 85.2 GB.
```check
states = (4 + Rational(12, 32))*13
rounds(states, "56.9")
per_token = 12*5120 + 4*5120 + 6*13824
same(per_token, 164864)
rounds(Rational(per_token*4096*40, 10**9), "27.0")
rounds(states + Rational(per_token*4096*40, 10**9), "83.9")
rounds(Rational(2*5120*4096*40, 10**9), "1.68")
rounds(Rational(per_token*4096, 10**9), "0.68")
rounds(states + Rational(2*5120*4096*40 + per_token*4096, 10**9), "59.2")
rounds(states + Rational(2*5120*4096*40 + per_token*4096, 10**9) + 26, "85.2")
rounds((4 + Rational(12, 8))*Rational(13, 4), "17.9")
rounds(Rational(4096*32000*4, 10**9), "0.52")
```
:::

## Communication and overlap {#communication}

Use the bandwidth terms from Module 7. For the moment ignore startup latency. Treat the local and network phases as sequential, and assume each GPU can use the listed bandwidth independently.

- **Data parallelism.** With local accumulation, ordinary DP all-reduces the gradients once per step. Here each GPU has $2N/(\text{TP}\cdot\text{PP})$ bytes of bf16 gradients. Use a local NVLink ring within a server or the hierarchical algorithm across servers. In our ZeRO-1 schedule, reduce-scatter the gradients, update each shard, then all-gather the updated weights. For equal gradient and weight sizes, these two transfers together cost the same bytes as an all-reduce. As the last micro-batch finishes backpropagating through each group of layers, its gradient bucket can start reducing. We assume **overlap** hides 80% of the reduce-scatter, capped by that last backward pass. This window is $\tfrac23$ of one micro-batch's compute without checkpointing and $\tfrac34$ with full checkpointing, counting the extra forward pass during backward. We charge the full all-gather after the update. Only the **exposed** time adds to the step.
- **Tensor parallelism.** With [Megatron-style TP](https://arxiv.org/pdf/2205.05198) and no sequence parallelism, each layer needs four residual-sized all-reduces per micro-batch, two forward and two backward. Each takes an input buffer of $2bd$ bytes per rank. Full layer recomputation repeats the two forward collectives. In our basic schedule the next operation waits for each result, so these calls lie on the **critical path**. We keep TP within a server on NVLink.
- **Pipeline parallelism.** With equally busy stages, fill and drain add a **bubble** of $(p-1)/m$ times the busy time (compute plus TP). This is a fraction $(p-1)/(m+p-1)$ of the resulting schedule. In DP 8 × PP 4 below, stages sit on different servers. Sending a 41.9 MB activation takes 0.84 ms against 135 ms of forward and backward computation per stage per micro-batch. For **one replica at one boundary**, 64 forward sends and 64 gradient returns take 0.11 s if serialised. There are three boundaries. Their transfers may overlap each other and computation, so the time for one link cannot bound the delay of the whole step. The model omits these sends.

::: example The tensor-parallel bill
In the 13B model, with width 5,120 and micro-batches of 4,096 tokens, one residual tensor is $4096\times5120\times2\approx41.9$ MB. A ring all-reduce over 8 GPUs on NVLink takes $2\times\tfrac78\times41.9\ \text{MB}/450\ \text{GB/s}\approx0.163$ ms. With DP 4 × TP 8, each replica runs $2{,}097{,}152/(4\times4096)=128$ micro-batches, so each GPU takes part in $4\times40\times128=20{,}480$ such all-reduces a step: 3.34 s, none of it hidden.
```check
act = 4096*5120*2
rounds(act/10**6, "41.9")
one = 2*Rational(7, 8)*act/(450*10**9)
rounds(one*1000, "0.163")
same(512*4096//(4*4096), 128)
rounds(4*40*128*one, "3.34")
rounds(act/(50*10**9)*1000, "0.84")
rounds(2*64*act/(50*10**9), "0.11")
rounds(6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))/64*1000, "135")
rounds(4*40*128*14*Rational(2, 10**6), "0.57")
same((2+1)*Rational(1, 4), Rational(3, 4))
```
:::

## Choosing a layout {#layouts}

::: widget name=training-layout
Keep the 13B model, global batch and 32 devices fixed. Compare data × tensor × pipeline parallelism. AC means full activation checkpointing. Start with the 72 GB budget. Reduce it to 40 GB and then 25 GB. Which layout wins each time? Try 16 GB. A faster inter-server link changes the timing but cannot reduce the memory estimate. Budgets above 80 GB explore hypothetical devices with the same rates. The plot uses the same idealised cost model as the Python lab below.
:::

::: compute A step-time model
Compare five layouts for the 13B model on 32 H100s in four servers of eight. The table reports seconds, MFU and estimated GB per GPU. Rank numbers increase fastest along TP, then DP, then PP, with consecutive groups of eight on each server. In DP 8 × TP 4, for example, a DP group has two ranks per server and spans four servers. In DP 8 × PP 4 a DP group fits within one server. Assume 128 channels per attention head and split whole heads evenly. The DP column is exposed communication after overlap. Totals use unrounded times.
```python
PEAK, ACHIEVED = 989e12, 0.6                 # H100 SXM dense bf16 peak and assumed compute efficiency
NVLINK, NETWORK, SERVER = 450e9, 50e9, 8     # bytes/s per GPU, each direction; GPUs per server
BUDGET = 72e9                                # 80 GB less 10% headroom


def allreduce(nbytes, ranks, per_server):
    """Bandwidth term of an all-reduce: a ring inside a server, in stages across servers (Module 7)."""
    if min(ranks, per_server) < 1 or ranks % min(ranks, per_server):
        raise ValueError("all servers must hold equal shares of the group")
    g = min(ranks, per_server)               # the group's ranks in each server
    s = ranks // g                           # servers the group spans
    return 2 * (g - 1) / g * nbytes / NVLINK + 2 * (s - 1) / s * (nbytes / g) / NETWORK


def micro_batches(m, dp, tp, pp):
    """Check the even splits and server placement assumed by this model."""
    if any(type(x) is not int or x < 1 for x in (dp, tp, pp, m["tokens"], m["micro"], m["layers"])):
        raise ValueError("expected positive integer counts")
    if m["tokens"] % (dp * m["micro"]) or m["layers"] % pp:
        raise ValueError("uneven micro-batch or layer split")
    if m["width"] % (128 * tp) or m["kv"] % (128 * tp) or m["ff"] % tp:
        raise ValueError("split whole query heads, KV heads and MLP units evenly")
    group = dp * tp
    if SERVER % tp or (group % SERVER and SERVER % group):
        raise ValueError("TP must be local and each stage must fit evenly into servers")
    return m["tokens"] // (dp * m["micro"])


def memory(m, dp, tp, pp, checkpoint):
    """Bytes per GPU: model states with ZeRO-1, plus the activations of the first pipeline stage."""
    mb = micro_batches(m, dp, tp, pp)
    saved = min(mb, pp) * (m["layers"] // pp)                          # peak on stage 1
    states = (4 + 12 / dp) * m["params"] / (tp * pp)
    d, kv, ff = m["width"], m["kv"], m["ff"]
    layer = m["micro"] * (8 * d + (4 * d + 4 * kv + 6 * ff) / tp)     # one micro-batch, one layer
    if checkpoint:
        return states + saved * m["micro"] * 2 * d + layer            # stored inputs, one working layer
    return states + saved * layer


def step(m, gpus, dp, tp, pp, checkpoint=False, overlap=0.8):
    mb = micro_batches(m, dp, tp, pp)
    if dp * tp * pp != gpus or not 0 <= overlap <= 1 or not 0 < ACHIEVED <= 1:
        raise ValueError("check GPU count, overlap and compute efficiency")
    useful = 6 * m["params"] * m["tokens"]                              # 6NT per step
    compute = useful / (gpus * PEAK * ACHIEVED)
    forward = compute / 3                                               # original forward only
    tensor = 4 * (m["layers"] // pp) * mb * allreduce(m["micro"] * m["width"] * 2, tp, SERVER)
    if checkpoint:
        compute *= 4 / 3                                                # one extra forward pass,
        tensor *= 6 / 4                                                 # with its two all-reduces
    bubble = (compute + tensor) * (pp - 1) / mb                         # fill and drain of the pipeline
    grads = allreduce(2 * m["params"] / (tp * pp), dp, SERVER // tp)
    window = (compute - forward) / mb                                   # backward including recomputation
    hidden = min(overlap * grads / 2, window)                            # reduce-scatter half only
    total = compute + bubble + tensor + grads - hidden
    mfu = useful / (total * gpus * PEAK)
    return compute, bubble, tensor, grads - hidden, total, mfu


m13 = dict(params=13e9, layers=40, width=5120, kv=5120, ff=13824, tokens=512 * 4096, micro=4096)
print(f"{'layout':22s}{'compute':>8s}{'bubble':>8s}{'TP':>6s}{'DP':>6s}{'step':>7s}{'MFU':>7s}  memory")
for dp, tp, pp, ck in ((32, 1, 1, False), (32, 1, 1, True), (4, 8, 1, False), (8, 4, 1, False), (8, 1, 4, False)):
    c, b, t, g, total, mfu = step(m13, 32, dp, tp, pp, ck)
    gb = memory(m13, dp, tp, pp, ck) / 1e9
    label = f"DP {dp}" + (f" x TP {tp}" if tp > 1 else "") + (f" x PP {pp}" if pp > 1 else "")
    label += ", checkpointing" if ck else ""
    verdict = "fits" if gb <= BUDGET / 1e9 else "does not fit"
    print(f"{label:22s}{c:8.2f}{b:8.2f}{t:6.2f}{g:6.2f}{total:7.2f}{100 * mfu:6.1f}%  {gb:4.1f} GB, {verdict}")
```
```output
layout                 compute  bubble    TP    DP   step    MFU  memory
DP 32                     8.61    0.00  0.00  0.12   8.73  59.2%  83.9 GB, does not fit
DP 32, checkpointing     11.49    0.00  0.00  0.12  11.61  44.5%  59.2 GB, fits
DP 4 x TP 8               8.61    0.00  3.34  0.06  12.01  43.0%  20.6 GB, fits
DP 8 x TP 4               8.61    0.00  1.43  0.07  10.11  51.1%  29.7 GB, fits
DP 8 x PP 4               8.61    0.40  0.00  0.02   9.03  57.2%  44.9 GB, fits
```
:::

Trace the DP 32 row. Each rank starts with 26 GB of gradients. The two local phases take $2\times\tfrac78\times26/450\approx0.101$ s in total. The network adds $2\times\tfrac34\times(26/8)/50=0.0975$ s. Half of this combined cost is the reduce-scatter. Its 80% overlap target, about 0.079 s, fits in the last backward pass (0.359 s), so the exposed cost is about 0.12 s.

Without recomputation each layout starts from 8.61 s. DP 32 would reach 59.2% MFU, but it exceeds the budget. Checkpointing cuts the estimate to 59.2 GB. The extra forward pass lowers MFU to 44.5%. TP 8 adds 3.34 s of exposed all-reduces, bringing MFU to 43%. TP 4 costs 1.43 s because each all-reduce is a little cheaper and DP 8 halves the number of micro-batches per replica.

With PP 4, each GPU holds a quarter of the model's layers. The optimiser states are now sharded over eight replicas. Model states fall from 56.9 to 17.9 GB, while the first stage still needs 27 GB of activations. The result is 44.9 GB per GPU at that stage. With 64 micro-batches the bubble costs 0.40 s. This gives the fastest predicted step of the four layouts within budget, 9.03 s at 57.2% MFU.

These numbers illustrate AI Module 8's advice. Try DP first when it fits and communication is cheap. If one layer must be split, try TP on local links. If the stack must be split and there are enough micro-batches, try PP. Also compare more extensive state sharding. The choice depends on batch size, link speeds and the kernels each layout can use.

::: example Tightening the memory budget
Leave the other controls at their defaults. At 40 GB the previous winner, PP 4, exceeds the budget. Of the two feasible layouts, TP 4 uses 29.7 GB and takes 10.11 s per step, beating TP 8 at 12.01 s. At 25 GB only TP 8 fits, using 20.6 GB. At 16 GB all five candidates exceed the budget. To reduce memory further, consider changing the sharding scheme or saving fewer activations.
```check
estimates = []
for dp_, tp_, pp_, ck_ in ((32,1,1,False), (32,1,1,True), (4,8,1,False), (8,4,1,False), (8,1,4,False)):
    states_ = (4 + Rational(12, dp_))*13/(tp_*pp_)
    layer_ = 4096 * (40960 + Rational(123904, tp_))
    saved_ = 40 * 4096 * 2 * 5120 + layer_ if ck_ else 40 * layer_
    estimates.append(states_ + saved_/10**9)
for size_, shown_ in zip(estimates, ["83.9", "59.2", "20.6", "29.7", "44.9"]):
    rounds(size_, shown_)
for budget_, count_ in ((72,4), (40,2), (25,1), (16,0)):
    same(len([v_ for v_ in estimates if v_ <= budget_]), count_)
```
:::

::: example Other ways to fit
Shard all model states within each server and replicate across servers, as in AI Module 8's case study. DP 32 then needs about 53 GB, with 26 GB of states and 27 GB of activations, before transient layer buffers. Assume each layer's weights are released after the forward pass, so each micro-batch needs two local weight all-gathers and one gradient reduce-scatter per layer. Over all layers that costs about 0.15 s on NVLink against 0.54 s of computation per micro-batch.

Accumulate local gradient shards and defer the inter-server all-reduce until the last micro-batch. [PyTorch FSDP2](https://docs.pytorch.org/docs/2.9/distributed.fsdp.fully_shard.html) supports this hybrid schedule. Each rank now all-reduces its eighth with three counterparts once per step, taking 0.0975 s. The next forward pass gathers the weights, so no extra all-gather follows the update. Optimistically hiding 80% of both kinds of traffic gives about 9.1 s.

Sharding gradients and optimiser states across all 32 replicas (ZeRO-2) needs about 59 GB with the schedule in Exercise 8.4. Another option is to checkpoint 20 of the 40 layers with ZeRO-1. The extra half forward pass now costs a sixth of the original compute. Count 20 layers of full activations, 20 stored inputs and one working layer. This predicts 10.2 s and 71.9 GB. Even one extra set of full fp32 logits at the estimated peak would push that over 72 GB. Check tensor lifetimes before relying on this margin.
```check
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rounds(Rational(16*13, 8), "26")
rounds(Rational(16*13, 8) + Rational(164864*4096*40, 10**9), "53.0")
fs = 3*Rational(7, 8)*26*10**9/(450*10**9)
rounds(fs, "0.15")
rounds(comp/16, "0.54")
inter = 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
same(inter, Rational(975, 10000))
rounds(comp + 16*Rational(2, 10)*fs + inter - min(Rational(8, 10)*inter, Rational(2, 3)*comp/16), "9.1")
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
partial = 4*13 + Rational(12*13, 32) + Rational(20*164864*4096 + 20*2*5120*4096 + 164864*4096, 10**9)
rounds(partial, "71.9")
holds(partial < 72)
holds(partial + Rational(4096*32000*4, 10**9) > 72)
ar32 = 2*Rational(7, 8)*26*10**9/(450*10**9) + 2*Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(ar32 - inter, "0.101")
rounds(Rational(8, 10)*ar32/2, "0.079")
holds(Rational(8, 10)*ar32/2 < Rational(2, 3)*comp/16)
rounds(ar32 - Rational(8, 10)*ar32/2, "0.12")
c76 = comp*Rational(7, 6)
rounds(c76 + ar32 - min(Rational(8, 10)*ar32/2, (c76 - comp/3)/16), "10.2")
```
:::

Several effects can change the ranking.

- The shortcut omits attention scores and value mixing.
- The timing code omits latency. At $\alpha=2$ μs from Exercise 7.1, the 20,480 TP 8 all-reduces of 14 rounds each would add 0.57 s.
- Pipeline sends, kernel launch gaps and slow ranks can delay a step.
- A pipeline runs at the pace of its slowest stage. For DP 8 × PP 4, a block has about $4d^2+3d\,d_{\rm ff}$ parameters, or 317 million. The last stage also runs an output head of $32000d$ parameters, or 164 million. Charging ten blocks plus the head against the assumed average of 13 billion divided by four suggests about 0.23 s more compute. This rough comparison is sensitive to the rounded parameter count and the placement of the embeddings.

These MFU estimates are conditional on the assumed compute rate and schedule. More efficient kernels or better overlap can beat them. Use the profiling methods of Module 6 to measure the candidates.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s8) derives the memory accounting used here, and its sections on [data parallelism](../ai/module_08_EN.html#s9) and [tensor and pipeline parallelism](../ai/module_08_EN.html#s10) derive the communication patterns costed here. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#flops) explains the $6ND$ shortcut. In Pretraining in Practice, [Module 6](../pretrain/module_06_EN.html#fsdp) counts what FSDP2 gathers and reduce-scatters under each of its settings, [Module 7](../pretrain/module_07_EN.html#parallel-layout) composes tensor, context, pipeline and data parallelism into Llama 3 405B's layout and counts what each dimension sends per step, and [Module 9](../pretrain/module_09_EN.html#memory-layout) plans the memory per GPU and the layout of a 124M and a 1B run.

## Exercises {#exercises}

:::: exercise Hidden and exposed {#ex-8-1} ★
Consider ordinary DP with replicated optimiser states and local accumulation, without checkpointing. A gradient all-reduce takes 1.2 s. Up to 80% of the **whole** all-reduce can overlap with the last backward pass. Compute takes 10 s, spread over 16 micro-batches per replica. How much does the all-reduce add, and what fraction of the step is exposed communication? What if the replica ran its batch as a single micro-batch?
::: solution
Only the last micro-batch's backward pass can hide it: $\tfrac23\times10/16\approx0.417$ s, less than the 0.96 s that 80% would be. The exposed part is $1.2-0.417=0.783$ s, so the step takes 10.78 s, of which the exposed communication is 7.3%. With a single micro-batch the window is the whole backward pass, 6.67 s, which can hide the full 80%: the exposed part is $0.2\times1.2=0.24$ s, 2.3% of the step.
```check
window = Rational(2, 3)*10/16
rounds(window, "0.417")
exposed = Rational(12, 10) - min(Rational(8, 10)*Rational(12, 10), window)
rounds(exposed, "0.783")
rounds(10 + exposed, "10.78")
rounds(exposed/(10 + exposed), "0.073")
rounds(Rational(2, 3)*10, "6.67")
holds(Rational(8, 10)*Rational(12, 10) < Rational(2, 3)*10)
same(Rational(12, 10) - Rational(8, 10)*Rational(12, 10), Rational(24, 100))
rounds(Rational(24, 100)/(10 + Rational(24, 100)), "0.023")
```
:::
::::

:::: exercise A small bubble {#ex-8-2} ★★
A balanced pipeline has 4 stages. How many micro-batches per replica keep the idle fraction of the schedule, $(p-1)/(m+p-1)$, below 5%?
::: solution
$3/(m+3)<0.05$ requires $m+3>60$, so $m>57$: at least 58 micro-batches. AI Module 8 finds 28 for a 10% target; halving the bubble roughly doubles the micro-batches needed.
```check
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(5, 100)), 58)
same(Rational(3, 57 + 3), Rational(5, 100))
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(10, 100)), 28)
```
:::
::::

:::: exercise Choosing a layout {#ex-8-3} ★★★
A 70-billion-parameter model has 80 layers of width 8,192, a key-value width of 1,024 and an MLP width of 28,672. Keep the 128-channel heads (64 query and 8 key-value heads). It trains on 1,024 sequences of 4,096 tokens per step on 64 H100s in 8 servers, with micro-batches of one sequence. Check which of DP 16 × TP 4, DP 8 × TP 8, DP 4 × TP 4 × PP 4 and DP 4 × TP 8 × PP 2 fit in 72 GB, with the optimiser states sharded (ZeRO-1) and without checkpointing. Cost the ones that fit with the step-time model, numbering the GPUs as it does, and choose.
::: solution
**Memory.** A layer saves $8\times8{,}192+(4\times8{,}192+4\times1{,}024+6\times28{,}672)/\text{TP}$ bytes per token: 117,760 with TP 4 and 91,648 with TP 8. A 4,096-token sequence through 80 layers then takes 38.6 GB and 30.0 GB.
- DP 16 × TP 4 holds $(4+\tfrac{12}{16})\times70/4\approx83.1$ GB of model states before any activation, so it does not fit.
- DP 8 × TP 8 holds $(4+\tfrac{12}{8})\times70/8\approx48.1$ GB of states, plus 30.0 GB of activations: 78.2 GB, which does not fit.
- DP 4 × TP 4 × PP 4 holds $(4+3)\times70/16\approx30.6$ GB of states, plus 38.6 GB of activations: 69.2 GB, which fits.
- DP 4 × TP 8 × PP 2 holds the same 30.6 GB of states, plus 30.0 GB of activations: 60.7 GB, which fits.

**Time.** The compute is 46.4 s, and each replica of DP 4 runs 256 micro-batches. A residual tensor is $4096\times8192\times2\approx67.1$ MB.
- With TP 4 each all-reduce takes $2\times\tfrac34\times67.1\ \text{MB}/450\ \text{GB/s}\approx0.224$ ms. Four pipeline stages hold 20 layers each, so a GPU takes part in $4\times20\times256$ of them: 4.58 s. The bubble is $3/256$ of the busy time, compute and all-reduces: 0.60 s. The DP group spans two servers with two ranks each. For 8.75 GB of gradients, the local phases move 8.75 GB per rank and the network phase 4.375 GB, taking 0.107 s in total. Only the reduce-scatter half can hide, and 80% of it, 0.043 s, fits in the 0.121 s window, leaving 0.06 s. The step takes 51.6 s, an MFU of 53.9%.
- With TP 8 each all-reduce takes 0.261 ms, and a GPU takes part in $4\times40\times256$ of them: 10.69 s. The bubble is 0.22 s. The DP group now has one rank on each of four servers. The gradient communication takes 0.26 s, and 80% of the reduce-scatter half, 0.105 s, fits in the window, leaving 0.16 s. The step takes 57.5 s, an MFU of 48.4%.

Choose DP 4 × TP 4 × PP 4. TP 4's all-reduces in total cost less than half of TP 8's, and with 256 micro-batches the bubble of four stages is small. It is within 1% of the 51.4 s that DP 16 × TP 4 would take if it fitted. The margin is thin, though: with the gradients kept in fp32, DP 4 × TP 4 × PP 4 would need 78.0 GB, and only DP 4 × TP 8 × PP 2 would fit, in 69.4 GB. This last comparison changes storage only. Recalculate communication too if reducing in fp32.
```check
act4 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 4)
act8 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 8)
same(act4, 117760)
same(act8, 91648)
same(8192//128, 64)
same(1024//128, 8)
rounds(act4*4096*80/10**9, "38.6")
rounds(act8*4096*80/10**9, "30.0")
rounds((4 + Rational(12, 16))*Rational(70, 4), "83.1")
rounds((4 + Rational(12, 8))*Rational(70, 8), "48.1")
rounds((4 + Rational(12, 8))*Rational(70, 8) + act8*4096*80/10**9, "78.2")
rounds((4 + 3)*Rational(70, 16), "30.6")
rounds((4 + 3)*Rational(70, 16) + act4*4096*80/10**9, "69.2")
rounds((4 + 3)*Rational(70, 16) + act8*4096*80/10**9, "60.7")
rounds((6 + 3)*Rational(70, 16) + act4*4096*80/10**9, "78.0")
rounds((6 + 3)*Rational(70, 16) + act8*4096*80/10**9, "69.4")
comp = 6*70*10**9*1024*4096/(64*989*10**12*Rational(6, 10))
rounds(comp, "46.4")
same(1024*4096//(4*4096), 256)
res = 4096*8192*2
t4 = 2*Rational(3, 4)*res/(450*10**9)
t8 = 2*Rational(7, 8)*res/(450*10**9)
rounds(res/10**6, "67.1")
rounds(t4*1000, "0.224")
rounds(t8*1000, "0.261")
rounds(4*20*256*t4, "4.58")
rounds(4*40*256*t8, "10.69")
holds(4*20*256*t4 < 4*40*256*t8/2)
grads = Rational(2*70*10**9, 16)
same(grads/10**9, Rational(875, 100))
same(grads/(2*10**9), Rational(4375, 1000))
window = Rational(2, 3)*comp/256
rounds(window, "0.121")
ar4 = 2*Rational(1, 2)*grads/(450*10**9) + 2*Rational(1, 2)*(grads/2)/(50*10**9)
ar8 = 2*Rational(3, 4)*grads/(50*10**9)
rounds(ar4, "0.107")
rounds(Rational(8, 10)*ar4/2, "0.043")
rounds(ar8, "0.26")
rounds(Rational(8, 10)*ar8/2, "0.105")
holds(Rational(8, 10)*ar8/2 < window)
holds(Rational(8, 10)*ar4/2 < window)
bub4 = (comp + 4*20*256*t4)*Rational(3, 256)
bub8 = (comp + 4*40*256*t8)/256
rounds(bub4, "0.60")
rounds(bub8, "0.22")
exp4 = ar4 - min(Rational(8, 10)*ar4/2, window)
exp8 = ar8 - min(Rational(8, 10)*ar8/2, window)
rounds(exp4, "0.06")
rounds(exp8, "0.16")
step4 = comp + bub4 + 4*20*256*t4 + exp4
step8 = comp + bub8 + 4*40*256*t8 + exp8
rounds(step4, "51.6")
rounds(step8, "57.5")
rounds(comp*Rational(6, 10)/step4, "0.539")
rounds(comp*Rational(6, 10)/step8, "0.484")
ar16 = 2*Rational(1, 2)*Rational(2*70*10**9, 4)/(450*10**9) + 2*Rational(7, 8)*(Rational(2*70*10**9, 4)/2)/(50*10**9)
step16 = comp + 4*80*64*t4 + ar16 - min(Rational(8, 10)*ar16/2, Rational(2, 3)*comp/64)
rounds(step16, "51.4")
holds(step4/step16 < Rational(101, 100))
```
:::
::::

:::: exercise Sharding the gradients {#ex-8-4} ★★★
With ZeRO-2, DP 32 of the 13B model shards the gradients too. The model states take $(2+14/32)\times13\approx31.7$ GB. With activations, the estimate is about 59 GB. To avoid storing a full gradient accumulator, reduce-scatter each micro-batch's 26 GB of bf16 gradients in buckets during backward and accumulate only the local shards. All-gather updated weights once after all 16 micro-batches. The reduce-scatter uses the first local and inter-server reduction phases of Module 7's hierarchical all-reduce, costing half its bandwidth time. Assume overlap hides 80% of each reduce-scatter within its backward pass and none of the all-gather. Estimate the step time and MFU, and compare them with DP 8 × PP 4's 9.03 s and 57.2%.
::: solution
One reduce-scatter takes $\tfrac78\times26\ \text{GB}/450\ \text{GB/s}+\tfrac34\times3.25\ \text{GB}/50\ \text{GB/s}\approx(50.56+48.75)\ \text{ms}\approx99.3\ \text{ms}$. Its micro-batch's backward pass, $\tfrac23\times8.61/16\approx0.359$ s, is long enough to hide 80% of it, leaving 19.9 ms, or 0.32 s for all 16. The all-gather moves the same bytes, 99.3 ms. The step takes $8.61+0.32+0.10\approx9.03$ s, an MFU of 57.2%: within 0.1% of DP 8 × PP 4, closer than the model can resolve.

The model leaves out DP 8 × PP 4's pipeline sends (0.11 s of serial traffic per replica per boundary) and its uneven last stage (about 0.23 s). Actual overlap is also uncertain. With none of its reduce-scatter time hidden, ZeRO-2 would take 10.3 s. Benchmark both candidates.
```check
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rounds(2*13 + Rational(14*13, 32), "31.7")
rs = Rational(7, 8)*26*10**9/(450*10**9) + Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(Rational(7, 8)*26*10**9/(450*10**9)*1000, "50.56")
rounds(Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)*1000, "48.75")
rounds(rs*1000, "99.3")
rounds(Rational(2, 3)*comp/16, "0.359")
holds(Rational(8, 10)*rs < Rational(2, 3)*comp/16)
rounds(Rational(2, 10)*rs*1000, "19.9")
rounds(16*Rational(2, 10)*rs, "0.32")
step = comp + 16*Rational(2, 10)*rs + rs
rounds(step, "9.03")
rounds(comp*Rational(6, 10)/step, "0.572")
rounds(comp + 17*rs, "10.3")
ar_pp = 2*Rational(7, 8)*Rational(2*13*10**9, 4)/(450*10**9)
pp4 = comp + comp*Rational(3, 64) + ar_pp - min(Rational(8, 10)*ar_pp/2, Rational(2, 3)*comp/64)
rounds(pp4, "9.03")
rounds(comp*Rational(6, 10)/pp4, "0.572")
holds(abs(step - pp4)/pp4 < Rational(1, 1000))
layer_ = 4*5120**2 + 3*5120*13824
head_ = 32000*5120
rounds(head_/10**6, "164")
rounds(layer_/10**6, "317")
rounds(Rational(head_, layer_), "0.5")
rounds(comp*(4*(10*layer_ + head_)/Rational(13*10**9) - 1), "0.23")
rounds(2*64*Rational(4096*5120*2, 50*10**9), "0.11")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does this model charge the full time for each tensor-parallel all-reduce?
- [x] It sits on the critical path: the next operation needs each result, so in a basic implementation it cannot overlap with computation
- [ ] It always uses the network between servers
- [ ] It happens only once per step
> This schedule waits for each TP result. DP can start reducing ready buckets during the final backward pass. The actual cost of either also depends on the links and the number of calls.

? With $m\ge p$, fixed TP and micro-batch size, and no checkpointing, why does adding pipeline stages leave the first stage's peak activation estimate unchanged?
- [ ] Every stage holds the whole model's weights
- [x] In the one-forward-one-backward schedule it holds $p$ micro-batches in flight, each through $L/p$ layers
- [ ] The bubble stores extra activations
> $p\times L/p=L$ layers' worth: as much as one micro-batch through the whole model.

? With the stage count fixed above one, what reduces the fraction of time lost to the pipeline bubble?
- [ ] Fewer micro-batches per replica per step
- [x] More micro-batches per replica per step
- [ ] A faster network
> The idle fraction is $(p-1)/(m+p-1)$. Increasing $m$ shrinks that fraction even when the idle seconds stay the same.

? Two layouts of the same model on the same GPUs have the same compute time. What decides between them?
- [ ] Their FLOPs per step
- [x] Whether each fits in memory, then the communication and idle time each adds, and how much of it overlap hides
- [ ] The number of servers
> Discard layouts that exceed the budget. Compare the remaining layouts by how much time they add to the same baseline.
```
