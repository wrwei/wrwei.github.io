---
title: A fused cross-entropy
part: 2
minutes: 90
needs: Modules 2 and 5; [Pretraining in Practice, Module 12](../pretrain/module_12_EN.html), helps
lead: Trace a language model’s loss through memory. Compute cross-entropy, z-loss and their gradient in one kernel with two passes over each row. Reuse the logits’ storage and then chunk the output layer so the full matrix need never exist.
goals:
  - Count what an eager loss holds and when it peaks; Pretraining in Practice's loss with the z-loss keeps about 10V bytes per token in this setup from the forward pass to the backward pass and peaks at 22V when the log-sum-exp's backward pass makes three fp32 temporaries, 72.5 GB for the 124M model's micro-batch of 65,536 tokens
  - Write a kernel that computes the cross-entropy, the z-loss and their gradient with one program per token, an online log-sum-exp, an ignore index and the gradient written over the logits, and test it against PyTorch in fp32 and fp16 and with gradcheck in float64
  - Process the output layer and the loss in chunks of tokens so that only one chunk's logits ever exist, and weigh what that saves against what it costs; for the 124M model, 103 MB of logits at a time instead of 6.59 GB, with no increase in leading matrix FLOPs when the gradient is computed in the forward pass, or 9.0% more per step when the logits are recomputed
---

A language model ends in one matrix product and a loss. The output layer turns each token's hidden state, $H$ numbers, into $V$ scores, the **logits**, one per entry of the vocabulary, and the cross-entropy turns each token's logits into a number. The arithmetic is modest; the memory is not. A micro-batch of the series' 124M model has 65,536 tokens and $V=50{,}304$ logits per token, 3.30 billion values, and [Pretraining in Practice, Module 12](../pretrain/module_12_EN.html#recipe) estimated that its loss, computed eagerly with the z-loss, holds $22V$ bytes per token at its peak: 72.5 GB, so that the training step would ask an 80 GB H100 for 96.5 GB, more than it has. That page's fix was to compile the loss. This lesson writes the kernel instead. It first counts what the eager loss holds, tensor by tensor and operation by operation, and reconciles the count with Pretraining in Practice's figure. Then it writes a kernel that computes the loss, the z-loss and their gradient in one launch with two passes over each valid row, with Module 2's online log-sum-exp, and writes the gradient over the logits, so that a unit upstream gradient requires no new logits-sized buffer. Last, it chunks the output layer and the loss together, as Liger Kernel's fused linear cross-entropy does, so that the full logits never exist, and counts what that costs.

## What the loss holds {#logits}

The output layer computes $xW^{\top}$ for the $N$ tokens of a batch, $x$ being their $N\times H$ hidden states and $W$ the $V\times H$ output matrix, and so makes an $N\times V$ matrix of logits. The 124M model's vocabulary is GPT-2's 50,257 tokens padded to $V=50{,}304=786\times64$ rows. Llama 3 8B's paper gives its vocabulary as 128,000 tokens and its width as $H=4{,}096$ (Dubey and others, 2024, Table 3); Liger Kernel's benchmark profile `LLAMA_3_8B`, at the commit this lesson follows, gives the output layer 128,256 rows. A micro-batch of the 124M model, $b=64$ sequences of $T=1{,}024$ tokens, has $N=65{,}536$ rows of logits, 6.59 GB in bf16 (Module 2 counted what a softmax over them moves). The log-probabilities have just as many entries, while row statistics need just one entry per token.

Here is Pretraining in Practice's loss, as its core defines it and the compute block runs it:

```python norun
def lm_loss(logits, targets, z_loss=0.0):
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce
```

