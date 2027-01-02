---
title: "Capstone: a faster 124M model"
part: 3
minutes: 95
needs: this series' Modules 5–10; [Pretraining in Practice, Modules 3](../pretrain/module_03_EN.html) and [12](../pretrain/module_12_EN.html)
lead: Put the series' kernels into Pretraining in Practice's 124M model behind one switch, test the swap from each operator up to three training steps, and estimate the trade-offs with a roofline model on an H100 before renting one.
goals:
  - Register each kernel pair as a `torch.library.custom_op` with a fake implementation, a traceable backward rule and an autocast rule where autocast would cast, behind a `use_triton` switch that keeps every parameter's name, so that `torch.compile` traces the model as one graph and a checkpoint loads into either version
  - Test the swap from the bottom up in fp32, each operator against PyTorch and `torch.library.opcheck`, then the model's loss and all 20 gradients within 1e-5 at the same weights, then three AdamW steps with the same losses to four decimals, and know which checks only a GPU can make
  - Account for one training step of the 124M model on an H100's roofline, part by part, 220 ms eager, 86 ms compiled and 98 ms with the kernels as written, and explain why the kernels gain over compiled PyTorch mainly the loss's memory, 14.8 GB down to 0.36 GB, plus what compile cannot fuse, such as RoPE inside attention
---

