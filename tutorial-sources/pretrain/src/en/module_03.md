---
title: Making one device fast
part: 1
minutes: 90
needs: this series' Modules 1 and 2; Systems for AI, Modules 4–6, help
lead: Measure where a training step's time and memory go, count the FLOPs behind MFU honestly, and pull the levers that make one device fast, from bf16 and fused kernels to gradient accumulation and activation checkpointing.
goals:
  - Compute tokens per second and MFU honestly, counting FLOPs as PaLM does, $6N$ plus $12LdT$ for attention, and tell model FLOPs from hardware FLOPs; one published GPT-2 step reads as 42.5% to 49.0% MFU depending on the count
  - Use bf16 autocast, fused attention, `torch.compile` and fused AdamW, and say for each what it changes, what stays in float32 and how to check that nothing else changed
  - Reach a global batch of $B=b\,m\,W$ sequences by gradient accumulation, and trade arithmetic for memory by activation checkpointing, which cuts the default model's 155.2 MiB of saved tensors to 71.1 MiB for 13.8% more arithmetic
---

Module 9's plans assume that a GPU sustains 40% of its peak arithmetic, and every hour and dollar in them scales with that share. This lesson measures the share and raises it. A training step is a sequence of kernels: matrix products, attention, elementwise operations and the optimiser's update. Its time goes to arithmetic, to moving bytes between memory and the arithmetic units, and to waiting. Its memory goes to the weights, gradients and optimiser state, and to the tensors the forward pass keeps for the backward pass. Each lever acts on one of these. bf16 halves the bytes of most tensors and runs the matrix units at full rate; fused kernels and compilation move fewer bytes; gradient accumulation builds a large batch from small pieces; activation checkpointing buys memory with arithmetic. Speed itself cannot be checked on this page, because timings change from run to run and from machine to machine. So the checked run prints what does reproduce: FLOPs per token by formula and as counted kernel by kernel, the bytes kept for the backward pass under each lever, and the equalities each lever must keep. A benchmark harness for your own GPU comes with it, and GPU throughput is quoted from published runs.

## Where the time goes {#measure}