The **z-loss** adds $\lambda\ell_t^2$ per token, where $\ell_t=\log\sum_je^{x_{tj}}$ is the token's **log-sum-exp**, the logarithm of the softmax's normaliser $Z$; it pulls $\log Z$ towards 0, and PaLM used $\lambda=10^{-4}$ ([Foundation Models, Module 12](../llm/module_12_EN.html#spikes); [Pretraining in Practice, Module 4](../pretrain/module_04_EN.html#run) sets it). Follow the tensors. Under autocast the model hands over bf16 logits, 2 bytes per entry, which the caller still holds. `logits.float()` makes an fp32 copy, 4 bytes per entry. `F.cross_entropy` runs two operators, `_log_softmax` and `nll_loss_forward`; autograd keeps the log-probabilities, the first one's output, for the backward pass. `torch.logsumexp` keeps its input, the fp32 copy, and its output. So from the end of the forward pass to the start of the backward pass the loss holds $2+4+4=10$ bytes per token per vocabulary entry, $10V$ bytes per token. The library's `saved_bytes`, which counts the tensors autograd saves and leaves out the caller's own, finds $8V$. In the loss formulas below $x_{tj}$ denotes a logit, distinct from the hidden state $x$ in the matrix product. All multiples of $V$ count the leading terms, excluding scalars and row-sized summaries.

The peak comes later. In this eager CPU trace the backward pass takes the z-loss's branch, and the log-sum-exp's backward pass computes its gradient, $g\,e^{x-\ell}$, as three operators, `sub`, `exp` and `mul`, each making a new fp32 tensor of $V$ entries per token while the others are still alive. At the last of them the loss holds $10V+12V=22V$ bytes per token. Then the temporaries and the fp32 copy are released, and the cross-entropy's own backward pass rises only to $18V$. Without the z-loss the forward pass leaves $6V$ (the fp32 copy is released at once, since nothing saves it) and the peak is $14V$.

The compute block extends Module 1’s `Traffic` into `Held`, a `TorchDispatchMode`. It counts storage returned by dispatched operators, skips aliases it recognises and uses `weakref.finalize` to track lifetimes in Python. It measures neither internal workspaces nor allocator rounding, caching or fragmentation. For the eager CPU run with z-loss, `Held` reports $10.00V$ after forward and peaks at `mul` with $22V$ plus 8 bytes per token and 16 bytes overall. The leading terms are the caller's bf16 logits, their fp32 copy and the log-probabilities ($10V$), then three fp32 temporaries ($12V$). Pretraining in Practice, Module 12 also used a CPU observation of about $4.5V$ for a compiled loss. The operation order, fusion and tensor lifetimes can all change on a GPU. Measure that configuration separately.

::: example What the loss of one micro-batch holds
At $22V$ bytes per token, the 124M model's loss holds $22\times50{,}304=1{,}106{,}688$ bytes per token, 1.11 MB, and 72.5 GB for the 65,536 tokens of a micro-batch, as Pretraining in Practice found. The model's twelve blocks keep $12\times27{,}704=332{,}448$ bytes per token for their backward pass when compiled (Pretraining in Practice, Module 12), so the eager loss alone holds 3.3 times as much as all the blocks together. Its saved tensors are only $8V$, 26.4 GB: a plan that counts those alone misses 46.2 GB of the peak, and one that counts the $10V$ held between the passes, 33.0 GB, misses 39.6 GB. For Llama 3 8B, $22\times128{,}256=2{,}821{,}632$ bytes per token, 2.82 MB: one sequence of 8,192 tokens makes the loss hold 23.1 GB, 29% of an 80 GB H100, from bf16 logits of 2.10 GB. Without the z-loss the peak is $14V$, also 46.2 GB for the 124M micro-batch. Liger Kernel's authors give an example of their own: for Gemma, with a 256k vocabulary, a batch of 8 sequences of 4,096 tokens makes "a 16.8 GB logit tensor of precision bfloat16" (Hsu and others, 2024), which is $8\times4{,}096\times256{,}000\times2$ bytes.
```check
V_, N_, VL_ = 50304, 65536, 128256
same(786*64, V_)
same(64*1024, N_)
rounds(Float(N_*V_)/10**9, "3.30")
rounds(Float(2*N_*V_)/10**9, "6.59")
same(2 + 4 + 4, 10)
same(10 + 12, 22)
same(22*V_, 1106688)
rounds(Float(22*V_)/10**6, "1.11")
rounds(Float(22*V_*N_)/10**9, "72.5")
same(12*27704, 332448)
rounds(Rational(22*V_, 332448), "3.3")
rounds(Float(8*V_*N_)/10**9, "26.4")
rounds(Float(10*V_*N_)/10**9, "33.0")
rounds(Float(12*V_*N_)/10**9, "39.6")
same(22*VL_, 2821632)
rounds(Float(22*VL_)/10**6, "2.82")
rounds(Float(22*VL_*8192)/10**9, "23.1")
rounds(Rational(22*VL_*8192, 80*10**9)*100, "29")
rounds(Float(2*VL_*8192)/10**9, "2.10")
rounds(Float(14*V_*N_)/10**9, "46.2")
rounds(Float(8*4096*256000*2)/10**9, "16.8")
rounds((18*123587328 + N_*(12*27704 + 22*V_))/Float(10**9), "96.5")
```
:::

## Loss, z-loss and gradient in one kernel {#kernel}

The loss over the $n$ tokens with non-ignored targets, assuming $n>0$, is
$$
L=\frac1n\sum_t\bigl(\ell_t-x_{t,y_t}+\lambda\ell_t^2\bigr),
$$
where $y_t$ is token $t$'s target. The derivative of $\ell_t$ with respect to logit $x_{tj}$ is the softmax probability $p_{tj}=e^{x_{tj}-\ell_t}$, so
$$
\frac{\partial L}{\partial x_{tj}}=\frac{p_{tj}(1+2\lambda\ell_t)-[j=y_t]}{n},
$$
with $[j=y_t]$ equal to 1 at the target and 0 elsewhere. Once $\ell_t$, the target and the normalisation are known, each gradient entry uses only its own logit. If we have exclusive use of a disposable logits buffer, we can overwrite it. [Liger Kernel](https://github.com/linkedin/Liger-Kernel/blob/main/src/liger_kernel/ops/cross_entropy.py) uses this strategy. The series' kernel follows `liger_cross_entropy_kernel` at commit b8acbbe, without its label smoothing, class weights, soft-capping and accuracy outputs; the compute block runs exactly this code:

**Before launch**, check that the logits have non-overlapping rows and unit column stride. Valid rows need finite logits. Supply a contiguous vector of targets on the same device. We use int64 for compatibility with the PyTorch reference. Each target must equal the ignore index or lie in $[0,V)$ because the kernel loads `logits_ptr + y` without a mask.

The launcher checks target shape, storage, device and range before using any target as an address offset. It accepts int32 or int64 and raises `ValueError` if every target is ignored. Reading a device flag and the valid count synchronises the host with the GPU. For timed training, validate on the CPU during batching and pass the checked count to the kernel, or include that cost in the timing.

```python norun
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
```

Each program takes one token's row. It reads the target first. If the target is the **ignore index**, −100 by PyTorch's convention for padding and masked positions, the program writes a row of zeros and a loss of 0, and never reads the logits. Otherwise it reads the target's logit $x_{y}$ before anything else: the second pass will overwrite it. The implementation relies on the first pass's cross-warp reductions completing the target read before the second pass overwrites that location. If changing the layout or moving the read, recheck synchronisation on the GPU. The interpreter cannot test a warp race. The first pass is Module 2's online softmax, the running maximum $m$ and the running sum $d$ of $e^{x-m}$, rescaled whenever $m$ grows, which gives $\ell=m+\log d$ in one read of the row. The second pass reads the row again, computes each gradient entry in `ACC` (fp32, or fp64 under gradcheck) and stores it over the logit in the logits' own dtype. The per-token loss $\ell-x_y$ and $\ell$ go to two buffers in the accumulation dtype, from which the launcher, `cross_entropy_forward`, sums the cross-entropy and the z-loss in that dtype. The program number is widened to int64 before it is multiplied by the row stride: across the 124M model's micro-batch the offsets reach $3.3\times10^9$, beyond int32's $2^{31}-1$, as Module 2 found. A block holds at most 32,768 logits, Liger's cap (Module 2 found that a whole row of 65,536 lanes spills); the 124M model's rows take two blocks per pass. The z-loss is averaged over the tokens that are not ignored, as in Liger; Pretraining in Practice's `lm_loss` averages over all tokens, which is the same when none is ignored.

`CrossEntropyFunction` saves the overwritten buffer as $\partial L/\partial x$ and marks the separate cross-entropy output as logging only. An incoming scalar gradient of 1 lets backward return the saved buffer. Otherwise it multiplies, allocating another buffer. The `.item()` check can synchronise a GPU. Both wrappers here are for first derivatives only.

**For general autograd use, pass `inplace=False`.** The lab deliberately demonstrates destructive storage reuse. Raw writes in this example are invisible to PyTorch's [in-place modification tracking](https://github.com/pytorch/pytorch/blob/main/torch/autograd/function.py). The wrapper does not declare the mutation with `mark_dirty` or return the mutated input. Even evaluation overwrites the buffer. A leaf, view, saved tensor, or another consumer such as a prediction logger could silently read gradients as logits. Use a private working copy or the chunked version below.

How should such a kernel be tested? Against a float64 reference computed from the same inputs, as in Module 1. The kernel computes in fp32, and on these samples its loss and gradient agree with the reference to about $10^{-7}$ relative to the largest value; in fp16 the gradient is rounded once, at the store, so we allow $2^{-11}$ of the largest magnitude plus a margin for fp32 arithmetic. This relative tolerance is not a bound in the subnormal range (Exercise 6.2). The ignore index needs a test that a wrong kernel fails: the compute block fills the ignored rows with NaN, to catch them contaminating the loss, and checks that their gradient rows come back exactly 0. The masks need poison past the end, as in Module 1: the last row of logits is followed by canaries, which a missing mask in the second pass would overwrite. And the gradient as a whole gets `torch.autograd.gradcheck` in float64, with the z-loss and an ignored token, which compares it with finite differences of the kernel's own loss.

::: example One row by hand
Take one token with logits $x=(1,0,0,-1)$, target $y=1$ (the second entry counting from zero), $\lambda=10^{-4}$ and blocks of size two. After the first block, $m=1$ and $d=1+e^{-1}\approx1.367879$. The second block's maximum, zero, does not raise $m$, so there is no need to rescale the previous sum.

$$
\begin{aligned}
d &= 1+2e^{-1}+e^{-2}\approx1.871094,\\
\ell &=1+\ln d\approx1.626523.
\end{aligned}
$$

The probabilities $p=e^{x-\ell}$ form a column vector.

$$
p\approx\begin{bmatrix}
0.534447\\0.196612\\0.196612\\0.072329
\end{bmatrix}.
$$

The cross-entropy is $\ell-x_y\approx1.626523$ nats. The z-loss adds $\lambda\ell^2\approx2.6456\times10^{-4}$. Multiply each probability by $1+2\lambda\ell\approx1.000325$ and subtract one from the target entry to get the gradient.

$$
\nabla_x L\approx\begin{bmatrix}
0.534621\\-0.803324\\0.196676\\0.072353
\end{bmatrix}.
$$

Without the z-loss the gradient sums to zero because adding the same constant to every logit preserves all probabilities. With the z-loss the sum is $2\lambda\ell\approx3.253\times10^{-4}$, the derivative of the penalty under a common shift of the logits.
```check
d1_ = 1 + exp(-1)
rounds(d1_, "1.367879")
d2_ = d1_ + exp(-1) + exp(-2)
rounds(d2_, "1.871094")
l_ = 1 + log(d2_)
rounds(l_, "1.626523")
p_ = [exp(v - l_) for v in (1, 0, 0, -1)]
rounds(p_[0], "0.534447")
rounds(p_[1], "0.196612")
rounds(p_[3], "0.072329")
same(sum(p_).simplify(), 1)
rounds(Rational(1, 10**4)*l_**2, "2.6456e-4")
f_ = 1 + 2*Rational(1, 10**4)*l_
rounds(f_, "1.000325")
g_ = [p_[0]*f_, p_[1]*f_ - 1, p_[2]*f_, p_[3]*f_]
rounds(g_[0], "0.534621")
rounds(g_[1], "-0.803324")
rounds(g_[2], "0.196676")
rounds(g_[3], "0.072353")
rounds(sum(g_), "3.253e-4")
holds(abs(sum(g_) - 2*Rational(1, 10**4)*l_) < Rational(1, 10**20))
```
:::

These are interpreter tests (parts 1 and 2). Part 1 sums the row results in float64 to isolate kernel error. The launcher normally sums them in fp32. Over rows of 5,000 logits in blocks of 1,024, and over the 124M model's 50,304 in Liger's blocks of 32,768, the cross-entropy, the z-loss term and the log-sum-exps agree with float64 to within $6\times10^{-8}$, and the gradient to within $10^{-7}$ in fp32 and $4.0\times10^{-4}$ in fp16, inside the tolerance of $2^{-11}+10^{-6}=4.89\times10^{-4}$. The ignored rows' gradients are exactly 0, the canaries are untouched, and gradcheck passes. Part 1 also exposes a failure for a confident prediction with no z-loss. When the target's logit exceeds the others by a wide margin, $d$ is 1 plus a sum smaller than fp32 can add to 1, so $\ell$ rounds to $x_y$: the kernel reports a loss of exactly 0 and a gradient of exactly 0 at the target, where the values rounded to two significant digits for a margin of 30 over one other logit are $9.4\times10^{-14}$ and $-9.4\times10^{-14}$. Liger's kernel at the cited commit keeps a second running sum without the target's term to recover both (Exercise 6.3).

What does the offline build show? We count static PTX instructions, not the dynamic totals over all iterations and branches. Compiled for `sm_90` with bf16 logits, Liger's block of 32,768 and its 32 warps, a program has 1,024 threads, each holding 32 logits of a block. The 64 bytes each thread reads per block are four 16-byte loads, `ld.global.v4`, in each pass; the stores are four more in the second pass and four in the loop that zeroes an ignored row. There are 65 `ex2.approx.f32` per thread, 32 per pass for the logits and one for the rescaling factor, since Triton computes `tl.exp` in fp32 as $2^{x\log_2e}$ (Module 2), and 20 `shfl.sync` for the two reductions of the first pass, which meet across the 32 warps in 128 bytes of shared memory. The three loops of the source, over the blocks of a row, stay loops in the compiled code, because the row's length is a runtime argument. This build reports 63 registers per thread and zero stack bytes, and at 32 warps it has to fit: [65,536 registers](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html) shared by 1,024 threads leave at most 64 each. With 8 warps the same block spreads over 256 threads, 128 logits each, and the compiler uses 170 registers; Liger's comment in its launcher attributes its choice of 32 warps on Hopper to measurements of the whole forward and backward pass, and 8 warps for 16-bit logits on Blackwell. Module 3 explains how registers set the number of programs a multiprocessor runs at once.

::: widget name=occupancy
In part A, switch the GPU to the H100 SXM and enter the compiled cross-entropy kernel: 63 registers per thread, 128 bytes of shared memory, num_warps 32. One program fits per SM, limited by registers: 32 of the 64 warps, an occupancy of 50%, and at most 132 programs at once on the GPU. Try 65 registers: the program no longer fits at all, which is why the compiler must stay at 64 or below at this width. Then try 8 warps with 170 registers and 32 shared bytes, the 8-warp compile: still one program per SM, now 12.5% occupancy. Which configuration offers more resident warps? The actual number of simultaneous loads also depends on instruction scheduling.
:::

::: example What an H100 runs
At 32 warps, $32\times32=1{,}024$ threads share a block of 32,768 logits, 32 each; in bf16 that is 64 bytes, four 16-byte loads per pass, 8 in all. The static exponential count is $32+1+32=65$ per thread across the loop bodies. A warp's registers are allocated in units of 256, so 63 registers make $32\times63=2{,}016$, rounded up to 2,048 per warp, and 32 warps take $2{,}048\times32=65{,}536$, the whole register file: one program per SM, 32 of 64 warps, 50%. At 65 registers a warp would need 2,304, and 32 of them 73,728, more than the SM has. At 8 warps each thread holds 128 logits, the reductions take 4 bytes of shared memory per warp, 32 in all, and 170 registers give 5,632 per warp: 2 warps per sub-partition of 16,384, 8 per SM, one program, 12.5%. A row of 50,304 logits takes two blocks per pass, the second with $65{,}536-50{,}304=15{,}232$ lanes masked, 23.2% of both blocks together. Masked lanes request no logit bytes, though instructions still execute and traffic is counted in transactions.
```check
same(32*32, 1024)
same(Rational(32768, 1024), 32)
same(32*2, 64)
same(Rational(64, 16), 4)
same(32 + 1 + 32, 65)
same(32*63, 2016)
same(ceiling(Rational(2016, 256))*256, 2048)
same(2048*32, 65536)
same(Rational(65536, 1024), 64)
same(floor(Rational(16384, 2048))*4//32, 1)
rounds(Rational(32, 64)*100, "50")
same(ceiling(Rational(32*65, 256))*256, 2304)
same(2304*32, 73728)
holds(73728 > 65536)
same(Rational(32768, 8*32), 128)
same(8*4, 32)
same(ceiling(Rational(32*170, 256))*256, 5632)
same(floor(Rational(16384, 5632)), 2)
same(2*4, 8)
rounds(Rational(8, 64)*100, "12.5")
same(2*32768 - 50304, 15232)
rounds(Rational(15232, 65536)*100, "23.2")
same(2*(5 + 5), 20)
same(32*4, 128)
rounds(Float(65535*50304)/10**9, "3.3")
holds(65535*50304 > 2**31 - 1)
```
:::

Estimate a bandwidth-limited time as in Modules 1 and 2. Assume no ignored tokens, a unit upstream gradient and in-place reuse. The kernel reads the logits twice and writes the gradient once, $3NV$ elements, plus 16 bytes per token for the target, the loss and the log-sum-exp: 19.78 GB for the 124M micro-batch in bf16, 5.90 ms on an H100's roofline, as much as Module 2's looped softmax over the same logits. This counts the main kernel only. It omits the extra target-logit read, the launcher’s reductions and synchronisations, and any validation or copies. Eager PyTorch runs ten operators over tensors of $V$ entries per token for the same work, three in the forward pass and the seven of the backward pass that the compute block lists, each reading its inputs from memory and writing its result: $18V$ bytes per token forward and $58V$ backward by Module 1's count, once the log-probabilities are left out that `nll_loss_forward` reads only at each target and `nll_loss_backward` does not read. That is $76V$ per token, 250.6 GB and 74.8 ms for the micro-batch, 12.7 times the kernel’s modelled traffic. This ratio is not a speedup measurement.
```check
NV_ = 65536*50304
same(18 + 58, 76)
rounds(Float(76*NV_)/10**9, "250.6")
rounds(76*NV_/(Rational(335, 100)*10**12)*1000, "74.8")
rounds(Rational(76*NV_, 3*NV_*2 + 65536*16), "12.7")
```

Liger's authors measured their cross-entropy on one A100 80 GB against their baseline at about 3 times the speed and a fifth of the memory "for a vocab size of 163840" ([Hsu and others, 2024](https://arxiv.org/pdf/2410.10989#page=9); Liger v0.2.1, the median of 10 runs). Module 9 measures kernels on a GPU.

## Avoiding the full logits matrix {#chunked}

The in-place kernel still needs the logits to exist: the output layer writes all $NV$ of them, 6.59 GB for the 124M micro-batch, before the loss reads them. Fusing the output layer into the loss removes even that. Split the $N$ tokens into chunks of $c$. For each chunk, compute its logits $x_cW^{\top}$, let the kernel turn them into their own gradient $G_c=\partial L/\partial(x_cW^{\top})$, and use $G_c$ at once for the output layer's two gradients:
$$
\begin{aligned}
dx_c&=G_cW,\\
dW&\mathrel{+}=G_c^{\top}x_c .
\end{aligned}
$$
Then free the chunk. Only one chunk's logits ever exist, and the backward pass has nothing left to do but multiply the saved $dx$ and $dW$ by the incoming gradient, or return them as they are when it is 1. This is Liger Kernel's **[fused linear cross-entropy](https://github.com/linkedin/Liger-Kernel/blob/main/src/liger_kernel/ops/fused_linear_cross_entropy.py)** (its source credits the `efficient_cross_entropy` repository of the GitHub user mgmalek for the idea), and the series' version follows the forward function of Liger's version at commit b8acbbe, with PyTorch's matrix products, typically using cuBLAS or cuBLASLt on NVIDIA GPUs, as Liger's are. Its loop:

```python norun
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
```

The kernel normalises by $n$, the number of tokens not ignored in the whole batch, not in the chunk, so the chunks' gradients add up to the batch's. The chunk size follows Liger's rule, which makes a chunk's $c\times V$ logits about as large as the $N\times H$ hidden states:
$$
c=\min\bigl(2^{\lceil\log_2\lceil N/\lceil V/H\rceil\rceil\rceil},\,N\bigr).
$$
For the 124M micro-batch, $\lceil50{,}304/768\rceil=66$ and $\lceil65{,}536/66\rceil=993$, so chunks of 1,024 tokens, 64 of them. Liger also makes sure the previous chunk is freed before the next is made ("no transposed/scaled gradient or CE argument tuple may keep the previous chunk alive", its comment says). In Python the line that makes a chunk's logits runs while the name `logits` still holds the previous chunk, so without the `del logits` at the end of each step two chunks would be alive at once. The loop also accumulates $dW$ in place, instead of adding a $V\times H$ temporary per chunk: with `addmm_` when the dtypes agree, and, for bf16 products added into the fp32 sum on a CUDA GPU, with `torch.addmm` and `out_dtype=torch.float32`, as Liger does, where supported. On CPU the 16-bit fallback forms a temporary product, rounds it to the input dtype and converts it to fp32 before addition. By default Liger accumulates in the weight's own dtype, and in fp32 when `accum_dtype=torch.float32` is passed. The compute block measures the chunked version at 512 tokens, $H=256$ and $V=4{,}096$ in fp32: it holds exactly $cV+NH+VH+cH$ fp32 values beyond its inputs, a chunk's logits, $dx$, $dW$ and one chunk's $G_cW$, plus 8 bytes per token, against $20V$ bytes per token for `F.linear` followed by the eager loss.

What does it cost? For a mean loss and two trainable inputs, the leading matrix FLOP count stays the same. Smaller matrix products can still change throughput. The output layer's forward and backward passes are three matrix products of $2NHV$ FLOPs each, the logits, $dx$ and $dW$; the fused version does the same three, all in the forward pass. Three things change instead. The gradient work is done in the forward pass whether or not a backward pass follows, so a purpose-built evaluation path can skip this work when no gradients are needed. The forward pass produces $dx$ and accumulates $dW$: an fp32 $dW$ is 154.5 MB for the 124M model and 2.10 GB for Llama 3 8B, memory the backward pass would allocate anyway, but now held for longer. And the gradients are fixed before the backward pass sees its incoming gradient, so a per-token incoming gradient, which a loss returned per token (`reduction="none"`) receives, cannot be folded in afterwards, because $dW$ has already summed over the tokens. For that case Liger saves $x$ and $W$ and recomputes the chunked logits in the backward pass, one more product, $2HV$ FLOPs per token: a third more arithmetic in the output layer. Recomputation avoids retaining full gradients between passes. It needs $x$, $W$, targets and loss settings, and additional elementwise work.

::: example The output layer of two models
For the 124M micro-batch, chunks of 1,024 tokens hold $1{,}024\times50{,}304\times2$ bytes, 103.0 MB, 1,572 bytes per token, against 6.59 GB for the logits that the in-place kernel needs, 100,608 bytes per token, and 72.5 GB for the eager loss. $dx$ in bf16 is 100.7 MB and $dW$ in fp32 154.5 MB, so these three buffers total 0.358 GB fused, against 6.85 GB for the in-place kernel, whose backward pass allocates the same $dx$ and $dW$ while the logits' gradient is still held. The three products cost $6NHV=15.19$ TFLOP, 15.36 ms at 989 TFLOP/s, so the loss kernel's 5.90 ms is not negligible beside them. Recomputing the logits would add $2HV=77{,}266{,}944$ FLOPs per token, 9.0% of the model's 854,654,976 per token in Pretraining in Practice's count. For Llama 3 8B at 8,192 tokens, $\lceil128{,}256/4{,}096\rceil=32$ and chunks of 256 tokens hold 65.7 MB, 8,016 bytes per token, against 2.10 GB of logits. Here the fp32 $dW$ is as large as all the logits, $4\times128{,}256\times4{,}096=2{,}101{,}346{,}304$ bytes, because $8{,}192\times2=4{,}096\times4$: fusion takes this three-buffer estimate from the in-place kernel's 4.27 GB to 2.23 GB, a factor of 1.9, not of hundreds. Recomputation would add 1,050,673,152 FLOPs per token, 2.3% of the 45.0 GFLOP that six FLOPs per weight of its 32 blocks and output layer cost.

These subtotals omit row buffers, temporaries, conversions and workspaces. The CUDA branch below accumulates $dW$ in fp32 but returns it in the weight dtype. With bf16 weights the cast can keep both copies alive alongside $dx$ even after the last logits are released. For Llama the three tensors alone take $6VH+2NH$ bytes, 3.22 GB. The in-place baseline also assumes an fp32 weight gradient in the model. A real bf16 matrix product need not return one.
```check
c124_ = min(2**ceiling(log(ceiling(Rational(65536, ceiling(Rational(50304, 768)))), 2)), 65536)
same(ceiling(Rational(50304, 768)), 66)
same(ceiling(Rational(65536, 66)), 993)
same(c124_, 1024)
same(Rational(65536, 1024), 64)
rounds(Float(1024*50304*2)/10**6, "103.0")
rounds(Rational(1024*50304*2, 65536), "1572")
same(2*50304, 100608)
rounds(Float(65536*768*2)/10**6, "100.7")
rounds(Float(50304*768*4)/10**6, "154.5")
rounds(Float(1024*50304*2 + 65536*768*2 + 50304*768*4)/10**9, "0.358")
rounds(Float(2*65536*50304 + 65536*768*2 + 50304*768*4)/10**9, "6.85")
rounds(Float(6*65536*768*50304)/10**12, "15.19")
rounds(6*65536*768*50304/(989*Float(10)**12)*1000, "15.36")
same(2*768*50304, 77266944)
rounds(Rational(77266944, 854654976)*100, "9.0")
cL_ = min(2**ceiling(log(ceiling(Rational(8192, ceiling(Rational(128256, 4096)))), 2)), 8192)
same(ceiling(Rational(128256, 4096)), 32)
same(cL_, 256)
rounds(Float(256*128256*2)/10**6, "65.7")
same(Rational(256*128256*2, 8192), 8016)
same(4*128256*4096, 2101346304)
same(8192*2, 4096*4)
same(2*8192*128256, 4*128256*4096)
rounds(Float(2*8192*128256 + 8192*4096*2 + 4*128256*4096)/10**9, "4.27")
rounds(Float(256*128256*2 + 8192*4096*2 + 4*128256*4096)/10**9, "2.23")
rounds(Rational(2*8192*128256 + 8192*4096*2 + 4*128256*4096, 256*128256*2 + 8192*4096*2 + 4*128256*4096), "1.9")
rounds(Float(6*128256*4096 + 2*8192*4096)/10**9, "3.22")
same(2*4096*128256, 1050673152)
fL_ = 6*(32*(2*4096*4096 + 2*4096*1024 + 3*4096*14336) + 4096*128256)
same(fL_, 45027950592)
rounds(Float(fL_)/10**9, "45.0")
rounds(Rational(1050673152, fL_)*100, "2.3")
```
:::

Liger's paper reports what the kernels do together. With Liger's kernels in place of Hugging Face's implementations, fine-tuning LLaMA 3-8B on 4 A100 80 GB GPUs in bf16, at batch size 64 and sequence length 512, gave 42.8% higher throughput and 54.8% lower GPU memory use, measured after 20 training steps ([Hsu and others, 2024](https://arxiv.org/pdf/2410.10989#page=10)). The paper does not separate the loss's share of either figure; the first section's count shows why it can be large, since at Llama 3's vocabulary an eager loss with the z-loss holds 2.82 MB per token.

::: compute A fused cross-entropy, tested, counted and compiled
The first block is this lesson's part of the project's `kernels.py`, copied with its names: `acc_type`, `torch_dtype` and `saved_bytes` from the helpers, and the Lesson 6 section, `cross_entropy_kernel` with its launchers, autograd Functions and PyTorch reference, the fused linear cross-entropy and the byte count `cross_entropy_bytes`. From Module 1 come `Traffic`, with `tensor_bytes`, and `worst`. New here are `Held`, which counts the bytes the tensors hold, and Pretraining in Practice's `lm_loss`. Triton's interpreter leaves each launch's arguments in a reference cycle (a recursive helper inside `GridExecutor._init_args_hst` keeps their storages), which Python frees only when its cycle collector runs, so `Held` runs the collector before it counts a new allocation; otherwise a chunk of logits that nothing uses would count as alive. The block prints (1) the kernel against PyTorch in fp32 and fp16, with the ignore index, the canaries and a confident token, and the autograd Function with an incoming gradient; (2) gradcheck in float64; and (3) the fused linear cross-entropy against `F.linear` and the reference loss, with Liger's chunk size and with a chosen one. The second block prints (4) the bytes held, operator by operator, and the eager loss's traffic, for the eager loss, the in-place kernel and the fused linear version, and (5) the same counts as formulas for the 124M model and Llama 3 8B, with FLOPs and roofline times on an H100. The third adds Module 1's compile helpers and prints (6) the kernel compiled for `sm_90` at 32 and 8 warps. It prints no timings and takes about 12 seconds: about 6 in the interpreter and gradcheck, and two compiles.
```python
import os

# Read when triton is imported, so they come first. TRITON_INTERPRET=1 runs every kernel on CPU tensors, one program
# at a time, in NumPy; set it to 0 before importing triton to run the kernels on a GPU, with tensors on the GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")       # one NumPy thread: jobs running side by side share the cores

import base64
import gc
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
import weakref
from types import SimpleNamespace

import torch
import torch.nn.functional as F
import triton
import triton.language as tl
from torch.utils._python_dispatch import TorchDispatchMode
from torch.utils._pytree import tree_leaves


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


def saved_bytes(fn, *args):
    """Run fn(*args) and count the bytes of the tensors autograd saves for the backward pass, each storage once,
    leaving out the storages of the arguments themselves (the caller holds those anyway). Returns (bytes, out)."""
    own = {a.untyped_storage().data_ptr() for a in args if isinstance(a, torch.Tensor)}
    seen = {}

    def pack(t):
        s = t.untyped_storage()
        if s.data_ptr() not in own:
            seen[s.data_ptr()] = s.nbytes()
        return t

    with torch.autograd.graph.saved_tensors_hooks(pack, lambda t: t):
        out = fn(*args)
    return sum(seen.values()), out


def tensor_bytes(tree):
    """Bytes of the tensors in a nested structure; a broadcast view (an expand, as autograd makes of a mean's
    gradient) counts at the size of its storage, not of its shape."""
    return sum(min(x.numel() * x.element_size(), x.untyped_storage().nbytes())
               for x in tree_leaves(tree) if isinstance(x, torch.Tensor))


class Traffic(TorchDispatchMode):
    """Inside `with Traffic() as t:`, records the operations PyTorch dispatches and the bytes they move, taking
    each operation as one kernel that reads every tensor argument and writes every result once; t.moves keeps
    each operation's bytes read and bytes written. Views (view, expand, transpose) move nothing and are left
    out."""

    def __init__(self):
        super().__init__()
        self.ops, self.bytes, self.moves = [], 0, []

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = func(*args, **(kwargs or {}))
        if not func.is_view:
            read, written = tensor_bytes((args, kwargs)), tensor_bytes(out)
            self.ops.append(func.overloadpacket.__name__)
            self.bytes += read + written
            self.moves.append((read, written))
        return out


def worst(out, ref):
    """The largest error of out against a reference, relative to the reference's largest value, in float64."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


class Held(Traffic):
    """New here: Traffic that also follows every storage an operation returns, from the moment it is allocated until
    nothing refers to it any more, and keeps the bytes alive (`live`), their largest value (`peak`) and the live
    bytes after each operation (`log`). A result that shares an argument's storage (a view, an in-place or out=
    operation) allocates nothing. Memory an operation uses inside its own kernel, and a GPU allocator's caching and
    rounding, are not counted: this is the tensors' own memory."""

    def __init__(self):
        super().__init__()
        self.live = self.peak = 0
        self.alive, self.log = {}, []

    def __enter__(self):
        gc.freeze()    # objects that exist already are never garbage here, and need not be searched
        return super().__enter__()

    def __exit__(self, *exc):
        gc.unfreeze()
        return super().__exit__(*exc)

    def _free(self, key):
        self.live -= self.alive.pop(key)

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = super().__torch_dispatch__(func, types, args, kwargs)
        given = {a.untyped_storage().data_ptr() for a in tree_leaves((args, kwargs)) if isinstance(a, torch.Tensor)}
        new = {}
        for t in tree_leaves(out):
            if isinstance(t, torch.Tensor):
                s = t.untyped_storage()
                if s.data_ptr() not in given and s.data_ptr() not in self.alive and s.nbytes() > 0:
                    new[s.data_ptr()] = s
        if new:
            gc.collect()   # first free what only a reference cycle holds: Triton's interpreter leaves one per launch
        for key, s in new.items():
            self.alive[key] = s.nbytes()
            self.live += s.nbytes()
            weakref.finalize(s, self._free, key)   # runs when the storage itself is freed
        self.peak = max(self.peak, self.live)
        self.log.append((func.overloadpacket.__name__, self.live))
        return out


def lm_loss(logits, targets, z_loss=0.0):
    """Pretraining in Practice's loss, as its core has it: mean next-token cross-entropy in nats, computed in
    float32, plus z_loss x mean(log Z^2) (PaLM). Returns (loss to minimise, cross-entropy)."""
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce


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
                                    ignore_index, BLOCK=block, ACC=acc_type(logits))


def cross_entropy_forward(logits, targets, z_loss=0.0, ignore_index=-100, block=None):
    """Mean cross-entropy over the tokens whose target is not ignore_index, plus z_loss x mean(lse^2) over the
    same tokens (PaLM's z-loss). Returns (loss, cross-entropy); afterwards `logits` holds d loss / d logits."""
    n, vocab = logits.shape
    if logits.stride(1) != 1 or (n > 1 and logits.stride(0) < vocab):
        raise ValueError("logit rows must be disjoint and contiguous within a row")
    n_valid = _valid_targets(targets, n, vocab, logits.device, ignore_index)
    acc = torch_dtype(acc_type(logits))
    loss_rows = logits.new_empty(logits.shape[0], dtype=acc)
    lse_rows = torch.empty_like(loss_rows)
    _cross_entropy_rows(logits, targets, loss_rows, lse_rows, n_valid, z_loss, ignore_index, block)
    ce = loss_rows.sum() / n_valid
    return ce + z_loss * lse_rows.square().sum() / n_valid, ce


class CrossEntropyFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, logits, targets, z_loss=0.0, ignore_index=-100, inplace=True):
        # inplace: the gradient overwrites the caller's logits (the memory saving); only when nothing else needs them
        grad = logits if inplace else logits.detach().clone()
        loss, ce = cross_entropy_forward(grad, targets, z_loss, ignore_index)
        ctx.save_for_backward(grad)
        ctx.mark_non_differentiable(ce)   # the cross-entropy alone is for logging
        return loss, ce

    @staticmethod
    def backward(ctx, dloss, dce):
        (grad,) = ctx.saved_tensors
        return (grad if dloss.item() == 1.0 else _scale_grad(grad, dloss)), None, None, None, None


def cross_entropy(logits, targets, z_loss=0.0, ignore_index=-100, inplace=True):
    return CrossEntropyFunction.apply(logits, targets, z_loss, ignore_index, inplace)


def cross_entropy_ref(logits, targets, z_loss=0.0, ignore_index=-100):
    """(loss, cross-entropy) in float32 (float64 for float64 logits), as Pretraining in Practice's lm_loss, but
    with the z-loss averaged over the tokens that are not ignored."""
    logits = logits.double() if logits.dtype == torch.float64 else logits.float()
    ce = F.cross_entropy(logits, targets, ignore_index=ignore_index)
    valid = targets != ignore_index
    z = (torch.logsumexp(logits, dim=-1).square() * valid).sum() / valid.sum()
    return ce + z_loss * z, ce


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


class FusedLinearCrossEntropyFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
        loss, ce, dx, dweight = fused_linear_cross_entropy_forward(x, weight, targets, z_loss, ignore_index, chunk)
        ctx.save_for_backward(dx, dweight)   # the gradients are computed in the forward pass
        ctx.mark_non_differentiable(ce)
        return loss, ce

    @staticmethod
    def backward(ctx, dloss, dce):
        dx, dweight = ctx.saved_tensors
        if dloss.item() != 1.0:
            dx, dweight = _scale_grad(dx, dloss), _scale_grad(dweight, dloss)
        return dx, dweight, None, None, None, None


def fused_linear_cross_entropy(x, weight, targets, z_loss=0.0, ignore_index=-100, chunk=None):
    return FusedLinearCrossEntropyFunction.apply(x, weight, targets, z_loss, ignore_index, chunk)


def cross_entropy_bytes(n_tokens, vocab, elem):
    """The fused kernel's traffic: the logits read twice (the log-sum-exp pass, the gradient pass) and the
    gradient written once over them; a target, a loss and a log-sum-exp per token."""
    return 3 * n_tokens * vocab * elem + n_tokens * (8 + 4 + 4)


print("1. The kernel against PyTorch (relative errors against float64); z-loss 1e-4; every 5th token ignored (its logits set to NaN)")
g = torch.Generator().manual_seed(0)
for (n, v), block in (((37, 5000), 1024), ((16, 50304), None)):
    targets = torch.randint(0, v, (n,), generator=g)
    targets[::5] = -100
    clean = torch.randn(n, v, generator=g) * 2
    for dt in (torch.float32, torch.float16):
        logits = clean.to(dt)
        ref = logits.double().requires_grad_()
        ref_loss, ref_ce = cross_entropy_ref(ref, targets, 1e-4)
        (ref_grad,) = torch.autograd.grad(ref_loss, ref)
        bs = block or min(triton.next_power_of_2(v), 32768)
        buf = torch.full((n * v + bs,), -7.0, dtype=dt)           # canaries past the end of the last row
        work = buf[:n * v].view(n, v)
        work.copy_(logits)
        work[targets == -100] = float("nan")                      # ignored rows: the kernel must not read them
        n_valid = int((targets != -100).sum())
        loss_rows, lse_rows = torch.empty(n), torch.empty(n)
        _cross_entropy_rows(work, targets, loss_rows, lse_rows, n_valid, 1e-4, -100, block)
        valid = targets != -100
        ce = loss_rows.double().sum() / n_valid                  # the launcher sums the rows the same way
        z = 1e-4 * lse_rows.double().square().sum() / n_valid
        ref_z = ref_loss - ref_ce
        e_ce, e_z = abs(ce.item() / ref_ce.item() - 1), abs(z.item() / ref_z.item() - 1)
        e_lse = worst(lse_rows[valid], torch.logsumexp(ref.detach(), -1)[valid])
        e_grad = worst(work, ref_grad)                            # work now holds the gradient
        ignored = work[targets == -100]
        print(f"   {n} x {v:,}, BLOCK {bs:,}, {str(dt)[6:]}: cross-entropy {e_ce:.1e}, z-loss term {e_z:.1e}, "
              f"log-sum-exp {e_lse:.1e}, gradient {e_grad:.1e}")
        print(f"      ignored rows: gradient all 0: {bool((ignored == 0).all())}; "
              f"canaries untouched: {bool((buf[n * v:] == -7).all())}")
row = torch.tensor([[30.0, 0.0]])                                # a confident token: its logit 30 above the other
loss, ce = cross_entropy_forward(row, torch.tensor([0]))         # no z-loss; row now holds the gradient
exact = torch.tensor(-30.0, dtype=torch.float64).exp()
print(f"   a confident token, V = 2, margin 30, no z-loss: kernel loss {loss.item():.1e}, gradient at the target "
      f"{row[0, 0].item():.1e}; exact {torch.log1p(exact).item():.1e} and {(-exact / (1 + exact)).item():.1e}")
print(f"   tolerances: fp32 gradient within 1e-6, fp16 within 2^-11 + 1e-6 = {2**-11 + 1e-6:.2e}; losses within 1e-6")

logits = torch.randn(6, 300, generator=g) * 2
targets = torch.tensor([5, 299, -100, 0, 17, 17])
lg = logits.clone().requires_grad_()
loss, ce = cross_entropy(lg, targets, 1e-4)                      # in place: lg now holds d loss / d logits
(2.5 * loss).backward()
ref = logits.double().requires_grad_()
(ref_grad,) = torch.autograd.grad(2.5 * cross_entropy_ref(ref, targets, 1e-4)[0], ref)
print(f"   autograd Function, in place, an upstream gradient of 2.5: lg.grad error {worst(lg.grad, ref_grad):.1e}; "
      f"lg's storage now holds the unscaled gradient: {worst(lg.detach(), ref_grad / 2.5) < 1e-6}")

print("2. torch.autograd.gradcheck in float64: 4 x 24 logits, z-loss 1e-2, one ignored token")
l64 = torch.randn(4, 24, dtype=torch.float64, generator=g).requires_grad_()
t64 = torch.tensor([3, -100, 0, 23])
ok = torch.autograd.gradcheck(lambda l: cross_entropy(l, t64, 1e-2, inplace=False)[0], (l64,))
print(f"   gradcheck passes: {ok}")

print("3. Fused linear cross-entropy against F.linear + F.cross_entropy (fp32; z-loss 1e-4; 3 tokens ignored)")
n, h, v = 48, 32, 1000
x0 = torch.randn(n, h, generator=g)
w0 = torch.randn(v, h, generator=g) * 0.1
targets = torch.randint(0, v, (n,), generator=g)
targets[:3] = -100
xr, wr = x0.double().requires_grad_(), w0.double().requires_grad_()
ref_loss = cross_entropy_ref(F.linear(xr, wr), targets, 1e-4)[0]
ref_dx, ref_dw = torch.autograd.grad(2.5 * ref_loss, (xr, wr))
for chunk in (16, None):
    x, w = x0.clone().requires_grad_(), w0.clone().requires_grad_()
    loss, ce = fused_linear_cross_entropy(x, w, targets, 1e-4, chunk=chunk)
    dx, dw = torch.autograd.grad(2.5 * loss, (x, w))
    used = chunk or min(triton.next_power_of_2(triton.cdiv(n, triton.cdiv(v, h))), n)
    print(f"   chunks of {used:2d} ({triton.cdiv(n, used):2d} chunks): loss {abs(loss.item() / ref_loss.item() - 1):.1e} "
          f"(relative), dx {worst(dx, ref_dx):.1e}, dW {worst(dw, ref_dw):.1e}")
```
```output
1. The kernel against PyTorch (relative errors against float64); z-loss 1e-4; every 5th token ignored (its logits set to NaN)
   37 x 5,000, BLOCK 1,024, float32: cross-entropy 4.8e-09, z-loss term 1.4e-08, log-sum-exp 5.8e-08, gradient 9.8e-08
      ignored rows: gradient all 0: True; canaries untouched: True
   37 x 5,000, BLOCK 1,024, float16: cross-entropy 9.9e-09, z-loss term 1.3e-08, log-sum-exp 5.8e-08, gradient 4.0e-04
      ignored rows: gradient all 0: True; canaries untouched: True
   16 x 50,304, BLOCK 32,768, float32: cross-entropy 2.2e-08, z-loss term 1.5e-08, log-sum-exp 5.0e-08, gradient 4.0e-08
      ignored rows: gradient all 0: True; canaries untouched: True
   16 x 50,304, BLOCK 32,768, float16: cross-entropy 1.1e-08, z-loss term 2.2e-08, log-sum-exp 5.7e-08, gradient 2.4e-04
      ignored rows: gradient all 0: True; canaries untouched: True
   a confident token, V = 2, margin 30, no z-loss: kernel loss 0.0e+00, gradient at the target 0.0e+00; exact 9.4e-14 and -9.4e-14
   tolerances: fp32 gradient within 1e-6, fp16 within 2^-11 + 1e-6 = 4.89e-04; losses within 1e-6
   autograd Function, in place, an upstream gradient of 2.5: lg.grad error 1.6e-07; lg's storage now holds the unscaled gradient: True
2. torch.autograd.gradcheck in float64: 4 x 24 logits, z-loss 1e-2, one ignored token
   gradcheck passes: True
3. Fused linear cross-entropy against F.linear + F.cross_entropy (fp32; z-loss 1e-4; 3 tokens ignored)
   chunks of 16 ( 3 chunks): loss 8.1e-08 (relative), dx 9.6e-07, dW 1.4e-07
   chunks of  2 (24 chunks): loss 8.1e-08 (relative), dx 9.6e-07, dW 3.5e-07
```
```python
print("4. Bytes held per token, in units of V bytes: 64 tokens of bf16 logits, V = 8,192, as a model would hand them over")
n, v = 64, 8192
targets = torch.randint(0, v, (4, 16), generator=g)
base = torch.randn(4, 16, v, generator=g).bfloat16()
unit = n * v
for label, z in (("eager lm_loss, z-loss 1e-4", 1e-4), ("eager lm_loss, no z-loss", 0.0)):
    with Held() as h:
        logits = base.clone().requires_grad_()          # the model's output: 2 bytes per entry, held by the caller
        before = h.bytes
        total, ce = lm_loss(logits, targets, z)
        forward, fwd_bytes = h.live, h.bytes - before
        mark = len(h.log)
        torch.autograd.grad(total, logits)
    extra = h.peak - (22 if z else 14) * unit
    print(f"   {label:28s} after the forward pass {forward / unit:5.2f}, peak {h.peak / unit:5.2f} = "
          f"{22 if z else 14}V + {extra // n} bytes per token + {extra % n} bytes")
    if z:
        ops = [op for op, live in h.log[mark:]]
        steps = h.log[mark + ops.index("sub"):]
        print("      the backward pass, operator by operator: " + ", ".join(f"{op} {live / unit:.0f}" for op, live in steps
                                                                         if op not in ("detach", "unsqueeze", "view")))
        unread = {name: sum(r for op, (r, w) in zip(h.ops, h.moves) if op == name) / unit
                  for name in ("nll_loss_forward", "nll_loss_backward")}
        print(f"      traffic by Module 1's count: {fwd_bytes / unit:.2f}V forward, "
              f"{(h.bytes - before - fwd_bytes) / unit:.2f}V backward, of which {unread['nll_loss_forward']:.2f}V "
              f"is charged to nll_loss_forward and {unread['nll_loss_backward']:.2f}V to nll_loss_backward for "
              "log-probabilities they read once per token or not at all")
saved, _ = saved_bytes(lambda l: lm_loss(l, targets, 1e-4)[0], base.clone().requires_grad_())
print(f"   saved for the backward pass by eager lm_loss (saved-tensor hooks, the caller's logits left out): {saved / unit:.2f}")
with Held() as h:
    logits = base.view(n, v).clone().requires_grad_()
    total, ce = cross_entropy(logits, targets.flatten(), 1e-4)
    forward = h.live
    (grad,) = torch.autograd.grad(total, logits)
extra = h.peak - 2 * unit
print(f"   {'fused kernel, in place':28s} after the forward pass {forward / unit:5.2f}, peak {h.peak / unit:5.2f} = "
      f"2V + {extra // n} bytes per token + {extra % n} bytes")
print(f"      the gradient it returns is the logits' own storage: {grad.data_ptr() == logits.data_ptr()}")
n, hd, v = 512, 256, 4096
x0, w0 = torch.randn(n, hd, generator=g), torch.randn(v, hd, generator=g) * 0.05
targets = torch.randint(0, v, (n,), generator=g)
chunk = min(triton.next_power_of_2(triton.cdiv(n, triton.cdiv(v, hd))), n)
print(f"   {n} tokens, width {hd}, V = {v:,}, fp32: Liger's rule gives chunks of {chunk} tokens; bytes beyond x and W:")
for label, fn in (("F.linear + lm_loss", lambda x, w: lm_loss(F.linear(x, w)[None], targets[None], 1e-4)[0]),
                  ("fused linear cross-entropy", lambda x, w: fused_linear_cross_entropy(x, w, targets, 1e-4)[0])):
    with Held() as h:
        x, w = x0.clone().requires_grad_(), w0.clone().requires_grad_()
        start = h.live
        loss = fn(x, w)
        forward = h.live - start
        torch.autograd.grad(loss, (x, w))
    print(f"     {label:27s} after the forward pass {forward:10,}, peak {h.peak - start:10,} "
          f"({(h.peak - start) / (n * v):5.2f}V per token)")
formula = (chunk * v + n * hd + v * hd + chunk * hd) * 4
print(f"     chunk x V + N x H + V x H + chunk x H fp32 values: {formula:,} bytes, {h.peak - start - formula:,} fewer than "
      f"the peak; all {n} tokens' logits: {n * v * 4:,}")


def lse_peak_bytes(V):
    """Eager lm_loss with the z-loss on bf16 logits, at its peak, per token: the logits (2V), their fp32 copy and the
    log-probabilities (8V), and the three fp32 temporaries of the log-sum-exp's backward pass (12V)."""
    return 22 * V


def liger_chunk(N, H, V):
    """Liger's rule: chunk x V logits about as large as the N x H input."""
    return min(triton.next_power_of_2(triton.cdiv(N, triton.cdiv(V, H))), N)


print("5. The loss at its peak, bf16 logits and hidden states, dW accumulated in fp32; on an H100's roofline")
cases = (("124M model, b = 64, T = 1,024", 65536, 768, 50304, 854654976),
         ("Llama 3 8B, one sequence of 8,192", 8192, 4096, 128256, 6 * (32 * (2 * 4096 * 4096 + 2 * 4096 * 1024
                                                                              + 3 * 4096 * 14336) + 4096 * 128256)))
for label, N, H, V, flops_per_token in cases:
    c = liger_chunk(N, H, V)
    dx, dw = 2 * N * H, 4 * V * H
    print(f"   {label}: N = {N:,} tokens, H = {H:,}, V = {V:,}; dx {dx / 1e9:.3f} GB in bf16, dW {dw / 1e9:.3f} GB in fp32")
    print(f"     {'eager lm_loss, z-loss':30s} {lse_peak_bytes(V):9,} bytes per token, {lse_peak_bytes(V) * N / 1e9:7.3f} GB "
          f"at the loss's peak")
    for name, nbytes in (("fused kernel, in place", 2 * V * N), (f"fused linear, chunks of {c:,}", 2 * c * V)):
        print(f"     {name:30s} {nbytes / N:9,.0f} bytes per token, {nbytes / 1e9:7.3f} GB; "
              f"with dx and dW {(nbytes + dx + dw) / 1e9:6.3f} GB")
    head = 6 * N * H * V                                  # the output layer's three products: logits, dx, dW
    print(f"     output layer, forward and backward: {head / 1e12:.2f} TFLOP, {head / 989e12 * 1e3:.2f} ms; recomputing "
          f"the logits adds {2 * H * V:,} FLOPs per token, {2 * H * V / flops_per_token:.1%} of the model's "
          f"{flops_per_token:,}")
    print(f"     the fused kernel's traffic: {cross_entropy_bytes(N, V, 2) / 1e9:.2f} GB, "
          f"{cross_entropy_bytes(N, V, 2) / 3.35e12 * 1e3:.2f} ms")
```
```output
4. Bytes held per token, in units of V bytes: 64 tokens of bf16 logits, V = 8,192, as a model would hand them over
   eager lm_loss, z-loss 1e-4   after the forward pass 10.00, peak 22.00 = 22V + 8 bytes per token + 16 bytes
      the backward pass, operator by operator: sub 14, exp 18, mul 22, nll_loss_backward 14, _log_softmax_backward_data 18, add 14, _to_copy 8
      traffic by Module 1's count: 22.00V forward, 62.00V backward, of which 4.00V is charged to nll_loss_forward and 4.00V to nll_loss_backward for log-probabilities they read once per token or not at all
   eager lm_loss, no z-loss     after the forward pass  6.00, peak 14.00 = 14V + 0 bytes per token + 8 bytes
   saved for the backward pass by eager lm_loss (saved-tensor hooks, the caller's logits left out): 8.00
   fused kernel, in place       after the forward pass  2.00, peak  2.00 = 2V + 12 bytes per token + 8 bytes
      the gradient it returns is the logits' own storage: True
   512 tokens, width 256, V = 4,096, fp32: Liger's rule gives chunks of 32 tokens; bytes beyond x and W:
     F.linear + lm_loss          after the forward pass 16,779,272, peak 41,947,148 (20.00V per token)
     fused linear cross-entropy  after the forward pass  4,718,596, peak  5,279,744 ( 2.52V per token)
     chunk x V + N x H + V x H + chunk x H fp32 values: 5,275,648 bytes, 4,096 fewer than the peak; all 512 tokens' logits: 8,388,608
5. The loss at its peak, bf16 logits and hidden states, dW accumulated in fp32; on an H100's roofline
   124M model, b = 64, T = 1,024: N = 65,536 tokens, H = 768, V = 50,304; dx 0.101 GB in bf16, dW 0.155 GB in fp32
     eager lm_loss, z-loss          1,106,688 bytes per token,  72.528 GB at the loss's peak
     fused kernel, in place           100,608 bytes per token,   6.593 GB; with dx and dW  6.849 GB
     fused linear, chunks of 1,024      1,572 bytes per token,   0.103 GB; with dx and dW  0.358 GB
     output layer, forward and backward: 15.19 TFLOP, 15.36 ms; recomputing the logits adds 77,266,944 FLOPs per token, 9.0% of the model's 854,654,976
     the fused kernel's traffic: 19.78 GB, 5.90 ms
   Llama 3 8B, one sequence of 8,192: N = 8,192 tokens, H = 4,096, V = 128,256; dx 0.067 GB in bf16, dW 2.101 GB in fp32
     eager lm_loss, z-loss          2,821,632 bytes per token,  23.115 GB at the loss's peak
     fused kernel, in place           256,512 bytes per token,   2.101 GB; with dx and dW  4.270 GB
     fused linear, chunks of 256        8,016 bytes per token,   0.066 GB; with dx and dW  2.234 GB
     output layer, forward and backward: 25.82 TFLOP, 26.11 ms; recomputing the logits adds 1,050,673,152 FLOPs per token, 2.3% of the model's 45,027,950,592
     the fused kernel's traffic: 6.30 GB, 1.88 ms
```
```python
TARGETS = {   # name: (backend, architecture, threads per warp)
    "sm_80": ("cuda", 80, 32),        # A100
    "sm_90": ("cuda", 90, 32),        # H100
    "sm_100": ("cuda", 100, 32),      # B200
    "gfx942": ("hip", "gfx942", 64),  # MI300X
}

_COMPILE = r"""
import base64, importlib.util, json, sys
import triton, triton.language as tl
from triton.compiler import ASTSource
from triton.backends.compiler import GPUTarget
job = json.load(sys.stdin)
spec = importlib.util.spec_from_file_location("kernel_source", job["path"])
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
constexprs = {k: tl.dtype(v["dtype"]) if isinstance(v, dict) else v for k, v in job["constexprs"].items()}
attrs = {(i,): [["tt.divisibility", 16]] for i in job["divisible"]}
src = ASTSource(fn=getattr(module, job["name"]), signature=job["signature"], constexprs=constexprs, attrs=attrs)
kernel = triton.compile(src, target=GPUTarget(*job["target"]), options=job["options"])
asm = {k: v if isinstance(v, str) else base64.b64encode(v).decode() for k, v in kernel.asm.items()}
meta = {k: v for k, v in kernel.metadata._asdict().items() if isinstance(v, (bool, int, float, str))}
json.dump({"asm": asm, "metadata": meta}, sys.stdout)
"""


def compile_for(kernel, target, signature, constexprs=None, num_warps=4, num_stages=3, aligned=(), helpers=()):
    """Compile a @triton.jit kernel for a GPU this machine does not have. target is a key of TARGETS; signature
    maps each runtime argument to its type ("*fp16" for a pointer to fp16, "i32", "fp32"); constexprs gives the
    tl.constexpr arguments and any other argument to fix at compile time; helpers are the @triton.jit functions
    the kernel calls. Triton's launcher fixes an integer argument equal to 1 (a unit stride, say) at compile time
    and marks one that is a multiple of 16, which lets it vectorise: pass the first in constexprs and name the
    second in `aligned` to get the code a GPU would run. Pointers are taken to be 16-byte aligned, as PyTorch's
    tensors are. Returns .asm (each stage's text; the binary as bytes) and .metadata (shared memory, warps, ...).

    The compiler runs in a fresh Python process without TRITON_INTERPRET: Triton builds its own library functions
    (tl.sum, tl.max, tl.zeros) for the interpreter or for the compiler when it is imported, not both. That process
    compiles from scratch, ignoring Triton's on-disk cache (which would hide a failure), and leaves source line
    numbers out of the PTX, so the text does not depend on where the file is."""
    constexprs = dict(constexprs or {})
    params = inspect.signature(kernel.fn).parameters
    sig = {name: "constexpr" if p.annotation is tl.constexpr or name in constexprs else signature[name]
           for name, p in params.items()}
    divisible = [i for i, name in enumerate(params) if sig[name].startswith("*") or name in aligned]
    source = "\n\n\n".join(textwrap.dedent(inspect.getsource(k.fn)) for k in (*helpers, kernel))
    with tempfile.TemporaryDirectory() as work:
        path = os.path.join(work, "kernel_source.py")
        with open(path, "w") as f:
            f.write("import triton\nimport triton.language as tl\n\n\n" + source)
        job = {"path": path, "name": kernel.fn.__name__, "signature": sig, "divisible": divisible,
               "constexprs": {k: {"dtype": v.name} if isinstance(v, tl.dtype) else v for k, v in constexprs.items()},
               "target": TARGETS[target], "options": {"num_warps": num_warps, "num_stages": num_stages}}
        env = {k: v for k, v in os.environ.items() if k != "TRITON_INTERPRET"}
        env.update(TRITON_ALWAYS_COMPILE="1", TRITON_DISABLE_LINE_INFO="1")
        flags = ["-s"] if sys.flags.no_user_site else []
        run = subprocess.run([sys.executable, *flags, "-c", _COMPILE], input=json.dumps(job), env=env, cwd=work,
                             capture_output=True, text=True)
    if run.returncode != 0:
        raise RuntimeError(f"compiling {kernel.fn.__name__} for {target} failed:\n{run.stderr[-3000:]}")
    out = json.loads(run.stdout)
    asm = {k: base64.b64decode(v) if k in ("cubin", "hsaco") else v for k, v in out["asm"].items()}
    return SimpleNamespace(target=target, asm=asm, metadata=SimpleNamespace(**out["metadata"]))


def count_instructions(code, mnemonic):
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic` ("ld.global.v4" counts
    ld.global.v4.b32; "mma.sync" counts every mma.sync.aligned... form). A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def compiled_facts(compiled, count=("ld.global.v4", "mma.sync", "wgmma.mma_async", "cp.async", "ldmatrix")):
    """Facts about compiled code that do not need a GPU to read: the stages, instruction counts, the shared
    memory Triton allocates per program (metadata.shared), and registers and stack or scratch bytes per thread,
    from cuobjdump -res-usage on the cubin (NVIDIA) or the assembler's notes in the AMDGCN text (AMD)."""
    m = compiled.metadata
    facts = {"target": compiled.target, "stages": list(compiled.asm), "num_warps": m.num_warps,
             "num_stages": m.num_stages, "shared": m.shared}
    code = compiled.asm.get("ptx") or compiled.asm["amdgcn"]
    facts["count"] = {mnemonic: count_instructions(code, mnemonic) for mnemonic in count}
    if "cubin" in compiled.asm:
        tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
        with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
            f.write(compiled.asm["cubin"])
            f.flush()
            usage = subprocess.run([tool, "-res-usage", f.name], capture_output=True, text=True, check=True).stdout
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts


print("6. The cross-entropy kernel compiled for an H100 (sm_90): bf16 logits, BLOCK 32,768, as Liger launches it")
ce_sig = dict(logits_ptr="*bf16", stride="i32", targets_ptr="*i64", loss_ptr="*fp32", lse_ptr="*fp32", n_cols="i32",
              n_valid="i32", z_loss="fp32", ignore_index="i32")
for warps in (32, 8):
    c = compile_for(cross_entropy_kernel, "sm_90", ce_sig, {"BLOCK": 32768, "ACC": tl.float32}, num_warps=warps,
                    aligned=("stride", "n_cols"))
    f = compiled_facts(c, count=("ld.global.v4", "st.global.v4", "ex2.approx.f32", "shfl.sync", "bar.sync"))
    k = f["count"]
    print(f"   {warps:2d} warps ({32 * warps:4,} threads, {32768 // (32 * warps)} logits each per block): {f['registers']} registers, "
          f"{f['spill_bytes']} B stack, {f['shared']} bytes shared; loops in the Triton GPU IR: {c.asm['ttgir'].count('scf.for')}")
    print(f"      per thread: {k['ld.global.v4']} ld.global.v4, {k['st.global.v4']} st.global.v4, "
          f"{k['ex2.approx.f32']} ex2.approx.f32, {k['shfl.sync']} shfl.sync, {k['bar.sync']} bar.sync")
```
```output
6. The cross-entropy kernel compiled for an H100 (sm_90): bf16 logits, BLOCK 32,768, as Liger launches it
   32 warps (1,024 threads, 32 logits each per block): 63 registers, 0 B stack, 128 bytes shared; loops in the Triton GPU IR: 3
      per thread: 8 ld.global.v4, 8 st.global.v4, 65 ex2.approx.f32, 20 shfl.sync, 4 bar.sync
    8 warps ( 256 threads, 128 logits each per block): 170 registers, 0 B stack, 32 bytes shared; loops in the Triton GPU IR: 3
      per thread: 32 ld.global.v4, 32 st.global.v4, 257 ex2.approx.f32, 16 shfl.sync, 4 bar.sync
```
:::

On the random interpreter cases the scaled gradient errors are about $10^{-7}$ in fp32 and at most 0.0004 in fp16. The canaries are unchanged, ignored rows return zero gradients and gradcheck passes. The confident-token example shows a separate failure of relative accuracy. The fused linear tests with both chunk sizes have scaled errors below $10^{-6}$. These are observations on the selected inputs. The leading CPU storage counts are $10V$ between passes and $22V$ at peak for the eager loss, $2V$ for in-place reuse. The fp32 chunked run peaks at a chunk's logits, $dx$, $dW$, one chunk's $G_cW$ and two row buffers. The 32-warp offline build reports zero stack bytes.

The harness below measures what the checked run cannot: the time and peak memory of the eager loss, the loss compiled with `torch.compile`, the in-place kernel and the fused linear version, for the 124M micro-batch on a GPU. It needs the first block's definitions, a GPU, and `TRITON_INTERPRET=0` set before running. The library launches the kernel with Triton's default of 4 warps; to compare with Liger's 32, add `num_warps=32` to the launch in `_cross_entropy_rows`. It was not run here; Module 9 explains timing. Use a fresh CUDA-enabled process with just the definitions from the first block, stopping before test 1. Start at smaller N if memory is tight. Unlike the 22V model, the eager lambda does not keep a caller reference to the bf16 logits. The peak includes live inputs and benchmarking allocations. Both scalar extraction and GPU-side target counting can introduce host waits.

```python norun
# Run with TRITON_INTERPRET=0 on a machine with a GPU, after the definitions of the compute block's first block.
import torch
import triton

torch.manual_seed(0)
N, H, V = 65536, 768, 50304                              # the 124M model's micro-batch
x = torch.randn(N, H, device="cuda", dtype=torch.bfloat16, requires_grad=True)
W = (torch.randn(V, H, device="cuda") * 0.02).bfloat16().requires_grad_()
y = torch.randint(0, V, (N,), device="cuda")
compiled = torch.compile(lm_loss)
cases = {"eager lm_loss": lambda: lm_loss((x @ W.T)[None], y[None], 1e-4)[0],
         "compiled lm_loss": lambda: compiled((x @ W.T)[None], y[None], 1e-4)[0],
         "fused kernel, in place": lambda: cross_entropy(x @ W.T, y, 1e-4)[0],
         "fused linear": lambda: fused_linear_cross_entropy(x, W, y, 1e-4)[0]}
for label, loss_fn in cases.items():
    step = lambda: torch.autograd.grad(loss_fn(), (x, W))
    step()                                               # warm up (and compile)
    torch.cuda.reset_peak_memory_stats()
    ms = triton.testing.do_bench(step, return_mode="median")
    print(f"{label:24s} {ms:7.2f} ms, peak {torch.cuda.max_memory_allocated() / 1e9:6.2f} GB")
```

## Elsewhere on this site {#elsewhere}

[Pretraining in Practice, Module 12](../pretrain/module_12_EN.html#recipe) found the $22V$ that an eager loss with the z-loss holds and estimated that compiling the loss could fit $b=64$ on an H100; [its Module 9](../pretrain/module_09_EN.html#memory-layout) plans the memory around it, [its Module 3](../pretrain/module_03_EN.html#memory) finds the log-probabilities dominating what activation checkpointing leaves, and [its Module 4](../pretrain/module_04_EN.html#run) sets the z-loss and watches $\log Z$. [Foundation Models, Module 12](../llm/module_12_EN.html#spikes) explains why the z-loss exists, and [AI Module 8](../ai/module_08_EN.html#s8) counts the logits in a training step's memory. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion) makes the case for fusion, and [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#mixed) explains underflow and loss scaling, which Exercise 6.2 needs. In this series, Module 2 wrote the online softmax that the kernel's first pass reuses; Module 3 reads registers and spills; Module 5 wrapped kernels in `torch.autograd.Function` and tested them with gradcheck; Module 9 measures kernels on a GPU; Module 10 registers a kernel so that `torch.compile` can trace through it; Module 11 explains the interpreter's bf16 bugs; and Module 12 puts this loss into the 124M model.

## Exercises {#exercises}

:::: exercise The loss of a larger vocabulary {#ex-6-1} ★
Liger's benchmark profile for Qwen 2.5 7B has $H=3{,}584$ and $V=152{,}064$. For a micro-batch of 16,384 tokens with bf16 logits: (a) how large are the logits, and what does the eager loss with the z-loss hold at its peak? (b) What chunk size does Liger's rule give, how many chunks, and how large is one chunk's logits? (c) With $dx$ in bf16 and $dW$ in fp32, how large are the three main buffers together with the in-place kernel and with the fused linear version? (d) How many FLOPs per token would recomputing the logits add?
::: solution
(a) $16{,}384\times152{,}064\times2=4{,}982{,}833{,}152$ bytes, 4.98 GB; at $22V$ per token, 54.8 GB.

(b) $\lceil152{,}064/3{,}584\rceil=43$ and $\lceil16{,}384/43\rceil=382$, so chunks of $2^9=512$ tokens, 32 of them. One chunk's logits take $512\times152{,}064\times2$ bytes, 155.7 MB.

(c) $dx$ is $16{,}384\times3{,}584\times2$ bytes, 117.4 MB, and $dW$ is $152{,}064\times3{,}584\times4$ bytes, 2.18 GB. The in-place kernel's backward pass holds the logits, now their gradient, with both: 7.28 GB. The fused linear version holds a chunk with both: 2.45 GB. The fp32 $dW$ is the largest term in the chunked case; accumulating in bf16, Liger's default for a bf16 model, would halve it, at the cost of adding 32 chunks' contributions in bf16.

(d) $2HV=2\times3{,}584\times152{,}064=1{,}089{,}994{,}752$ FLOPs per token, a third of the output layer's $6HV$.
```check
same(16384*152064*2, 4982833152)
rounds(Float(4982833152)/10**9, "4.98")
rounds(Float(16384*152064*22)/10**9, "54.8")
same(ceiling(Rational(152064, 3584)), 43)
same(ceiling(Rational(16384, 43)), 382)
same(2**ceiling(log(382, 2)), 512)
same(Rational(16384, 512), 32)
rounds(Float(512*152064*2)/10**6, "155.7")
rounds(Float(16384*3584*2)/10**6, "117.4")
rounds(Float(152064*3584*4)/10**9, "2.18")
rounds(Float(4982833152 + 16384*3584*2 + 152064*3584*4)/10**9, "7.28")
rounds(Float(512*152064*2 + 16384*3584*2 + 152064*3584*4)/10**9, "2.45")
same(2*3584*152064, 1089994752)
```
:::
::::

:::: exercise A gradient that loss scaling cannot rescue {#ex-6-2} ★★
A team trains in fp16 under autocast, so the logits are fp16, with PyTorch's `GradScaler` at its default initial scale of $2^{16}=65{,}536$, and swaps in the in-place kernel for a micro-batch of $n=65{,}536$ tokens with $\lambda=10^{-4}$. (a) Bound the largest gradient entry the kernel stores, and compare it with fp16's smallest normal number, $2^{-14}$. (b) fp16 rounds a value below $2^{-25}$, half its smallest subnormal, to zero. Below which probability $p_{tj}$ is a non-target gradient lost? At initialisation, with $\ell_t\approx\ln V$ and $p_{tj}\approx1/V$ for $V=50{,}304$, what survives? (c) The scaler multiplies the loss by $2^{16}$, and the backward pass tries to multiply by $2^{16}$. Why does that not help here, when it does for autograd's eager loss? (d) Suggest two fixes, and price the one that keeps fp16 storage.
::: solution
(a) A general bound is $|\partial L/\partial x_{tj}|\le(1+2\lambda|\ell_t|)/n$. With $\ell_t=\ln50{,}304\approx10.83$ the factor is 1.0022. Before the store, each magnitude is at most $1.529\times10^{-5}$, below $2^{-14}=6.10\times10^{-5}$. The stored entries are zero or subnormal multiples of $2^{-24}$. A target gradient near $-1/n=-2^{-16}$ is about $2^{-16}/2^{-24}=256$ steps from zero.

(b) With round-to-nearest-even and gradual underflow, a non-target entry is lost if $p_{tj}|1+2\lambda\ell_t|/n\le2^{-25}$. For this positive $\ell_t$ the cutoff is $2^{-25}\times65{,}536/(1+2\lambda\ell_t)\approx1.95\times10^{-3}$. Under the assumed near-uniform initialisation $p_{tj}\approx1.99\times10^{-5}$. Only the target survives.

(c) The kernel stores an unscaled fp16 gradient before backward. No later scaling can recover rounded zeros. The wrapper multiplies in fp32 to avoid a second problem. A direct cast with `dloss.to(grad.dtype)` converts $2^{16}$ to fp16, beyond the maximum finite 65,504. The result is infinity, and zero times infinity yields NaN. In contrast, the eager loss forms $2^{16}(p_{tj}(1+2\lambda\ell_t)-[j=y_t])/n$ in fp32 before casting. For $2^{16}=n$ the non-target values are near $2\times10^{-5}$, representable approximately as fp16 subnormals.

(d) Use bf16 for both logits and gradients if supported. Its smallest normal value is about $1.18\times10^{-38}$. Alternatively store $p_{tj}(1+2\lambda\ell_t)-[j=y_t]$ in fp16 without dividing by $n$. In a fused backward pass, multiply in fp32 by the fp32 ratio of the incoming gradient to $n$, then cast. Reading and writing $NV$ fp16 entries costs 13.19 GB, ideally 3.94 ms at H100 SXM bandwidth. This is one extra pass compared with returning the buffer unchanged for a unit gradient. A non-unit gradient already needs scaling in the original wrapper.
```check
lV_ = log(50304)
rounds(lV_, "10.83")
rounds(1 + 2*Rational(1, 10**4)*lV_, "1.0022")
rounds((1 + 2*Rational(1, 10**4)*lV_)/65536, "1.529e-5")
rounds(Float(2)**-14, "6.10e-5")
holds((1 + 2*Rational(1, 10**4)*lV_)/65536 < Rational(1, 2**14))
same(Rational(2**-16, 1)/Rational(2**-24, 1), 256)
same(Rational(1, 2**25)*65536, Rational(1, 2**9))
rounds(Float(2)**-9, "1.95e-3")
rounds(Rational(1, 2**9)/(1 + 2*Rational(1,10**4)*lV_), "1.95e-3")
same((2 - Rational(1,2**10))*2**15, 65504)
holds(2**16 > 65504)
rounds(Rational(1, 50304), "1.99e-5")
holds(Rational(1, 50304)*(1 + 2*Rational(1, 10**4)*lV_) < Rational(1, 2**9))
same(2**16, 65536)
rounds(Float(2)**-126, "1.18e-38")
rounds(Float(2*2*65536*50304)/10**9, "13.19")
rounds(2*2*65536*50304/(Rational(335, 100)*10**12)*1000, "3.94")
```
:::
::::

:::: exercise A token the model is sure of {#ex-6-3} ★★★
A token's target logit exceeds each of the other $V-1$ logits, which are equal, by a margin $\Delta$, and there is no z-loss. Write $S=(V-1)e^{-\Delta}$. (a) Express $p_y$, $1-p_y$ and the loss in terms of $S$. (b) The final maximum is the target's logit. Consider a single fp32 rounding of the exact $d=1+S$, with exact loss $\ell-x_y=\log d$. Below which $S$ does $d$ round to exactly 1, and above which margin does the kernel then report a loss and a target gradient of exactly 0, for $V=2$ and for $V=50{,}304$? (c) Liger's kernel at commit b8acbbe also keeps $d_{\neq y}=\sum_{j\ne y}e^{x_j-m}$. Show that the loss is $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$, with $\operatorname{softplus}(r)=\log(1+e^r)$, and that $p_y-1=-d_{\neq y}/d$, and evaluate both for the compute block's token, $V=2$ and $\Delta=30$. (d) Does the difference matter for training?
::: solution
(a) $p_y=e^{x_y}/(e^{x_y}+(V-1)e^{x_y-\Delta})=1/(1+S)$, so $1-p_y=S/(1+S)$, and the loss is $-\log p_y=\log(1+S)$.

(b) fp32 has 23 bits after the point, so the numbers next to 1 are $1-2^{-24}$ and $1+2^{-23}$, and $1+S$ rounds to 1 when $S\le2^{-24}$ ($S=2^{-24}$ is a tie, which rounds to the even neighbour, 1); for $V>2$ a tiled reduction can lose small terms sooner. Even if the sum survives, adding its logarithm to a large target logit can round it away. Then $\ell=x_y$ exactly, the loss is 0 and $p_y=e^{0}=1$, so the target's gradient is 0. The single-rounding threshold is $\Delta\ge\ln(V-1)+24\ln2$: 16.64 for $V=2$, and 27.46 for $V=50{,}304$.

(c) With $m=x_y$, $d=e^{x_y-m}+d_{\neq y}$, so $\ell-x_y=m+\log d-x_y=\log(1+d_{\neq y}e^{m-x_y})=\operatorname{softplus}(\log d_{\neq y}+m-x_y)$. And $p_y-1=e^{x_y-m}/d-1=-d_{\neq y}/d$. Neither subtracts nearly equal numbers, provided the softplus is computed as $\max(r,0)+\operatorname{log1p}(e^{-|r|})$, as Liger's `target_nll` does, and not as $\log(1+e^r)$, which would round $1+e^r$ to 1 again. At $\Delta=30$ and $V=2$, $d_{\neq y}=e^{-30}=9.36\times10^{-14}$, a normal fp32 number, so the loss is $\operatorname{log1p}(9.36\times10^{-14})=9.36\times10^{-14}$ and $p_y-1=-9.36\times10^{-14}$, where the kernel gave 0 and 0.

(d) For this single-rounding case, the missed loss is below $2^{-24}\approx5.96\times10^{-8}$ nats for the token, and the lost gradient below $2^{-24}/n$, against entries of order $1/n$ for tokens the model is unsure of. But a test that compares per-token losses with a relative tolerance fails on such tokens, and any quantity built from the per-token loss or from $1-p_y$, such as a token's surprise, loses every digit there. Liger's change costs one more sum in the first pass.
```check
Sv_ = symbols('S', positive=True)
same(1 - 1/(1 + Sv_), Sv_/(1 + Sv_))
same(-log(1/(1 + Sv_)), log(1 + Sv_))
rounds(24*log(2), "16.64")
rounds(log(50303) + 24*log(2), "27.46")
holds(exp(-Float("16.63")) > Float(2)**-24)
holds(exp(-Float("16.64")) < Float(2)**-24)
rounds(exp(-30), "9.36e-14")
rounds(log(1 + exp(-30)), "9.36e-14")
rounds(-exp(-30)/(1 + exp(-30)), "-9.36e-14")
rounds(Float(2)**-24, "5.96e-8")
xs_, ms_, dn_ = symbols('x_y m d_n', positive=True)
same(expand_log(log(1 + exp(log(dn_) + ms_ - xs_)) - log(1 + dn_*exp(ms_ - xs_)), force=True).simplify(), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? After its forward pass, Pretraining in Practice's eager loss with the z-loss holds $10V$ bytes per token. Why does it need $22V$?
- [ ] Autograd saves the gradient of every operator until the backward pass ends
- [x] The log-sum-exp's backward pass makes three fp32 temporaries of $V$ entries per token, `sub`, `exp` and `mul`, which are alive at once
- [ ] The backward pass converts the bf16 logits to fp32 a second time
> Saved tensors count $8V$ and the caller's bf16 logits $2V$; the peak adds $12V$ of temporaries at the start of the backward pass. Count what is alive, not only what is saved.

? The kernel overwrites the logits with the gradient in its second pass. What does this implementation do for a valid target before its first pass?
- [x] Read the target's logit, which the loss needs and the second pass overwrites
- [ ] Copy its row to shared memory
- [ ] Zero its row of logits
> The cross-entropy term for a token is $\ell-x_y$. Rows whose target is the ignore index are zeroed instead of read, and only those.

? With a loss averaged over tokens, how much arithmetic does Liger's fused linear cross-entropy do in the output layer, compared with `F.linear` followed by `F.cross_entropy`?
- [x] The same three kinds of matrix product per chunk, all in the forward pass
- [ ] One product more, to recompute each chunk's logits in the backward pass
- [ ] A third less, since the full logits are never written to memory
> The logits, $dx$ and $dW$ cost $2NHV$ FLOPs each either way. Liger recomputes the chunks' logits only for a loss returned per token, whose per-token incoming gradient must be folded in before $dW$ sums over the tokens.
```
