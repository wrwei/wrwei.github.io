---
title: Anatomy of a training step
part: 3
minutes: 90
needs: Modules 4 to 7; parallel layouts (AI Module 8, "Tensor, pipeline and context parallelism")
lead: Put compute, communication, overlap and idle time together, and predict the step time of a parallel layout.
goals:
  - Estimate a step's compute time from its FLOPs and an achievable rate
  - Add the communication each kind of parallelism needs, and the part that overlap hides
  - Compare layouts by predicted step time and MFU, against AI Module 8's advice
---

## Compute {#compute}

A training step processes a global batch of $T$ tokens. With the $6ND$ shortcut, a model of $N$ parameters needs about $6NT$ FLOPs per step; the shortcut leaves out attention's own cost, which grows with the sequence length, as AI Module 6 notes. Spread over $G$ GPUs with peak $P$, at a fraction $e$ of the peak that the model's large matrix products reach in practice, the compute takes
$$
t_{\rm compute}=\frac{6NT}{G\,P\,e}.
$$
This is the time the step would take if nothing else happened. Every parallel layout divides the same work among the same GPUs; what distinguishes layouts is what they add to it. The rest of this lesson costs those additions with the methods of Lessons 6 and 7, and the result is a step-time model like the ones used to plan real runs.

::: example A 13-billion-parameter step
A model of $13\times10^9$ parameters trains on 512 sequences of 4,096 tokens, $T\approx2.1\times10^6$, on 32 H100s. It needs $6\times13\times10^9\times2{,}097{,}152\approx1.64\times10^{17}$ FLOPs per step. At 60% of 989 TFLOP/s on each GPU, the compute takes 8.61 s.
```check
T_ = 512*4096
C = 6*13*10**9*T_
rounds(C, "1.64e17")
rounds(C/(32*989*10**12*Rational(6, 10)), "8.61")
```
:::

## Communication and overlap {#communication}

