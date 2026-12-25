---
title: Anatomy of a training step
part: 3
minutes: 100
needs: Modules 4 to 7; memory accounting and parallel layouts (AI Module 8, "Memory accounting" and "Tensor, pipeline and context parallelism")
lead: Put compute, memory, communication, overlap and idle time together, and predict the step time of a parallel layout.
goals:
  - Estimate a step's compute time from its FLOPs and an achievable rate
  - Check that a layout fits in memory, with and without activation checkpointing
  - Add the communication each kind of parallelism needs, and the part that overlap hides
  - Compare layouts by predicted step time and MFU, against AI Module 8's advice
---

## Compute {#compute}

A training step processes a global batch of $T$ tokens. With the $6ND$ shortcut, a model of $N$ parameters needs about $6NT$ FLOPs per step; the shortcut leaves out attention's own cost, which grows with the sequence length, as AI Module 6 notes. Spread over $G$ GPUs with peak $P_{\rm peak}$, at a fraction $e$ of the peak that the model's large matrix products reach in practice, the compute takes
$$
t_{\rm compute}=\frac{6NT}{G\,P_{\rm peak}\,e}.
$$
This is the time the step would take if nothing else happened. Every parallel layout divides the same work among the same GPUs; what distinguishes layouts is what they add to it, and whether they fit in memory at all. The rest of this lesson checks the memory and costs the additions with the methods of Modules 6 and 7, and the result is a step-time model like the ones used to plan real runs.

::: example A 13-billion-parameter step
A model of $13\times10^9$ parameters trains on 512 sequences of 4,096 tokens, $T\approx2.1\times10^6$, on 32 H100s. It needs $6\times13\times10^9\times2{,}097{,}152\approx1.64\times10^{17}$ FLOPs per step. At 60% of 989 TFLOP/s on each GPU, the compute takes 8.61 s.
```check
T_ = 512*4096
C = 6*13*10**9*T_
rounds(C, "1.64e17")
rounds(C/(32*989*10**12*Rational(6, 10)), "8.61")
```
:::

## Memory {#memory}