Eleven lessons wrote kernels and tested each in isolation. This one puts four of them to work in the model that Pretraining in Practice trains: its 124M decoder, with 12 layers of width 768, 12 heads of 64, a SwiGLU MLP 2,048 wide, an RMSNorm before each sublayer, RoPE, a context of 1,024 and an output layer tied to the embedding of 50,304 rows ([Pretraining in Practice, Module 4](../pretrain/module_04_EN.html#model)). RMSNorm (Modules 2 and 5), SwiGLU's activation (Modules 1 and 5), FlashAttention forward and backward (Modules 7 and 8) and the fused linear cross-entropy (Module 6) replace their PyTorch counterparts behind one switch. Two questions decide whether a team runs them. Is it still the same model? The checked run answers at toy size, from each operator up to three training steps, and the page lists the checks a GPU must add on the day. Is it faster? We estimate one H100 step of the full model with a roofline model. Under the assumptions below the kernels beat eager PyTorch and save memory, but take longer than an idealised compiled baseline. These are predictions. The page ends with a benchmark for one H100, the change to Pretraining in Practice's training script and a checklist for run day.

## One switch, four operators {#swap}

The baseline is compiled code. Pretraining in Practice's recipe compiles the model and the loss with `torch.compile` ([Module 12](../pretrain/module_12_EN.html#recipe)), so a kernel must enter the model without stopping the compiler, and must then beat what the compiler would have generated. Module 10 showed the way in: a **custom operator**. `torch.library.custom_op` turns a Python function into an operator that PyTorch dispatches like one of its own. The compiler does not look inside it; it traces around it, in one graph. Three registrations complete it. `register_fake` gives the shapes, dtypes and strides of the outputs, computed from those of the inputs, so that `torch.compile` can trace the operator with **fake tensors**, which carry metadata and no data, without launching anything. `register_autograd` gives the backward formula, and its `setup_context` decides what the forward pass keeps. For the first three operators, the backward formula calls a second custom operator, the backward kernel's, so that the compiler can trace the backward pass with fake tensors too, instead of meeting a kernel launch on a tensor that holds no data. For RMSNorm, as the compute block defines it:

```python norun
@torch.library.custom_op("triton_course::rmsnorm_fwd", mutates_args=())
def rmsnorm_fwd_op(x: Tensor, weight: Tensor, eps: float) -> tuple[Tensor, Tensor]:
    return rmsnorm_forward(x, weight, eps)


@rmsnorm_fwd_op.register_fake
def _(x, weight, eps):   # shapes, dtypes and strides only: torch.compile traces with tensors that hold no data
    rows, acc = x.numel() // x.shape[-1], torch_dtype(acc_type(x))
    return torch.empty_like(x, memory_format=torch.contiguous_format), x.new_empty(rows, dtype=acc)


@torch.library.custom_op("triton_course::rmsnorm_bwd", mutates_args=())
def rmsnorm_bwd_op(dy: Tensor, x: Tensor, weight: Tensor, rstd: Tensor) -> tuple[Tensor, Tensor]:
    sms = torch.cuda.get_device_properties(x.device).multi_processor_count if x.is_cuda else None
    return rmsnorm_backward(dy, x, weight, rstd, programs=sms)   # on a GPU one program per SM, as Liger launches


@rmsnorm_bwd_op.register_fake
def _(dy, x, weight, rstd):
    return torch.empty_like(x, memory_format=torch.contiguous_format), torch.empty_like(weight)


def _rmsnorm_setup(ctx, inputs, output):
    x, weight, eps = inputs
    ctx.mark_non_differentiable(output[1])   # auxiliary inverse RMS
    ctx.save_for_backward(x, weight, output[1])   # x, the gain and 1/rms per row


def _rmsnorm_backward(ctx, dy, drstd):
    x, weight, rstd = ctx.saved_tensors
    return (*rmsnorm_bwd_op(dy, x, weight, rstd), None)


rmsnorm_fwd_op.register_autograd(_rmsnorm_backward, setup_context=_rmsnorm_setup)
```

The library's launchers are called unchanged; the operators wrap them where Module 5 wrapped them in `torch.autograd.Function`s. The auxiliary inverse RMS and attention log-sum-exp are marked non-differentiable. SwiGLU and attention follow the same pattern:

| Operator | Inputs → outputs | Keeps for backward |
|---|---|---|
| `rmsnorm_fwd` | $x$, $w$ → $y$, $1/\mathrm{rms}$ | $x$, $w$, $1/\mathrm{rms}$ |
| `swiglu_fwd` | $a$, $b$ → out | $a$, $b$ |
| `flash_fwd` | $Q$, $K$, $V$ → $O$, $L$ | $Q$, $K$, $V$, $O$, $L$ |
| `linear_cross_entropy` | $x$, $W$, targets → loss, CE, $dx$, $dW$ | $dx$, $dW$ |

The loss needed a choice. Module 6's in-place kernel writes the gradient over the logits. A custom operator can declare that it mutates an input, but then it cannot have an autograd formula: PyTorch 2.16 refuses with "Cannot register autograd formula for non-functional operator" (`torch/_library/custom_ops.py`), and a functional version would have to copy the logits first, which gives the saving back. The fused linear cross-entropy is functional as it stands. It takes the hidden states, the output matrix and the targets, and returns the loss, the cross-entropy and the two gradients it computed on the way, which `setup_context` keeps. `setup_context` also marks those last three outputs as taking no gradient, as the library's Function marks the cross-entropy: otherwise a backward pass started from the cross-entropy would return zeros without an error. The backward formula only scales the two gradients by the incoming gradient. The library's autograd Function skips that multiplication when the incoming gradient is 1, which it learns with `.item()`; a backward that the compiler traces with fake tensors cannot read a value, so the operator always multiplies. Compiled under autocast, we assume Inductor folds the multiplication into the casts of $dx$ and $dW$ back to fp32, which run anyway; uncompiled, it is a pass over both estimated at 0.11 ms per step of the full model. Because it needs the hidden states and the matrix rather than the logits, the loss moves into the model: `GPT.forward(idx, targets, z_loss)` returns `(loss, ce)` as `lm_loss` does, and the logits when no targets are given.

The launcher checks target shape, storage, device and range before using any target as an address offset. It accepts int32 or int64 and raises `ValueError` if every target is ignored. Reading a device flag and the valid count synchronises the host with the GPU. For timed training, validate on the CPU during batching and pass the checked count to the kernel, or include that cost in the timing.

The switch is one field. `GPTConfig` gains `use_triton`. With it set, each norm is a small `RMSNorm` module that keeps its gain as `weight`, the name `nn.RMSNorm` uses; `Attention` calls the attention operator in place of `scaled_dot_product_attention`; `MLP` calls the SwiGLU operator; and `forward` calls the loss operator. No parameter is added, removed or renamed, so `load_state_dict` moves weights between the two versions. Resuming a full checkpoint also requires compatible configuration and optimiser state. Test the **fallback path** on the intended batch size. This comparison uses a bias-free output layer and no ignored targets.

Two things need care where PyTorch hands a tensor to a kernel. The first is the dtype. Autocast casts an operation's inputs only if the operation is on one of its lists, and a custom operator is on none: inside an autocast region it runs in whatever dtypes arrive. On CUDA, PyTorch 2.16's autocast puts `linear` and `scaled_dot_product_attention` on its lower-precision list (`autocast_mode.h`), so the PyTorch model's output layer and attention run in bf16, even though RoPE's fp32 tables have promoted the queries and keys to fp32 ([Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels)). [`register_autocast`](https://docs.pytorch.org/docs/2.16/library.html#torch.library.register_autocast), also in `torch.library`, gives the attention and loss operators the same **autocast rule**: in an autocast region, their floating-point inputs are cast to bf16 before the operator runs, with autocast switched off inside. The rule fixes bf16 even if the surrounding region requests fp16. The norms need no rule, since PyTorch runs them in fp32 as well, and SwiGLU's inputs arrive in bf16 from the products. The second is the layout. The library's attention kernels take and return contiguous tensors of shape (B, H, T, D). The values leave their projection as a transposed view, so the model copies them; the output's gradient arrives transposed, so the backward operator copies it; and the values' gradient leaves the backward kernel contiguous, where the projection's backward pass needs the transposed layout, so we budget a copy back. That makes three **layout copies** per layer. For the selected fused PyTorch path we assume that the last dimension is contiguous, a check in PyTorch 2.16's `sdp_utils.cpp` that the transposed views pass as they are, and that its backward pass returns each gradient in its input's layout (`empty_like` in the meta functions of `torch/_meta_registrations.py`); the third section counts what the three copies cost. Three settings matter only on a GPU: the cross-entropy kernel runs with 32 warps, Liger's choice on Hopper (Module 6); RMSNorm's backward kernel runs with one program per multiprocessor, as Liger launches it (Module 5); and the fused loss accumulates each chunk's contribution to $dW$ in place using bf16 operands and an fp32 accumulator, with `torch.addmm` and `out_dtype=torch.float32`, as Liger does on a GPU (Module 6), where a plain addition would make a bf16 and an fp32 temporary of $V\times d$ per chunk. The interpreter ignores the first two, and PyTorch 2.16 implements the third only on CUDA.

::: example What the switch frees
For one micro-batch of the 124M model, $b=64$ sequences of 1,024 tokens, 65,536 in all, the eager loss with the z-loss holds $22V$ bytes per token at its peak, 72.5 GB, and the loss compiled with the model held about $4.5V$ on a CPU, 14.8 GB (Pretraining in Practice, Module 12). The fused linear cross-entropy takes the tokens in chunks of $2^{\lceil\log_2\lceil65{,}536/66\rceil\rceil}=1{,}024$, 64 chunks, so it holds one chunk's logits, $1{,}024\times50{,}304\times2$ bytes, 103.0 MB, beside $dx$ in bf16, 100.7 MB, and $dW$ accumulated in fp32 in place, 154.5 MB: 0.358 GB in all, where the library's branch for mixed dtypes would add 0.232 GB of temporaries. With Pretraining in Practice's count for the compiled blocks, 27,704 bytes per token per layer, and 18 bytes per parameter for the weights, gradients, Adam's moments and autocast's bf16 copies, the step's peak is 96.5 GB with the eager loss, 38.8 GB compiled and 24.4 GB with the kernel. Under Pretraining in Practice's limit of 72 GB a GPU then fits 47, 121 and 202 sequences, so micro-batches of 32, 64 and 128 as powers of two. One GPU accumulating the recipe's batch of 512 sequences takes 4 micro-batches of 128 instead of 8 of 64. Uncompiled, the scaling pass of the operator's backward reads and writes $dx$ and $dW$ in bf16, 356 MB, 0.11 ms at 3.35 TB/s.

Recompute the chunk size at each candidate batch. At 202 and 203 sequences each chunk holds 4,096 tokens, giving peaks of 71.875 and 72.217 GB. These are estimates for the listed buffers. Actual peaks depend on tensor lifetimes, temporary casts, workspaces, allocator behaviour and distributed training buffers. The CPU measurements extrapolate to the target shapes and dtypes. Profile before raising the batch size.
```check
N_, V_, d_, L_, P_ = 65536, 50304, 768, 12, 123587328
same(64*1024, N_)
rounds(Float(22*V_*N_)/10**9, "72.5")
rounds(Rational(9, 2)*V_*N_/10**9, "14.8")
same(ceiling(Rational(V_, d_)), 66)
same(ceiling(Rational(N_, 66)), 993)
same(2**ceiling(log(993, 2)), 1024)
same(Rational(N_, 1024), 64)
rounds(Float(1024*V_*2)/10**6, "103.0")
rounds(Float(N_*d_*2)/10**6, "100.7")
rounds(Float(V_*d_*4)/10**6, "154.5")
fused_ = 1024*V_*2 + N_*d_*2 + V_*d_*4
rounds(Float(fused_)/10**9, "0.358")
rounds(Float(V_*d_*(2 + 4))/10**9, "0.232")
blk_ = 16*d_ + 4*d_ + 6*2048 + 4*12 + 8
same(blk_, 27704)
base_ = 18*P_ + N_*L_*blk_
rounds((base_ + 22*V_*N_)/Float(10**9), "96.5")
rounds((base_ + Rational(9, 2)*V_*N_)/Float(10**9), "38.8")
rounds((base_ + fused_)/Float(10**9), "24.4")
same(floor((72*10**9 - 18*P_)/Rational(1024*(L_*blk_ + 22*V_))), 47)
same(floor((72*10**9 - 18*P_)/Rational(1024*(L_*blk_) + 1024*Rational(9, 2)*V_)), 121)
def fused_peak_(b_):
    n_ = 1024*b_
    c_ = 2**ceiling(log(ceiling(Rational(n_, 66)), 2))
    return 18*P_ + n_*(L_*blk_ + 2*d_) + 4*V_*d_ + 2*V_*c_
same([2**ceiling(log(ceiling(Rational(b_*1024, 66)), 2)) for b_ in (202, 203)], [4096, 4096])
holds(fused_peak_(202) <= 72*10**9)
holds(fused_peak_(203) > 72*10**9)
rounds(fused_peak_(202)/Float(10**9), "71.875")
rounds(fused_peak_(203)/Float(10**9), "72.217")
same([2**floor(log(n_, 2)) for n_ in (47, 121, 202)], [32, 64, 128])
rounds(Float(fused_)/10**9, "0.36")
rounds((base_ + fused_)/Float(10**9), "24")
rounds((base_ + Rational(9, 2)*V_*N_)/Float(10**9), "39")
same(Rational(d_, 12), 64)
same(Rational(512, 128), 4)
same(Rational(512, 64), 8)
rounds(Float(2*(N_*d_*2 + V_*d_*2))/10**6, "356")
rounds(2*(N_*d_*2 + V_*d_*2)/(Rational(335, 100)*10**12)*1000, "0.11")
```
:::

## A suite from operators to training {#suite}

Test the swap from the bottom up, so that a failure points at one piece. First each operator against PyTorch at the model's shapes, then the whole model at the same weights, then the compiled model, then a few training steps. The main tests use fp32. Reduction order, rounding and elementary function implementations can differ, so the tolerance is Module 5's: within $10^{-5}$ of the largest entry of each output and each gradient. The checked run uses a toy configuration of the same architecture, $L=2$, $d=64$, four heads of 16, $d_{\rm ff}=192$, $V=512$, $T=64$ and micro-batches of 2, because the interpreter runs each program instance in Python, one after another (Module 1).

The operators come first. RMSNorm, SwiGLU, attention and the loss agree with PyTorch on the tested outputs and input gradients. The largest relative error rounds to $5\times10^{-7}$ when normalised by the largest absolute entry in its reference tensor. Attention is tested at $T=100$, so that the second block of queries streams two blocks of 64 keys, the second partly past the end: the online softmax rescales and the masks act, where the model's own $T=64$ fills one block. Then `torch.library.opcheck` tests each operator's registration, with inputs that require gradients. Its four tests, as PyTorch 2.16's docstring lists them: `test_schema` checks that the operator does what its schema declares, here that it mutates nothing and returns new tensors; `test_autograd_registration` that its autograd formula is registered through `register_autograd`; `test_faketensor` that the fake implementation gives the same sizes, strides, dtypes and devices as the real one; and `test_aot_dispatch_dynamic` that outputs and gradients agree between eager mode and compilation with dynamic shapes, backward pass included. All four pass for all four operators. SwiGLU's case passes transposed inputs, on which a fake implementation that copied its input's strides, while the real operator returns a contiguous tensor, fails `test_faketensor`; on contiguous inputs the same mistake passes all four tests. The fakes here ask for `torch.contiguous_format`.

The model comes next. The two versions are built in a single seeded run and the Triton one loads the PyTorch one's `state_dict`, so they hold the same weights. Their losses agree to the printed digits, and their 20 gradients, one per parameter tensor with the tied matrix counted once, agree within $10^{-6}$ of each tensor's largest entry, the largest error being $5.2\times10^{-7}$. `torch._dynamo.explain` then traces the Triton version, loss included, as 1 graph with no graph break, holding 10 custom operators: 5 norms, 2 attentions, 2 activations and the loss. Compiled with the `aot_eager` backend and `fullgraph=True`, so that any break would be an error, its forward and backward passes again match PyTorch's gradients within tolerance. `aot_eager` runs AOTAutograd, the stage that traces the backward pass with fake tensors, and then executes the graph without generating code. Inductor's code generation is for the GPU run: compiling the default model's step took 26 to 39 s on this CPU (Pretraining in Practice, Module 3).

Training last. From the same weights, on the same three batches, with AdamW at a learning rate of $3\times10^{-3}$ and the recipe's z-loss and clipping, both versions report the same cross-entropy to four decimals at every step. Their weights agree less closely than their gradients did: a maximum relative error of about $8\times10^{-4}$ using each tensor's largest absolute entry, the largest difference being 1.1% of the learning rate, in the second block's last projection, `w2` (example below). Its size can depend on the seed. One possible explanation is the few entries whose gradients are near AdamW's $\epsilon$. That is why Pretraining in Practice compares bf16 with fp32 by the loss, not the weights, and why this suite does the same. Last, a forward pass under CPU autocast checks the autocast rules: using the two sets of weights after training, the observed losses differ by less than 0.01. That run tests the casts and not bf16 arithmetic, which the interpreter gets wrong; the kernels widen bf16 to fp32 after loading, and Module 11 shows the bugs.

What the interpreter cannot check, a GPU must, before the run and in its first steps. bf16 itself: the interpreter's bf16 arithmetic is wrong and its stores truncate (Module 11). TF32: on an H100, `tl.dot` on fp32 operands can reduce precision to TF32, possibly by truncation, unless told otherwise, so an fp32 test of the attention kernels there may need a tolerance near $10^{-3}$, not $10^{-5}$ (Module 4). Races and atomics: the interpreter runs one program at a time (Module 5); none of these kernels uses an atomic in this configuration, since RMSNorm's weight gradient is reduced in two stages and the attention backward needs no atomics (Module 8). Masks against real memory: the interpreter checks no bounds, so the forward kernels' masks were tested against poisoned buffers when they were written (Modules 1, 2, 6 and 7), but the backward kernels' only by comparison at lengths that leave a partial block, as here. And speed, which the third section predicts and only a GPU measures. The run-day checklist after the compute block turns these into steps.

::: example Why the weights drift more than the gradients
For the first step of [AdamW](https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html), the bias-corrected moments are $\hat m=g$ and $\hat v=g^2$ for the gradient $g$ after clipping. With initial weight $w_0$ and decay coefficient $\lambda=0.1$ in this test, the full update is
$$
\Delta w=-\eta\lambda w_0-\eta\,\frac{g}{\lvert g\rvert+\epsilon}.
$$
The decay terms cancel when both versions start from the same weights. For $\lvert g\rvert\gg\epsilon=10^{-8}$ the adaptive term is approximately $-\eta$ times the sign of $g$. A small error relative to a tensor's largest entry, even below $10^{-6}$, can still matter for a tiny gradient. An entry whose gradient is $10^{-8}$ in one version and $1.1\times10^{-8}$ in the other, as rounding can make it when the terms of a sum nearly cancel, has an adaptive displacement of $0.5\,\eta$ in one and $0.524\,\eta$ in the other: a difference of 2.4% of the learning rate, $7.1\times10^{-5}$ at $\eta=3\times10^{-3}$. The compute block's largest difference after three steps, $3.4\times10^{-5}$, is 1.1% of the learning rate. Later steps divide the bias-corrected first moment by the square root of the bias-corrected moving average of $g^2$ plus $\epsilon$ outside the root. This can damp the effect. Compare the loss trajectories too.
```check
eta_, eps_ = Rational(3, 1000), Rational(1, 10**8)
g1_, g2_ = Rational(1, 10**8), Rational(11, 10**9)
same(g1_/(g1_ + eps_), Rational(1, 2))
w0_, decay_ = Rational(1, 5), Rational(1, 10)
step1_ = -eta_*decay_*w0_ - eta_*g1_/(g1_ + eps_)
step2_ = -eta_*decay_*w0_ - eta_*g2_/(g2_ + eps_)
same(step1_, Rational(-156, 100000))
same(step1_ - step2_, eta_*(g2_/(g2_ + eps_) - g1_/(g1_ + eps_)))
rounds(g2_/(g2_ + eps_), "0.524")
rounds((g2_/(g2_ + eps_) - g1_/(g1_ + eps_))*100, "2.4")
rounds((g2_/(g2_ + eps_) - g1_/(g1_ + eps_))*eta_, "7.1e-5")
rounds(Rational(34, 10**6)/eta_*100, "1.1")
holds(Rational(52, 10**8) < Rational(1, 10**6))
same(1 + 2*(4 + 3 + 2) + 1, 20)
same(2*2 + 1 + 2 + 2 + 1, 10)
same(512*64 + 2*(4*64*64 + 3*64*192 + 2*64) + 64, 139584)
same(Rational(64, 4), 16)
same(32*ceiling(Rational(8*64, 3*32)), 192)
same(ceiling(Rational(100, 64)), 2)
same(100 - 64, 36)
```
:::

**What should repeat?** On Linux arm64 with Python 3.12 the largest scaled error across the 20 parameter gradients was $6.9\times10^{-7}$, on a different parameter from the run below. The largest weight difference after three steps was $2.4\times10^{-5}$, or 0.8% of the learning rate. Both runs passed the same gradient tolerance and matched all three printed cross-entropies. Compare those checks before comparing the last digits.

## What the kernels can gain {#speed}

Take one training step of the recipe on one of its eight H100s: a micro-batch of 64 sequences of 1,024 tokens under bf16 autocast, forward and backward passes, the optimiser step, with DDP's all-reduce overlapped and left out. Put each part on the roofline, its bytes at 3.35 TB/s or its FLOPs at 989 TFLOP/s, whichever takes longer, and add the parts. This is an optimistic estimate under a serial cost model (Module 9). Real kernels can overlap, reuse cached data, move extra bytes or lose time to launches. The sum is no universal lower bound. We model three versions. **Eager PyTorch** runs each operator as PyTorch dispatches it. **Compiled PyTorch** is Inductor at its best: each run of elementwise work between two matrix products fused into one kernel that reads its inputs and writes its outputs once. Two relevant PyTorch 2.16 options are `online_softmax`, which finds a softmax's maximum and sum in one pass, and `mix_order_reduction`, which can fuse reductions of one tensor along different dimensions, such as a norm's per-row and per-column sums in its backward pass, into one kernel (`torch/_inductor/config.py` and `scheduler.py`). The **Triton version** is the model with this lesson's switch, compiled, so that Inductor fuses what lies between the custom operators. The parts:

- **Weight products.** Six FLOPs per weight that multiplies, per token: Pretraining in Practice's 854,654,976 FLOPs per token less attention's 113,246,208, so 741,408,768. The model charges all three versions 49.13 ms at peak throughput. This assumes equally efficient products even when the output projection is split into chunks. The MFU convention counts the full attention square, while the attention FLOP estimate below uses causal pairs.
- **Attention.** Module 8's counts for one layer: forward 405.8 MB and 103.2 GFLOP, backward 1,324.4 MB and 361.1 GFLOP with the library's seven products. At the assumed byte counts, bandwidth sets both times, 121.1 µs and 395.3 µs. Holding traffic fixed while reducing the backward pass to five products as in FlashAttention-2 leaves the estimate at 6.20 ms for 12 layers. Real kernels can move different amounts of data. [PyTorch selects the attention backend](https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.scaled_dot_product_attention.html) according to device, software versions, settings and input constraints. A cuDNN preference in `check_prefer_cudnn_attention` in `sdp_utils.cpp` does not guarantee that backend runs.
- **Norms**, 25 of them: two per block and one before the head. On CUDA, PyTorch 2.16's `F.rms_norm` calls the fused `_fused_rms_norm` when the input and the gain share a dtype (`rms_norm_symint` in `layer_norm.cpp`), as they do in fp32 here: the forward pass reads $x$ and writes $y$ and $1/\mathrm{rms}$, $8d+4$ bytes per token, and the backward pass computes $dx$ in one kernel and the gain's gradient in another, each reading $dy$ and $x$ (`layer_norm_kernel.cu`), $20d+8$. The six operators forward and fourteen backward that Modules 2 and 5 counted are the CPU's decomposition. Compiled, each norm joins the residual addition before it and the cast to bf16 after it, and in the backward pass the sum of the gradients from the $k$ products that read its output and the addition into the residual stream's gradient. The Triton version keeps the norm kernels and lets Inductor make the additions and casts around them, as separate kernels. For simplicity we use the same pattern for all 25 norms. The first has no preceding residual addition and the last has no direct residual bypass. We omit small auxiliary reductions and workspace costs.
- **Other elementwise work.** Eager: what the compute block counts on this CPU for one block, 87 operators and 329,728 bytes per token, $429.33d$: RoPE, SwiGLU's activation, the residual additions, autocast's casts each way, the additions that accumulate the residual stream's gradient, and three layout copies. These CPU counts serve as a proxy for the corresponding CUDA work, whose dispatches may differ. Compiled: SwiGLU's activation, $16d_{\rm ff}$ bytes per token forward and backward (Module 5); RoPE, reading and writing $q$ and $k$ each way, $16d$ (Module 8); and one copy retained in this model, $4d$: attention writes its output in the layout of the queries, which RoPE's `torch.stack` leaves contiguous as (B, H, T, D) (`alloc_with_matching_layout` in `torch/_meta_registrations.py`), and the output projection reads it as (B, T, d), a copy between two external kernels that is also one of the eager count's three. Triton: the same, plus the three copies of the first section, $12d$.
- **Loss.** Eager: `lm_loss`'s 22 operators, 76 bytes per logit (the counter finds 84.04, but `nll_loss` and its backward are handed all the log-probabilities and touch one per row). Compiled at best, and with the kernel: three passes over the bf16 logits, 6 bytes per logit, 5.90 ms (Module 6). That 5.90 ms covers the loss passes only. The matrix products are counted separately. Chunking can require repeated reads of the output weights and repeated updates of the fp32 weight gradient.
- **AdamW and the weights' casts.** Fused AdamW moves 28 bytes per parameter (Pretraining in Practice, Module 3), and autocast casts each weight to bf16 and its gradient back, 12 bytes per weight: 1.48 ms in all three.

| Part (ms) | Eager | Compiled | Triton |
|---|---|---|---|
| Weight products | 49.13 | 49.13 | 49.13 |
| Attention | 6.20 | 6.20 | 6.20 |
| Norms | 10.52 | 11.60 | 22.12 |
| Other elementwise | 77.59 | 11.30 | 13.46 |
| Loss | 74.83 | 5.90 | 5.90 |
| AdamW, casts | 1.48 | 1.48 | 1.48 |
| Step | 219.74 | 85.61 | 98.29 |

(Compiled and Triton count each norm with its addition and casts; eager counts those among the other elementwise work.) In this model, relative to eager PyTorch the kernels take 55.3% off the step, almost all of it from the loss and the elementwise chains. They add 14.8% to the idealised compiled step time. These are changes in elapsed time. For throughput at a fixed batch, invert the time ratios. The original recipe compiles the loss separately, while this benchmark compiles it with the model. The norms explain most of it: 22.12 ms against 11.60. A custom operator is a **fusion wall**: Inductor runs it as an external kernel that it neither looks into nor fuses with anything, so the residual addition before each norm and the cast after it, which compiled code folds into the norm's own kernel, become kernels of their own, and the norm writes its output in fp32 for the cast to read back. The three attention copies add 2.16 ms. Module 10 counted one part of this, the sum written by the addition and read back by the norm in the forward pass, 1.44 ms per micro-batch; the casts and the backward pass bring the wall's cost to 10.52 ms. Its `triton_op` lets Inductor see the kernel inside an operator, but Inductor still fuses nothing into a user kernel unless an option that is off by default is switched on, and then only an operation on the output of a kernel with a single store (Module 10); a `custom_op` stays opaque. The compiled column is Inductor's best case. Where real compiled code makes extra passes, the gap narrows, and only the benchmark below can say by how much.

What would make the kernels win? Three changes, each counted in the compute block. One operator that takes the residual addition and the norm together and writes its output in bf16 removes 9.07 ms; it cannot match compiled code exactly, because an operator receives the gradients of the products that read its output already summed, a sum that Inductor folds into its own norm kernel (Exercise 12.2). Attention kernels that read $V$ and $dO$ through their strides and write $dV$ in $V$'s layout remove the copies, 2.16 ms, and bring the step to 87.05 ms, 1.7% above compiled PyTorch: what is left is Exercise 12.2's sums of gradients, 1.44 ms. Only the third changes the work inside the external attention kernel: RoPE inside the attention kernels, Module 8's variant, which the library does not include, removes the separate rotation, 2.88 ms, if the kernels also read $Q$ and $K$ and write their gradients in the projections' layout, and takes the step to 84.17 ms, 1.7% below compiled PyTorch. For this model, at this context, the clearest predicted gain is memory: the loss's 14.8 GB down to 0.36 GB, room for twice the micro-batch (first section). The step on the roofline also shows where the time is: 49.13 ms of a step of 85.61 are matrix products, which a kernel library leaves to cuBLAS, as Liger Kernel does (Module 6), and attention is 7.2% of it.

Published results use different baselines. Liger Kernel's authors fine-tuned five models on 4 A100 80 GB GPUs with Alpaca, in bf16 with AdamW, at sequences of 512 tokens, and measured after 20 steps, with the standard error over 5 runs: LLaMA 3-8B at a batch of 64 gained "a 42.8% increase in throughput, coupled with a 54.8% reduction in GPU memory usage"; Qwen2 at 48 gained 25.5% and 56.8%, Gemma at 48 11.9% and 51.8%, Mistral at 128 27% and 21%, and Phi3 at 128 17% and 13% ([Hsu and others, 2024](https://arxiv.org/pdf/2410.10989#page=10)). Their comparison is with Hugging Face's implementations; the paper names `torch.compile` only among related work and reports no compiled baseline. For attention the same pattern holds across context lengths. On 8 A100s, FlashAttention-2's Table 1 has a GPT-3-shaped model of 1.3 billion parameters training at 142 TFLOP/s per GPU without FlashAttention, 189 with the first FlashAttention and 196 with FlashAttention-2 at a context of 2,048; at 8,192 the three are 72, 170 and 220 ([Dao, 2023](https://arxiv.org/pdf/2307.08691#page=12)). At 2,048 the better kernel adds 3.7% to the first one's speed, because the rest of the step dominates; at 8,192 it adds 29% (Exercise 12.3 works out such a context for the 124M model). On an H100 80GB SXM5 in fp16, FlashAttention-3 reaches "up to 740 TFLOPs/s, 75% of the theoretical maximum", and up to 1.5 times the speed of FlashAttention-2 in Triton ([Shah and others, 2024](https://arxiv.org/pdf/2407.08608#page=9)). That fp16 kernel result cannot predict a bf16 training step. Benchmark the actual PyTorch backend against Module 8’s tiles.

::: example The step in numbers
The weight products are $65{,}536\times741{,}408{,}768=4.86\times10^{13}$ FLOPs, 49.13 ms at 989 TFLOP/s, and attention $12\times(121.1+395.3)$ µs, 6.20 ms. Per token, a norm with $k$ readers moves $28d+12$ bytes eager, $(12d+4)+((2k+14)d+4)$ compiled and $(24d+4)+((2k+30)d+4)$ with the kernels; over 12 blocks with $k=3$ and $k=2$ and the final norm with $k=1$, that is 35.3, 38.9 and 74.1 GB per step: 10.52, 11.60 and 22.12 ms. The other elementwise work is $12\times329{,}728$ bytes per token eager, with $12d$ more for the final norm's casts, against $12\times(16d_{\rm ff}+20d)$ compiled and $12\times(16d_{\rm ff}+32d)$ with the kernels: 77.59, 11.30 and 13.46 ms. The loss moves $76.04\times50{,}304$ bytes per token eager, 74.83 ms, and $6\times50{,}304+16$ in the kernel, 5.90 ms. AdamW's $28\times123{,}587{,}328$ bytes and the casts' $12\times123{,}568{,}128$ take 1.48 ms. The steps total 219.74, 85.61 and 98.29 ms, and the model's own FLOPs, 854,654,976 per token, need 56.63 ms, so the roofline caps MFU at 25.8%, 66.2% and 57.6%. A fused addition and norm saves $24d$ per norm with $k\ge2$ and $28d$ for the final one, 9.07 ms; reading $V$ and $dO$ and writing $dV$ through strides saves $12\times12d$ per token, 2.16 ms; RoPE in the attention kernels, $12\times16d$, 2.88 ms, leaving 84.17 ms.
```check
d_, ff_, L_, V_, N_ = 768, 2048, 12, 50304, 65536
bw_, fl_ = Rational(335, 100)*10**12, 989*10**12
same(854654976 - 12*L_*d_*1024, 741408768)
same(Rational(741408768, 6), 123568128)
same(12*(4*d_**2 + 3*d_*ff_) + V_*d_, 123568128)
rounds(Float(N_*741408768), "4.86e13")
mm_ = Rational(N_*741408768, fl_)
rounds(mm_*1000, "49.13")
B_, H_, D_ = 64, 12, 64
af_ = 4*B_*H_*(1024*1025//2)*D_
x_ = B_*H_*1024*D_*2
fwdb_, bwdb_ = 4*x_ + 4*B_*H_*1024, 13*x_ + 5*4*B_*H_*1024
rounds(Float(fwdb_)/10**6, "405.8")
rounds(Float(af_)/10**9, "103.2")
rounds(Float(bwdb_)/10**6, "1324.4")
rounds(Float(Rational(7, 2)*af_)/10**9, "361.1")
af1_, ab1_ = max(fwdb_/bw_, af_/fl_), max(bwdb_/bw_, Rational(7, 2)*af_/fl_)
rounds(af1_*10**6, "121.1")
rounds(ab1_*10**6, "395.3")
holds(bwdb_/bw_ > Rational(5, 2)*af_/fl_)
att_ = L_*(af1_ + ab1_)
rounds(att_*1000, "6.20")
eag_n_ = lambda k_: 28*d_ + 12
cmp_n_ = lambda k_: (12*d_ + 4) + ((2*k_ + 14)*d_ + 4)
tri_n_ = lambda k_: (24*d_ + 4) + ((2*k_ + 30)*d_ + 4)
norms_ = [N_*(L_*(f_(3) + f_(2)) + f_(1)) for f_ in (eag_n_, cmp_n_, tri_n_)]
for b_, gb_, ms_ in zip(norms_, ("35.3", "38.9", "74.1"), ("10.52", "11.60", "22.12")):
    rounds(Float(b_)/10**9, gb_)
    rounds(b_/bw_*1000, ms_)
same(8*d_ + 4 + 12*d_ + 4 + 8*d_ + 4, 28*d_ + 12)
rounds(Rational(329728, 768), "429.33")
same(2*L_ + 1, 25)
same(Rational(12, 4), 3)
rounds(28*123587328/bw_*1000, "1.03")
other_ = [N_*(L_*329728 + 12*d_), N_*L_*(16*ff_ + 16*d_ + 4*d_), N_*L_*(16*ff_ + 16*d_ + 4*d_ + 12*d_)]
for b_, ms_ in zip(other_, ("77.59", "11.30", "13.46")):
    rounds(b_/bw_*1000, ms_)
loss_ = [Rational(7604, 100)*V_*N_, 3*N_*V_*2 + 16*N_, 3*N_*V_*2 + 16*N_]
rounds(loss_[0]/bw_*1000, "74.83")
rounds(loss_[1]/bw_*1000, "5.90")
same(Rational(8404, 100) - 8, Rational(7604, 100))
opt_ = 28*123587328 + 12*123568128
rounds(opt_/bw_*1000, "1.48")
steps_ = [mm_ + att_ + (n_ + o_ + l_ + opt_)/bw_ for n_, o_, l_ in zip(norms_, other_, loss_)]
for s_, ms_ in zip(steps_, ("219.74", "85.61", "98.29")):
    rounds(s_*1000, ms_)
for s_, ms_ in zip(steps_, ("220", "86", "98")):
    rounds(s_*1000, ms_)
ideal_ = Rational(N_*854654976, fl_)
rounds(ideal_*1000, "56.63")
for s_, p_ in zip(steps_, ("25.8", "66.2", "57.6")):
    rounds(ideal_/s_*100, p_)
rounds((steps_[2]/steps_[0] - 1)*100, "-55.3")
rounds((steps_[2]/steps_[1] - 1)*100, "14.8")
rounds((steps_[2]/steps_[1] - 1)*100, "15")
same(tri_n_(3) - (cmp_n_(3) + 4*d_), 24*d_)
fix1_, fix2_, fix3_ = N_*(2*L_*24*d_ + 28*d_), N_*L_*12*d_, N_*L_*16*d_
rounds(fix1_/bw_*1000, "9.07")
rounds(fix2_/bw_*1000, "2.16")
rounds(fix3_/bw_*1000, "2.88")
rounds((steps_[2] - (fix1_ + fix2_)/bw_)*1000, "87.05")
rounds(((steps_[2] - (fix1_ + fix2_)/bw_)/steps_[1] - 1)*100, "1.7")
rounds(N_*L_*4*d_*2/bw_*1000, "1.44")
rounds((steps_[2] - (fix1_ + fix2_ + fix3_)/bw_)*1000, "84.17")
rounds(((steps_[2] - (fix1_ + fix2_ + fix3_)/bw_)/steps_[1] - 1)*100, "-1.7")
rounds(att_/steps_[1]*100, "7.2")
rounds((Rational(196, 189) - 1)*100, "3.7")
rounds((Rational(220, 170) - 1)*100, "29")
```
:::

::: compute The 124M model with the series' kernels, proved and accounted for
The first block holds what the model needs from the project's `kernels.py`, copied with its names: `acc_type`, `dot_type` and `torch_dtype`; SwiGLU's forward and backward kernels and launchers (Modules 1 and 5); RMSNorm's forward kernel (Module 2) and backward kernels with `sum_rows_kernel` (Module 5); the cross-entropy kernel with `_cross_entropy_rows` and the fused linear cross-entropy's forward function, which frees each chunk before making the next and accumulates $dW$ in place (Module 6); and FlashAttention's forward and backward kernels and launchers (Modules 7 and 8). The library's `autograd.Function`s are left out: custom operators replace them. One thing is changed, for a GPU only: the cross-entropy kernel runs with 32 warps, as Liger runs it on Hopper. New here are the seven custom operators with their fake implementations, autograd formulas and autocast rules; Pretraining in Practice's model code from its core (`GPTConfig`, `RMSNorm`, `make_norm`, `rope_tables`, `rotate`, `Attention`, `MLP`, `Block`, `GPT`, `lm_loss`) with the `use_triton` switch and the loss inside `forward`; and Module 1's `worst`. Saved alone as `kernels124m.py`, this block is what the GPU scripts below import; it prints nothing. The second block prints (1) each operator against PyTorch, with `torch.library.opcheck`; (2) the model's loss and gradients against PyTorch's at the same weights, the graph `torch.compile` traces and a compiled backward pass; and (3) three training steps, and a forward pass under bf16 autocast. The third adds the roofline, Modules 7 and 8's attention counters, Module 6's `cross_entropy_bytes`, and Module 1's `Traffic` and `tensor_bytes` as Module 5 refined them, changed further to leave out named operators and to keep totals per operator, and prints (4) eager PyTorch's operators and bytes, counted at the 124M model's widths, (5) the step on an H100's roofline, and (6) the loss's memory and the step's peak. It prints no timings and takes about 25 seconds, almost all of it in the interpreter.
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors (Module 1); set it to 0, with the tensors on a GPU, to run the same kernels there.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import math
from dataclasses import dataclass

import torch
import torch.nn as nn
import torch.nn.functional as F
import triton
import triton.language as tl
from torch import Tensor

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def dot_type(t):
    """The dtype tl.dot's operands are cast to: the tensor's own, except bfloat16 in the interpreter, where
    Triton 3.9.0 multiplies bf16's raw 16-bit patterns as integers (NOTES.md); its fp32 products are exact."""
    if t.dtype == torch.bfloat16 and INTERPRET:
        return tl.float32
    return {torch.float16: tl.float16, torch.bfloat16: tl.bfloat16, torch.float32: tl.float32,
            torch.float64: tl.float64}[t.dtype]


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


# ------------------------------------------------------------------------- Lesson 1: elementwise kernels

@triton.jit
def swiglu_fwd_kernel(a_ptr, b_ptr, out_ptr, n, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # SwiGLU's activation silu(a) * b = a * sigmoid(a) * b in one pass: read a and b once, write once.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    a = tl.load(a_ptr + offs, mask=mask).to(ACC)   # tl.exp takes fp32 or fp64 only; 16-bit inputs are widened
    b = tl.load(b_ptr + offs, mask=mask).to(ACC)
    out = a / (1 + tl.exp(-a)) * b
    tl.store(out_ptr + offs, out.to(out_ptr.dtype.element_ty), mask=mask)


def swiglu_forward(a, b, block=1024):
    assert a.shape == b.shape and a.dtype == b.dtype and a.is_contiguous() and b.is_contiguous()
    out = torch.empty_like(a)
    n = a.numel()
    swiglu_fwd_kernel[(triton.cdiv(n, block),)](a, b, out, n, BLOCK=block, ACC=acc_type(a))
    return out


# ------------------------------------------------------------- Lesson 2: reductions, softmax and norms

@triton.jit
def rmsnorm_fwd_kernel(x_ptr, w_ptr, y_ptr, rstd_ptr, stride, n_cols, eps, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # y = x / sqrt(mean(x^2) + eps) * w, one row per program; 1/rms is saved for the backward pass.
    row = tl.program_id(0).to(tl.int64)   # int64, as in softmax_kernel
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    rstd = 1 / tl.sqrt(tl.sum(x * x, axis=0) / n_cols + eps)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * stride + cols, (x * rstd * w).to(y_ptr.dtype.element_ty), mask=mask)


def rmsnorm_forward(x, weight, eps=1e-5):
    """Returns y and 1/rms per row (float32, or float64 for float64 inputs). Normalises over the last axis."""
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")

    x = x.reshape(-1, n_cols).contiguous()
    weight = weight.contiguous()   # the kernel reads the gain at unit stride; a slice such as w[::2] is copied
    y = torch.empty_like(x)
    rstd = torch.empty(x.shape[0], dtype=torch_dtype(acc_type(x)), device=x.device)
    rmsnorm_fwd_kernel[(x.shape[0],)](x, weight, y, rstd, x.stride(0), n_cols, eps,
                                      BLOCK=triton.next_power_of_2(n_cols), ACC=acc_type(x))
    return y.reshape(shape), rstd


# ------------------------------------------------------------------- Lesson 5: backward passes, autograd

@triton.jit
def rmsnorm_bwd_kernel(dy_ptr, x_ptr, w_ptr, rstd_ptr, dx_ptr, dw_ptr, stride, n_rows, n_cols, rows_per_program,
                       BLOCK: tl.constexpr, ACC: tl.constexpr, ATOMIC: tl.constexpr, COMPUTE_DW: tl.constexpr):
    # With xhat = x / rms and g = dy * w:  dx = (g - xhat * mean(g * xhat)) / rms,  dw = sum over rows of dy * xhat.
    # Each program takes a run of rows (as Liger Kernel's RMSNorm backward does), adds up its share of dw in
    # registers, then either adds it into dw with atomics or writes it as one row of partial sums. COMPUTE_DW=False
    # (a frozen gain, as Liger's COMPUTE_DW) skips dw.
    pid = tl.program_id(0).to(tl.int64)   # int64, as in the forward kernels: row * stride can pass 2^31
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    dw = tl.zeros([BLOCK], dtype=ACC)
    for row in range(pid * rows_per_program, min((pid + 1) * rows_per_program, n_rows)):
        x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
        dy = tl.load(dy_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
        rstd = tl.load(rstd_ptr + row)
        xhat = x * rstd
        g = dy * w
        dx = (g - xhat * tl.sum(g * xhat, axis=0) / n_cols) * rstd
        tl.store(dx_ptr + row * stride + cols, dx.to(dx_ptr.dtype.element_ty), mask=mask)
        if COMPUTE_DW:
            dw += dy * xhat
    if COMPUTE_DW:
        if ATOMIC:   # one row of sums that every program adds into; on a GPU the order of the additions varies
            tl.atomic_add(dw_ptr + cols, dw, mask=mask)
        else:        # stage 1 of 2: a row of partial sums per program; sum_rows_kernel adds them in a fixed order
            tl.store(dw_ptr + pid * n_cols + cols, dw, mask=mask)


@triton.jit
def sum_rows_kernel(in_ptr, out_ptr, n_rows, n_cols, BLOCK_R: tl.constexpr, BLOCK_C: tl.constexpr):
    # Stage 2: column sums of an n_rows x n_cols matrix, BLOCK_C columns per program, like tutorial 05's
    # _layer_norm_bwd_dwdb. The order of the additions is fixed, so the result is the same on every run.
    cols = tl.program_id(0) * BLOCK_C + tl.arange(0, BLOCK_C)
    acc = tl.zeros((BLOCK_R, BLOCK_C), dtype=in_ptr.dtype.element_ty)
    for start in range(0, n_rows, BLOCK_R):
        rows = start + tl.arange(0, BLOCK_R)
        mask = (rows[:, None] < n_rows) & (cols[None, :] < n_cols)
        acc += tl.load(in_ptr + rows[:, None] * n_cols + cols[None, :], mask=mask, other=0.0)
    tl.store(out_ptr + cols, tl.sum(acc, axis=0), mask=cols < n_cols)


def rmsnorm_backward(dy, x, weight, rstd, dw_mode="two-stage", programs=None):
    """dx and dweight; dweight summed over rows by atomics (dw_mode="atomic") or by two kernels ("two-stage"),
    or not at all (None, for a frozen gain). On a GPU, `programs` would be a few per SM; here fewer run faster."""
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")

    if dy.shape != shape or dy.device != x.device or rstd.device != x.device or rstd.numel() != x.numel() // n_cols:
        raise ValueError("expected one gradient per element and one inverse RMS per row on the input device")
    rstd = rstd.contiguous()
    x, dy = x.reshape(-1, n_cols).contiguous(), dy.reshape(-1, n_cols).contiguous()   # strides of dy are not ours
    weight = weight.contiguous()   # read at unit stride, as in rmsnorm_forward
    n_rows = x.shape[0]
    programs = programs or min(n_rows, 64)
    rows_per_program = triton.cdiv(n_rows, programs)
    programs = triton.cdiv(n_rows, rows_per_program)
    dx = torch.empty_like(x)
    acc = torch_dtype(acc_type(x))
    atomic = dw_mode == "atomic"
    if dw_mode is None:
        dw_buf = None
    elif atomic:
        dw_buf = torch.zeros(n_cols, dtype=acc, device=x.device)
    else:
        dw_buf = x.new_empty(programs, n_cols, dtype=acc)
    rmsnorm_bwd_kernel[(programs,)](dy, x, weight, rstd, dx, dw_buf, x.stride(0), n_rows, n_cols, rows_per_program,
                                    BLOCK=triton.next_power_of_2(n_cols), ACC=acc_type(x), ATOMIC=atomic,
                                    COMPUTE_DW=dw_mode is not None)
    if dw_mode is None:
        return dx.reshape(shape), None
    if atomic:
        dw = dw_buf
    else:
        dw = x.new_empty(n_cols, dtype=acc)
        sum_rows_kernel[(triton.cdiv(n_cols, 128),)](dw_buf, dw, programs, n_cols, BLOCK_R=16, BLOCK_C=128)
    return dx.reshape(shape), dw.to(weight.dtype)


@triton.jit
def swiglu_bwd_kernel(a_ptr, b_ptr, dout_ptr, da_ptr, db_ptr, n, BLOCK: tl.constexpr, ACC: tl.constexpr):
    # out = silu(a) * b, silu(a) = a * s with s = sigmoid(a):  db = dout * silu(a),
    # da = dout * b * silu'(a) with silu'(a) = s * (1 + a * (1 - s)). silu(a) is recomputed, not saved.
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)
    mask = offs < n
    a = tl.load(a_ptr + offs, mask=mask).to(ACC)
    b = tl.load(b_ptr + offs, mask=mask).to(ACC)
    dout = tl.load(dout_ptr + offs, mask=mask).to(ACC)
    s = 1 / (1 + tl.exp(-a))
    tl.store(db_ptr + offs, (dout * a * s).to(db_ptr.dtype.element_ty), mask=mask)
    tl.store(da_ptr + offs, (dout * b * s * (1 + a * (1 - s))).to(da_ptr.dtype.element_ty), mask=mask)


def swiglu_backward(a, b, dout, block=1024):
    dout = dout.contiguous()
    da, db = torch.empty_like(a), torch.empty_like(b)
    n = a.numel()
    swiglu_bwd_kernel[(triton.cdiv(n, block),)](a, b, dout, da, db, n, BLOCK=block, ACC=acc_type(a))
    return da, db


# ----------------------------------------------------------------------- Lesson 6: a fused cross-entropy

@triton.jit
def cross_entropy_kernel(logits_ptr, stride, targets_ptr, loss_ptr, lse_ptr, n_cols, n_valid, z_loss, ignore_index,
                         BLOCK: tl.constexpr, ACC: tl.constexpr):
    # Follows Liger Kernel's liger_cross_entropy_kernel (src/liger_kernel/ops/cross_entropy.py at b8acbbe), without
    # its label smoothing, class weights and soft-capping. One program per row (token): pass 1 finds the
    # log-sum-exp with an online max and sum; pass 2 writes the gradient over the logits, which are no longer needed.
    row = tl.program_id(0).to(tl.int64)       # int64: row * stride passes 2^31 once tokens x vocabulary does
    logits_ptr += row * stride
    y = tl.load(targets_ptr + row)
    if y == ignore_index:                     # no loss and a zero gradient
        for start in range(0, n_cols, BLOCK):
            cols = start + tl.arange(0, BLOCK)
            tl.store(logits_ptr + cols, 0.0, mask=cols < n_cols)
        tl.store(loss_ptr + row, 0.0)
        tl.store(lse_ptr + row, 0.0)
        return
    # Read the target's logit before any gradient is written. (On a GPU, pass 1's reductions make every warp of
    # the program wait for the others, so no warp can be overwriting it in pass 2 yet.)
    x_y = tl.load(logits_ptr + y).to(ACC)
    m = tl.full([], -float("inf"), ACC)       # running max
    d = tl.zeros([], ACC)                     # running sum of exp(x - m)
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(logits_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(ACC)
        m_new = tl.maximum(m, tl.max(x, axis=0))
        d = d * tl.exp(m - m_new) + tl.sum(tl.exp(x - m_new), axis=0)
        m = m_new
    lse = m + tl.log(d)
    # loss = (lse - x_y + z_loss * lse^2) / n_valid, so d loss / dx_j = (p_j (1 + 2 z_loss lse) - [j = y]) / n_valid
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(logits_ptr + cols, mask=cols < n_cols, other=0.0).to(ACC)
        p = tl.exp(x - lse)
        grad = (p * (1 + 2 * z_loss * lse) - tl.where(cols == y, 1.0, 0.0)) / n_valid
        tl.store(logits_ptr + cols, grad.to(logits_ptr.dtype.element_ty), mask=cols < n_cols)
    tl.store(loss_ptr + row, lse - x_y)
    tl.store(lse_ptr + row, lse)


def _scale_grad(grad, dloss):
    # A scale of 65536 would overflow if cast directly to fp16.
    if grad.dtype == torch.float16:
        return (grad.float() * dloss.float()).to(grad.dtype)
    return grad * dloss.to(grad.dtype)


def _valid_targets(targets, n, vocab, device, ignore_index):
    """Validate once per batch, before any program uses a target as a pointer offset."""
    if targets.shape != (n,) or targets.dtype not in (torch.int32, torch.int64):
        raise ValueError("expected one int32 or int64 target per row")
    if targets.device != device or not targets.is_contiguous():
        raise ValueError("targets must be contiguous on the input device")
    valid = targets != ignore_index
    if (valid & ((targets < 0) | (targets >= vocab))).any():
        raise ValueError("a non-ignored target is outside the vocabulary")
    count = int(valid.sum())
    if count == 0:
        raise ValueError("mean loss requires at least one non-ignored target")
    return count


def _cross_entropy_rows(logits, targets, loss_rows, lse_rows, n_valid, z_loss, ignore_index, block):
    n_rows, n_cols = logits.shape
    assert logits.stride(1) == 1 and targets.is_contiguous()
    block = block or min(triton.next_power_of_2(n_cols), 32768)   # Liger's cap: 32,768 logits per block
    cross_entropy_kernel[(n_rows,)](logits, logits.stride(0), targets, loss_rows, lse_rows, n_cols, n_valid, z_loss,
                                    ignore_index, BLOCK=block, ACC=acc_type(logits),
                                    num_warps=32)   # changed here: Liger's choice on Hopper (Module 6)


def fused_linear_cross_entropy_forward(x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
    """The loss of logits = x @ weight.T without ever holding all of them. Tokens go through in chunks; a chunk's
    logits are turned into their own gradient by the cross-entropy kernel, which at once gives that chunk's
    dx = grad @ weight and its share of dweight = sum of grad.T @ x. Follows Liger Kernel's
    fused_linear_cross_entropy_forward (src/liger_kernel/ops/fused_linear_cross_entropy.py at b8acbbe), with
    PyTorch for the two matrix products, as Liger does. Returns (loss, cross-entropy, dx, dweight)."""
    n, h = x.shape
    v = weight.shape[0]
    if chunk is None:   # Liger's rule: chunk x V logits about as large as the n x h input
        chunk = min(triton.next_power_of_2(triton.cdiv(n, triton.cdiv(v, h))), n)
    if chunk < 1:
        raise ValueError("chunk must be positive")
    n_valid = _valid_targets(targets, n, v, x.device, ignore_index)
    acc = torch_dtype(acc_type(x))
    loss_rows, lse_rows = x.new_empty(n, dtype=acc), x.new_empty(n, dtype=acc)
    dx = torch.empty_like(x)
    dweight = torch.zeros(v, h, dtype=acc, device=x.device)
    for start in range(0, n, chunk):
        end = min(start + chunk, n)
        logits = x[start:end] @ weight.T                  # the only logits that exist at any time
        _cross_entropy_rows(logits, targets[start:end], loss_rows[start:end], lse_rows[start:end], n_valid,
                            z_loss, ignore_index, None)  # now logits holds d loss / d logits
        dx[start:end] = logits @ weight
        if logits.dtype == acc:                           # accumulate in place: no V x H temporary per chunk
            dweight.addmm_(logits.T, x[start:end])
        elif logits.is_cuda:                              # 16-bit products added into fp32 in place, as Liger
            torch.addmm(dweight, logits.T, x[start:end], out_dtype=acc, out=dweight)   # does (CUDA only)
        else:
            dweight += (logits.T @ x[start:end]).to(acc)
        del logits                                        # free this chunk before the next is made, as Liger does
    ce = loss_rows.sum() / n_valid
    return ce + z_loss * lse_rows.square().sum() / n_valid, ce, dx, dweight.to(weight.dtype)


# --------------------------------------------------------------- Lessons 7 and 8: FlashAttention

@triton.jit
def flash_fwd_kernel(q_ptr, k_ptr, v_ptr, o_ptr, lse_ptr, doc_ptr, n_heads, group, T, sm_scale,
                     D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                     HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # FlashAttention-2's forward pass, after tutorial 06-fused-attention, with masks for any T, grouped-query
    # attention (`group` query heads share a key-value head) and an optional document mask for packed sequences.
    # Tensors are contiguous: q, o (B, H, T, D); k, v (B, H / group, T, D); lse (B, H, T); doc (B, T).
    # One program per block of BM queries of one head: it streams over blocks of BN keys, keeping a running max
    # m_i, a running sum l_i and an output accumulator scaled to m_i, and never holds the T x T scores.
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = b * (n_heads // group) + (bh % n_heads) // group
    q_ptr += bh.to(tl.int64) * T * D
    o_ptr += bh.to(tl.int64) * T * D
    k_ptr += kvh.to(tl.int64) * T * D
    v_ptr += kvh.to(tl.int64) * T * D
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    q = tl.load(q_ptr + offs_m[:, None] * D + offs_d[None, :], mask=offs_m[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    m_i = tl.full([BM], -float("inf"), ACC)
    l_i = tl.zeros([BM], ACC)
    acc = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634   # x log2(e): exp(s) = exp2(s log2 e), and exp2 is one instruction
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)   # key blocks wholly above the diagonal are skipped
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        k = tl.load(k_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + cols[:, None] * D + offs_d[None, :], mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        valid = cols[None, :] < T
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
        s = tl.where(valid, s, -float("inf"))
        m_new = tl.maximum(m_i, tl.max(s, axis=1))
        m_use = tl.where(m_new == -float("inf"), 0.0, m_new)   # a row with no valid key yet: avoid -inf - (-inf)
        alpha = tl.exp2(m_i - m_use)                            # rescales what was summed against the old max
        p = tl.exp2(s - m_use[:, None])
        l_i = l_i * alpha + tl.sum(p, axis=1)
        acc = acc * alpha[:, None] + tl.dot(p.to(DOT), v).to(ACC)
        m_i = m_new
    l_i = tl.where(l_i == 0.0, 1.0, l_i)   # a row with no valid key at all (padding past T under a document mask)
    acc = acc / l_i[:, None]
    lse = (m_i + tl.log2(l_i)) * 0.6931471805599453   # natural-log log-sum-exp of the scaled scores, per query
    tl.store(o_ptr + offs_m[:, None] * D + offs_d[None, :], acc.to(o_ptr.dtype.element_ty), mask=offs_m[:, None] < T)
    tl.store(lse_ptr + bh.to(tl.int64) * T + offs_m, lse, mask=offs_m < T)


def _attention_args(q, k, v, sm_scale, doc):
    B, H, T, D = q.shape
    if k.ndim != 4 or k.shape[1] < 1 or k.shape != v.shape or k.shape != (B, k.shape[1], T, D) or H % k.shape[1]:
        raise ValueError("K and V must match and their head count must divide the query head count")
    assert D >= 16 and D & (D - 1) == 0, "the head width must be a power of 2, at least 16"
    sm_scale = 1 / math.sqrt(D) if sm_scale is None else sm_scale
    if q.device != k.device or q.device != v.device or q.dtype != k.dtype or q.dtype != v.dtype:
        raise ValueError("Q, K and V must share a device and dtype")
    if doc is not None and (doc.shape != (B, T) or doc.device != q.device or
                            doc.dtype not in (torch.int32, torch.int64)):
        raise ValueError("expected one integer document id per token on the input device")

    doc = None if doc is None else doc.contiguous()
    return B, H, T, D, H // k.shape[1], sm_scale, doc


def flash_attention_forward(q, k, v, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    """Attention output and the log-sum-exp of each query's scores. doc (B, T): a document id per token; a query
    attends only to keys of its own document (and, if causal, not after it)."""
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()
    o = torch.empty_like(q)
    lse = q.new_empty(B, H, T, dtype=torch_dtype(acc_type(q)))
    flash_fwd_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, o, lse, doc, H, group, T, sm_scale, D=D, BM=BM, BN=BN,
                                                  CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q),
                                                  DOT=dot_type(q))
    return o, lse


@triton.jit
def flash_bwd_preprocess_kernel(o_ptr, do_ptr, delta_ptr, T, D: tl.constexpr, BM: tl.constexpr, ACC: tl.constexpr):
    # D_i = rowsum(dO * O): the term dS = P * (dP - D) needs, as in tutorial 06's _attn_bwd_preprocess.
    offs_m = tl.program_id(0) * BM + tl.arange(0, BM)
    bh = tl.program_id(1).to(tl.int64)
    offs_d = tl.arange(0, D)
    ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
    o = tl.load(o_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    do = tl.load(do_ptr + ptrs, mask=offs_m[:, None] < T, other=0.0).to(ACC)
    tl.store(delta_ptr + bh * T + offs_m, tl.sum(o * do, axis=1), mask=offs_m < T)


@triton.jit
def flash_bwd_dkdv_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dk_ptr, dv_ptr, doc_ptr,
                          n_heads, group, T, sm_scale, D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr,
                          CAUSAL: tl.constexpr, HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BN keys of one key-value head. It recomputes P^T from the saved log-sum-exp
    # block by block over the queries of every head in its group, and accumulates dV = P^T dO and
    # dK = scale * dS^T Q with dS = P * (dP - D), dP = dO V^T. Looping over the group here, not launching a
    # program per query head, keeps grouped-query attention free of atomics.
    pid_n = tl.program_id(0)
    bkv = tl.program_id(1)
    n_kv = n_heads // group
    b = bkv // n_kv
    offs_n = pid_n * BN + tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    kv_ptrs = bkv.to(tl.int64) * T * D + offs_n[:, None] * D + offs_d[None, :]
    k = tl.load(k_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    v = tl.load(v_ptr + kv_ptrs, mask=offs_n[:, None] < T, other=0.0).to(DOT)
    if HAS_DOC:
        doc_k = tl.load(doc_ptr + b * T + offs_n, mask=offs_n < T, other=-2)
    dk = tl.zeros([BN, D], ACC)
    dv = tl.zeros([BN, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    if CAUSAL:
        lo = (pid_n * BN // BM) * BM   # queries before this key block cannot see it
    else:
        lo = 0
    for g in range(group):
        bh = (b * n_heads + (bkv % n_kv) * group + g).to(tl.int64)
        for start_m in range(lo, T, BM):
            offs_m = start_m + tl.arange(0, BM)
            q_ptrs = bh * T * D + offs_m[:, None] * D + offs_d[None, :]
            q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
            lse = tl.load(lse_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            delta = tl.load(delta_ptr + bh * T + offs_m, mask=offs_m < T, other=0.0)
            s_t = tl.dot(k, tl.trans(q)).to(ACC) * qk_scale              # scores transposed: (BN keys, BM queries)
            p_t = tl.exp2(s_t - lse[None, :] * 1.4426950408889634)
            valid = (offs_n[:, None] < T) & (offs_m[None, :] < T)
            if CAUSAL:
                valid = valid & (offs_m[None, :] >= offs_n[:, None])
            if HAS_DOC:
                doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
                valid = valid & (doc_q[None, :] == doc_k[:, None])
            p_t = tl.where(valid, p_t, 0.0)
            dv += tl.dot(p_t.to(DOT), do).to(ACC)
            dp_t = tl.dot(v, tl.trans(do)).to(ACC)
            ds_t = p_t * (dp_t - delta[None, :])
            dk += tl.dot(ds_t.to(DOT), q).to(ACC)
    tl.store(dk_ptr + kv_ptrs, (dk * sm_scale).to(dk_ptr.dtype.element_ty), mask=offs_n[:, None] < T)
    tl.store(dv_ptr + kv_ptrs, dv.to(dv_ptr.dtype.element_ty), mask=offs_n[:, None] < T)


@triton.jit
def flash_bwd_dq_kernel(q_ptr, k_ptr, v_ptr, do_ptr, lse_ptr, delta_ptr, dq_ptr, doc_ptr, n_heads, group, T, sm_scale,
                        D: tl.constexpr, BM: tl.constexpr, BN: tl.constexpr, CAUSAL: tl.constexpr,
                        HAS_DOC: tl.constexpr, ACC: tl.constexpr, DOT: tl.constexpr):
    # One program per block of BM queries of one head: dQ = scale * dS K, over the key blocks the forward pass
    # visited. (Tutorial 06 computes dQ in the same launch as dK and dV; a second kernel is easier to read.)
    pid_m = tl.program_id(0)
    bh = tl.program_id(1)
    b = bh // n_heads
    kvh = (b * (n_heads // group) + (bh % n_heads) // group).to(tl.int64)
    offs_m = pid_m * BM + tl.arange(0, BM)
    offs_n = tl.arange(0, BN)
    offs_d = tl.arange(0, D)
    q_ptrs = bh.to(tl.int64) * T * D + offs_m[:, None] * D + offs_d[None, :]
    q = tl.load(q_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    do = tl.load(do_ptr + q_ptrs, mask=offs_m[:, None] < T, other=0.0).to(DOT)
    lse = tl.load(lse_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    delta = tl.load(delta_ptr + bh.to(tl.int64) * T + offs_m, mask=offs_m < T, other=0.0)
    if HAS_DOC:
        doc_q = tl.load(doc_ptr + b * T + offs_m, mask=offs_m < T, other=-1)
    dq = tl.zeros([BM, D], ACC)
    qk_scale = sm_scale * 1.4426950408889634
    if CAUSAL:
        hi = tl.minimum((pid_m + 1) * BM, T)
    else:
        hi = T
    for start_n in range(0, hi, BN):
        cols = start_n + offs_n
        kv_ptrs = kvh * T * D + cols[:, None] * D + offs_d[None, :]
        k = tl.load(k_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        v = tl.load(v_ptr + kv_ptrs, mask=cols[:, None] < T, other=0.0).to(DOT)
        s = tl.dot(q, tl.trans(k)).to(ACC) * qk_scale
        p = tl.exp2(s - lse[:, None] * 1.4426950408889634)
        valid = (offs_m[:, None] < T) & (cols[None, :] < T)
        if CAUSAL:
            valid = valid & (offs_m[:, None] >= cols[None, :])
        if HAS_DOC:
            doc_k = tl.load(doc_ptr + b * T + cols, mask=cols < T, other=-2)
            valid = valid & (doc_q[:, None] == doc_k[None, :])
        p = tl.where(valid, p, 0.0)
        dp = tl.dot(do, tl.trans(v)).to(ACC)
        ds = p * (dp - delta[:, None])
        dq += tl.dot(ds.to(DOT), k).to(ACC)
    tl.store(dq_ptr + q_ptrs, (dq * sm_scale).to(dq_ptr.dtype.element_ty), mask=offs_m[:, None] < T)


def flash_attention_backward(do, q, k, v, o, lse, causal=True, sm_scale=None, doc=None, BM=64, BN=64):
    B, H, T, D, group, sm_scale, doc = _attention_args(q, k, v, sm_scale, doc)
    if do.shape != q.shape or o.shape != q.shape or lse.shape != (B, H, T):
        raise ValueError("attention outputs and gradients must match the forward pass")
    if any(x.device != q.device for x in (o, do, lse)):
        raise ValueError("attention outputs and gradients must be on the input device")
    q, k, v, o, lse = (x.contiguous() for x in (q, k, v, o, lse))

    do = do.contiguous()
    flags = dict(D=D, BM=BM, BN=BN, CAUSAL=causal, HAS_DOC=doc is not None, ACC=acc_type(q), DOT=dot_type(q))
    delta = torch.empty_like(lse)
    flash_bwd_preprocess_kernel[(triton.cdiv(T, BM), B * H)](o, do, delta, T, D=D, BM=BM, ACC=acc_type(q))
    dk, dv = torch.empty_like(k), torch.empty_like(v)
    flash_bwd_dkdv_kernel[(triton.cdiv(T, BN), B * H // group)](q, k, v, do, lse, delta, dk, dv, doc, H, group, T,
                                                                sm_scale, **flags)
    dq = torch.empty_like(q)
    flash_bwd_dq_kernel[(triton.cdiv(T, BM), B * H)](q, k, v, do, lse, delta, dq, doc, H, group, T, sm_scale, **flags)
    return dq, dk, dv


# ---------------------------------------------------- new in this lesson: the kernels as PyTorch operators
# Each forward kernel and each backward kernel becomes a torch.library.custom_op with a fake implementation
# (shapes and dtypes only), and the forward op gets its backward with register_autograd (Module 10). The backward
# is itself an op, so that torch.compile traces it with fake tensors instead of running a kernel on them.

@torch.library.custom_op("triton_course::rmsnorm_fwd", mutates_args=())
def rmsnorm_fwd_op(x: Tensor, weight: Tensor, eps: float) -> tuple[Tensor, Tensor]:
    return rmsnorm_forward(x, weight, eps)


@rmsnorm_fwd_op.register_fake
def _(x, weight, eps):   # shapes, dtypes and strides only: torch.compile traces with tensors that hold no data
    rows, acc = x.numel() // x.shape[-1], torch_dtype(acc_type(x))
    return torch.empty_like(x, memory_format=torch.contiguous_format), x.new_empty(rows, dtype=acc)


@torch.library.custom_op("triton_course::rmsnorm_bwd", mutates_args=())
def rmsnorm_bwd_op(dy: Tensor, x: Tensor, weight: Tensor, rstd: Tensor) -> tuple[Tensor, Tensor]:
    sms = torch.cuda.get_device_properties(x.device).multi_processor_count if x.is_cuda else None
    return rmsnorm_backward(dy, x, weight, rstd, programs=sms)   # on a GPU one program per SM, as Liger launches


@rmsnorm_bwd_op.register_fake
def _(dy, x, weight, rstd):
    return torch.empty_like(x, memory_format=torch.contiguous_format), torch.empty_like(weight)


def _rmsnorm_setup(ctx, inputs, output):
    x, weight, eps = inputs
    ctx.mark_non_differentiable(output[1])   # auxiliary inverse RMS
    ctx.save_for_backward(x, weight, output[1])   # x, the gain and 1/rms per row


def _rmsnorm_backward(ctx, dy, drstd):
    x, weight, rstd = ctx.saved_tensors
    return (*rmsnorm_bwd_op(dy, x, weight, rstd), None)


rmsnorm_fwd_op.register_autograd(_rmsnorm_backward, setup_context=_rmsnorm_setup)


@torch.library.custom_op("triton_course::swiglu_fwd", mutates_args=())
def swiglu_fwd_op(a: Tensor, b: Tensor) -> Tensor:
    return swiglu_forward(a.contiguous(), b.contiguous())


@swiglu_fwd_op.register_fake
def _(a, b):
    return torch.empty_like(a, memory_format=torch.contiguous_format)


@torch.library.custom_op("triton_course::swiglu_bwd", mutates_args=())
def swiglu_bwd_op(a: Tensor, b: Tensor, dout: Tensor) -> tuple[Tensor, Tensor]:
    return swiglu_backward(a.contiguous(), b.contiguous(), dout)


@swiglu_bwd_op.register_fake
def _(a, b, dout):
    return (torch.empty_like(a, memory_format=torch.contiguous_format),
            torch.empty_like(b, memory_format=torch.contiguous_format))


def _swiglu_setup(ctx, inputs, output):
    ctx.save_for_backward(*inputs)   # a and b only: silu(a) is recomputed


def _swiglu_backward(ctx, dout):
    return swiglu_bwd_op(*ctx.saved_tensors, dout)


swiglu_fwd_op.register_autograd(_swiglu_backward, setup_context=_swiglu_setup)


@torch.library.custom_op("triton_course::flash_fwd", mutates_args=())
def flash_fwd_op(q: Tensor, k: Tensor, v: Tensor) -> tuple[Tensor, Tensor]:
    return flash_attention_forward(q, k, v, causal=True)


@flash_fwd_op.register_fake
def _(q, k, v):
    acc = torch_dtype(acc_type(q))
    return torch.empty_like(q, memory_format=torch.contiguous_format), q.new_empty(q.shape[:3], dtype=acc)


@torch.library.custom_op("triton_course::flash_bwd", mutates_args=())
def flash_bwd_op(do: Tensor, q: Tensor, k: Tensor, v: Tensor, o: Tensor, lse: Tensor) -> tuple[Tensor, Tensor, Tensor]:
    q, k, v = q.contiguous(), k.contiguous(), v.contiguous()   # copies only if the caller passed views
    return flash_attention_backward(do, q, k, v, o, lse, causal=True)


@flash_bwd_op.register_fake
def _(do, q, k, v, o, lse):
    return tuple(torch.empty_like(t, memory_format=torch.contiguous_format) for t in (q, k, v))


def _flash_setup(ctx, inputs, output):
    ctx.mark_non_differentiable(output[1])   # auxiliary log-sum-exp
    ctx.save_for_backward(*inputs, *output)   # q, k, v, o and the log-sum-exp: the scores are recomputed


def _flash_backward(ctx, do, dlse):
    q, k, v, o, lse = ctx.saved_tensors
    return flash_bwd_op(do, q, k, v, o, lse)


flash_fwd_op.register_autograd(_flash_backward, setup_context=_flash_setup)


@torch.library.custom_op("triton_course::linear_cross_entropy", mutates_args=())
def linear_cross_entropy_op(x: Tensor, weight: Tensor, targets: Tensor,
                            z_loss: float) -> tuple[Tensor, Tensor, Tensor, Tensor]:
    return fused_linear_cross_entropy_forward(x, weight, targets, z_loss)


@linear_cross_entropy_op.register_fake
def _(x, weight, targets, z_loss):
    scalar = x.new_empty((), dtype=torch_dtype(acc_type(x)))
    return scalar, scalar.clone(), torch.empty_like(x), torch.empty_like(weight)


def _lce_setup(ctx, inputs, output):
    ctx.mark_non_differentiable(*output[1:])      # ce is for logging: a backward pass from it raises, not zeros
    ctx.save_for_backward(output[2], output[3])   # dx and dweight, computed in the forward pass


def _lce_backward(ctx, dloss, dce, ddx, ddweight):
    dx, dweight = ctx.saved_tensors   # no .item(): torch.compile traces this with fake tensors
    return _scale_grad(dx, dloss), _scale_grad(dweight, dloss), None, None


linear_cross_entropy_op.register_autograd(_lce_backward, setup_context=_lce_setup)

# Under autocast, a custom op runs in whatever dtypes it is given. These two rules cast their floating-point
# inputs to bf16 first, as autocast does for scaled_dot_product_attention and the output layer's linear.
for _op in (flash_fwd_op, linear_cross_entropy_op):
    for _device in ("cuda", "cpu"):
        torch.library.register_autocast(_op, _device, torch.bfloat16)


# ------------------------------------------------- Pretraining in Practice's model, with a use_triton switch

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
    use_triton: bool = False    # new: this series' kernels for RMSNorm, SwiGLU, attention and the loss


class RMSNorm(nn.Module):
    """New: nn.RMSNorm's parameter (`weight`, so that state dicts match) and arithmetic, by the library's kernels."""

    def __init__(self, width, eps=1e-5):
        super().__init__()
        self.weight, self.eps = nn.Parameter(torch.ones(width)), eps

    def forward(self, x):
        return rmsnorm_fwd_op(x, self.weight, self.eps)[0]


def make_norm(cfg):
    if cfg.norm == "none":
        return nn.Identity()
    if cfg.norm == "layernorm-post":
        return nn.LayerNorm(cfg.width, bias=cfg.bias)
    return RMSNorm(cfg.width) if cfg.use_triton else nn.RMSNorm(cfg.width, eps=1e-5)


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
        self.head_dim, self.rope, self.triton = cfg.width // cfg.heads, cfg.pos == "rope", cfg.use_triton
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
        if self.triton:   # new: the library's kernels take contiguous (B, heads, T, head_dim) tensors
            y = flash_fwd_op(q.contiguous(), k.contiguous(), v.contiguous())[0]
        else:
            y = F.scaled_dot_product_attention(q, k, v, is_causal=True, enable_gqa=k.size(1) < q.size(1))
        return self.wo(y.transpose(1, 2).reshape(B, T, -1))


class MLP(nn.Module):
    def __init__(self, cfg):
        super().__init__()
        hidden = cfg.hidden or (4 * cfg.width if cfg.mlp == "relu" else 32 * math.ceil(8 * cfg.width / 3 / 32))
        self.w1 = nn.Linear(cfg.width, hidden, bias=cfg.bias)
        self.w2 = nn.Linear(hidden, cfg.width, bias=cfg.bias)
        self.w3 = nn.Linear(cfg.width, hidden, bias=cfg.bias) if cfg.mlp == "swiglu" else None
        self.triton = cfg.use_triton

    def forward(self, x):
        if self.w3 is None:
            return self.w2(F.relu(self.w1(x)))
        if self.triton:   # new: one kernel each way instead of F.silu and a product
            return self.w2(swiglu_fwd_op(self.w1(x), self.w3(x)))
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

    def forward(self, idx, targets=None, z_loss=0.0):
        """Logits; or, given targets, (loss to minimise, cross-entropy), as lm_loss returns them. New: with
        use_triton the output layer and the loss run together in chunks, and the logits never exist whole."""
        x = self.tok_emb(idx)
        if self.pos_emb is not None:
            x = x + self.pos_emb(torch.arange(idx.size(1), device=idx.device))
        for block in self.blocks:
            if self.cfg.recompute and self.training:   # keep only the block's input; recompute the rest
                x = torch.utils.checkpoint.checkpoint(block, x, self.cos, self.sin, use_reentrant=False)
            else:
                x = block(x, self.cos, self.sin)
        x = self.norm(x)
        if targets is None:
            return self.head(x)   # logits
        if self.cfg.use_triton and not self.cfg.bias:
            loss, ce, _, _ = linear_cross_entropy_op(x.flatten(0, 1), self.head.weight, targets.flatten(), z_loss)
            return loss, ce
        return lm_loss(self.head(x), targets, z_loss)


def lm_loss(logits, targets, z_loss=0.0):
    """Mean next-token cross-entropy in nats, computed in float32, plus z_loss x mean(log Z^2) (PaLM),
    which keeps the softmax's log-normaliser near 0. Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


def worst(out, ref):
    """As in Module 1: the largest error of out against a reference, relative to the reference's largest value."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")
```
```python
from collections import Counter

import torch._dynamo

torch.set_num_threads(1)   # as Pretraining in Practice's core: float results can depend on the thread count
TOY = dict(vocab=512, context=64, width=64, layers=2, heads=4, kv_heads=4)   # the 124M model's shape, scaled down
Z, LR = 1e-4, 3e-3                                                             # the recipe's z-loss; a toy's rate
g = torch.Generator().manual_seed(0)


def randn(*shape, scale=1.0):
    return (scale * torch.randn(*shape, generator=g)).requires_grad_()


def batch(n=2, T=64, V=512):
    """n windows of T + 1 tokens that count up from a random start by a random step, so that there is something
    to learn; inputs and targets shifted by one, as Pretraining in Practice's loader gives them."""
    start, step = torch.randint(0, V, (n, 1), generator=g), torch.randint(1, 8, (n, 1), generator=g)
    w = (start + step * torch.arange(T + 1)) % V
    return w[:, :-1], w[:, 1:]


def against(out, inputs, ref, grad):
    """Errors of an operator's output and its input gradients against PyTorch's, each relative to its largest entry."""
    mine, theirs = torch.autograd.grad(out, inputs, grad), torch.autograd.grad(ref, inputs, grad)
    return [worst(out, ref)] + [worst(a, b) for a, b in zip(mine, theirs)]


print("1. Each operator against PyTorch at the toy model's shapes, fp32: errors relative to the largest entry")
x, w = randn(2, 64, 64), (1 + 0.1 * torch.randn(64, generator=g)).requires_grad_()
e = against(rmsnorm_fwd_op(x, w, 1e-5)[0], (x, w), F.rms_norm(x, (64,), w, 1e-5), torch.randn(2, 64, 64, generator=g))
print(f"   rmsnorm (2, 64, 64)                 output {e[0]:.0e}, dx {e[1]:.0e}, dw {e[2]:.0e}")
a, b = randn(2, 64, 192, scale=2.0), randn(2, 64, 192)
e = against(swiglu_fwd_op(a, b), (a, b), F.silu(a) * b, torch.randn(2, 64, 192, generator=g))
print(f"   swiglu (2, 64, 192)                 output {e[0]:.0e}, da {e[1]:.0e}, db {e[2]:.0e}")
q, k, v = randn(2, 4, 100, 16), randn(2, 4, 100, 16), randn(2, 4, 100, 16)
e = against(flash_fwd_op(q, k, v)[0], (q, k, v), F.scaled_dot_product_attention(q, k, v, is_causal=True),
            torch.randn(2, 4, 100, 16, generator=g))
print(f"   attention (2, 4, 100, 16), causal   output {e[0]:.0e}, dq {e[1]:.0e}, dk {e[2]:.0e}, dv {e[3]:.0e}")
h, W, y = randn(128, 64), randn(512, 64, scale=0.02), torch.randint(0, 512, (128,), generator=g)
e = against(linear_cross_entropy_op(h, W, y, Z)[0], (h, W), lm_loss((h @ W.T)[None], y[None], Z)[0], torch.tensor(1.0))
print(f"   linear + loss (128, 64) x (512, 64) loss {e[0]:.0e}, dx {e[1]:.0e}, dW {e[2]:.0e}; all within 1e-5")
cases = [(rmsnorm_fwd_op, (randn(8, 64), randn(64), 1e-5)), (swiglu_fwd_op, (randn(64, 8).t(), randn(64, 8).t())),
         (flash_fwd_op, (randn(1, 2, 16, 16), randn(1, 2, 16, 16), randn(1, 2, 16, 16))),
         (linear_cross_entropy_op, (randn(8, 16), randn(32, 16), torch.randint(0, 32, (8,), generator=g), Z))]
results = {op._name: torch.library.opcheck(op, args) for op, args in cases}
print(f"   torch.library.opcheck, {', '.join(next(iter(results.values())))}:")
print("     " + "; ".join(f"{name} {sum(r == 'SUCCESS' for r in res.values())} of {len(res)} pass"
                         for name, res in results.items()))

print("2. The model at toy size (L 2, d 64, h 4, d_ff 192, V 512, T 64, micro-batch 2), fp32: PyTorch against Triton")
torch.manual_seed(0)
ref, tri = GPT(GPTConfig(**TOY)), GPT(GPTConfig(**TOY, use_triton=True))
tri.load_state_dict(ref.state_dict())          # the same parameter names, so the same weights
batches = [batch() for _ in range(3)]
first = {}
for m in (ref, tri):
    total, _ = m(*batches[0], Z)
    total.backward()
    first[m] = (total.item(), {n: p.grad.clone() for n, p in m.named_parameters()})
errors = {n: worst(first[tri][1][n], first[ref][1][n]) for n in first[ref][1]}
print(f"   {ref.num_params():,} parameters; at the same weights the loss is {first[ref][0]:.6f} against "
      f"{first[tri][0]:.6f}")
largest = max(errors, key=errors.get)
print(f"   {len(errors)} parameter gradients: largest error {errors[largest]:.1e} ({largest}), "
      f"all within 1e-5: {all(e_ <= 1e-5 for e_ in errors.values())}")
torch._dynamo.reset()
explained = torch._dynamo.explain(lambda x, y: tri(x, y, Z)[0])(*batches[0])
ops = Counter(str(o).split(".")[1] for o in explained.ops_per_graph[0] if "triton_course" in str(o))
print(f"   torch._dynamo.explain: {explained.graph_count} graph, {explained.graph_break_count} graph breaks; "
      f"custom operators in it: {', '.join(f'{k} x {v}' for k, v in ops.items())}")
torch._dynamo.reset()
compiled = torch.compile(lambda x, y: tri(x, y, Z)[0], backend="aot_eager", fullgraph=True)
tri.zero_grad(set_to_none=True)
loss_c = compiled(*batches[0])
loss_c.backward()
worst_c = max(worst(p.grad, first[ref][1][n]) for n, p in tri.named_parameters())
print(f"   compiled (aot_eager, fullgraph=True), forward and backward: loss {loss_c.item():.6f}; "
      f"gradients within 1e-5 of PyTorch's: {worst_c <= 1e-5}")

print("3. Three AdamW steps from the same weights on the same batches, and the switch under bf16 autocast")
history = {}
for m in (ref, tri):
    m.zero_grad(set_to_none=True)
    opt = torch.optim.AdamW(m.parameters(), lr=LR, betas=(0.9, 0.95), weight_decay=0.1)
    history[m] = []
    for x, y in batches:
        total, ce = m(x, y, Z)
        total.backward()
        torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0)
        opt.step()
        opt.zero_grad(set_to_none=True)
        history[m].append(f"{ce.item():.4f}")
print(f"   cross-entropy, PyTorch: {' '.join(history[ref])}; Triton: {' '.join(history[tri])}; "
      f"the same digits: {history[ref] == history[tri]}")
diffs = {n: (pt - pr).abs().max().item() for (n, pr), pt in zip(ref.named_parameters(), tri.parameters())}
name = max(diffs, key=diffs.get)
relative = max(worst(pt, pr) for pt, pr in zip(tri.parameters(), ref.parameters()))
print(f"   weights: largest difference {diffs[name]:.1e} ({name}), {diffs[name] / LR:.1%} of the learning rate; "
      f"relative to each tensor's largest entry, within {relative:.0e}")
with torch.autocast("cpu", dtype=torch.bfloat16), torch.no_grad():
    loss_r, _ = ref(*batches[0], Z)
    loss_t, _ = tri(*batches[0], Z)
print(f"   under bf16 autocast, forward: loss {loss_r.item():.4f} against {loss_t.item():.4f}, within 0.01: "
      f"{abs(loss_r - loss_t).item() < 0.01}")
```
```output
1. Each operator against PyTorch at the toy model's shapes, fp32: errors relative to the largest entry
   rmsnorm (2, 64, 64)                 output 2e-07, dx 9e-08, dw 2e-07
   swiglu (2, 64, 192)                 output 1e-07, da 6e-08, db 6e-08
   attention (2, 4, 100, 16), causal   output 9e-08, dq 3e-07, dk 2e-07, dv 3e-07
   linear + loss (128, 64) x (512, 64) loss 0e+00, dx 1e-07, dW 5e-07; all within 1e-5
   torch.library.opcheck, test_schema, test_autograd_registration, test_faketensor, test_aot_dispatch_dynamic:
     rmsnorm_fwd 4 of 4 pass; swiglu_fwd 4 of 4 pass; flash_fwd 4 of 4 pass; linear_cross_entropy 4 of 4 pass
2. The model at toy size (L 2, d 64, h 4, d_ff 192, V 512, T 64, micro-batch 2), fp32: PyTorch against Triton
   139,584 parameters; at the same weights the loss is 6.259614 against 6.259614
   20 parameter gradients: largest error 5.2e-07 (blocks.1.attn.wk.weight), all within 1e-5: True
   torch._dynamo.explain: 1 graph, 0 graph breaks; custom operators in it: rmsnorm_fwd x 5, flash_fwd x 2, swiglu_fwd x 2, linear_cross_entropy x 1
   compiled (aot_eager, fullgraph=True), forward and backward: loss 6.259614; gradients within 1e-5 of PyTorch's: True
3. Three AdamW steps from the same weights on the same batches, and the switch under bf16 autocast
   cross-entropy, PyTorch: 6.2557 6.2371 6.2177; Triton: 6.2557 6.2371 6.2177; the same digits: True
   weights: largest difference 3.4e-05 (blocks.1.mlp.w2.weight), 1.1% of the learning rate; relative to each tensor's largest entry, within 8e-04
   under bf16 autocast, forward: loss 5.7915 against 5.7911, within 0.01: True
```
```python
from torch.utils._python_dispatch import TorchDispatchMode

GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """The least time a kernel can take: its bytes at full memory bandwidth or its FLOPs at the full tensor-core
    rate, whichever is longer. Elementwise FLOPs run on the ordinary cores, but such kernels are memory-bound."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


def attention_flops(B, H, T, D, causal=True):
    """FLOPs of the two products QK^T and PV over the pairs the mask allows (T(T+1)/2 per head if causal)."""
    pairs = T * (T + 1) // 2 if causal else T * T
    return 4 * B * H * pairs * D


def attention_bytes(B, H, H_kv, T, D, elem, naive=False):
    """Forward traffic: read Q, K, V and write O once, and one fp32 log-sum-exp per query. A naive kernel also
    writes the T x T scores, reads them for the softmax, writes the probabilities and reads them again for PV."""
    n = (2 * B * H + 2 * B * H_kv) * T * D * elem + 4 * B * H * T
    return n + (4 * B * H * T * T * elem if naive else 0)


def attention_bwd_bytes(B, H, H_kv, T, D, elem):
    """As in Module 8: the preprocess reads O and dO and writes D; dK/dV reads Q, dO, K, V, L and D and writes dK
    and dV; dQ reads Q, dO, K, V, L and D and writes dQ. L and D are fp32, one per query."""
    x, kv, row = B * H * T * D * elem, B * H_kv * T * D * elem, 4 * B * H * T
    return (2 * x + row) + (2 * x + 2 * kv + 2 * row + 2 * kv) + (2 * x + 2 * kv + 2 * row + x)


def cross_entropy_bytes(n_tokens, vocab, elem):
    """The fused kernel's traffic: the logits read twice (the log-sum-exp pass, the gradient pass) and the
    gradient written once over them; a target, a loss and a log-sum-exp per token."""
    return 3 * n_tokens * vocab * elem + n_tokens * (8 + 4 + 4)


def tensor_bytes(tree):
    """As in Module 5: each tensor at its size, a broadcast view at the size of its storage."""
    return sum(min(x.numel() * x.element_size(), x.untyped_storage().nbytes())
               for x in torch.utils._pytree.tree_leaves(tree) if isinstance(x, torch.Tensor))


class Traffic(TorchDispatchMode):
    """As in Module 5: records the operators PyTorch dispatches, the backward pass's included, taking each as one
    kernel that reads every tensor argument and writes every result once; views move nothing. New here: the
    operators named in `skip` are left out, and bytes and counts are kept per operator."""

    def __init__(self, skip=()):
        super().__init__()
        self.skip, self.bytes, self.ops = set(skip), Counter(), Counter()

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = func(*args, **(kwargs or {}))
        name = func.overloadpacket.__name__
        if not func.is_view and name not in self.skip:
            self.bytes[name] += tensor_bytes((args, kwargs)) + tensor_bytes(out)
            self.ops[name] += 1
        return out


COUNTED_ELSEWHERE = ("mm", "addmm", "bmm", "_scaled_dot_product_flash_attention_for_cpu",
                     "_scaled_dot_product_flash_attention_for_cpu_backward", "rmsnorm_fwd", "rmsnorm_bwd",
                     "_unsafe_view", "zeros")   # products, attention, norms; a view; the norms' unused gradient


def eager_block_traffic(tokens, cfg):
    """One block of Pretraining in Practice's model, forward and backward under bf16 autocast, with each RMSNorm
    as one fused operator, as F.rms_norm runs on CUDA in PyTorch 2.16: every other operator's bytes."""
    torch.manual_seed(0)
    block = Block(cfg)
    block.norm1, block.norm2 = RMSNorm(cfg.width), RMSNorm(cfg.width)
    cos, sin = rope_tables(cfg)
    x, dout = torch.randn(1, tokens, cfg.width, requires_grad=True), torch.randn(1, tokens, cfg.width)
    with Traffic(skip=COUNTED_ELSEWHERE) as t:
        with torch.autocast("cpu", dtype=torch.bfloat16):
            out = block(x, cos, sin)
        out.backward(dout)
    return t


print("4. Eager PyTorch as dispatched here, at the 124M model's widths (d 768, h 12, d_ff 2,048), bf16 autocast")
with torch.device("meta"):                     # shapes only: nothing is computed
    m124 = GPT(GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12))
print(f"   the 124M model: {m124.num_params():,} parameters, {m124.flops_per_token():,} FLOPs per token")
one = GPTConfig(vocab=512, context=64, width=768, layers=1, heads=12, kv_heads=12)
t16, t48 = eager_block_traffic(16, one), eager_block_traffic(48, one)
per_op = {k: (t48.bytes[k] - t16.bytes[k]) / 32 for k in t48.bytes}   # per token: the weights' casts cancel
glue = round(sum(per_op.values()))
print(f"   a block's operators other than products, attention and norms: {sum(t16.ops.values())}, "
      f"{glue:,} bytes per token ({glue / 768:.2f}d)")
print("     " + ", ".join(f"{k} {v / 768:.1f}d" for k, v in sorted(per_op.items(), key=lambda kv: -kv[1])))
logits = torch.randn(1, 64, 2048).bfloat16().requires_grad_()
with Traffic() as t:
    lm_loss(logits, torch.randint(0, 2048, (1, 64), generator=g), Z)[0].backward()
per_logit = sum(t.bytes.values()) / (64 * 2048)
eager_loss = per_logit - 8   # nll_loss and its backward are passed all the log-probabilities but touch one per row
print(f"   lm_loss with the z-loss, bf16 logits: {sum(t.ops.values())} operators, {per_logit:.2f} bytes per logit "
      f"counted, {eager_loss:.2f} without nll_loss's two whole reads")

print("5. One step of the 124M model on one H100's roofline: b 64 x T 1,024 = 65,536 tokens, bf16 autocast")
d, ff, L, h, V, T, N = 768, 2048, 12, 12, 50304, 1024, 65536
P, N_mm = m124.num_params(), (m124.flops_per_token() - 12 * L * d * T) // 6
H100 = GPUS["H100"]


def norm_bytes_per_token(version, k):
    """One RMSNorm with the residual addition before it and the casts around it, per token, forward and backward;
    k is the number of products that read its output (3 before wq, wk, wv; 2 before w1, w3; 1 before the head)."""
    if version == "eager":      # CUDA's _fused_rms_norm and its two backward kernels (dX, then dgamma);
        return (8 * d + 4) + (12 * d + 4) + (8 * d + 4)   # the additions and casts are in the measured operators
    if version == "compiled":   # one fused region each way: read x and the branch, write x, y (bf16) and 1/rms;
        return (12 * d + 4) + ((2 * k + 14) * d + 4)      # then read k gradients, x, 1/rms, g; write g' and a bf16 copy
    # Triton: Inductor's addition (10d), the norm kernel (8d + 4), Inductor's cast (6d); backward: Inductor sums and
    # casts the k gradients, the norm kernel (12d + 4), Inductor adds into g and copies to bf16 (14d)
    return (24 * d + 4) + ((2 * k + 30) * d + 4)


parts = {
    "weight products": {v: 0 for v in ("eager", "compiled", "triton")},
    "attention": {v: 0 for v in ("eager", "compiled", "triton")},
    "norms": {v: N * (L * (norm_bytes_per_token(v, 3) + norm_bytes_per_token(v, 2)) + norm_bytes_per_token(v, 1))
              for v in ("eager", "compiled", "triton")},
    # eager: the operators counted above, and the final norm's cast for the head and back (12d), which they miss;
    # compiled and Triton: SwiGLU's kernels (16 d_ff), RoPE's (16d) and attention's output copied from (B, h, T, d_h)
    # to (B, T, d) for wo (4d); Triton also copies v, dO and dv (12d)
    "other elementwise": {"eager": N * (L * glue + 12 * d), "compiled": N * L * (16 * ff + 16 * d + 4 * d),
                          "triton": N * L * (16 * ff + 16 * d + 4 * d + 12 * d)},
    "loss": {"eager": round(eager_loss * N * V), "compiled": cross_entropy_bytes(N, V, 2),
             "triton": cross_entropy_bytes(N, V, 2)},
    "AdamW, weight casts": {v: 28 * P + 12 * N_mm for v in ("eager", "compiled", "triton")},
}
mm_s = 6 * N_mm * N / H100["flops"]
att_fwd = roofline(attention_bytes(64, h, h, T, d // h, 2), attention_flops(64, h, T, d // h))
att_bwd = roofline(attention_bwd_bytes(64, h, h, T, d // h, 2), 3.5 * attention_flops(64, h, T, d // h))
att_s = L * (att_fwd["seconds"] + att_bwd["seconds"])
seconds = {name: {v: nbytes / H100["bandwidth"] for v, nbytes in by.items()} for name, by in parts.items()}
seconds["weight products"] = {v: mm_s for v in seconds["weight products"]}
seconds["attention"] = {v: att_s for v in seconds["attention"]}
print(f"   {'part':20s} {'eager':>16s} {'compiled':>16s} {'Triton':>16s}")
for name, by in seconds.items():
    cells = [f"{s * 1e3:6.2f} ms" + (f" {parts[name][v] / 1e9:5.1f} GB" if name not in ("weight products", "attention")
                                       else "         ") for v, s in by.items()]
    print(f"   {name:20s} " + " ".join(f"{c:>16s}" for c in cells))
total = {v: sum(by[v] for by in seconds.values()) for v in ("eager", "compiled", "triton")}
ideal = N * m124.flops_per_token() / H100["flops"]
print(f"   {'step':20s} " + " ".join(f"{total[v] * 1e3:13.2f} ms" for v in total))
print(f"   the model's FLOPs alone: {ideal * 1e3:.2f} ms; roofline bound on MFU: "
      + ", ".join(f"{label} {ideal / total[v]:.1%}" for v, label in zip(total, ("eager", "compiled", "Triton"))))
print(f"   weight products {6 * N_mm:,} FLOPs per token; attention per layer: forward "
      f"{att_fwd['seconds'] * 1e6:.1f} us, backward {att_bwd['seconds'] * 1e6:.1f} us, both {att_fwd['bound']}-bound")
print(f"   Triton against eager: {total['triton'] / total['eager'] - 1:+.1%}; against compiled: "
      f"{total['triton'] / total['compiled'] - 1:+.1%}")
fixes = {   # what each change would save, in bytes per step (Exercise 12.2 derives the first)
    "one operator for the addition and the norm, bf16 out": N * (2 * L * 24 * d + 28 * d),
    "attention reads v and dO, writes dv, through strides": N * L * 12 * d,
    "RoPE inside the attention kernels": N * L * 16 * d}
left = total["triton"]
for name, nbytes in fixes.items():
    left -= nbytes / H100["bandwidth"]
    print(f"   {name:52s} -{nbytes / H100['bandwidth'] * 1e3:5.2f} ms: {left * 1e3:6.2f} ms, "
          f"{left / total['compiled'] - 1:+.1%} against compiled")

print("6. What the loss holds per micro-batch, and the step's peak (with Pretraining in Practice's compiled blocks)")
per_layer, state = 16 * d + 4 * d + 6 * ff + 4 * h + 8, 18 * P   # 27,704 bytes per token; weights, grads, Adam, copies
chunk = min(triton.next_power_of_2(triton.cdiv(N, triton.cdiv(V, d))), N)
held = {"eager lm_loss (22V)": 22 * V * N, "compiled lm_loss (4.5V, measured on a CPU)": 4.5 * V * N,
        "fused linear cross-entropy": chunk * V * 2 + N * d * 2 + V * d * 4}
for name, nbytes in held.items():
    peak = state + N * L * per_layer + nbytes
    per_seq = T * (L * per_layer + (nbytes - (V * d * 4 if "fused" in name else 0)) / N)
    fit = int((72e9 - state - (V * d * 4 if "fused" in name else 0)) // per_seq)
    print(f"   {name:44s} {nbytes / 1e9:7.3f} GB; step peak {peak / 1e9:5.1f} GB; "
          f"largest micro-batch under 72 GB {fit}, so b = {2 ** (fit.bit_length() - 1)}")
print(f"   chunks of {chunk:,} tokens: {chunk * V * 2 / 1e6:.1f} MB of logits at a time")
```
```output
4. Eager PyTorch as dispatched here, at the 124M model's widths (d 768, h 12, d_ff 2,048), bf16 autocast
   the 124M model: 123,587,328 parameters, 854,654,976 FLOPs per token
   a block's operators other than products, attention and norms: 87, 329,728 bytes per token (429.33d)
     _to_copy 120.0d, add 116.0d, mul 106.7d, stack 16.0d, silu_backward 16.0d, sub 12.0d, clone 12.0d, slice_backward 12.0d, silu 10.7d, neg 8.0d
   lm_loss with the z-loss, bf16 logits: 22 operators, 84.04 bytes per logit counted, 76.04 without nll_loss's two whole reads
5. One step of the 124M model on one H100's roofline: b 64 x T 1,024 = 65,536 tokens, bf16 autocast
   part                            eager         compiled           Triton
   weight products       49.13 ms           49.13 ms           49.13 ms
   attention              6.20 ms            6.20 ms            6.20 ms
   norms                 10.52 ms  35.3 GB  11.60 ms  38.9 GB  22.12 ms  74.1 GB
   other elementwise     77.59 ms 259.9 GB  11.30 ms  37.8 GB  13.46 ms  45.1 GB
   loss                  74.83 ms 250.7 GB   5.90 ms  19.8 GB   5.90 ms  19.8 GB
   AdamW, weight casts    1.48 ms   4.9 GB   1.48 ms   4.9 GB   1.48 ms   4.9 GB
   step                        219.74 ms         85.61 ms         98.29 ms
   the model's FLOPs alone: 56.63 ms; roofline bound on MFU: eager 25.8%, compiled 66.2%, Triton 57.6%
   weight products 741,408,768 FLOPs per token; attention per layer: forward 121.1 us, backward 395.3 us, both memory-bound
   Triton against eager: -55.3%; against compiled: +14.8%
   one operator for the addition and the norm, bf16 out - 9.07 ms:  89.21 ms, +4.2% against compiled
   attention reads v and dO, writes dv, through strides - 2.16 ms:  87.05 ms, +1.7% against compiled
   RoPE inside the attention kernels                    - 2.88 ms:  84.17 ms, -1.7% against compiled
6. What the loss holds per micro-batch, and the step's peak (with Pretraining in Practice's compiled blocks)
   eager lm_loss (22V)                           72.528 GB; step peak  96.5 GB; largest micro-batch under 72 GB 47, so b = 32
   compiled lm_loss (4.5V, measured on a CPU)    14.835 GB; step peak  38.8 GB; largest micro-batch under 72 GB 121, so b = 64
   fused linear cross-entropy                     0.358 GB; step peak  24.4 GB; largest micro-batch under 72 GB 202, so b = 128
   chunks of 1,024 tokens: 103.0 MB of logits at a time
```
:::

The toy CPU tests support the swap in fp32. Each operator agrees with PyTorch within about $5\times10^{-7}$ of the largest absolute entry and passes all four of `opcheck`'s tests; the model's loss agrees to the printed digits and its 20 gradients within $10^{-6}$; `torch.compile` traces it as one graph with its 10 operators and gives gradients within tolerance; and three training steps give the same losses to four decimals, while AdamW lets the weights differ by up to 1.1% of the learning rate. Counted at the 124M model's widths, a block of eager PyTorch runs 87 operators besides its products, attention and norms, and its loss moves an estimated 76 bytes per logit. On the roofline the kernels take 55.3% off an eager step and add 14.8% to a compiled one, and estimated loss storage falls from 14.8 GB to 0.36 GB.

Only a GPU says how fast. The harness below runs the 124M model's forward and backward passes on one H100 in the three versions, at the same weights. It first compares the losses and measures the norm of the gradient difference under bf16 autocast, then times each version with `triton.testing.do_bench` over about three seconds of runs, so that even long steps can run repeatedly, and reports the median with its 20% and 80% quantiles, as Module 9 recommends, clearing gradients inside `run` during warm-up and timing. The eager version is left out at 64 sequences, where its loss alone would hold 72.5 GB. It needs the compute block's first block saved as `kernels124m.py`, and it was not run here. Compare its medians at 64 sequences with the table's steps less AdamW's 1.03 ms, and with each other. The reported peak covers allocations tracked by PyTorch across the process, including two sets of weights and benchmark buffers. There is no optimiser state in this harness.

```python norun
# bench_124m.py: the 124M model on one H100, eager and compiled PyTorch against the series' kernels, compiled, at
# the same weights. kernels124m.py is this lesson's compute block's first Python block saved under that name.
import os

os.environ["TRITON_INTERPRET"] = "0"   # before kernels124m imports triton: the kernels run on the GPU
from dataclasses import replace

import torch
import triton

from kernels124m import GPT, GPTConfig

cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)
torch.manual_seed(0)
base = GPT(cfg).cuda()
fast = GPT(replace(cfg, use_triton=True)).cuda()
fast.load_state_dict(base.state_dict())
Z = 1e-4


def tokens(b):
    w = torch.randint(0, 50257, (b, 1025), device="cuda")
    return w[:, :-1], w[:, 1:]


def step(model, x, y):
    def run():
        model.zero_grad(set_to_none=True)      # clear for the estimate and warm-up iterations too
        with torch.autocast("cuda", dtype=torch.bfloat16):
            total, _ = model(x, y, Z)
        total.backward()
    return run


# 1. Still the same model? Loss and gradients at the same weights, bf16 autocast, 4 sequences
x, y = tokens(4)
for m in (base, fast):
    m.zero_grad(set_to_none=True)
    step(m, x, y)()
ga, gb = (torch.cat([p.grad.float().flatten() for p in m.parameters()]) for m in (base, fast))
with torch.no_grad(), torch.autocast("cuda", dtype=torch.bfloat16):
    la, lb = base(x, y, Z)[0].item(), fast(x, y, Z)[0].item()
rel = ((ga - gb).norm() / ga.norm()).item()
print(f"loss {la:.4f} against {lb:.4f}; gradients differ by {rel:.2%} of the reference norm")
if not (abs(la - lb) <= 0.01 and rel <= 0.01):
    raise RuntimeError("Inspect loss and gradients tensor by tensor before timing")
del ga, gb
for m in (base, fast):
    m.zero_grad(set_to_none=True)

# 2. Time and peak memory of a forward and backward pass (no optimiser): do_bench's median and 20%/80% quantiles
versions = {"eager": base, "compiled": torch.compile(base), "Triton, compiled": torch.compile(fast)}
for b in (16, 64):
    x, y = tokens(b)
    for name, model in versions.items():
        if name == "eager" and b == 64:
            continue                           # its loss alone would hold 72.5 GB
        run = step(model, x, y)
        run()                                  # compiles; do_bench's first call would too, but outside its timing
        torch.cuda.reset_peak_memory_stats()
        lo, mid, hi = triton.testing.do_bench(run, warmup=500, rep=3000, quantiles=[0.2, 0.5, 0.8])
        model.zero_grad(set_to_none=True)
        rate, peak = b * 1024 / (mid / 1e3), torch.cuda.max_memory_allocated() / 1e9
        print(f"b {b:2d} {name:17s} {mid:7.2f} ms ({lo:.2f} to {hi:.2f}), {rate:9,.0f} tokens/s, "
              f"MFU {rate * base.flops_per_token() / 989e12:.1%}, peak {peak:.1f} GB")
```

To train with the kernels, Pretraining in Practice's `train_124m.py` changes in five ways: it sets `TRITON_INTERPRET` to 0, without which importing `kernels124m.py` would switch on Triton's interpreter for its kernels and for Inductor's; imports `GPT` and `GPTConfig` from `kernels124m.py`; sets `use_triton` from an environment variable, drops the separately compiled loss, and computes the loss inside the compiled model with a step function that is `capstone.py`'s `fast_step` with the loss call moved into the autocast region, where the attention and loss operators' autocast rules see it. `USE_TRITON=0` gives back the PyTorch path, now with the loss compiled together with the model, and since the parameters keep their names, either path resumes from the other's checkpoints. The patch was not run here; its result parses as Python.

```diff
--- train_124m.py
+++ train_124m.py
@@ -2,9 +2,11 @@
 #   torchrun --standalone --nproc-per-node=8 --max-restarts=3 train_124m.py
 # capstone.py is this lesson's compute block saved under that name (the page's Python download): the script
 # imports its functions, and the rehearsal at its end runs only when capstone.py itself is run.
+import contextlib
 import datetime
 import json
 import os
+os.environ["TRITON_INTERPRET"] = "0"   # set before importing torch or triton


 import numpy as np
@@ -14,8 +16,9 @@
 from torch.distributed.elastic.multiprocessing.errors import record
 from torch.nn.parallel import DistributedDataParallel as DDP

-from capstone import (EOT, GPT, EpochLoader, GPTConfig, SpikeRule, TrainConfig, Watch, evaluate, export, fast_step,
-                      lm_loss, make_optimizer, model_card, multiple_choice, resume, save_next, wilson)
+from capstone import (EOT, EpochLoader, SpikeRule, TrainConfig, Watch, evaluate, export, learning_rate,
+                      make_optimizer, model_card, multiple_choice, resume, save_next, wilson)
+from kernels124m import GPT, GPTConfig   # GPU Kernels with Triton, Module 12: its compute block's first Python block

 RUN = os.environ.get("RUN_DIR", "run")              # checkpoints/, metrics.jsonl, rollback.json, release/
 STOP = int(os.environ.get("STOP_AT", 19_073))       # a smoke test stops early, on the real schedule
@@ -23,10 +26,34 @@
 EVAL_EVERY = int(os.environ.get("EVAL_EVERY", 250)) # held-out bits per byte (a smoke test shortens both)
 HELLA_EVERY = int(os.environ.get("HELLA_EVERY", 1_000))
 KEEP, GRACE, PEAK = 3, 100, 989e12
-cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12)   # 123,587,328 parameters
+USE_TRITON = os.environ.get("USE_TRITON", "1") == "1"   # USE_TRITON=0: the PyTorch path, and the same checkpoints
+cfg = GPTConfig(vocab=50304, context=1024, width=768, layers=12, heads=12, kv_heads=12,   # 123,587,328 parameters
+                use_triton=USE_TRITON)
 tc = TrainConfig(steps=19_073, batch_size=512, accum=1,        # b x W = 64 x 8 per micro-batch, m = 1: B = 512
                  lr=6e-4, warmup=715, decay_frac=0.2,          # GPT-3 Small's rate; WSD decays from step 15,258
                  clip=1.0, z_loss=1e-4, bf16=True, fused=True)
+
+
+def fused_step(model, opt, loader, tc, step, device):
+    """capstone's fast_step with the loss computed inside the model, under autocast: lm_loss on the PyTorch path,
+    compiled with the model; the fused linear cross-entropy on the Triton path, which never holds all logits at once."""
+    for group in opt.param_groups:
+        group["lr"] = learning_rate(step, tc)
+    loss = torch.zeros((), device=device)
+    for i in range(tc.accum):
+        x, y = (t.to(device, non_blocking=True) for t in loader.next_batch())
+        last = i == tc.accum - 1
+        with contextlib.nullcontext() if last or not hasattr(model, "no_sync") else model.no_sync():
+            with torch.autocast(device.type, dtype=torch.bfloat16, enabled=tc.bf16):
+                total, ce = model(x, y, tc.z_loss)
+            (total / tc.accum).backward()
+        loss += ce.detach() / tc.accum
+    if dist.is_initialized():
+        dist.all_reduce(loss, op=dist.ReduceOp.AVG)
+    grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), tc.clip or float("inf"))
+    opt.step()
+    opt.zero_grad(set_to_none=True)
+    return loss, grad_norm


 @record                                             # a failed rank's traceback goes into torchrun's error summary
@@ -51,7 +78,6 @@
     torch.manual_seed(0)                                # the same model on every rank
     raw = GPT(cfg).to(device)
     model = torch.compile(DDP(raw, device_ids=[local_rank], forward_sync_buffers=False))   # DDP, then compile
-    loss_fn = torch.compile(lm_loss)                    # eager, its backward pass would hold 72.5 GB at b = 64
     opt = make_optimizer(raw, tc)                       # fused AdamW, decay on the matrices only
     loader = EpochLoader(tokens["train"], tc.batch_size, cfg.context, seed=1, rank=rank, world_size=world)
     group = dist.new_group(backend="gloo")              # the asynchronous saves' own collectives (Module 6)
@@ -71,7 +97,7 @@
     for step in range(start, STOP):
         begin = torch.cuda.Event(enable_timing=True)
         begin.record()
-        loss, grad_norm = fast_step(model, opt, loader, tc, step, device, loss_fn)
+        loss, grad_norm = fused_step(model, opt, loader, tc, step, device)
         host = slots[step % 2]                  # don't overwrite the preceding step's copy
         host.copy_(torch.stack((loss, grad_norm)), non_blocking=True)
         ready = torch.cuda.Event(enable_timing=True)
```

On run day, treat the kernels as a change to test, not a setting:

1. **Before the run, on one GPU,** run the harness's first part. Use the loss gap of 0.01 and relative gradient-difference norm of 1% as initial investigation thresholds. Pretraining in Practice, Module 3, measured a 0.6% bf16 versus fp32 gradient difference at initialisation. Small aggregate errors can hide a bad tensor. Compare individual gradients and test edge shapes on GPU too (Module 11).
2. **Smoke test both paths.** Run the recipe's 200-step smoke test once with `USE_TRITON=1` and twice with `USE_TRITON=0`, from the same seed. The curves will not match step for step, since PyTorch's attention may be non-deterministic on CUDA and the arithmetic differs; two PyTorch runs give a reference for variability, not a bound. Investigate persistent divergence using additional seeds and per-layer checks.
3. **Watch memory.** Compare `memory_gb` with the estimates of 24 GB and 39 GB (first example). If the gap is small or memory runs out, verify the loss path and inspect live tensors, workspaces, evaluation and communication buffers before drawing conclusions.
4. **Watch throughput.** Compare `tokens_per_s` and `mfu` with the PyTorch path's. As written, the roofline predicts about 15% more time per step than compiled PyTorch; keep them on for the memory, or for a variant that compile cannot write, and decide by the benchmark, not by the prediction.
5. **Check the graph.** With `TORCH_LOGS` set to `graph_breaks,recompiles`, check for unexpected breaks inside the model or repeated compilation at fixed shapes. DDP can partition graphs even when the toy model traces as one.
6. **Keep the fallback one flag away.** If a check fails mid-run, stop, set `USE_TRITON=0`, check that the batch still fits and resume from the latest validated checkpoint. This disables the custom operators. Inductor can still generate Triton code.
7. **Account for host waits.** In the fused loss launcher, `int(...)` applied to the count of valid CUDA targets requires a host read. Target validation can add synchronisation too. Profile both. With a validated data pipeline and no ignored targets, as here, the count can be passed in as the token count. Keep checks for out-of-range labels.

## Elsewhere on this site {#elsewhere}

[Pretraining in Practice, Module 12](../pretrain/module_12_EN.html#recipe) is the recipe these kernels join, with its training script, its [run-day checks](../pretrain/module_12_EN.html#runday) and its count of the eager loss's $22V$; [its Module 3](../pretrain/module_03_EN.html#kernels) switches on autocast, fused attention and `torch.compile`, [counts FLOPs for MFU](../pretrain/module_03_EN.html#measure) and [what a block keeps](../pretrain/module_03_EN.html#memory); and [its Module 4](../pretrain/module_04_EN.html#model) configures the 124M model. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion) makes the case for fusion and follows [FlashAttention](../ai-systems/module_05_EN.html#flash) on the hardware, and [its Module 6](../ai-systems/module_06_EN.html#timers) times GPU code and [computes MFU from a step](../ai-systems/module_06_EN.html#mfu). [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html#roofline) explains the roofline, and [Foundation Models, Module 17](../llm/module_17_EN.html#mlp-attention) the SwiGLU MLP and attention the kernels implement. In this series, Module 5 wrapped kernels in `torch.autograd.Function`s and proved their gradients; Module 6 wrote the fused cross-entropy and its chunked version; Modules 7 and 8 wrote FlashAttention, Module 8 with RoPE inside it; Module 9 explains `do_bench` and how close kernels come to the roofline; Module 10 registers kernels as custom operators; and Module 11 explains the interpreter's bf16 bugs and how to test low precision on a GPU.

## Exercises {#exercises}

:::: exercise A larger vocabulary {#ex-12-1} ★
Give the 124M model Llama 3's tokenizer, $V=128{,}256$, still tied, and keep $b=64$ sequences of 1,024 tokens. (a) How many parameters does it have, and what do the logits of one micro-batch take in bf16? (b) What does the loss hold at its peak eager, compiled (at $4.5V$ bytes per token) and as the fused linear cross-entropy, with Liger's chunk size? (c) With Pretraining in Practice's 27,704 bytes per token per layer and 18 bytes per parameter, what is the step's peak with the compiled loss and with the fused one, and what is the largest micro-batch, as a power of two, under 72 GB with each? (d) What is the fused kernel's roofline time on an H100?
::: solution
(a) The embedding grows by $(128{,}256-50{,}304)\times768=59{,}867{,}136$ weights, to 183,454,464 parameters. The logits take $2\times65{,}536\times128{,}256$ bytes, 16.8 GB.

(b) Eager, $22V$ bytes per token: 184.9 GB. Compiled, $4.5V$: 37.8 GB. Fused: $\lceil128{,}256/768\rceil=167$ and $\lceil65{,}536/167\rceil=393$, so chunks of 512 tokens, whose logits take 131.3 MB, beside $dx$ in bf16, 100.7 MB, and $dW$ in fp32, 394.0 MB: 0.626 GB. The output matrix's gradient is now the largest piece.

(c) The state is $18\times183{,}454{,}464$ bytes, 3.30 GB, and the blocks keep 21.79 GB. With the compiled loss the peak is 62.9 GB and a GPU fits 73 sequences under 72 GB, so $b=64$, with little to spare; with the fused loss, 25.7 GB and 198 sequences, so $b=128$. Recompute the chunk size when changing the batch. At both 198 and 199 sequences it is 2,048 tokens, giving 71.937 and 72.279 GB respectively.

(d) It reads the logits twice and writes the gradient once in bf16, 50.4 GB, 15.05 ms, 2.55 times the 50,304-row model's 5.90 ms. The model's FLOPs grow too, to $6\times183{,}435{,}264+113{,}246{,}208=1{,}213{,}857{,}792$ per token, 80.44 ms of tensor-core time per micro-batch, of which the output layer's $6\times128{,}256\times768$ per token are 48.7%.
```check
V1_, d_, N_, L_ = 128256, 768, 65536, 12
same((V1_ - 50304)*d_, 59867136)
P1_ = 123587328 + 59867136
same(P1_, 183454464)
rounds(Float(2*N_*V1_)/10**9, "16.8")
rounds(Float(22*V1_*N_)/10**9, "184.9")
rounds(Rational(9, 2)*V1_*N_/10**9, "37.8")
same(ceiling(Rational(V1_, d_)), 167)
same(ceiling(Rational(N_, 167)), 393)
same(2**ceiling(log(393, 2)), 512)
rounds(Float(512*V1_*2)/10**6, "131.3")
rounds(Float(N_*d_*2)/10**6, "100.7")
rounds(Float(V1_*d_*4)/10**6, "394.0")
fu1_ = 512*V1_*2 + N_*d_*2 + V1_*d_*4
rounds(Float(fu1_)/10**9, "0.626")
rounds(Float(18*P1_)/10**9, "3.30")
rounds(Float(N_*L_*27704)/10**9, "21.79")
rounds((18*P1_ + N_*L_*27704 + Rational(9, 2)*V1_*N_)/Float(10**9), "62.9")
rounds((18*P1_ + N_*L_*27704 + fu1_)/Float(10**9), "25.7")
same(floor((72*10**9 - 18*P1_)/(1024*(L_*27704 + Rational(9, 2)*V1_))), 73)
def fused_peak1_(b_):
    n_ = 1024*b_
    c_ = 2**ceiling(log(ceiling(Rational(n_, 167)), 2))
    return 18*P1_ + n_*(L_*27704 + 2*d_) + 4*V1_*d_ + 2*V1_*c_
same([2**ceiling(log(ceiling(Rational(b_*1024, 167)), 2)) for b_ in (198, 199)], [2048, 2048])
holds(fused_peak1_(198) <= 72*10**9)
holds(fused_peak1_(199) > 72*10**9)
rounds(fused_peak1_(198)/Float(10**9), "71.937")
rounds(fused_peak1_(199)/Float(10**9), "72.279")
rounds(Float(3*N_*V1_*2 + 16*N_)/10**9, "50.4")
rounds((3*N_*V1_*2 + 16*N_)/(Rational(335, 100)*10**12)*1000, "15.05")
rounds(Rational(3*N_*V1_*2 + 16*N_, 3*N_*50304*2 + 16*N_), "2.55")
same(12*7077888 + V1_*d_, 183435264)
same(6*183435264 + 113246208, 1213857792)
rounds(Rational(N_*1213857792, 989*10**12)*1000, "80.44")
rounds(Rational(6*V1_*d_, 1213857792)*100, "48.7")
```
:::
::::

:::: exercise An operator for the addition and the norm {#ex-12-2} ★★
Module 10's Exercise 10.3 designed an operator that adds the residual and normalises, and found its forward pass in fp32 no better than Inductor's own fusion. Count it in the full step under autocast, where the third section blamed most of the kernels' extra time on the addition and the cast around the norm. (a) What should its forward operator take and return, and what should it keep for the backward pass? What does its backward operator take and return? (b) Count its bytes per token, forward and backward, for a norm read by $k$ products, against the compiled region, $(12d+4)+((2k+14)d+4)$, and against the present kernels, $(24d+4)+((2k+30)d+4)$. Why can it not match the compiled region when $k\ge2$? (c) What does it save per step of the 124M model, and what gap is left?
::: solution
(a) Forward: the residual stream $x$ (fp32), the branch's output (bf16) and the gain, returning the new stream $x'=x+\text{branch}$ in fp32, the normalised output $y$ in bf16 and $1/\mathrm{rms}$, and keeping $x'$, the gain and $1/\mathrm{rms}$. Backward: the gradient of $y$, the gradient arriving at $x'$ from further down the stream, $x'$, the gain and $1/\mathrm{rms}$, returning the gradient of $x$ (fp32) and of the branch (the same values in bf16) and the gain's gradient. Both fakes return contiguous tensors in those dtypes.

(b) Forward: read $x$ ($4d$) and the branch ($2d$), write $x'$ ($4d$), $y$ ($2d$) and $1/\mathrm{rms}$ (4): $12d+4$, the compiled region's count, against $24d+4$ now. Backward: autograd hands the operator one gradient of $y$, so when $k\ge2$ products read $y$ their $k$ gradients are summed first, by a kernel that reads $2kd$ and writes $2d$, where Inductor's own norm kernel reads the $k$ gradients directly. The operator then reads that sum ($2d$), the stream's gradient ($4d$), $x'$ ($4d$) and $1/\mathrm{rms}$ (4), and writes two gradients ($4d$ and $2d$): $(2k+2)d+16d+4=(2k+18)d+4$ against $(2k+14)d+4$ compiled and $(2k+30)d+4$ now. With $k=1$ no sum is needed and the backward pass reads the one gradient itself: $16d+4$, as compiled.

(c) Each of the 24 norms inside the blocks saves $24d$ and the final one $28d$: $604d=463{,}872$ bytes per token, 30.4 GB per micro-batch, 9.07 ms on an H100. The sums of the gradients leave $4d$ per norm with $k\ge2$, $8d$ per block, 4.83 GB and 1.44 ms per step, between this operator and compiled code. With a single shared output $y$, this backward receives the sum. To expose the $k$ gradients separately one could change the operator boundary. Inductor may already see the whole region.
```check
d_, N_, L_ = 768, 65536, 12
bw_ = Rational(335, 100)*10**12
same(4*d_ + 2*d_ + 4*d_ + 2*d_ + 4, 12*d_ + 4)
k_ = symbols('k_', positive=True)
same(expand((2*k_ + 2)*d_ + (2*d_ + 4*d_ + 4*d_ + 4 + 4*d_ + 2*d_)), expand((2*k_ + 18)*d_ + 4))
same(expand((2*k_ + 18)*d_ + 4 - ((2*k_ + 14)*d_ + 4)), 4*d_)
same(expand((24*d_ + 4) + ((2*k_ + 30)*d_ + 4) - ((12*d_ + 4) + ((2*k_ + 18)*d_ + 4))), 24*d_)
same((24*d_ + 4) + (32*d_ + 4) - ((12*d_ + 4) + (16*d_ + 4)), 28*d_)
same(2*L_, 24)
same(24*24 + 28, 604)
same(604*d_, 463872)
rounds(Float(N_*604*d_)/10**9, "30.4")
rounds(N_*604*d_/bw_*1000, "9.07")
rounds(24*4*N_*d_/bw_*1000, "1.44")
rounds(Float(N_*L_*8*d_)/10**9, "4.83")
rounds(N_*L_*8*d_/bw_*1000, "1.44")
```
:::
::::

:::: exercise A context of 8,192 {#ex-12-3} ★★★
Train the 124M model at a context of $T=8{,}192$ with micro-batches of 8 sequences, the same 65,536 tokens. (a) Using Module 8's counts, what are one layer's attention FLOPs and bytes, forward and backward, with the library's seven products in the backward pass and with FlashAttention-2's five, and what limits each? (b) What do the 12 layers take per step each way, and what share of a compiled step is attention now, the other parts unchanged? (c) What do the two extra products cost per step, and what does RoPE inside the kernels save? (d) Should this run swap PyTorch's attention for the library's? What does the FLOP count for MFU become?
::: solution
(a) Per layer, $B=8$, $H=12$, $D=64$: the causal pairs are $8{,}192\times8{,}193/2$ per head, so the forward pass does $4\times96\times33{,}558{,}528\times64$ FLOPs, 824.7 G, 833.9 µs at 989 TFLOP/s, and moves the same 405.8 MB as at $T=1{,}024$, 121.1 µs: bound by arithmetic, seven times over. The backward pass moves 1,324.4 MB, 395.3 µs, and does 2,886.6 GFLOP with seven products, 2,918.7 µs, or 2,061.8 GFLOP with five, 2,084.8 µs: bound by arithmetic too.

(b) Forward 10.01 ms; backward 35.02 ms with seven products, 25.02 ms with five. With the assumed five-product baseline the two take 35.02 ms together, as long as the library's backward pass alone, in a compiled step of $85.61-6.20+35.02=114.43$ ms: 30.6%, against 7.2% at 1,024.

(c) The library's split backward recomputes $S$ and $dP$ in its $dQ$ kernel: 10.01 ms per step more than FlashAttention-2's five products, 8.7% of the baseline step. RoPE inside the kernels still saves 2.88 ms, since its passes depend on the tokens, not the context. So the swap would cost about 7 ms per step even with RoPE fused, before the untuned tiles.

(d) Keep the five-product baseline for plain causal attention until a benchmark shows a gain. An fp16 FlashAttention-3 speedup on H100 does not predict bf16 here. Module 8’s document masks or RoPE inside attention may justify specialised kernels if the selected backend handles them inefficiently. One way to reduce recomputation is a joint backward kernel that computes $S$ and $dP$ once and adds $dQ$ with atomics (Module 8). The FLOP count for MFU grows to $741{,}408{,}768+12\times12\times768\times8{,}192=1{,}647{,}378{,}432$ per token, so a step at the same MFU takes 1.93 times as long.
```check
B_, H_, T_, D_ = 8, 12, 8192, 64
bw_, fl_ = Rational(335, 100)*10**12, 989*10**12
same(T_*(T_ + 1)//2, 33558528)
af_ = 4*B_*H_*33558528*D_
rounds(Float(af_)/10**9, "824.7")
rounds(af_/Rational(fl_)*10**6, "833.9")
x_ = B_*H_*T_*D_*2
fb_, bb_ = 4*x_ + 4*B_*H_*T_, 13*x_ + 5*4*B_*H_*T_
rounds(Float(fb_)/10**6, "405.8")
rounds(fb_/bw_*10**6, "121.1")
rounds((af_/Rational(fl_))/(fb_/bw_), "7")
rounds(Float(bb_)/10**6, "1324.4")
rounds(bb_/bw_*10**6, "395.3")
rounds(Float(Rational(7, 2)*af_)/10**9, "2886.6")
rounds(Rational(7, 2)*af_/fl_*10**6, "2918.7")
rounds(Float(Rational(5, 2)*af_)/10**9, "2061.8")
rounds(Rational(5, 2)*af_/fl_*10**6, "2084.8")
rounds(12*af_/Rational(fl_)*1000, "10.01")
rounds(12*Rational(7, 2)*af_/fl_*1000, "35.02")
rounds(12*Rational(5, 2)*af_/fl_*1000, "25.02")
att8_ = 12*(af_/Rational(fl_) + Rational(5, 2)*af_/fl_)
rounds(att8_*1000, "35.02")
rounds(Float("85.61") - Float("6.20") + att8_*1000, "114.43")
rounds(att8_*1000/(Float("85.61") - Float("6.20") + att8_*1000)*100, "30.6")
extra_ = 12*af_/Rational(fl_)
rounds(extra_*1000, "10.01")
rounds(extra_*1000/(Float("85.61") - Float("6.20") + att8_*1000)*100, "8.7")
rounds(extra_*1000 - Float("2.88"), "7")
same(741408768 + 12*12*768*T_, 1647378432)
rounds(Rational(1647378432, 854654976), "1.93")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does each kernel enter the model as a `torch.library.custom_op`, with its backward kernel as a second operator, rather than inside a `torch.autograd.Function`?
- [ ] A custom operator runs faster than a Function on a GPU
- [x] `torch.compile` traces around a custom operator in one graph, and with a fake implementation for each operator it traces the backward pass too without launching a kernel on a tensor that holds no data
- [ ] `torch.autograd.Function` cannot save tensors for the backward pass
> The test is `torch._dynamo.explain`: one graph and no break, with the 10 operators inside it, and `opcheck`'s four tests passing.

? In the roofline estimate, the series' RMSNorm kernel and its surrounding operations move more bytes per norm than ideal compiled PyTorch. Why?
- [ ] The kernel reads its input twice
- [x] Inductor cannot fuse across a custom operator, so the residual addition before it and the cast after it become separate kernels
- [ ] The kernel keeps more for the backward pass
> Per token, $24d+4$ bytes forward against $12d+4$ compiled. An operator that takes the addition and writes bf16 recovers most of it.

? Under this memory model, for the 124M model at a context of 1,024, what does the fused linear cross-entropy gain over the loss compiled with the model?
- [ ] About half the step's time
- [ ] Nothing at all
- [x] Memory: the loss's 14.8 GB fall to 0.36 GB per micro-batch, room for micro-batches of 128, at about the same three passes over the logits
> On the roofline both take 5.90 ms for the loss; the products are the same three either way.
```