**Throughput** is tokens trained per second. A step of $m$ micro-batches of $b$ sequences of $T$ tokens trains $b\,m\,T$ tokens on each device. Measure it over whole optimiser steps, with the data, the forward and backward passes, the optimiser and any communication inside the timer; after a few warm-up steps; synchronising with the GPU before each reading of the clock; and as the median of many steps ([Systems for AI, Module 6](../ai-systems/module_06_EN.html#timers)). The **model FLOPs utilisation** (MFU) turns throughput into a share of the device's peak rate:
$$
\text{MFU}=\frac{\text{tokens/s}\times f}{\text{peak FLOP/s}},
$$
with $f$ the FLOPs one token costs. The peak is the dense rate at the precision the matrices use: 989 TFLOP/s in bf16 for the H100, which Shah and others (2024) give for a clock of 1,830 MHz. The higher rates that data sheets quote for sparse matrices do not apply to training.

Everything depends on $f$. The project counts as PaLM's Appendix B does (Chowdhery and others, 2022): 6 FLOPs for every weight that multiplies a token's activations, 2 in the forward pass and 4 in the backward, plus attention's own matrix products. The tied output matrix counts as such a weight; the embedding lookup, which multiplies nothing, does not. Per token and layer the scores $qk^\top$ cost $2Td$ FLOPs and the weighted sum of the values another $2Td$, three times that with the backward pass, so
$$
f=6N_{\rm mm}+12LdT.
$$
This is `GPT.flops_per_token()` in `core.py`. It counts all $T\times T$ scores, though a causal mask needs only half of them, and it counts no recomputation. Other counts are in use. The shortcut $6N$ (Kaplan and others, 2020) leaves attention out. FlashAttention-2's end-to-end results count $6N+12LdT$, "following Megatron-LM", and note that one could argue for halving the second term under a causal mask (Dao, 2023). Karpathy's llm.c counted $6N+12LdT$ until 5 June 2024 and $6N+6LdT$ since. None of these is wrong, but an MFU means nothing without its count.

PaLM also separated two utilisations. **Hardware FLOPs utilisation** (HFU) counts every FLOP the chips execute, including forward passes repeated for activation checkpointing (third section). MFU counts only what the model needs, so extra work cannot raise it. PaLM 540B reached 46.2% MFU and 57.8% HFU. `torch.utils.flop_counter.FlopCounterMode` counts hardware FLOPs. Used as a context manager, it sees every operator that runs and adds up formulas for the matrix products and attention kernels, from their shapes; every other operator counts zero. For the project's default model it counts 12,025,856 FLOPs per token where the formula gives 11,894,784, 1.1% more, because the fused attention kernel recomputes the scores in its backward pass instead of storing them. With the explicit attention the counter and the formula agree exactly. They also agree for the 124M model, counted on PyTorch's **meta device**, which follows shapes without computing anything and takes the explicit path through attention: 854,654,976 FLOPs per token.

::: example Counting attention
For the default model ($L=4$, $d=128$, $T=128$), attention's matrix products cost $4LdT=262{,}144$ FLOPs per token in the forward pass and $12LdT=786{,}432$ with the backward pass, 7.1% on top of the weights' 11,108,352. The fused kernel's backward pass recomputes $qk^\top$, another $2LdT=131{,}072$, and $11{,}894{,}784+131{,}072=12{,}025{,}856$, the counter's figure. FlashAttention-2's own kernel benchmarks count $4T^2d$ FLOPs per sequence and layer in the forward pass and 2.5 times as much for the backward pass, for the same reason: two matrix products forward, five backward with the recomputation (Dao, 2023). Forward and backward, that is $14LdT$ per token, the counter's $12LdT+2LdT$; under a causal mask the benchmarks halve it, to $7LdT$. For the 124M model at $T=1{,}024$, the attention term is 113,246,208 of its 854,654,976 FLOPs per token, 15.3% on top of the weights' term; halving it would lower $f$, and every MFU computed with it, by 6.6%.
```check
same(4*4*128*128, 262144)
same(12*4*128*128, 786432)
same(11894784 - 786432, 11108352)
rounds(Rational(786432, 11108352)*100, "7.1")
same(2*4*128*128, 131072)
same(11894784 + 131072, 12025856)
rounds(Rational(12025856, 11894784)*100 - 100, "1.1")
same(Rational(4*128**2*128*4, 128), 262144)
same((2 + Rational(5, 2)*2)*2*4*128*128, 14*4*128*128)
same(14*4*128*128, 786432 + 131072)
same(Rational(14, 2), 7)
same(12*12*768*1024, 113246208)
rounds(Rational(113246208, 854654976 - 113246208)*100, "15.3")
rounds(Rational(113246208, 2*854654976)*100, "6.6")
```
:::

::: example One step, four utilisations
Karpathy's report on reproducing GPT-2 small with llm.c (28 May 2024) shows a training log from one A100 40GB PCIe GPU: step 80 took 2,950.68 ms for a batch of 524,288 tokens, and the log reads 49.0% MFU. That is 177,684 tokens per second against the A100's 312 TFLOP/s, and the same step under four counts:

| Count | FLOPs per token | MFU |
|---|---|---|
| $6N$ | 746,855,424 | 42.5% |
| $6N+6LdT$, llm.c since June 2024 | 803,478,528 | 45.8% |
| $6N_{\rm mm}+12LdT$, this series | 854,654,976 | 48.7% |
| $6N+12LdT$, llm.c in May 2024 | 860,101,632 | 49.0% |

llm.c's $N=124{,}475{,}904$ counts every parameter: the embedding's 50,304 rows, the learned positions, the biases and the gains. The series' count is the same for GPT-2 small as for the series' 124M model, because GPT-2's MLP has $8d^2$ weights per layer and the SwiGLU's three matrices of $768\times2{,}048$ have just as many. The report's main run took about 300 ms per step on eight A100 80GB SXM GPUs, according to llm.c's script: 218,453 tokens per second per GPU, 59.8% by the series' count, the report's "up to ~60% model flops utilization".
```check
tps_ = Rational(524288*100000, 295068)
rounds(tps_, "177684")
layer_ = 2*768 + 768*2304 + 2304 + 768*768 + 768 + 2*768 + 768*3072 + 3072 + 3072*768 + 768
N_llmc_ = 50304*768 + 1024*768 + 12*layer_ + 2*768
same(N_llmc_, 124475904)
same(6*N_llmc_, 746855424)
same(6*N_llmc_ + 6*12*768*1024, 803478528)
same(6*N_llmc_ + 12*12*768*1024, 860101632)
same(6*(12*12*768**2 + 50304*768) + 12*12*768*1024, 854654976)
same(8*768**2, 3*768*2048)
rounds(tps_*746855424/(312*10**12)*100, "42.5")
rounds(tps_*803478528/(312*10**12)*100, "45.8")
rounds(tps_*854654976/(312*10**12)*100, "48.7")
rounds(tps_*860101632/(312*10**12)*100, "49.0")
rounds(Rational(524288, 8)/Rational(3, 10), "218453")
rounds(Rational(524288, 8)/Rational(3, 10)*854654976/(312*10**12)*100, "59.8")
```
:::

MFU says how much is lost; a **profile** says where. `torch.profiler` records every operator a step runs on the CPU and, with `ProfilerActivity.CUDA`, every GPU kernel, and writes a timeline that Perfetto displays. On this machine's CPU, one profile of the default model's step put about 55% of the time in matrix products, about 16% in the log-softmax over the 8,192-token vocabulary and its backward pass, and 6% in attention; elementwise work took most of the rest. On a GPU, look for what [Systems for AI, Module 6](../ai-systems/module_06_EN.html#mfu) lists: gaps between kernels, many small elementwise kernels, and the GPU idle while the host catches up. The project's `train_step` makes the host wait more than it must. `ce.item()` in every micro-batch and `float()` for every gradient in `clip_gradients` each copy a number to the host, which must first wait for the GPU to finish all the work queued before it; for the 124M model's 110 parameter tensors that is 110 waits per step, plus one per micro-batch. On a CPU they cost almost nothing; on a GPU each one drains the queue of kernels, and the GPU idles until the host has queued the next. The harness after the compute block uses a step without them, which keeps the loss on the device and clips with PyTorch's `clip_grad_norm_`, which computes the norm there.

## Precision and fused kernels {#kernels}

**Autocast** runs chosen operations in bf16 inside a `torch.autocast` region and leaves the others alone. PyTorch 2.16's documentation lists them per device. On the CPU the matrix products (`mm`, `bmm`, `addmm`, `matmul`, `linear`) and the convolutions run in bf16, and so does `scaled_dot_product_attention`; the losses, `cross_entropy` among them, run in float32. On CUDA the lower-precision list holds the matrix products and convolutions, and the float32 list adds `softmax`, `log_softmax`, `layer_norm`, `sum`, `exp` and `pow`, among others, to the losses. Any other operation runs in the type of its inputs. In the project's model, as the compute block's fifth part prints:

- the weights stay float32; autocast casts each to bf16 once per region and caches the copy;
- the residual stream stays float32, because the embedding lookup is on neither list and adding a block's bf16 output to the float32 stream promotes the sum, so the norms run in float32 too;
- the queries, keys, values and attention output, the SwiGLU activations and the logits are bf16; RoPE's float32 tables promote the rotated queries and keys to float32, and attention casts them back;
- the loss is float32: `lm_loss` upcasts the logits, and the cross-entropy is on the float32 list anyway;
- the weights' gradients are float32 and AdamW's moments stay float32, so the 16 bytes per parameter of [Foundation Models, Module 12](../llm/module_12_EN.html#memory) remain.

bf16 keeps float32's exponent range, so unlike fp16 it needs no loss scaling. The documentation asks for autocast around the forward pass and the loss, not the backward pass, which then runs each operation in the type its forward pass used; `train_step` wraps the model alone and computes the loss outside, in float32. On the default model, autocast moves the loss at initialisation in the fourth decimal and the gradient by 0.6% of its norm, and after 20 steps the held-out loss by 0.001 nats. Its speed comes from bf16 matrix units: a GPU's tensor cores ([Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution)), or on this machine's CPU its AMX units, with which autocast made the default model's step 1.0 to 1.2 times as fast and a model of width 384 2.2 times. On a CPU without bf16 units it is usually slower than float32. Autocast saves less memory than its two bytes suggest, for reasons the third section counts.

`F.scaled_dot_product_attention` computes $\mathrm{softmax}(qk^\top/\sqrt{d_h}+M)\,v$, with $M$ the causal mask, and picks a kernel for the device and the inputs: on CUDA FlashAttention-2, memory-efficient attention or cuDNN's attention; on the CPU a flash-attention kernel of its own; failing those, the explicit implementation in C++, which `torch.nn.attention.sdpa_kernel(SDPBackend.MATH)` forces. A fused kernel never writes the $T\times T$ probabilities to memory. It streams the keys and values through fast on-chip memory tile by tile with an online softmax, keeps one log-normaliser per query, and recomputes the scores in the backward pass ([Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash)). It computes the same function: the compute block checks it against the formula to within $10^{-12}$ in float64 and $10^{-5}$ in float32, with two key-value heads serving four query heads (`enable_gqa=True`). Its saving grows with the context, since the explicit version keeps $h\times T$ probabilities per token in every layer: for the 124M model at $T=1{,}024$, 49,152 bytes in float32 (third section). On GPUs the gains were large. FlashAttention-2 trained a GPT-3-shaped model of 2.7 billion parameters at a context of 8,192 tokens at 225 TFLOP/s per A100 by the $6N+12LdT$ count, 72% MFU, against 175 with the first FlashAttention and 80 without (Dao, 2023). On the H100, FlashAttention-2 reached only 35% of the peak in attention; FlashAttention-3, written for the H100's newer instructions, reaches up to 740 TFLOP/s in FP16, 75% (Shah and others, 2024).

::: example Three implementations of GPT-2 small
Dao and others (2022) trained GPT-2 small at a context of 1,024 tokens on eight A100 GPUs, for 400,000 steps of 512 sequences in mixed precision, with three implementations of the same model. Hugging Face's took 9.5 days, Megatron-LM's 4.7 days and theirs, with FlashAttention, 2.7 days, all to the same perplexity. The 209.7 billion tokens in 2.7 days are about 112,000 tokens per second per GPU. At the series' 854,654,976 FLOPs per token (right to 0.03%: Hugging Face's vocabulary has 50,257 rows) and 312 TFLOP/s, that is about 31% MFU, against about 18% for Megatron-LM and 9% for Hugging Face. Two years later llm.c ran the same model at about 60%. The days are rounded to a tenth, so these utilisations are good to about 2% of their value.
```check
toks_ = 400000*512*1024
rounds(Float(toks_)/10**9, "209.7")
same(Rational(27, 10)*86400, 27*8640)
rfa_ = Rational(toks_, 27*8640*8)
rounds(rfa_/1000, "112")
rounds(rfa_*854654976/(312*10**12)*100, "31")
rounds(Rational(toks_, 47*8640*8)*854654976/(312*10**12)*100, "18")
rounds(Rational(toks_, 95*8640*8)*854654976/(312*10**12)*100, "9")
rounds(Rational(6*(50304 - 50257)*768, 854654976)*100, "0.03")
rounds(Rational(5, 100)/Rational(27, 10)*100, "2")
```
:::

`torch.compile(model)` turns eager PyTorch into fused kernels in three stages (Ansel and others, 2024). TorchDynamo reads the Python bytecode of `forward` as it runs and captures the tensor operations into a graph; where it meets something it cannot capture, a **graph break**, it hands that piece back to Python and starts a new graph. AOTAutograd traces the backward pass together with the forward pass and splits the joint graph; its default partitioner for Inductor decides which forward values to save and which to recompute, recomputing cheap elementwise ones, which "helps in trading off memory bandwidth with computation", as its source puts it. TorchInductor then generates code, Triton kernels on a GPU and C++ with OpenMP on a CPU, fusing chains of elementwise operations into single kernels that read and write each tensor once: the RMSNorm, RoPE, the SiLU and its product, the residual additions ([Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion)). Such work is cheap in FLOPs and dear in time: an A100 multiplies bf16 matrices at 312 TFLOP/s but does other float32 arithmetic at 19.5 (Dao, 2023), and elementwise kernels wait on memory. Large matrix products stay with the vendor's libraries unless `mode="max-autotune"` tunes templates for them; `mode="reduce-overhead"` replays the step's kernels as a CUDA graph to cut Python's overhead, which the documentation recommends for small batches.

```python norun
model = torch.compile(GPT(cfg))   # returns at once: nothing is compiled yet
loss = lm_loss(model(x), y)[0]    # the first call captures the graph, then generates and compiles kernels
loss.backward()                   # the backward graph, traced ahead by AOTAutograd, compiles now
# TORCH_LOGS="graph_breaks,recompiles" python train.py   says where and why Dynamo fell back or recompiled
```

The first call pays for the compilation. On this machine's CPU, compiling the default model's training step took 26 to 39 s from a cold cache and 1.6 s from a warm one, and made the steps after it 7 to 10% faster. After 40 steps the compiled model's loss agreed with eager mode's to every printed digit, but its weights differed in the last bits, because compilation reorders arithmetic. So the checked run here does not compile. Check a compiled model against eager mode with a tolerance, as the compute block checks the levers it does run.

An optimiser step is elementwise work on every parameter. PyTorch's AdamW has three implementations. The for-loop one runs eight elementwise operations on each parameter tensor, one kernel each: the weight decay, the first moment, the second moment in two operations, a square root, a division, the addition of $\epsilon$, and the update. `foreach=True` runs each operation once over the list of all tensors: fewer launches for the same bytes. `fused=True` does the whole update in one pass, which PyTorch's documentation calls vertical as well as horizontal fusion and expects to be the fastest. PyTorch 2.16 defaults to `foreach` when every tensor is on CUDA and to the for-loop otherwise, on the CPU included; fused kernels exist for CUDA, the CPU and other devices. The compute block checks that the fused update agrees with the default to within $10^{-6}$ after three steps; it is not bit for bit.

::: example What fusing AdamW saves
In float32 the for-loop's eight kernels read and write $8+12+8+12+8+8+8+16=80$ bytes per parameter, each kernel streaming its tensors through memory; without the decay, 72. One fused pass reads the weight, the gradient and the two moments and writes back three of them: 28 bytes. The 124M model has 84,934,656 decayed weights and 38,652,672 undecayed ones (the tied embedding and the gains), so the unfused update moves 9.58 GB and the fused one 3.46 GB: 2.86 ms against 1.03 ms at the H100's 3.35 TB/s of memory bandwidth (Shah and others, 2024). On eight GPUs at the planned 40% MFU, Module 9's step of 524,288 tokens takes 0.142 s, so the update costs 2.0% of the step unfused and 0.7% fused. On one GPU accumulating the same batch over $m=8$ micro-batches, the step takes 1.133 s and the update 0.25% or 0.09% of it. Fusing the optimiser matters when steps are short.
```check
same(8 + 12 + 8 + 12 + 8 + 8 + 8 + 16, 80)
same(80 - 8, 72)
same(4*4 + 3*4, 28)
dec_, und_ = 12*7077888, 50304*768 + 25*768
same(dec_, 84934656)
same(und_, 38652672)
same(dec_ + und_, 123587328)
loop_, one_ = 80*dec_ + 72*und_, 28*(dec_ + und_)
rounds(Float(loop_)/10**9, "9.58")
rounds(Float(one_)/10**9, "3.46")
bw_ = Rational(335, 100)*10**12
rounds(loop_/bw_*1000, "2.86")
rounds(one_/bw_*1000, "1.03")
st8_ = Rational(524288*854654976, 8)/(Rational(4, 10)*989*10**12)
rounds(st8_, "0.142")
rounds(loop_/bw_/st8_*100, "2.0")
rounds(one_/bw_/st8_*100, "0.7")
rounds(8*st8_, "1.133")
rounds(loop_/bw_/(8*st8_)*100, "0.25")
rounds(one_/bw_/(8*st8_)*100, "0.09")
```
:::

## Memory: accumulation and checkpointing {#memory}

A device's training memory holds the state, 16 bytes per parameter with AdamW in mixed precision, and the **saved tensors**: what the forward pass keeps for the backward pass, in proportion to the tokens of a micro-batch. On a CPU PyTorch has no peak-memory counter, but the saved tensors can be counted exactly. `torch.autograd.graph.saved_tensors_hooks` calls a function on every tensor autograd saves, and the lesson's `saved_bytes` adds up their sizes, each tensor once. That leaves out the state, temporary buffers and the allocator's fragmentation, and keeps the part that grows with the batch.

::: example What a block keeps
Counting what one block saves gives, per token in float32, $9d+2d_{kv}+4d_{\rm ff}+h+2$ numbers: the block's input; the first norm's normalised value (before its gain, kept for the gain's gradient) and its output, which the three projections keep; the queries, keys, values and output that the attention kernel keeps, with its $h$ log-normalisers; the output again, reshaped, as the input of wo; the second norm's input, normalised value and output; four SwiGLU tensors, both projections, the SiLU's output and the gated product; and the norms' two reciprocal RMS values. For the 124M block ($d=d_{kv}=768$, $d_{\rm ff}=2{,}048$, $h=12$) that is $36d+8d_{kv}+16d_{\rm ff}+4h+8=66{,}616$ bytes, the compute block's figure. Under autocast the norms' inputs and normalised values stay float32, $16d$ bytes, and the rest are bf16, with the attention's input cast three times (once each for wq, wk and wv, each copy kept) and the MLP's input twice: $32d+4d_{kv}+8d_{\rm ff}+4h+8=44{,}088$ bytes. The estimate that the series plans with, $12d+4d_{kv}+6d_{\rm ff}=24{,}576$ bytes ([AI Module 8](../ai/module_08_EN.html#s8)), counts each tensor once in bf16, as a fused implementation keeps them; eager autocast keeps 1.79 times as much. With the explicit attention, the kernel's output and log-normalisers give way to $h\times T$ probabilities per token, $4hT=49{,}152$ bytes in float32, and the block keeps 112,648 bytes per token, a figure that grows with $T$.
```check
d_, kv_, ff_, h_, T_ = 768, 768, 2048, 12, 1024
same(4*(9*d_ + 2*kv_ + 4*ff_ + h_ + 2), 36*d_ + 8*kv_ + 16*ff_ + 4*h_ + 8)
same(36*d_ + 8*kv_ + 16*ff_ + 4*h_ + 8, 66616)
same(16*d_ + 2*(3*d_ + d_ + 2*kv_ + d_ + d_ + 2*d_) + 2*4*ff_ + 4*h_ + 8, 32*d_ + 4*kv_ + 8*ff_ + 4*h_ + 8)
same(32*d_ + 4*kv_ + 8*ff_ + 4*h_ + 8, 44088)
same(12*d_ + 4*kv_ + 6*ff_, 24576)
rounds(Rational(44088, 24576), "1.79")
same(4*h_*T_, 49152)
same(66616 - 4*d_ - 4*h_ + 4*h_*T_, 112648)
same(36*128 + 8*128 + 16*352 + 4*4 + 8, 11288)
same(32*128 + 4*128 + 8*352 + 4*4 + 8, 7448)
```
:::

So plan memory from a measurement: `saved_bytes` on a CPU, or `torch.cuda.max_memory_allocated()` after the first steps on a GPU, as Module 9's risk register says. `torch.compile` changes the count again, since its partitioner decides afresh what to keep.

The learning rate and the schedule are tuned for a **global batch** of $B$ sequences per optimiser step ([Foundation Models, Module 11](../llm/module_11_EN.html#batch)); memory limits the **micro-batch**, the $b$ sequences a device takes through the forward and backward passes at once. **Gradient accumulation** runs $m$ micro-batches before each optimiser step and adds up their gradients, so that with $W$ data-parallel devices a step takes
$$
B=b\,m\,W
$$
sequences, in the notation of Narayanan and others (2021) that this series uses. `train_step` divides each micro-batch's mean loss by $m$, so the summed gradient is the gradient of the mean loss over all $b\,m$ sequences. The compute block checks it: four micro-batches of two sequences give the gradient of eight at once to within $10^{-12}$ of each gradient's largest entry in float64, and to within $10^{-5}$ in float32, where the additions happen in a different order. The equality needs every micro-batch to hold the same number of target tokens, as the project's fixed windows do; with padding or masked targets, divide the summed token losses by the step's total count instead (Exercise 3.2). Accumulation adds no arithmetic, but small micro-batches may keep a GPU's matrix units less busy, so take the largest $b$ that fits and the smallest $m$ that reaches $B$. Under DDP, every micro-batch but the last skips the gradients' all-reduce with `no_sync()`, as `train_step` already does (Module 5). Module 9's 124M plan has $B=512$, $b=64$ and $m=1$ on eight GPUs; one GPU reaches the same batch with $b=64$ and $m=8$, with the same arithmetic and GPU-hours in eight times as long.

**Activation checkpointing** keeps only some tensors, typically each block's input, and recomputes the rest during the backward pass. `GPTConfig(recompute=True)` wraps each block in `torch.utils.checkpoint.checkpoint(..., use_reentrant=False)`, and the lesson's `Recompute` wraps any submodule the same way. The non-reentrant version, which PyTorch's documentation recommends, stops recomputing as soon as it has rebuilt the tensors the backward pass needs, so a block's last product, by w2, is never recomputed. The compute block measures both sides of the trade. Checkpointing every block of the default model cuts the saved tensors from 155.2 to 71.1 MiB, leaves the loss and gradients identical bit for bit, and raises the counted FLOPs to 13,533,184 per token, 13.8% above the model's 11,894,784; checkpointing only the MLPs keeps 111.2 MiB for 7.2%. Against the 12,025,856 counted without checkpointing, that is 12.5% more arithmetic per token: at the same rate of hardware FLOPs a step takes 12.5% longer and MFU falls by a ninth, while HFU stays where it was. The usual rule of a third more compute, one more forward pass, holds for the blocks alone; here the output layer, more than half of the arithmetic, is not recomputed.

::: example Accounting for 155.2 MiB
The default model's batch holds 2,048 tokens. In float32 each token keeps four blocks' 11,288 bytes, the final norm's input, reciprocal RMS and normalised value (1,028 bytes), the output layer's input (512), the loss's float32 log-probabilities over 8,192 tokens (32,768) and two token ids (16): 79,476 bytes. With the RoPE tables (16,384 bytes) and a 4-byte scalar, the batch keeps 162,783,236 bytes, 155.2 MiB, of which the log-probabilities are 64 MiB, 41%. Under autocast a block keeps 7,448 bytes per token and the output layer's input 256, and the bf16 copies of all 1,851,392 weights add 3,702,784 bytes: 128.3 MiB, only 17% less. With every block checkpointed, a token keeps the four blocks' float32 inputs (2,048 bytes), the final norm's tensors, the output layer's input, the log-probabilities and the ids: 71.1 MiB, 90% of it log-probabilities. Under autocast the checkpointed blocks cast their weights again when they are recomputed, but the tied matrix's bf16 copy, 2 MiB, is kept for the output layer's backward pass, while that layer's input halves: 72.6 MiB, a little more than in float32.
```check
per32_ = 4*11288 + (2*128 + 1)*4 + 128*4 + 4*8192 + 16
same(per32_, 79476)
same(2*128*16*4, 16384)
tot32_ = 2048*per32_ + 16384 + 4
same(tot32_, 162783236)
rounds(Rational(tot32_, 2**20), "155.2")
same(2048*8192*4, 64*2**20)
rounds(Rational(64*2**20, tot32_)*100, "41")
w_ = 4*(4*128**2 + 3*128*352) + 8192*128
same(w_, 1851392)
same(2*w_, 3702784)
tot16_ = 2048*(4*7448 + 1028 + 256 + 32768 + 16) + 2*w_ + 16388
rounds(Rational(tot16_, 2**20), "128.3")
rounds((1 - Rational(tot16_, tot32_))*100, "17")
same(4*128*4, 2048)
totck_ = 2048*(2048 + 1028 + 512 + 32768 + 16) + 16388
rounds(Rational(totck_, 2**20), "71.1")
rounds(Rational(64*2**20, totck_)*100, "90")
rounds(Rational(totck_ - 2048*256 + 2*8192*128, 2**20), "72.6")
```
:::

::: example What checkpointing costs
Recomputing a block of the default model repeats its products by wq, wk, wv, wo, w1 and w3 but not w2, $2(4d^2+2d\,d_{\rm ff})=311{,}296$ FLOPs per token, and its attention's forward pass, $4dT=65{,}536$. Four blocks add 1,507,328 FLOPs per token to the 12,025,856 counted without checkpointing: 13,533,184, the counter's figure. Checkpointing only the MLPs repeats w1 and w3, $4d\,d_{\rm ff}L=720{,}896$ FLOPs, for 12,746,752. The output layer, which is not recomputed, costs $6Vd=6{,}291{,}456$ FLOPs per token, more than half of the model's 11,894,784. For the 124M model at $T=1{,}024$, block checkpointing adds 169,869,312 FLOPs per token, 19.9% of its $f$: its output layer is a smaller share, and its attention a larger one.
```check
same(2*(4*128**2 + 2*128*352), 311296)
same(4*128*128, 65536)
same(4*(311296 + 65536), 1507328)
same(12025856 + 1507328, 13533184)
rounds(Rational(13533184, 11894784)*100 - 100, "13.8")
same(4*128*352*4, 720896)
same(12025856 + 720896, 12746752)
rounds(Rational(12746752, 11894784)*100 - 100, "7.2")
rounds(Rational(13533184, 12025856)*100 - 100, "12.5")
rounds(1 - Rational(12025856, 13533184), "0.111")
same(6*8192*128, 6291456)
holds(6291456 > Rational(11894784, 2))
ck124_ = 12*(2*(4*768**2 + 2*768*2048) + 4*768*1024)
same(ck124_, 169869312)
rounds(Rational(ck124_, 854654976)*100, "19.9")
```
:::

Finer choices cost less. Korthikanti and others (2022) recomputed only the parts of a block that hold much memory for little arithmetic, chiefly attention's scores and probabilities, which a fused kernel now never stores, and split the tensors that tensor parallelism leaves whole, around the norms, along the sequence over the tensor-parallel ranks (sequence parallelism, Module 7). Each roughly halved activation memory and together they cut it fivefold; the recomputation's overhead fell by over 90%, and a model of 530 billion parameters trained on 2,240 A100s at 54.2% MFU instead of the 42.1% it reached with full recomputation. PyTorch's `create_selective_checkpoint_contexts` takes a policy that decides operation by operation what to save and what to recompute; checkpointing only some of the blocks is the coarse version, and Chen and others (2016) showed that checkpointing segments of about $\sqrt L$ layers needs memory in proportion to $\sqrt L$ for one extra forward pass. Checkpoint only when memory forces it, and look first at what remains: with every block checkpointed, 64 of the default model's 71.1 MiB are the loss's log-probabilities, which a chunked or fused cross-entropy never holds whole ([AI Module 8](../ai/module_08_EN.html#s8)).

::: compute Six measurements of one device
The first block is the project's data code as Module 2 leaves it, as in `core.py`, with two more imports for this lesson's measurements. The second is the project's model and training code from `core.py`, with the three options this lesson is about, `recompute` in `GPTConfig` and `bf16` and `accum` in `TrainConfig`, and two additions: `fused` in `TrainConfig`, which `make_optimizer` passes to AdamW, and a `Recompute` wrapper that checkpoints any submodule. The third measures. Its `loss_of` is the forward pass of `train_step`, `counted_flops` counts with `FlopCounterMode` and `saved_bytes` with `saved_tensors_hooks`. It prints (1) FLOPs per token by formula and as counted under each lever; (2) the bytes kept for the backward pass, for the default model and, per token, for one block of the 124M model; (3) fused attention against the formula; (4) whether accumulation, checkpointing, bf16 and fused AdamW change the gradients or the weights; (5) the types under autocast; and (6) 20 training steps on the corpus in float32 and in bf16. It prints no timings, and takes about 25 seconds.
```python
import atexit
import contextlib
import gzip
import json
import math
import os
import shutil
import tempfile
import time
import zlib
from dataclasses import dataclass

import numpy as np
import torch
import torch.distributed as dist
import torch.nn as nn
import torch.nn.functional as F
import torch.utils.checkpoint
from torch.nn.attention import SDPBackend, sdpa_kernel
from torch.utils.flop_counter import FlopCounterMode

torch.set_num_threads(1)   # float results can depend on the thread count; one thread reproduces anywhere

# ---------------------------------------------------------------------------------------------- data

EOT = "<|endoftext|>"   # the end-of-text token, appended to every document


def read_documents(path="fineweb-edu-sample.jsonl.gz"):
    """The documents of a JSON-lines file, each a dict with id, url, score and text."""
    with gzip.open(path, "rt", encoding="utf-8") as f:
        return [json.loads(line) for line in f]


def split_documents(docs, val_share=0.05):
    """Split by whole documents, by a hash of each id: stable whatever the order or size of the corpus."""
    is_val = [zlib.crc32(d["id"].encode()) / 2**32 < val_share for d in docs]
    return [d for d, v in zip(docs, is_val) if not v], [d for d, v in zip(docs, is_val) if v]


def train_tokenizer(texts, vocab_size=8192):
    """A byte-level BPE tokenizer (GPT-2's pre-tokenizer and byte alphabet) with an end-of-text token.
    Needs tokenizers 0.23: version 1.0 has no trainer."""
    from tokenizers import Tokenizer, decoders, models, pre_tokenizers, trainers
    tok = Tokenizer(models.BPE())
    tok.pre_tokenizer = pre_tokenizers.ByteLevel(add_prefix_space=False)
    tok.decoder = decoders.ByteLevel()
    trainer = trainers.BpeTrainer(vocab_size=vocab_size, special_tokens=[EOT], show_progress=False,
                                  initial_alphabet=pre_tokenizers.ByteLevel.alphabet())
    tok.train_from_iterator(texts, trainer)
    return tok


def token_bytes(tok):
    """How many bytes of text each token stands for (0 for end-of-text), to turn nats into bits per byte.
    The byte-level alphabet spells every byte with one character, so a token's length is its bytes."""
    n = np.zeros(tok.get_vocab_size(), dtype=np.int64)
    for token, i in tok.get_vocab().items():
        n[i] = len(token)
    n[tok.token_to_id(EOT)] = 0
    return n


def encode_to_file(tok, texts, path):
    """Encode documents, each followed by end-of-text, into a uint16 file; return it memory-mapped.
    "<|endoftext|>" inside a document is encoded as text, so only the appended id marks a document's end."""
    assert tok.get_vocab_size() <= 2**16, "uint16 holds token ids below 65,536"
    eot = tok.token_to_id(EOT)
    tok.encode_special_tokens = True    # despite its name: special tokens' text is encoded as ordinary text
    pieces = [np.array(e.ids + [eot], dtype=np.uint16) for e in tok.encode_batch(texts)]
    tok.encode_special_tokens = False
    out = np.memmap(path, dtype=np.uint16, mode="w+", shape=(sum(len(p) for p in pieces),))
    start = 0
    for p in pieces:
        out[start:start + len(p)] = p
        start += len(p)
    out.flush()
    return np.memmap(path, dtype=np.uint16, mode="r")


@dataclass
class Data:
    tokenizer: object
    train: np.ndarray        # uint16 token ids, memory-mapped
    val: np.ndarray
    token_bytes: np.ndarray  # bytes per token id
    val_bytes: int           # UTF-8 bytes of the validation documents


def prepare_data(path="fineweb-edu-sample.jsonl.gz", vocab_size=8192, val_share=0.05, out_dir=None):
    """Split the corpus by document, train the tokenizer on the training split, write both splits. The files
    go to a fresh temporary folder, removed at exit, unless out_dir is given: runs side by side never share."""
    train_docs, val_docs = split_documents(read_documents(path), val_share)
    tok = train_tokenizer([d["text"] for d in train_docs], vocab_size)
    if out_dir is None:
        out_dir = tempfile.mkdtemp(prefix="pretrain-")
        atexit.register(shutil.rmtree, out_dir, ignore_errors=True)
    train = encode_to_file(tok, [d["text"] for d in train_docs], os.path.join(out_dir, "train.bin"))
    val = encode_to_file(tok, [d["text"] for d in val_docs], os.path.join(out_dir, "val.bin"))
    val_bytes = sum(len(d["text"].encode("utf-8")) for d in val_docs)
    return Data(tok, train, val, token_bytes(tok), val_bytes)


class Loader:
    """Random windows of context + 1 tokens (they may cross document boundaries), drawn by the loader's own
    generator. Every rank draws the starts of the whole global batch and keeps its own slice, so ranks need
    no coordination and together see exactly the batch one process would. The generator's state is the
    loader's position: restored, a resumed run sees exactly the batches it would have."""

    def __init__(self, tokens, batch_size, context, seed=0, rank=0, world_size=1):
        assert batch_size % world_size == 0, "the global batch must split evenly over the ranks"
        self.tokens, self.batch_size, self.context = tokens, batch_size, context
        self.rank, self.world_size = rank, world_size
        self.rng = np.random.default_rng(seed)

    def next_batch(self):
        starts = self.rng.integers(0, len(self.tokens) - self.context, self.batch_size)
        local = self.batch_size // self.world_size
        starts = starts[self.rank * local:(self.rank + 1) * local]
        windows = np.stack([self.tokens[s:s + self.context + 1] for s in starts]).astype(np.int64)
        windows = torch.from_numpy(windows)
        return windows[:, :-1], windows[:, 1:]   # inputs, and targets shifted by one

    def state_dict(self):
        return {"rng": self.rng.bit_generator.state}

    def load_state_dict(self, state):
        self.rng.bit_generator.state = state["rng"]
```
```python
# --------------------------------------------------------------------------------------------- model

@dataclass
class GPTConfig:
    vocab: int = 8192
    context: int = 128
    width: int = 128
    layers: int = 4
    heads: int = 4
    kv_heads: int = 4           # fewer than heads: grouped-query attention
    hidden: int = 0             # MLP width; 0: 4 x width (relu), 8/3 x width rounded up to 32 (swiglu)
    norm: str = "rmsnorm-pre"   # "none", "layernorm-post" or "rmsnorm-pre"
    pos: str = "rope"           # "learned" or "rope"
    mlp: str = "swiglu"         # "relu" or "swiglu"
    tied: bool = True           # the output layer reuses the token embedding matrix
    bias: bool = False          # biases in the MLP, the LayerNorms and the output layer
    rope_base: float = 10000.0
    recompute: bool = False     # activation checkpointing: recompute each block in the backward pass


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return nn.RMSNorm(cfg.width, eps=1e-5)


def rope_tables(cfg):
    """Cosines and sines of the angles t x theta_i, theta_i = base^(-2i/head width), for every position t."""
    head_dim = cfg.width // cfg.heads
    theta = cfg.rope_base ** (-torch.arange(0, head_dim, 2, dtype=torch.float64) / head_dim)
    angles = torch.arange(cfg.context, dtype=torch.float64)[:, None] * theta
    return angles.cos().float(), angles.sin().float()


def rotate(x, cos, sin):
    """RoPE: turn each pair (x[2i], x[2i+1]) of a head's vector at position t through the angle t x theta_i."""
    c, s = cos[:x.size(-2)], sin[:x.size(-2)]
    x1, x2 = x[..., 0::2], x[..., 1::2]
    return torch.stack((x1 * c - x2 * s, x1 * s + x2 * c), dim=-1).flatten(-2)


class Attention(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.width % cfg.heads == 0 and cfg.heads % cfg.kv_heads == 0
        self.head_dim, self.rope = cfg.width // cfg.heads, cfg.pos == "rope"
        self.wq = nn.Linear(cfg.width, cfg.heads * self.head_dim, bias=False)
        self.wk = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wv = nn.Linear(cfg.width, cfg.kv_heads * self.head_dim, bias=False)
        self.wo = nn.Linear(cfg.heads * self.head_dim, cfg.width, bias=False)

    def forward(self, x, cos, sin):
        B, T, _ = x.shape
        # (B, heads, T, head_dim); -1 lets tensor parallelism give each rank a share of the heads
        q = self.wq(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        k = self.wk(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        v = self.wv(x).view(B, T, -1, self.head_dim).transpose(1, 2)
        if self.rope:
            q, k = rotate(q, cos, sin), rotate(k, cos, sin)   # queries and keys turn; values do not
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        return self.w2(F.silu(self.w1(x)) * self.w3(x))   # SwiGLU: a gated MLP


class Block(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        self.attn, self.mlp = Attention(cfg), MLP(cfg)
        self.norm1, self.norm2 = make_norm(cfg), make_norm(cfg)
        self.post = cfg.norm == "layernorm-post"

    def forward(self, x, cos, sin):
        if self.post:   # the original Transformer: normalise after each residual addition
            x = self.norm1(x + self.attn(x, cos, sin))
            return self.norm2(x + self.mlp(x))
        x = x + self.attn(self.norm1(x), cos, sin)   # pre-norm; with norm "none" the norms are identities
        return x + self.mlp(self.norm2(x))


class GPT(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        assert cfg.norm in ("none", "layernorm-post", "rmsnorm-pre") and cfg.pos in ("learned", "rope")
        assert cfg.mlp in ("relu", "swiglu")
        self.cfg = cfg
        self.tok_emb = nn.Embedding(cfg.vocab, cfg.width)
        self.pos_emb = nn.Embedding(cfg.context, cfg.width) if cfg.pos == "learned" else None
        self.blocks = nn.ModuleList(Block(cfg) for _ in range(cfg.layers))
        self.norm = make_norm(cfg) if cfg.norm == "rmsnorm-pre" else nn.Identity()   # final norm
        self.head = nn.Linear(cfg.width, cfg.vocab, bias=cfg.bias)
        if cfg.tied:
            self.head.weight = self.tok_emb.weight
        cos, sin = rope_tables(cfg)
        self.register_buffer("cos", cos, persistent=False)
        self.register_buffer("sin", sin, persistent=False)
        self.init_weights()

    def init_weights(self):
        """Normal(0, 0.02) matrices and embeddings; the two projections per block that write into the
        residual stream get 0.02 / sqrt(2L), so the stream's variance does not grow with depth (GPT-2).
        Biases start at 0 and norm gains at 1. Seed torch before building a model."""
        for name, p in self.named_parameters():
            if name.endswith("bias"):
                nn.init.zeros_(p)
            elif p.dim() == 1:
                nn.init.ones_(p)
            elif name.endswith(("attn.wo.weight", "mlp.w2.weight")):
                nn.init.normal_(p, 0.0, 0.02 / math.sqrt(2 * self.cfg.layers))
            else:
                nn.init.normal_(p, 0.0, 0.02)

    def num_params(self):
        return sum(p.numel() for p in self.parameters())   # a tied matrix is counted once

    def flops_per_token(self):
        """Training FLOPs per token: 6 per weight that multiplies (every matrix, the output layer included,
        but not the embedding lookups), plus 12 x L x width x T for the attention scores and the weighted
        sum of values (Kaplan et al., 2020; PaLM's MFU), counting the full T x T scores."""
        matmul = sum(p.numel() for n, p in self.named_parameters() if p.dim() == 2 and "emb" not in n)
        if self.cfg.tied:
            matmul += self.tok_emb.weight.numel()   # the shared matrix is also the output layer
        return 6 * matmul + 12 * self.cfg.layers * self.cfg.width * self.cfg.context

    def forward(self, idx):
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        return self.head(self.norm(x))   # logits


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


class Recompute(nn.Module):
    """New in Module 3: activation checkpointing for any part of a model. The wrapped module keeps only
    its inputs for the backward pass and runs again inside it."""

    def __init__(self, inner):
        super().__init__()
        self.inner = inner

    def forward(self, *args):
        return torch.utils.checkpoint.checkpoint(self.inner, *args, use_reentrant=False)


@torch.no_grad()
def generate(model, idx, n_new, temperature=1.0, top_k=None, seed=0):
    """Append n_new tokens to idx (batch, length), each drawn from the model's distribution at the last
    position, with the logits divided by the temperature and, if top_k is set, only the top_k likeliest."""
    gen = torch.Generator().manual_seed(seed)
    was_training = model.training
    model.eval()
    for _ in range(n_new):
        logits = model(idx[:, -model.cfg.context:])[:, -1].float() / temperature
        if top_k:
            logits = logits.masked_fill(logits < torch.topk(logits, top_k).values[:, -1:], float("-inf"))
        idx = torch.cat([idx, torch.multinomial(torch.softmax(logits, dim=-1), 1, generator=gen)], dim=1)
    model.train(was_training)
    return idx


# ------------------------------------------------------------------------------------------ training

@dataclass
class TrainConfig:
    steps: int = 300
    batch_size: int = 16        # sequences per micro-batch, over all ranks together
    accum: int = 1              # micro-batches per optimiser step
    lr: float = 3e-3
    schedule: str = "wsd"       # "wsd", "cosine" or "constant"
    warmup: int = 30
    decay_frac: float = 0.2     # WSD: the share of the steps spent decaying
    min_lr_ratio: float = 0.0   # the final learning rate as a share of lr
    weight_decay: float = 0.1
    beta1: float = 0.9
    beta2: float = 0.95
    clip: float = 1.0           # 0: no clipping (the gradient norm is still measured)
    z_loss: float = 0.0
    bf16: bool = False          # bfloat16 autocast for the forward pass
    fused: bool = False         # new in Module 3: AdamW's whole update in one fused kernel


def wsd(step, total, warmup, decay_frac=0.2, min_ratio=0.0):
    """Warmup-stable-decay: rise linearly over warmup steps, hold, then fall linearly towards min_ratio
    over the last decay_frac of the steps. Returns the multiplier of the peak learning rate."""
    if step < warmup:
        return (step + 1) / warmup
    decay_start = total - round(decay_frac * total)
    if step < decay_start:
        return 1.0
    return min_ratio + (1 - min_ratio) * (total - step) / (total - decay_start)


def cosine(step, total, warmup, min_ratio=0.0):
    """Linear warmup, then half a cosine from 1 down to min_ratio at the last step."""
    if step < warmup:
        return (step + 1) / warmup
    progress = (step - warmup) / max(1, total - 1 - warmup)
    return min_ratio + (1 - min_ratio) * 0.5 * (1 + math.cos(math.pi * progress))


def learning_rate(step, tc):
    if tc.schedule == "wsd":
        return tc.lr * wsd(step, tc.steps, tc.warmup, tc.decay_frac, tc.min_lr_ratio)
    if tc.schedule == "cosine":
        return tc.lr * cosine(step, tc.steps, tc.warmup, tc.min_lr_ratio)
    return tc.lr


def make_optimizer(model, tc):
    """AdamW with weight decay on the matrices of the linear layers only. Gains and biases are not
    decayed (decay would pull a gain towards 0, not 1), nor are embedding tables: AdamW decays every row
    at every step, while a row learns only when its token appears, so decay would erode rare tokens.
    With tied embeddings the shared matrix counts as an embedding."""
    decay, no_decay = [], []
    for name, p in model.named_parameters():
        (decay if p.dim() == 2 and "emb" not in name else no_decay).append(p)
    groups = [{"params": decay, "weight_decay": tc.weight_decay}, {"params": no_decay, "weight_decay": 0.0}]
    return torch.optim.AdamW(groups, lr=tc.lr, betas=(tc.beta1, tc.beta2), eps=1e-8,
                             fused=tc.fused or None)   # None: PyTorch's default, the for-loop on a CPU


def global_value(x):
    """A Python float from a tensor, a DTensor (gathered from its shards) or a number."""
    if hasattr(x, "full_tensor"):
        x = x.full_tensor()
    return float(x)


def clip_gradients(params, max_norm):
    """Scale all gradients down together if their global norm exceeds max_norm (0: never); return the norm
    before clipping. Unlike nn.utils.clip_grad_norm_, works with a mix of DTensors and plain tensors."""
    grads = [p.grad for p in params if p.grad is not None]
    norm = math.sqrt(sum(global_value(g.pow(2).sum()) for g in grads))
    if 0 < max_norm < norm:
        for g in grads:
            g.mul_(max_norm / (norm + 1e-6))
    return norm


def train_step(model, opt, loader, tc, step, measure=True):
    """One optimiser step: set the learning rate, accumulate gradients over tc.accum micro-batches, clip,
    update. Returns the step's statistics: mean cross-entropy, gradient norm before clipping, and the
    update-to-weight ratio of the matrices (|change| / |weights|), if measure is true."""
    lr = learning_rate(step, tc)
    for group in opt.param_groups:
        group["lr"] = lr
    loss = 0.0
    for i in range(tc.accum):
        x, y = loader.next_batch()
        last = i == tc.accum - 1
        # DDP all-reduces gradients in every backward pass; skip it but for the last micro-batch
        sync = contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync()
        with sync:
            with torch.autocast("cpu", dtype=torch.bfloat16, enabled=tc.bf16):
                logits = model(x)
            total, ce = lm_loss(logits, y, tc.z_loss)
            (total / tc.accum).backward()
        loss += ce.item() / tc.accum
    if dist.is_initialized():   # report the loss over all ranks' data
        t = torch.tensor(loss, dtype=torch.float64)
        dist.all_reduce(t)
        loss = t.item() / dist.get_world_size()
    grad_norm = clip_gradients(model.parameters(), tc.clip)
    matrices = [p for p in model.parameters() if p.dim() == 2]
    before = [p.detach().clone() for p in matrices] if measure else []
    opt.step()
    opt.zero_grad(set_to_none=True)
    stats = {"step": step + 1, "lr": lr, "loss": loss, "grad_norm": grad_norm}
    if measure:
        change = sum(global_value((p.detach() - b).pow(2).sum()) for p, b in zip(matrices, before))
        weight = sum(global_value(b.pow(2).sum()) for b in before)
        stats["update_ratio"] = math.sqrt(change / weight)
    return stats


def train(model, opt, loader, tc, start=0, stop=None, log_every=50, print_log=False):
    """Steps start to stop (default tc.steps) of a run. Returns one statistics dict per step, with the
    seconds since start; the update ratio is measured on logging steps only. Printed lines hold only
    reproducible numbers; timings vary from run to run and machine to machine."""
    history, t0 = [], time.perf_counter()
    for step in range(start, tc.steps if stop is None else stop):
        logging = (step + 1) % log_every == 0
        stats = train_step(model, opt, loader, tc, step, measure=logging)
        stats["seconds"] = time.perf_counter() - t0
        history.append(stats)
        if logging and print_log:
            print(f"step {stats['step']:4d}  loss {stats['loss']:.3f}  grad norm {stats['grad_norm']:.3f}  "
                  f"update/weight {stats['update_ratio']:.1e}  lr {stats['lr']:.1e}")
    return history


@torch.no_grad()
def evaluate(model, tokens, token_bytes, context, batch_size=16, max_windows=64):
    """Held-out loss over consecutive windows from the start of a split, the same every time: mean nats
    per token, and bits per byte (total bits over the bytes of text the targets stand for), which
    does not depend on the tokenizer. max_windows=None scores the whole split."""
    n = (len(tokens) - 1) // context
    n = n if max_windows is None else min(n, max_windows)
    was_training = model.training
    model.eval()
    nats, nbytes = 0.0, 0
    for first in range(0, n, batch_size):
        rows = range(first, min(n, first + batch_size))
        w = np.stack([tokens[r * context:r * context + context + 1] for r in rows]).astype(np.int64)
        x, y = torch.from_numpy(w[:, :-1]), torch.from_numpy(w[:, 1:])
        logits = model(x).float()
        nats += F.cross_entropy(logits.flatten(0, 1), y.flatten(), reduction="sum").item()
        nbytes += int(token_bytes[w[:, 1:]].sum())
    model.train(was_training)
    return {"loss": nats / (n * context), "bpb": nats / math.log(2) / nbytes, "tokens": n * context, "bytes": nbytes}


def save_checkpoint(path, model, opt, loader, step):
    """Everything a resumed run needs to continue exactly: weights, optimiser moments, the step (which
    fixes the learning rate), the loader's position and torch's random state."""
    torch.save({"model": model.state_dict(), "optimizer": opt.state_dict(), "loader": loader.state_dict(),
                "step": step, "torch_rng": torch.get_rng_state()}, path)


def load_checkpoint(path, model, opt, loader):
    """Restore a checkpoint into a freshly built model, optimiser and loader; return the step to resume at."""
    ck = torch.load(path, weights_only=True)
    model.load_state_dict(ck["model"])
    opt.load_state_dict(ck["optimizer"])
    loader.load_state_dict(ck["loader"])
    torch.set_rng_state(ck["torch_rng"])
    return ck["step"]
```
```python
def loss_of(model, x, y, bf16=False):
    """The forward pass of train_step: autocast around the model only, the loss in float32."""
    with torch.autocast("cpu", dtype=torch.bfloat16, enabled=bf16):
        logits = model(x)
    return lm_loss(logits, y)[0]


def counted_flops(model, x, y, bf16=False):
    """FLOPs of one forward and backward pass as FlopCounterMode counts them: the matrix products and
    attention kernels that ran, from their shapes. Every other operation counts 0."""
    with FlopCounterMode(display=False) as counter:
        loss_of(model, x, y, bf16).backward()
    model.zero_grad(set_to_none=True)
    return counter.get_total_flops()


def saved_bytes(run, module):
    """Bytes of the tensors autograd keeps from run() for the backward pass, each counted once. The
    module's parameters are not counted; the bf16 copies that autocast makes of them are."""
    params = {p.data_ptr() for p in module.parameters()}
    seen, total = set(), [0]

    def pack(t):
        key = (t.data_ptr(), t.numel(), t.dtype)
        if t.data_ptr() not in params and key not in seen:
            seen.add(key)
            total[0] += t.numel() * t.element_size()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        run()
    return total[0]


def build(cfg, mlp_only=False):
    torch.manual_seed(0)
    model = GPT(cfg)
    if mlp_only:                                 # checkpoint each block's MLP, not the whole block
        for block in model.blocks:
            block.mlp = Recompute(block.mlp)
    return model


def name(dtype):
    return str(dtype).removeprefix("torch.")


cfg = GPTConfig()
tokens = torch.randint(0, cfg.vocab, (16, cfg.context + 1), generator=torch.Generator().manual_seed(0))
x, y = tokens[:, :-1], tokens[:, 1:]
EXPLICIT = SDPBackend.MATH                       # attention as matrix products and a softmax

print("1. FLOPs per token, default model (L 4, d 128, T 128, V 8,192)")
f = build(cfg).flops_per_token()
attn = 12 * cfg.layers * cfg.width * cfg.context
print(f"   {'formula, 6 N_mm + 12 L d T':29s} {f:11,}  (attention {attn:,}, {attn / (f - attn):.1%} of the weights' term)")
for label, change, backend, mlp_only in (
        ("counted, fused attention", {}, None, False),
        ("counted, explicit attention", {}, EXPLICIT, False),
        ("counted, checkpointed MLPs", {}, None, True),
        ("counted, checkpointed blocks", dict(recompute=True), None, False)):
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        c = counted_flops(build(GPTConfig(**change), mlp_only), x[:2], y[:2]) // x[:2].numel()
    print(f"   {label:29s} {c:11,}  ({c / f - 1:+.1%})")
cfg124 = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
with torch.device("meta"):                       # shapes only: nothing is computed or stored
    m = build(cfg124)
    xm = torch.zeros(1, 1024, dtype=torch.long)
    c = counted_flops(m, xm, xm) // 1024
print(f"   124M model: {m.num_params():,} parameters; formula {m.flops_per_token():,}; counted on the meta device {c:,}")

print("2. Bytes kept for the backward pass, default model, batch 16 x 128")
for label, change, bf16, backend, mlp_only in (
        ("float32", {}, False, None, False),
        ("float32, explicit attention", {}, False, EXPLICIT, False),
        ("bf16 autocast", {}, True, None, False),
        ("float32, checkpointed MLPs", {}, False, None, True),
        ("float32, checkpointed blocks", dict(recompute=True), False, None, False),
        ("bf16, checkpointed blocks", dict(recompute=True), True, None, False)):
    m = build(GPTConfig(**change), mlp_only)
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        b = saved_bytes(lambda: loss_of(m, x, y, bf16), m)
    print(f"   {label:29s} {b / 2**20:6.1f} MiB")
torch.manual_seed(0)
block, (cos, sin) = Block(cfg124), rope_tables(cfg124)
h = torch.randn(1, 1024, 768, requires_grad=True)
copies = 2 * sum(p.numel() for p in block.parameters() if p.dim() == 2)   # bf16 copies of the weights
per_layer = []
for bf16, backend in ((False, None), (False, EXPLICIT), (True, None)):
    def run():
        with torch.autocast("cpu", dtype=torch.bfloat16, enabled=bf16):
            return block(h, cos, sin)
    with sdpa_kernel(backend) if backend else contextlib.nullcontext():
        b = saved_bytes(run, block) - cos.nbytes - sin.nbytes - (copies if bf16 else 0)
    per_layer.append(b // 1024)
print(f"   one block of the 124M model, per token: float32 {per_layer[0]:,} bytes, "
      f"explicit attention {per_layer[1]:,}, bf16 autocast {per_layer[2]:,}")

print("3. Fused attention against softmax(q k^T / sqrt(d_h) + causal mask) v, 4 query heads, 2 key-value heads")
for dtype in (torch.float64, torch.float32):
    g = torch.Generator().manual_seed(1)
    q = torch.randn(2, 4, 128, 32, generator=g, dtype=dtype)
    k = torch.randn(2, 2, 128, 32, generator=g, dtype=dtype)
    v = torch.randn(2, 2, 128, 32, generator=g, dtype=dtype)
    k4, v4 = k.repeat_interleave(2, dim=1), v.repeat_interleave(2, dim=1)   # each key-value head serves 2
    scores = q @ k4.transpose(-2, -1) / math.sqrt(32)
    causal = torch.ones(128, 128, dtype=torch.bool).tril()
    explicit = torch.softmax(scores.masked_fill(~causal, float("-inf")), dim=-1) @ v4
    fused = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=True)
    tol = 1e-12 if dtype == torch.float64 else 1e-5
    print(f"   {name(dtype)}: largest difference below {tol:.0e}: {(fused - explicit).abs().max().item() < tol}")
with torch.autocast("cpu", dtype=torch.bfloat16):
    low = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=True)
print(f"   under bf16 autocast: result in {name(low.dtype)}, largest difference from float32 below 0.02: "
      f"{(low.float() - explicit).abs().max().item() < 0.02}")

print("4. The same gradients? Default model, 8 sequences")
xs, ys = x[:8], y[:8]
for dtype in (torch.float64, torch.float32):
    m = build(cfg).to(dtype)
    loss_of(m, xs, ys).backward()
    whole = [p.grad.clone() for p in m.parameters()]
    m.zero_grad()
    for i in range(4):                           # m = 4 micro-batches of b = 2, each loss divided by 4
        (loss_of(m, xs[2 * i:2 * i + 2], ys[2 * i:2 * i + 2]) / 4).backward()
    worst = max(((p.grad - g).abs().max() / g.abs().max()).item() for p, g in zip(m.parameters(), whole))
    tol = 1e-12 if dtype == torch.float64 else 1e-5
    print(f"   accumulation, 4 x 2 against 8 at once, {name(dtype)}: every gradient within {tol:.0e} of its largest entry: {worst < tol}")
grads = {}
for label, change, bf16 in (("float32", {}, False), ("checkpointed", dict(recompute=True), False), ("bf16", {}, True)):
    m = build(GPTConfig(**change))
    loss = loss_of(m, xs, ys, bf16)
    loss.backward()
    grads[label] = (loss.item(), torch.cat([p.grad.flatten() for p in m.parameters()]))
(l32, g32), (lck, gck), (l16, g16) = grads.values()
print(f"   checkpointed blocks: loss and gradients identical, bit for bit: {l32 == lck and torch.equal(g32, gck)}")
print(f"   bf16 autocast: loss {l16:.4f} against {l32:.4f}; the gradient differs by "
      f"{((g16 - g32).norm() / g32.norm()).item():.1%} of its norm")
m = build(cfg)
loss_of(m, xs, ys).backward()
weights = []
for fused in (None, True):
    p0 = [p.detach().clone().requires_grad_() for p in m.parameters()]
    for p, src in zip(p0, m.parameters()):
        p.grad = src.grad.clone()
    opt = torch.optim.AdamW(p0, lr=3e-3, betas=(0.9, 0.95), eps=1e-8, weight_decay=0.1, fused=fused)
    for _ in range(3):
        opt.step()
    weights.append(torch.cat([p.detach().flatten() for p in p0]))
print(f"   AdamW, 3 steps, fused against PyTorch's default: weights within 1e-6: "
      f"{(weights[1] - weights[0]).abs().max().item() < 1e-6}")

print("5. Under bf16 autocast, default model")
m = build(cfg)
with torch.autocast("cpu", dtype=torch.bfloat16):
    stream = m.blocks[0](m.tok_emb(xs), m.cos, m.sin)
    logits = m(xs)
loss = lm_loss(logits, ys)[0]
loss.backward()
w = m.blocks[0].attn.wq.weight
print(f"   weights {name(w.dtype)}, residual stream {name(stream.dtype)}, logits {name(logits.dtype)}, "
      f"loss {name(loss.dtype)}, gradients {name(w.grad.dtype)}")

print("6. Twenty steps on the corpus, batch 8 x 128: float32 against bf16 autocast")
data = prepare_data()
held = {}
for bf16 in (False, True):
    tc = TrainConfig(steps=20, batch_size=8, warmup=5, bf16=bf16)
    m = build(cfg)
    opt = make_optimizer(m, tc)
    loader = Loader(data.train, tc.batch_size, cfg.context, seed=1)
    losses = [train_step(m, opt, loader, tc, s, measure=False)["loss"] for s in range(tc.steps)]
    held[bf16] = evaluate(m, data.val, data.token_bytes, cfg.context, max_windows=32)["loss"]
    print(f"   {'bf16   ' if bf16 else 'float32'}  training loss at steps 1, 10, 20: {losses[0]:.2f} {losses[9]:.2f} "
          f"{losses[19]:.2f}; held-out {held[bf16]:.3f} nats per token")
print(f"   held-out losses within 0.01 nats of each other: {abs(held[True] - held[False]) < 0.01}")
```
```output
1. FLOPs per token, default model (L 4, d 128, T 128, V 8,192)
   formula, 6 N_mm + 12 L d T     11,894,784  (attention 786,432, 7.1% of the weights' term)
   counted, fused attention       12,025,856  (+1.1%)
   counted, explicit attention    11,894,784  (+0.0%)
   counted, checkpointed MLPs     12,746,752  (+7.2%)
   counted, checkpointed blocks   13,533,184  (+13.8%)
   124M model: 123,587,328 parameters; formula 854,654,976; counted on the meta device 854,654,976
2. Bytes kept for the backward pass, default model, batch 16 x 128
   float32                        155.2 MiB
   float32, explicit attention    167.1 MiB
   bf16 autocast                  128.3 MiB
   float32, checkpointed MLPs     111.2 MiB
   float32, checkpointed blocks    71.1 MiB
   bf16, checkpointed blocks       72.6 MiB
   one block of the 124M model, per token: float32 66,616 bytes, explicit attention 112,648, bf16 autocast 44,088
3. Fused attention against softmax(q k^T / sqrt(d_h) + causal mask) v, 4 query heads, 2 key-value heads
   float64: largest difference below 1e-12: True
   float32: largest difference below 1e-05: True
   under bf16 autocast: result in bfloat16, largest difference from float32 below 0.02: True
4. The same gradients? Default model, 8 sequences
   accumulation, 4 x 2 against 8 at once, float64: every gradient within 1e-12 of its largest entry: True
   accumulation, 4 x 2 against 8 at once, float32: every gradient within 1e-05 of its largest entry: True
   checkpointed blocks: loss and gradients identical, bit for bit: True
   bf16 autocast: loss 9.0423 against 9.0424; the gradient differs by 0.6% of its norm
   AdamW, 3 steps, fused against PyTorch's default: weights within 1e-6: True
5. Under bf16 autocast, default model
   weights float32, residual stream float32, logits bfloat16, loss float32, gradients float32
6. Twenty steps on the corpus, batch 8 x 128: float32 against bf16 autocast
   float32  training loss at steps 1, 10, 20: 9.04 7.80 7.57; held-out 7.522 nats per token
   bf16     training loss at steps 1, 10, 20: 9.04 7.80 7.57; held-out 7.523 nats per token
   held-out losses within 0.01 nats of each other: True
```
:::

The counts agree with the examples to the last FLOP and byte. The levers that should change nothing change nothing beyond rounding: accumulation agrees to within rounding, checkpointing bit for bit, and fused AdamW to within $10^{-6}$, though not bit for bit. bf16 does change the numbers, by 0.6% of the gradient's norm and 0.001 nats of held-out loss after 20 steps: a different trajectory, not a worse one. Over longer runs the two drift further apart, so compare bf16 with float32 by the loss, not by the weights. Under every lever, the largest single item kept for the backward pass is the output layer's 64 MiB of float32 log-probabilities.

The harness below measures what the checked run cannot: tokens per second, MFU and, on a GPU, peak memory, as the median of whole steps after warm-up, with an optional profile written as a timeline. Its step is `train_step` without the host's waits. It needs the compute block's code. As written it runs the 124M model with every lever of this lesson on one H100; with `device = torch.device("cpu")` and your CPU's peak it runs on a CPU, and it was run here on the CPU only. Published runs say what to expect on GPUs: about 60% MFU for llm.c's GPT-2 small on A100s, while Module 9 plans with 40% on H100s. Switch the levers on one at a time and keep those that help on your device.

```python norun
import time

import torch
from torch.profiler import ProfilerActivity, profile


def fast_step(model, opt, loader, tc, step, device):
    """train_step without the host's waits: the loss stays on the device until it is read, and PyTorch's
    clip_grad_norm_ replaces clip_gradients, whose float() for every tensor waits for the GPU."""
    for group in opt.param_groups:
        group["lr"] = learning_rate(step, tc)
    loss = torch.zeros((), device=device)
    for _ in range(tc.accum):                                    # m micro-batches of b sequences
        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
        with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
            logits = model(x)
        total, ce = lm_loss(logits, y, tc.z_loss)
        (total / tc.accum).backward()
        loss += ce.detach() / tc.accum
    # clip 0 means no clipping, as in clip_gradients; clip_grad_norm_ with max_norm 0 would zero every gradient
    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))
    opt.step()
    opt.zero_grad(set_to_none=True)
    return loss, grad_norm                                       # tensors: read them when logging


def benchmark(model, opt, loader, tc, device, peak, steps=20, warmup=5, trace=None):
    """Median time of whole optimiser steps after warm-up, as tokens per second and MFU; peak is the
    device's dense FLOP/s at the precision used. With trace, profile three more steps."""
    sync = torch.cuda.synchronize if device.type == "cuda" else (lambda: None)
    for step in range(warmup):                 # compilation, memory allocation, first-call costs
        fast_step(model, opt, loader, tc, step, device)
    sync()
    times = []
    for step in range(warmup, warmup + steps):
        start = time.perf_counter()
        fast_step(model, opt, loader, tc, step, device)
        sync()                                 # wait for the GPU before reading the clock
        times.append(time.perf_counter() - start)
    seconds = sorted(times)[len(times) // 2]
    tokens = tc.batch_size * tc.accum * model.cfg.context
    print(f"median step {seconds * 1e3:.1f} ms: {tokens / seconds:,.0f} tokens/s, "
          f"MFU {tokens * model.flops_per_token() / seconds / peak:.1%}")
    if device.type == "cuda":
        print(f"peak memory {torch.cuda.max_memory_allocated() / 2**30:.2f} GiB")
    if trace:
        activities = [ProfilerActivity.CPU] + ([ProfilerActivity.CUDA] if device.type == "cuda" else [])
        with profile(activities=activities) as prof:
            for step in range(3):
                fast_step(model, opt, loader, tc, step, device)
            sync()
        key = "self_device_time_total" if device.type == "cuda" else "self_cpu_time_total"
        print(prof.key_averages().table(sort_by=key, row_limit=12))
        prof.export_chrome_trace(trace)        # the timeline: open it in Perfetto


# The 124M model with this lesson's levers on one H100 (989 TFLOP/s dense bf16). With b = 64 and m = 8 a
# step holds 512 sequences, the global batch of Module 9's plan, on one GPU instead of eight.
device = torch.device("cuda")
torch.manual_seed(0)
model = GPT(GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)).to(device)
tc = TrainConfig(steps=19_073, batch_size=64, accum=8, bf16=True, fused=True)
opt = make_optimizer(model, tc)               # before compiling: the optimiser holds the parameters
model = torch.compile(model)                  # Dynamo captures the graph, Inductor fuses the kernels
loader = Loader(data.train, tc.batch_size, model.cfg.context)
benchmark(model, opt, loader, tc, device, peak=989e12, trace="step.json")
```

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 4](../ai-systems/module_04_EN.html#execution) follows a kernel through a GPU's multiprocessors and tensor cores, and [its Module 5](../ai-systems/module_05_EN.html#tiling) tiles a matrix product, counts what [fusion](../ai-systems/module_05_EN.html#fusion) saves and follows [FlashAttention](../ai-systems/module_05_EN.html#flash) on the hardware. [Its Module 6](../ai-systems/module_06_EN.html#timers) times code honestly, summarises [variation](../ai-systems/module_06_EN.html#variation) and [computes MFU from a step time](../ai-systems/module_06_EN.html#mfu). [Foundation Models, Module 12](../llm/module_12_EN.html#memory) explains mixed precision and the 16 bytes per parameter and works out [the bill](../llm/module_12_EN.html#bill) that MFU sets. [AI Module 8](../ai/module_08_EN.html#s1) defines MFU and HFU for a budget and [counts a block's activations and checkpointing](../ai/module_08_EN.html#s8), and [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) covers the number formats and [mixed precision](../ai-maths/module_19_EN.html#mixed). [GPU Kernels with Triton, Module 1](../triton/module_01_EN.html#grid) writes GPU kernels by hand in Triton, the language `torch.compile` generates for GPUs, and tests them on a computer without one; [Module 2](../triton/module_02_EN.html#softmax) writes softmax and RMSNorm, [Module 3](../triton/module_03_EN.html#stages) reads what the compiler makes of a kernel and [Module 4](../triton/module_04_EN.html#tiles) writes the matrix product that runs on the tensor cores. [Its Module 10](../triton/module_10_EN.html#custom-op) registers a kernel as an operator that `torch.compile` captures in one graph, and counts what the boundary costs: Inductor can no longer fuse the residual addition into the norm, 4.84 GB more traffic in the forward pass of one micro-batch of the 124M model, 1.44 ms on an H100's roofline. In this series, Module 4 trains the modern decoder, Module 5 accumulates gradients across ranks with DDP, Module 6 shards the float32 state that autocast leaves alone, and Module 9 plans with the MFU measured here.

## Exercises {#exercises}

:::: exercise Three utilisations of one table row {#ex-3-1} ★
FlashAttention-2's Table 1 reports 225 TFLOP/s per A100 for a GPT-3-shaped model of 2.7 billion parameters ($L=32$, $d=2{,}560$) at a context of 8,192 tokens, counting $6N+12LdT$ with $N=2.7\times10^9$. What MFU is that on a 312 TFLOP/s GPU, and how many tokens per second per GPU? What MFU would the same run report counting $6N+6LdT$, as llm.c does now, and $6N$ alone?
::: solution
$f=6\times2.7\times10^9+12\times32\times2{,}560\times8{,}192=1.62\times10^{10}+8.05\times10^9=2.43\times10^{10}$ FLOPs per token: at this context, attention adds half as much again as the weights. 225 TFLOP/s is 72.1% of 312, and $225\times10^{12}/f\approx9{,}277$ tokens per second per GPU. Counting $6N+6LdT$, $f=2.02\times10^{10}$ and the same speed is 60.1% MFU; counting $6N$, 48.2%. One measured speed is 48%, 60% or 72% MFU. At long contexts the attention term decides the figure, so a reported MFU must come with its count.
```check
f27_ = 6*27*10**8 + 12*32*2560*8192
rounds(Float(6*27*10**8)/10**10, "1.62")
rounds(Float(12*32*2560*8192)/10**9, "8.05")
rounds(Float(f27_)/10**10, "2.43")
rounds(Rational(12*32*2560*8192, 6*27*10**8), "0.50")
rounds(Rational(225, 312)*100, "72.1")
r27_ = Rational(225*10**12, f27_)
rounds(r27_, "9277")
f27b_ = 6*27*10**8 + 6*32*2560*8192
rounds(Float(f27b_)/10**10, "2.02")
rounds(r27_*f27b_/(312*10**12)*100, "60.1")
rounds(r27_*6*27*10**8/(312*10**12)*100, "48.2")
```
:::
::::

:::: exercise Accumulating uneven micro-batches {#ex-3-2} ★★
A batch pads short documents and masks the padded targets (with `ignore_index`), so one step's two micro-batches hold 1,000 and 3,000 target tokens, with summed losses of 2,000 and 9,000 nats. (a) What loss does `train_step`'s rule, each micro-batch's mean divided by $m$, give, and what is the mean over the step's tokens? (b) By what factor does the rule weight each token's gradient, against the mean over tokens? (c) Write the correct accumulation. (d) A colleague drops the division by $m$ altogether, with $m=8$ and clipping at 1.0. What happens to a step whose true gradient norm is 0.3?
::: solution
(a) The micro-batch means are 2.0 and 3.0, so the rule gives $(2.0+3.0)/2=2.5$; the mean over the 4,000 tokens is $11{,}000/4{,}000=2.75$.

(b) A token's loss enters with weight $1/(m\,n_i)$ for a micro-batch of $n_i$ targets: $1/2{,}000$ in the first and $1/6{,}000$ in the second, against $1/4{,}000$ for the mean over tokens. The first micro-batch's tokens count twice as much as they should, the second's two-thirds as much.

(c) Count the targets of all the micro-batches first, sum the token losses, and divide by the total. Under DDP, all-reduce the count over the ranks before the backward passes, or each rank weights its tokens by its own count.
```python norun
def accumulate(model, batches):                  # m pairs (x, y), targets -100 where masked
    tokens = sum(int((y != -100).sum()) for _, y in batches)   # under DDP: all-reduce this count
    for x, y in batches:
        logits = model(x).float()
        loss = F.cross_entropy(logits.flatten(0, 1), y.flatten(), ignore_index=-100, reduction="sum")
        (loss / tokens).backward()
```
(d) The summed gradient is $m$ times the mean's, so the step logs a norm of 2.4, and clipping at 1.0 scales it by $1/2.4$, where the true norm, 0.3, should have been left alone. AdamW divides by the root of its second moment, so it hardly notices a constant factor, which is why the mistake can go unseen. But clipping now acts whenever the true norm exceeds $1/8$, on most steps of a typical run, and every logged gradient norm is 8 times too large.
```check
same(Rational(2000, 1000), 2)
same(Rational(9000, 3000), 3)
same((2 + 3)/Rational(2), Rational(5, 2))
same(Rational(2000 + 9000, 1000 + 3000), Rational(11, 4))
same(Rational(1, 2*1000), Rational(1, 2000))
same(Rational(1, 2*3000), Rational(1, 6000))
same(Rational(1, 2000)/Rational(1, 4000), 2)
same(Rational(1, 6000)/Rational(1, 4000), Rational(2, 3))
same(8*Rational(3, 10), Rational(12, 5))
holds(8*Rational(3, 10) > 1)
holds(Rational(3, 10) > Rational(1, 8))
```
:::
::::

:::: exercise Should the 124M model be checkpointed? {#ex-3-3} ★★★
Plan the 124M model ($L=12$, $d=768$, $d_{\rm ff}=2{,}048$, $h=12$, $V=50{,}304$, $T=1{,}024$, $N=123{,}587{,}328$) on one 80 GB H100, trained as the project trains: eager PyTorch under bf16 autocast with float32 weights. Use the compute block's 44,088 bytes per token per layer, the loss's float32 log-probabilities ($4V$ bytes per token; ignore the final norm's and the output layer's inputs, under 1%), 16 bytes per parameter of state plus 2 for the weights' bf16 copies, and Module 9's limit of 72 GB. (a) What is the largest micro-batch without checkpointing, and with every block checkpointed, keeping each block's float32 input and, during the backward pass, one block's tensors at a time? (b) Choose $b$ and $m$ as powers of two for $B=512$ in each case. (c) How many more FLOPs per token does checkpointing execute, counting the fused attention's recomputation in both cases, and if the GPU keeps the same rate of hardware FLOPs, what does it do to a 40% MFU? (d) Should the 124M run checkpoint?
::: solution
(a) Without checkpointing a token keeps $12\times44{,}088+4\times50{,}304=529{,}056+201{,}216=730{,}272$ bytes, 0.748 GB per sequence. The state and the copies take $18\times123{,}587{,}328$ bytes, 2.22 GB, leaving 69.78 GB: 93 sequences. Module 9's estimate, $12d+4d_{kv}+6d_{\rm ff}$ per layer, allowed 137. With checkpointing a token keeps $12\times4\times768=36{,}864$ bytes of block inputs and the 201,216 of log-probabilities, and one block's 44,088 while it is recomputed: 282,168 bytes, 0.289 GB per sequence, so 241 sequences.

(b) Without checkpointing $b=64$ and $m=8$; with it, $b=128$ and $m=4$.

(c) Without checkpointing a token costs $854{,}654{,}976+2LdT=873{,}529{,}344$ executed FLOPs, the second term the fused kernel's recomputed scores. Checkpointing adds 169,869,312: 1,043,398,656, 19.4% more. At the same rate of hardware FLOPs a step takes 19.4% longer, and the MFU falls from 40% to 33.5%.

(d) No. A micro-batch of 64 already gives every matrix product $64\times1{,}024=65{,}536$ rows, and llm.c reached about 60% MFU with that micro-batch on A100s, so a larger one buys little, while checkpointing would cost about a sixth of the run's speed. The log-probabilities are the better target: 28% of a sequence's saved bytes without checkpointing and 71% with it, 206 MB per sequence that a chunked loss never holds whole. Checkpointing pays when nothing else fits a useful micro-batch, as for larger models at long contexts.
```check
pt_ = 12*44088 + 4*50304
same(12*44088, 529056)
same(4*50304, 201216)
same(pt_, 730272)
rounds(Float(1024*pt_)/10**9, "0.748")
fixed_ = 18*123587328
rounds(Float(fixed_)/10**9, "2.22")
rounds(Float(72*10**9 - fixed_)/10**9, "69.78")
same(floor((72*10**9 - fixed_)/Rational(1024*pt_)), 93)
same(floor((72*10**9 - 16*123587328)/Rational(1024*(12*24576 + 4*50304))), 137)
same(12*4*768, 36864)
ptc_ = 36864 + 201216 + 44088
same(ptc_, 282168)
rounds(Float(1024*ptc_)/10**9, "0.289")
same(floor((72*10**9 - fixed_)/Rational(1024*ptc_)), 241)
same(64*8, 512)
same(128*4, 512)
holds(64 <= 93 < 128)
holds(128 <= 241 < 256)
hw0_ = 854654976 + 2*12*768*1024
same(hw0_, 873529344)
same(hw0_ + 169869312, 1043398656)
rounds(Rational(1043398656, hw0_)*100 - 100, "19.4")
rounds(40*Rational(hw0_, 1043398656), "33.5")
rounds(1 - Rational(hw0_, 1043398656), "0.16")
same(64*1024, 65536)
rounds(Rational(201216, pt_)*100, "28")
rounds(Rational(201216, ptc_)*100, "71")
rounds(Float(201216*1024)/10**6, "206")
```
:::
::::

## Check yourself {#quiz}

```quiz
? With the fused attention kernel, `FlopCounterMode` counts 12,025,856 FLOPs per token for the default model, where the formula gives 11,894,784. Why?
- [ ] The formula leaves out the output layer
- [x] The kernel recomputes the attention scores in its backward pass, and the counter counts the FLOPs that ran
- [ ] The counter also counts the elementwise operations
> The difference is $2LdT=131{,}072$ FLOPs per token: hardware FLOPs, which MFU leaves out.

? Under bf16 autocast, which of these stays in float32 in the project's model?
- [ ] The queries, keys and values
- [x] The residual stream, because adding a block's bf16 output to it promotes the sum to float32
- [ ] The logits
> The weights, gradients, optimiser state, norms and loss stay in float32 too; the logits come out in bf16, and `lm_loss` upcasts them.

? Activation checkpointing makes each step recompute part of the forward pass. Which utilisation counts that arithmetic?
- [ ] MFU
- [x] HFU
- [ ] Both
> MFU counts only the FLOPs the model needs, so recomputation lowers it once the step takes longer; HFU counts every FLOP executed.
```