A layout is written DP × TP × PP: data-parallel replicas, each split across tensor-parallel and pipeline-parallel GPUs, as in [AI Module 8](../ai/module_08_EN.html#s10). Each replica splits its share of the global batch into **micro-batches**, here one sequence each. It runs them through the forward and backward passes one after another, and sums their gradients before the single update, so the global batch is micro-batch × micro-batches per replica × DP. AI Module 8 counts what each GPU must hold in two parts.

- **Model states.** The bf16 weights and gradients, fp32 master weights and Adam's two moments take 16 bytes per parameter, and TP and PP divide them among their GPUs. Sharding the 12 bytes of optimiser states across the replicas as well (ZeRO-1) leaves $(4+12/\text{DP})\,N/(\text{TP}\cdot\text{PP})$ bytes per GPU.
- **Activations.** The backward pass needs tensors saved by the forward pass. In bf16, with FlashAttention, a layer saves $12d+4h_{kv}+6d_{\rm ff}$ bytes per token, for width $d$, key-value width $h_{kv}$ and MLP width $d_{\rm ff}$. Tensor parallelism splits the attention and MLP tensors among its GPUs, but not the $8d$ bytes of layer inputs that every GPU of the group needs. That leaves $8d+(4d+4h_{kv}+6d_{\rm ff})/\text{TP}$ without sequence parallelism. Pipeline parallelism does not reduce them. In the usual one-forward-one-backward schedule, the first stage holds $p$ micro-batches in flight, each through $L/p$ layers: as much as one micro-batch through all $L$.

**Activation checkpointing** stores only each layer's input, $2d$ bytes per token, and recomputes the layer during the backward pass. Memory falls to the stored inputs plus one layer's activations at a time, and compute rises by one forward pass, a third. AI Module 8 also leaves 5–10% for communication buffers and fragmentation, so the model below allows 72 GB of an H100's 80. It leaves out the logits, which for a vocabulary of 32,000 add about 0.5 GB per sequence.

::: example Does pure data parallelism fit?
The 13B model has 40 layers with $d=h_{kv}=5{,}120$ and $d_{\rm ff}=13{,}824$. With DP 32 and the optimiser states sharded, each GPU holds $(4+12/32)\times13\times10^9$ bytes $\approx56.9$ GB of model states. A layer saves $12\times5{,}120+4\times5{,}120+6\times13{,}824=164{,}864$ bytes per token, so one 4,096-token sequence through 40 layers adds 27.0 GB. The total is 83.9 GB: more than the 72 GB budget, and more than the GPU. With checkpointing, the stored inputs take $2\times5{,}120\times4{,}096\times40$ bytes $\approx1.68$ GB and one layer 0.68 GB. The total falls to 59.2 GB, which fits.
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
```
:::

## Communication and overlap {#communication}

Each kind of parallelism adds its own cost.

- **Data parallelism** all-reduces the gradients once per step. Each GPU holds $2N/(\text{TP}\cdot\text{PP})$ bytes of bf16 gradients. Inside a server the all-reduce runs as a ring on NVLink. When the replicas span servers it runs in stages, as in Module 7, so that every network card carries a share. Frameworks split the gradients into buckets and all-reduce each bucket as soon as the backward pass has produced it, so this time can **overlap** with computation; only the rest is exposed. When a step accumulates gradients over several micro-batches, though, the buckets are ready only during the last micro-batch's backward pass, about $\tfrac23$ of that micro-batch's compute. Overlap can hide no more than that. The model below hides 80% of the all-reduce, or as much as fits in that window if less.
- **Tensor parallelism** all-reduces activations inside every layer. By AI Module 8's accounting there are four residual-sized all-reduces per layer per micro-batch, two in the forward pass and two in the backward, each of micro-batch tokens × width × 2 bytes. In a basic implementation the next operation waits for each result, so this time sits on the **critical path** and is not hidden; AI Module 8 mentions variants that overlap part of it. That is why TP stays inside a server, on NVLink.
- **Pipeline parallelism** costs a **bubble**: with $p$ stages and $m$ micro-batches per replica, filling and draining the pipeline adds $(p-1)/m$ of the busy time. The activations passed between stages are sends from one stage to the next, small beside each stage's computation and overlapped with it, so the model below leaves them out.

::: example The tensor-parallel bill
In the 13B model, with width 5,120 and micro-batches of 4,096 tokens, one residual tensor is $4096\times5120\times2\approx41.9$ MB. A ring all-reduce over 8 GPUs on NVLink takes $2\times\tfrac78\times41.9\ \text{MB}/450\ \text{GB/s}\approx0.163$ ms. With DP 4 × TP 8, each replica runs $2{,}097{,}152/(4\times4096)=128$ micro-batches, so a step has $4\times40\times128=20{,}480$ such all-reduces: 3.34 s, none of it hidden.
```check
act = 4096*5120*2
rounds(act/10**6, "41.9")
one = 2*Rational(7, 8)*act/(450*10**9)
rounds(one*1000, "0.163")
same(512*4096//(4*4096), 128)
rounds(4*40*128*one, "3.34")
```
:::

## Choosing a layout {#layouts}

::: compute A step-time model
Cost one step of the 13B model on 32 H100s (4 servers of 8) in five layouts, and check each against the 72 GB budget. The step adds four terms: compute at 60% of peak, the pipeline bubble, the tensor-parallel all-reduces on NVLink, and the exposed part of the data-parallel all-reduce. GPUs are numbered by tensor-parallel rank first, then data-parallel, then pipeline stage, so a tensor-parallel group never leaves a server.
```python
PEAK, ACHIEVED = 989e12, 0.6                 # H100 dense bf16 peak; fraction the model's kernels reach
NVLINK, NETWORK, SERVER = 450e9, 50e9, 8     # bytes/s per GPU, each direction; GPUs per server
BUDGET = 72e9                                # 80 GB less 10% headroom


def allreduce(nbytes, ranks, per_server):
    """Bandwidth term of an all-reduce: a ring inside a server, in stages across servers (Module 7)."""
    g = min(ranks, per_server)               # the group's ranks in each server
    s = ranks // g                           # servers the group spans
    return 2 * (g - 1) / g * nbytes / NVLINK + 2 * (s - 1) / s * (nbytes / g) / NETWORK


def memory(m, dp, tp, pp, checkpoint):
    """Bytes per GPU: model states with ZeRO-1, plus the activations of the first pipeline stage."""
    states = (4 + 12 / dp) * m["params"] / (tp * pp)
    d, kv, ff = m["width"], m["kv"], m["ff"]
    layer = m["micro"] * (8 * d + (4 * d + 4 * kv + 6 * ff) / tp)     # one micro-batch, one layer
    if checkpoint:
        return states + m["layers"] * m["micro"] * 2 * d + layer      # stored inputs, one layer at a time
    return states + m["layers"] * layer                               # p micro-batches of L/p layers


def step(m, gpus, dp, tp, pp, checkpoint=False, overlap=0.8):
    assert dp * tp * pp == gpus and tp <= SERVER
    compute = 6 * m["params"] * m["tokens"] / (gpus * PEAK * ACHIEVED)  # the 6ND shortcut
    if checkpoint:
        compute *= 4 / 3                                                # one extra forward pass
    mb = m["tokens"] // (dp * m["micro"])                               # micro-batches per replica
    bubble = compute * (pp - 1) / mb                                    # fill and drain of the pipeline
    tensor = 4 * (m["layers"] // pp) * mb * allreduce(m["micro"] * m["width"] * 2, tp, SERVER)
    grads = allreduce(2 * m["params"] / (tp * pp), dp, max(1, SERVER // tp))
    hidden = min(overlap * grads, 2 / 3 * compute / mb)                 # only during the last backward pass
    total = compute + bubble + tensor + grads - hidden
    mfu = 6 * m["params"] * m["tokens"] / total / (gpus * PEAK)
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
DP 32                     8.61    0.00  0.00  0.04   8.65  59.7%  83.9 GB, does not fit
DP 32, checkpointing     11.49    0.00  0.00  0.04  11.53  44.8%  59.2 GB, fits
DP 4 x TP 8               8.61    0.00  3.34  0.05  12.01  43.0%  20.6 GB, fits
DP 8 x TP 4               8.61    0.00  1.43  0.02  10.07  51.3%  29.7 GB, fits
DP 8 x PP 4               8.61    0.40  0.00  0.01   9.02  57.3%  44.9 GB, fits
```
:::

Every layout has the same 8.61 s of compute, unless it recomputes; they differ in what they add, and in what they hold. Pure data parallelism adds only 0.04 s of exposed all-reduce and would reach an MFU of 59.7%, close to the 60% its kernels allow, but it does not fit. Checkpointing makes it fit and adds a third to the compute; MFU counts only the model's $6NT$ FLOPs, so it falls to 44.8%. TP 8 adds 3.34 s that nothing hides, and the MFU falls to 43%. TP 4 costs 1.43 s: each all-reduce is a little cheaper, and with DP 8 each replica runs half as many micro-batches. Four pipeline stages divide the model states by four, though not the 27 GB of activations, and fit in 45 GB. With 64 micro-batches they lose 0.40 s to the bubble and give the fastest step of the five, 9.02 s at an MFU of 57.3%.

These numbers bear out AI Module 8's advice. Data parallelism is the cheapest layout when it fits. When it does not, the question is which addition costs least: here a pipeline with many micro-batches costs less than recomputation or tensor-parallel all-reduces. Add TP when a layer's memory or computation must be split, and keep it inside a server. Add PP when the stack must be split and there are enough micro-batches to keep the bubble small.

The model is deliberately simple, and it leaves out several costs:

- attention's FLOPs;
- the latency terms of Module 7: at $\alpha=5$ μs, TP 8's 20,480 all-reduces of 14 steps each would add 1.4 s;
- the pipeline's sends, kernel launch gaps and stragglers;
- other ways to fit. Sharding the gradients as well (ZeRO-2) would also make DP 32 fit, in about 59 GB, at the price of a reduce-scatter in each of its 16 micro-batches; Exercise 8.4 costs it.

Its MFUs are therefore ceilings: Module 6 notes that well-tuned runs report 35 to 50%. Module 6's profile is how a real run checks where its time goes.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s8) derives the memory accounting used here, and its sections on [data parallelism](../ai/module_08_EN.html#s9) and [tensor and pipeline parallelism](../ai/module_08_EN.html#s10) derive the communication patterns costed here. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#flops) explains the $6ND$ shortcut.

## Exercises {#exercises}

:::: exercise Hidden and exposed {#ex-8-1} ★
A gradient all-reduce takes 1.2 s, and overlap could hide 80% of it. The step's compute takes 10 s, spread over 16 micro-batches per replica. How much does the all-reduce add, and what fraction of the step is it? What if the replica ran its batch as a single micro-batch?
::: solution
Only the last micro-batch's backward pass can hide it: $\tfrac23\times10/16\approx0.417$ s, less than the 0.96 s that 80% would be. The exposed part is $1.2-0.417=0.783$ s, so the step takes 10.78 s, of which communication is 7.3%. With a single micro-batch the window is the whole backward pass, the exposed part is $0.2\times1.2=0.24$ s, and communication is 2.3% of the step.
```check
window = Rational(2, 3)*10/16
rounds(window, "0.417")
exposed = Rational(12, 10) - min(Rational(8, 10)*Rational(12, 10), window)
rounds(exposed, "0.783")
rounds(exposed/(10 + exposed), "0.073")
rounds(Rational(24, 100)/(10 + Rational(24, 100)), "0.023")
```
:::
::::

:::: exercise A small bubble {#ex-8-2} ★★
A pipeline has 4 stages. How many micro-batches keep the idle fraction of the schedule, $(p-1)/(m+p-1)$, below 5%?
::: solution
$3/(m+3)<0.05$ requires $m+3>60$, so $m>57$: at least 58 micro-batches. AI Module 8 finds 28 for a 10% target; halving the bubble roughly doubles the micro-batches needed.
```check
same(min(m_ for m_ in range(1, 200) if Rational(3, m_ + 3) < Rational(5, 100)), 58)
```
:::
::::

:::: exercise Choosing a layout {#ex-8-3} ★★★
A 70-billion-parameter model has 80 layers of width 8,192, a key-value width of 1,024 and an MLP width of 28,672. It trains on 1,024 sequences of 4,096 tokens per step on 64 H100s in 8 servers, with micro-batches of one sequence. Check which of DP 16 × TP 4, DP 8 × TP 8, DP 4 × TP 4 × PP 4 and DP 4 × TP 8 × PP 2 fit in 72 GB, without checkpointing. Cost the ones that fit with the step-time model, and choose.
::: solution
**Memory.** A layer saves $8\times8{,}192+(4\times8{,}192+4\times1{,}024+6\times28{,}672)/\text{TP}$ bytes per token: 117,760 with TP 4 and 91,648 with TP 8. A 4,096-token sequence through 80 layers then takes 38.6 GB and 30.0 GB.
- DP 16 × TP 4 holds $(4+\tfrac{12}{16})\times70/4\approx83.1$ GB of model states before any activation, so it does not fit.
- DP 8 × TP 8 holds $(4+\tfrac{12}{8})\times70/8\approx48.1$ GB of states, plus 30.0 GB of activations: 78.2 GB, which does not fit.
- DP 4 × TP 4 × PP 4 holds $(4+3)\times70/16\approx30.6$ GB of states, plus 38.6 GB of activations: 69.2 GB, which fits.
- DP 4 × TP 8 × PP 2 holds the same 30.6 GB of states, plus 30.0 GB of activations: 60.7 GB, which fits.

**Time.** The compute is 46.4 s, and each replica of DP 4 runs 256 micro-batches. A residual tensor is $4096\times8192\times2=67.1$ MB.
- With TP 4 each all-reduce takes $2\times\tfrac34\times67.1\ \text{MB}/450\ \text{GB/s}=0.224$ ms. Four pipeline stages hold 20 layers each, so a GPU runs $4\times20\times256$ of them: 4.58 s. The bubble is $3/256$ of the compute, 0.54 s. The 8.75 GB of gradients take 0.107 s in stages across 2 servers; 80% of that, 0.086 s, fits in the 0.121 s window, leaving 0.02 s. The step takes 51.5 s, an MFU of 54.0%.
- With TP 8 each all-reduce takes 0.261 ms, and a GPU runs $4\times40\times256$ of them: 10.69 s. The bubble is 0.18 s. The gradients cross the network in 0.26 s, of which the window hides 0.121 s, leaving 0.14 s. The step takes 57.4 s, an MFU of 48.5%.

Choose DP 4 × TP 4 × PP 4. TP 4's all-reduces cost less than half of TP 8's, and with 256 micro-batches the bubble of four stages is small. It is within 1% of the 51.2 s that DP 16 × TP 4 would take if it fitted.
```check
act4 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 4)
act8 = 8*8192 + Rational(4*8192 + 4*1024 + 6*28672, 8)
same(act4, 117760)
same(act8, 91648)
rounds(act4*4096*80/10**9, "38.6")
rounds(act8*4096*80/10**9, "30.0")
rounds((4 + Rational(12, 16))*Rational(70, 4), "83.1")
rounds((4 + Rational(12, 8))*Rational(70, 8), "48.1")
rounds((4 + Rational(12, 8))*Rational(70, 8) + act8*4096*80/10**9, "78.2")
rounds((4 + 3)*Rational(70, 16), "30.6")
rounds((4 + 3)*Rational(70, 16) + act4*4096*80/10**9, "69.2")
rounds((4 + 3)*Rational(70, 16) + act8*4096*80/10**9, "60.7")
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
grads = Rational(2*70*10**9, 16)
window = Rational(2, 3)*comp/256
rounds(window, "0.121")
ar4 = 2*Rational(1, 2)*grads/(450*10**9) + 2*Rational(1, 2)*(grads/2)/(50*10**9)
ar8 = 2*Rational(3, 4)*grads/(50*10**9)
rounds(ar4, "0.107")
rounds(Rational(8, 10)*ar4, "0.086")
rounds(ar8, "0.26")
step4 = comp + comp*Rational(3, 256) + 4*20*256*t4 + ar4 - min(Rational(8, 10)*ar4, window)
step8 = comp + comp/256 + 4*40*256*t8 + ar8 - min(Rational(8, 10)*ar8, window)
rounds(comp*Rational(3, 256), "0.54")
rounds(comp/256, "0.18")
rounds(ar8 - window, "0.14")
rounds(step4, "51.5")
rounds(step8, "57.4")
rounds(comp*Rational(6, 10)/step4, "0.540")
rounds(comp*Rational(6, 10)/step8, "0.485")
ar16 = 2*Rational(1, 2)*Rational(2*70*10**9, 4)/(450*10**9) + 2*Rational(7, 8)*(Rational(2*70*10**9, 4)/2)/(50*10**9)
step16 = comp + 4*80*64*t4 + ar16 - min(Rational(8, 10)*ar16, Rational(2, 3)*comp/64)
rounds(step16, "51.2")
holds(step4/step16 < Rational(101, 100))
```
:::
::::

:::: exercise Sharding the gradients {#ex-8-4} ★★★
With ZeRO-2, DP 32 of the 13B model shards the gradients too, and fits in about 59 GB. But each of its 16 micro-batches must now reduce-scatter its 26 GB of bf16 gradients during its own backward pass, and the updated weights are all-gathered once after the update. A reduce-scatter in stages moves half the bytes of Module 7's hierarchical all-reduce. Assume overlap hides 80% of each reduce-scatter and none of the all-gather. Estimate the step time and MFU, and compare them with DP 8 × PP 4's 9.02 s and 57.3%.
::: solution
One reduce-scatter takes $\tfrac78\times26\ \text{GB}/450\ \text{GB/s}+\tfrac34\times3.25\ \text{GB}/50\ \text{GB/s}=50.6+48.8\approx99.3$ ms. Its micro-batch's backward pass, $\tfrac23\times8.61/16\approx0.359$ s, is long enough to hide 80% of it, leaving 19.9 ms, or 0.32 s for all 16. The all-gather moves the same bytes, 99.3 ms. The step takes $8.61+0.32+0.10\approx9.03$ s, an MFU of 57.2%, within 0.1% of DP 8 × PP 4. The model cannot choose between them: the answer turns on how well the reduce-scatters really overlap, and with none hidden, ZeRO-2's step would take 10.3 s. As AI Module 8 advises, measure the candidates.
```check
rounds(2*13 + Rational(14*13, 32) + Rational(164864*4096*40, 10**9), "59")
comp = 6*13*10**9*512*4096/(32*989*10**12*Rational(6, 10))
rs = Rational(7, 8)*26*10**9/(450*10**9) + Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)
rounds(Rational(7, 8)*26*10**9/(450*10**9)*1000, "50.6")
rounds(Rational(3, 4)*Rational(26*10**9, 8)/(50*10**9)*1000, "48.8")
rounds(rs*1000, "99.3")
rounds(Rational(2, 3)*comp/16, "0.359")
holds(Rational(8, 10)*rs < Rational(2, 3)*comp/16)
rounds(Rational(2, 10)*rs*1000, "19.9")
rounds(16*Rational(2, 10)*rs, "0.32")
step = comp + 16*Rational(2, 10)*rs + rs
rounds(step, "9.03")
rounds(comp*Rational(6, 10)/step, "0.572")
rounds(comp + 17*rs, "10.3")
pp4 = comp + comp*Rational(3, 64) + Rational(2, 10)*2*Rational(7, 8)*Rational(2*13*10**9, 4)/(450*10**9)
rounds(pp4, "9.02")
holds(abs(step - pp4)/pp4 < Rational(1, 1000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why is tensor-parallel communication more costly than data-parallel communication of the same size?
- [x] It sits on the critical path: the next operation needs each result, so in a basic implementation it cannot overlap with computation
- [ ] It always uses the network between servers
- [ ] It happens only once per step
> Data-parallel all-reduces overlap with the backward pass; tensor-parallel ones occur in every layer of every micro-batch.

? Why does pipeline parallelism not reduce the activation memory of the first stage?
- [ ] Every stage holds the whole model's weights
- [x] In the one-forward-one-backward schedule it holds $p$ micro-batches in flight, each through $L/p$ layers
- [ ] The bubble stores extra activations
> $p\times L/p=L$ layers' worth: as much as one micro-batch through the whole model.

? What shrinks the pipeline bubble?
- [ ] More pipeline stages
- [x] More micro-batches per step
- [ ] A faster network
> The bubble adds $(p-1)/m$ of the busy time.

? Two layouts of the same model on the same GPUs have the same compute time. What decides between them?
- [ ] Their FLOPs per step
- [x] Whether each fits in memory, then the communication and idle time each adds, and how much of it overlap hides
- [ ] The number of servers
> Every layout divides the same work; the additions differ, and a layout that does not fit is not a candidate.
```