A layout is written DP × TP × PP: data-parallel replicas, each split across tensor-parallel and pipeline-parallel GPUs, as in [AI Module 8](../ai/module_08_EN.html#s10). Each kind of parallelism adds its own cost.

- **Data parallelism** all-reduces the gradients once per step. Each GPU holds $2N/(\text{TP}\cdot\text{PP})$ bytes of bf16 gradients, and a ring over the DP replicas costs $\tfrac{2(\text{DP}-1)}{\text{DP}}$ times that over the link bandwidth (Lesson 7). Frameworks split the gradients into buckets and all-reduce each bucket as soon as the backward pass has produced it, so most of this time **overlaps** with computation; only the rest is exposed. The model below assumes 80% is hidden.
- **Tensor parallelism** all-reduces activations inside every layer: by AI Module 8's accounting, four residual-sized all-reduces per layer per micro-batch, each of micro-batch tokens × width × 2 bytes. The next operation needs each result, so this time sits on the **critical path** and is not hidden. That is why TP stays inside a server, on NVLink.
- **Pipeline parallelism** costs a **bubble**: with $p$ stages and $m$ micro-batches, filling and draining the pipeline adds $(p-1)/m$ of the busy time. The activations passed between stages are small and overlap with computation, so the model below leaves them out.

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
Cost one step of the 13B model on 32 H100s (4 servers of 8) in four layouts: compute at 60% of peak, the pipeline bubble, tensor-parallel all-reduces on NVLink, and the exposed 20% of the data-parallel all-reduce, over the network when the replicas span servers. Assume each layout fits in memory, with the optimiser states sharded as AI Module 8 describes.
```python
PEAK, ACHIEVED = 989e12, 0.6                 # H100 dense bf16 peak; fraction reached by the model's kernels
NVLINK, NETWORK = 450e9, 50e9                # bytes/s per GPU, each direction


def ring(nbytes, p, beta):                   # bandwidth term of a ring all-reduce
    return 2 * (p - 1) / p * nbytes / beta if p > 1 else 0.0


def step_time(params, layers, width, tokens, micro, gpus, dp, tp, pp, overlap=0.8):
    assert dp * tp * pp == gpus and tp <= 8
    compute = 6 * params * tokens / (gpus * PEAK * ACHIEVED)            # the 6ND shortcut
    m = tokens // (dp * micro)                                          # micro-batches per replica
    bubble = compute * (pp - 1) / m                                     # fill and drain of the pipeline
    activation = micro * width * 2                                      # one bf16 residual tensor
    tp_comm = 4 * (layers // pp) * m * ring(activation, tp, NVLINK)     # on the critical path
    grads = 2 * params / (tp * pp)                                      # bf16 gradients held by one GPU
    dp_link = NVLINK if dp * tp * pp <= 8 else NETWORK
    dp_comm = (1 - overlap) * ring(grads, dp, dp_link)                  # the part not hidden by backward
    total = compute + bubble + tp_comm + dp_comm
    mfu = 6 * params * tokens / total / (gpus * PEAK)
    return dict(compute=compute, bubble=bubble, tp=tp_comm, dp=dp_comm, total=total, mfu=mfu)


model = dict(params=13e9, layers=40, width=5120, tokens=512 * 4096, micro=4096)
for dp, tp, pp in ((32, 1, 1), (4, 8, 1), (8, 4, 1), (8, 1, 4)):
    r = step_time(**model, gpus=32, dp=dp, tp=tp, pp=pp)
    print(f"DP {dp:2d} x TP {tp} x PP {pp}: compute {r['compute']:5.2f} s, bubble {r['bubble']:4.2f} s,"
          f" tensor-parallel {r['tp']:4.2f} s, data-parallel {r['dp']:4.2f} s, step {r['total']:5.2f} s, MFU {100 * r['mfu']:4.1f}%")
```
```output
DP 32 x TP 1 x PP 1: compute  8.61 s, bubble 0.00 s, tensor-parallel 0.00 s, data-parallel 0.20 s, step  8.82 s, MFU 58.6%
DP  4 x TP 8 x PP 1: compute  8.61 s, bubble 0.00 s, tensor-parallel 3.34 s, data-parallel 0.02 s, step 11.97 s, MFU 43.2%
DP  8 x TP 4 x PP 1: compute  8.61 s, bubble 0.00 s, tensor-parallel 1.43 s, data-parallel 0.05 s, step 10.09 s, MFU 51.2%
DP  8 x TP 1 x PP 4: compute  8.61 s, bubble 0.40 s, tensor-parallel 0.00 s, data-parallel 0.05 s, step  9.06 s, MFU 57.0%
```
:::

Every layout has the same 8.61 s of compute; they differ in what they add. Pure data parallelism adds only the exposed fifth of its gradient all-reduce, and reaches an MFU of 58.6%, close to the 60% its kernels allow. TP 8 adds 3.34 s that nothing hides, and the MFU falls to 43%; TP 4 halves the micro-batches per replica and costs less. Four pipeline stages with 64 micro-batches lose 0.40 s to the bubble.

So when the model fits, data parallelism with sharded states is the cheapest layout, which is AI Module 8's advice: add TP when a layer's memory or computation must be split, keep it inside a server, and add PP when the stack must be split and there are enough micro-batches to keep the bubble small. The model is deliberately simple. It ignores attention's FLOPs, kernel launch gaps, the extra all-gathers of fully sharded data parallelism, and stragglers; Lesson 6's profile is how a real run checks where its time goes.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s8) counts the memory each layout needs, and its sections on [data parallelism](../ai/module_08_EN.html#s9) and [tensor and pipeline parallelism](../ai/module_08_EN.html#s10) derive the communication patterns costed here. [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#flops) explains the $6ND$ shortcut.

## Exercises {#exercises}

:::: exercise Hidden and exposed {#ex-8-1} ★
A gradient all-reduce takes 1.2 s, and overlap with the backward pass hides 80% of it. How much does it add to a step whose compute takes 10 s, and what fraction of the step is it?
::: solution
The exposed part is $0.2\times1.2=0.24$ s, so the step takes 10.24 s, of which communication is 2.3%.
```check
same(Rational(2, 10)*Rational(12, 10), Rational(24, 100))
rounds(Rational(24, 100)/Rational(1024, 100), "0.023")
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
A 70-billion-parameter model with 80 layers of width 8,192 trains on 1,024 sequences of 4,096 tokens per step on 64 H100s in 8 servers, with micro-batches of one sequence. It needs at least TP 4 to fit; assume DP 16 × TP 4 and DP 8 × TP 8 both fit. Using the step-time model, compare their tensor-parallel and data-parallel terms, and choose.
::: solution
The compute is the same for both, 46.4 s. A residual tensor is $4096\times8192\times2=67.1$ MB. With TP 4 each all-reduce takes $2\times\tfrac34\times67.1\ \text{MB}/450\ \text{GB/s}=0.224$ ms, and each of the 16 replicas runs 64 micro-batches: $4\times80\times64\times0.224$ ms $=4.58$ s. With TP 8 each takes 0.261 ms, and each of the 8 replicas runs 128 micro-batches: 10.69 s. The gradients are 35 GB per GPU with TP 4 and 17.5 GB with TP 8; their exposed fifths over the network take 0.26 s and 0.12 s. DP 16 × TP 4 takes 51.2 s per step (MFU 54%) against 57.2 s (49%): choose it. Its larger data-parallel term is hidden by overlap, while TP 8's extra all-reduces are not.
```check
act = 4096*8192*2
t4 = 2*Rational(3, 4)*act/(450*10**9)
t8 = 2*Rational(7, 8)*act/(450*10**9)
rounds(t4*1000, "0.224")
rounds(4*80*64*t4, "4.58")
rounds(4*80*128*t8, "10.69")
comp = 6*70*10**9*1024*4096/(64*989*10**12*Rational(6, 10))
rounds(comp, "46.4")
dp4 = Rational(2, 10)*2*Rational(15, 16)*35*10**9/(50*10**9)
dp8 = Rational(2, 10)*2*Rational(7, 8)*Rational(175, 10)*10**9/(50*10**9)
rounds(comp + 4*80*64*t4 + dp4, "51.2")
rounds(comp + 4*80*128*t8 + dp8, "57.2")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why is tensor-parallel communication more costly than data-parallel communication of the same size?
- [x] It sits on the critical path: the next operation needs each result, so it cannot overlap with computation
- [ ] It always uses the network between servers
- [ ] It happens only once per step
> Data-parallel all-reduces overlap with the backward pass; tensor-parallel ones occur in every layer of every micro-batch.

? What shrinks the pipeline bubble?
- [ ] More pipeline stages
- [x] More micro-batches per step
- [ ] A faster network
> The bubble adds $(p-1)/m$ of the busy time.

? Two layouts of the same model on the same GPUs have the same compute time. What decides between them?
- [ ] Their FLOPs per step
- [x] The communication and idle time each adds, and how much of it overlap hides
- [ ] The number of servers
> Every layout divides the same work; the additions differ.
```
