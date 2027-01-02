---
title: "Reductions: softmax and normalisation"
part: 1
minutes: 90
needs: Module 1; [Systems for AI, Module 5](../ai-systems/module_05_EN.html), helps
lead: Give each program a whole row, reduce it with `tl.max` and `tl.sum`, and write the softmax, RMSNorm and LayerNorm a transformer runs; then count why one fused pass moves about a quarter of the logical bytes of the same softmax written as eager PyTorch operators, and read the warp shuffles the compiler makes of a reduction.
goals:
  - Write a numerically stable softmax with one row per program, fill masked lanes with what each reduction ignores (−inf for a maximum, 0 for a sum), and stream rows longer than a block, such as the 124M model's 50,304 logits, with a running maximum and a rescaled running sum
  - Write RMSNorm and LayerNorm forward passes that save 1/rms, or the mean and 1/std, for the backward pass, and test all four kernels against PyTorch on ragged rows in fp32 and fp16
  - Count the traffic operator by operator, $8RC+4R$ elements for a softmax written as five eager operators against $2RC$ fused, giving H100 SXM roofline estimates of 15.7 ms against 3.9 ms for a micro-batch of the 124M model's logits; and read the compiled reduction, 14 warp shuffles and 16 bytes of shared memory at 4 warps
---

Module 1's kernels give every element its own lane, and no lane ever looks at another. A softmax cannot work that way: each output depends on the whole row, through its maximum and its sum. So do the norms of a transformer, through a row's mean square, or its mean and variance. These are **reductions**, and Triton makes each one a single call, `tl.max` or `tl.sum`, over a block of values. This lesson gives each program one row. It writes the softmax and makes it numerically stable; fills the masked lanes of a ragged row with the value each reduction ignores; streams rows too long for one block with the online softmax that FlashAttention reuses in Module 7; and writes RMSNorm and LayerNorm, keeping what Module 5's backward passes will need. Then it counts how fusion can reduce traffic compared with the same computation written as eager PyTorch operators, each of which writes its result to memory for the next to read back, and reads what the compiler made of `tl.max`: a tree inside each thread, shuffles between the threads of a warp, and shared memory between warps. As in Module 1, the kernels run in Triton's interpreter and are checked against PyTorch, and the compiled code is built for an A100, an H100 and a B200 that this machine does not have.

## A row per program {#softmax}

The softmax turns a row $x$ of $C$ numbers into probabilities:
$$
y_j=\frac{e^{x_j-m}}{\sum_k e^{x_k-m}},\qquad m=\max_k x_k .
$$
Assume $C>0$ and finite logits in the compute type. A row of all negative infinities would give an undefined subtraction. For finite data, subtracting the maximum changes nothing in exact arithmetic, since numerator and denominator are both multiplied by $e^{-m}$. In floating point it is what makes the softmax **numerically stable**: each exponential has a nonpositive argument, so the exponential cannot overflow, and the largest term is exactly 1, so the sum is at least 1. Without it, $e^x$ can overflow float32 for $x$ above about 88.72 and float16 above about 11.09, the logarithms of the largest finite values ([Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats)). PyTorch's `torch.exp` on float16 gives 59,872 for 11 and infinity for 12. The compute block feeds rows of logits around 100 to a softmax without the subtraction: every row comes back with NaNs in it, infinity divided by infinity, while the stable kernel agrees with PyTorch to $2\times10^{-7}$.

The kernel gives program `row` one row of a matrix and holds the whole row in one block. The launchers here assume unit column stride and positive row and column counts. A block's length must be a power of two, so `BLOCK` is the next power of two at or above $C$, and a mask switches off the lanes past the end, as in Module 1:

```python norun
@triton.jit
def softmax_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    row = tl.program_id(0).to(tl.int64)   # row * in_stride can pass 2^31
    cols = tl.arange(0, BLOCK)       # BLOCK >= n_cols: the whole row in one block
    mask = cols < n_cols
    x = tl.load(in_ptr + row * in_stride + cols, mask=mask, other=-float("inf")).to(tl.float32)
    x = x - tl.max(x, axis=0)        # masked lanes hold -inf: they change neither the max nor the sum
    num = tl.exp(x)
    y = num / tl.sum(num, axis=0)
    tl.store(out_ptr + row * out_stride + cols, y.to(out_ptr.dtype.element_ty), mask=mask)
```

`tl.max(x, axis=0)` and `tl.sum(x, axis=0)` reduce the block to one number, which then broadcasts back over the block in `x - ...` and `num / ...`. Both are written in Triton itself, on `tl.reduce` with a combining function (`tl.maximum`, or `+`), and they differ in one detail worth knowing: `tl.max` widens 16-bit floats to float32 before it reduces, while `tl.sum` on floating inputs uses the input type unless given `dtype=` ([Triton 3.9.0's `standard.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/language/standard.py)). The kernel converts the row to float32 as it loads it, which also suits `tl.exp`: it accepts only float32 and float64. Triton also has `tl.softmax(x, dim=0)`, whose axis defaults to 0, not to the last axis; `torch.softmax` has no default and needs `dim`.

The `other=` argument of `tl.load` supplies the value for masked lanes. If omitted, [the result for those lanes is undefined](https://triton-lang.org/main/python-api/generated/triton.language.load.html). Choose an identity for the reduction. Use −inf for a maximum and 0 for a sum. For softmax, −inf leaves the maximum unchanged and then contributes $e^{-\infty}=0$ to the sum. Zero padding contributes a positive term for every padded lane. Its effect can be small when the maximum is sufficiently large relative to the number of padded lanes. The lab uses NaNs and output sentinels (−7) in explicitly allocated padding to expose stray reads that affect a reduction and writes that change the padding.

::: example What the masked lanes add
Take the logits $(-1,-3,-2,-5,-4)$: $C=5$, so `BLOCK` is 8 and three lanes are masked. Filled with −inf, the masked lanes vanish and the kernel returns PyTorch's probabilities, $(0.6364, 0.0861, 0.2341, 0.0117, 0.0317)$. Filled with 0, they first raise the maximum from −1 to 0, a shift that by itself leaves the probabilities unchanged in exact arithmetic, and then each adds $e^{0}=1$ to the sum: $0.5781+3=3.5781$ instead of $0.5781$. Every probability shrinks by the same factor, and they sum to 0.1616, as the compute block prints. With positive logits, $(1,3,2,5,4)$, the same mistake adds $3e^{-5}=0.0202$ to a sum of 1.5713, and every output is 1.27% too small: wrong, but close enough to slip past a loose test.
```check
s_ = sum(exp(v_) for v_ in (-1, -3, -2, -5, -4))
rounds(s_, "0.5781")
rounds(exp(-1)/s_, "0.6364")
rounds(exp(-3)/s_, "0.0861")
rounds(exp(-2)/s_, "0.2341")
rounds(exp(-5)/s_, "0.0117")
rounds(exp(-4)/s_, "0.0317")
rounds(s_ + 3, "3.5781")
rounds(s_/(s_ + 3), "0.1616")
sp_ = sum(exp(v_ - 5) for v_ in (1, 3, 2, 5, 4))
rounds(3*exp(-5), "0.0202")
rounds(sp_, "1.5713")
rounds((1 - sp_/(sp_ + 3*exp(-5)))*100, "1.27")
```
:::

A large block puts pressure on the register file. The 124M model's vocabulary has $V=50{,}304$ entries, and one block for a row of bf16 logits would hold 65,536 lanes. Compiled for an H100 with 32 warps, 1,024 threads that share the multiprocessor's 65,536 registers and so may use at most 64 each, the compiler reports 184 bytes of stack per thread, a sign of possible spilling (Module 3). Rows longer than a comfortable block are streamed in pieces instead. Three passes would do: one for the maximum, one for the sum, one to write. [Milakov and Gimelshein (2018)](https://arxiv.org/pdf/1805.02867) call this the safe softmax, with 4 memory accesses per element, and showed that the maximum and the sum can be found in one pass, which cuts it to 3. Keep a running maximum $m$ and a running sum $d=\sum e^{x_j-m}$ over the elements seen so far. When a block $B$ arrives, its largest element may raise the maximum, and the old sum, counted against the old maximum, is rescaled to the new one:
$$
\begin{aligned}
m'&=\max\big(m,\ \max_{j\in B}x_j\big),\\
d'&=d\,e^{m-m'}+\sum_{j\in B}e^{x_j-m'} .
\end{aligned}
$$
After the last block, $m$ is the row's maximum and $d$ the softmax's denominator, and a second pass writes $e^{x_j-m}/d$. This is the **online softmax**. Its first pass, in `softmax_looped_kernel`:

```python norun
    m = tl.full([], -float("inf"), tl.float32)
    d = tl.zeros([], tl.float32)
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(in_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(tl.float32)
        m_new = tl.maximum(m, tl.max(x, axis=0))
        d = d * tl.exp(m - m_new) + tl.sum(tl.exp(x - m_new), axis=0)
        m = m_new
```

The rescaling factor $e^{m-m'}$ is at most 1, so rescaling cannot increase the old sum. On a Tesla V100, in float32 with batches of 4,000 rows, the published two-pass online softmax reached about 1.3 times the speed of the safe softmax at rows of 4,000 entries, close to the 4/3 ratio of their memory accesses (Milakov and Gimelshein, 2018). The kernel keeps $m$ and $d$ as scalars and reduces each block at once. Per-lane running values would postpone the reductions to the end, but a lane that is masked in every block would hold $m=-\infty$ throughout and compute $e^{-\infty-(-\infty)}$, which is NaN. Triton's LayerNorm tutorial does keep per-lane partial sums, `_mean += a`, and reduces once after its loop: for a plain sum that is safe. Module 7 applies the same rescaling to an output accumulator, so that FlashAttention never writes its score matrix ([AI Module 6](../ai/module_06_EN.html#s10) proves equivalence in exact arithmetic; [Systems for AI, Module 5](../ai-systems/module_05_EN.html#flash) counts what it saves), and Module 6 uses the running pair for the cross-entropy's log-sum-exp.

One more detail matters at this size. The four main kernels cast the row index to int64 before multiplying by the stride. For the 124M model's 65,536 rows of 50,304 logits, offsets reach $3.3\times10^9$, above the signed int32 limit $2^{31}-1\approx2.1\times10^9$. Overflow can lead to invalid reads or writes, even if the pointer itself is 64 bits. The small diagnostic kernels assume that their offsets fit int32. Do not scale those examples up without widening the offset arithmetic too.

::: example Two blocks of one row
Stream the row $(1,3,2,5)$ in blocks of 2. After the first block, $m=3$ and $d=e^{1-3}+e^{3-3}\approx1.1353$. The new maximum is 5, so multiply the old sum by $e^{3-5}\approx0.1353$. Its contribution becomes about 0.1537. Add $e^{2-5}+e^{5-5}$ from the second block. Before rounding the individual terms we get $d=e^{-4}+e^{-2}+e^{-3}+1\approx1.2034$, exactly the same expression as $\sum_j e^{x_j-5}$ for the whole row. The second pass writes approximately $(0.0152, 0.1125, 0.0414, 0.8310)$.
```check
d1_ = exp(1 - 3) + exp(3 - 3)
rounds(d1_, "1.1353")
rounds(exp(3 - 5), "0.1353")
d2_ = d1_*exp(3 - 5) + exp(2 - 5) + exp(5 - 5)
rounds(d1_*exp(3 - 5), "0.1537")
rounds(exp(2 - 5), "0.0498")
rounds(d2_, "1.2034")
same(simplify(d2_ - sum(exp(v_ - 5) for v_ in (1, 3, 2, 5))), 0)
rounds(exp(1 - 5)/d2_, "0.0152")
rounds(exp(3 - 5)/d2_, "0.1125")
rounds(exp(2 - 5)/d2_, "0.0414")
rounds(exp(5 - 5)/d2_, "0.8310")
```
:::

### What if you keep the old sum? {#online-lab}

::: widget name=online-softmax
Keep the last logit at 5 and switch to **Keep the old sum**. The numerators use 5 as their reference, but the first contribution to the denominator still uses 3. Predict which way the sum of the outputs will move. Then lower the last logit to 3 and explain why this bug disappears. Finally, shift every logit by 1,000. Which numbers should stay unchanged?
:::

[Module 7](module_07_EN.html) uses the same correction for both the running denominator and the vector of weighted values.

## RMSNorm and LayerNorm {#norms}

The norms of [Foundation Models, Module 17](../llm/module_17_EN.html#norm) are reductions followed by elementwise work. **RMSNorm** scales a row by a regularised inverse root mean square and multiplies by a learned gain $w$; **LayerNorm** first subtracts the row's mean $\mu$, applies a regularised inverse standard deviation and the gain, then adds a learned bias $b$:
$$
\begin{aligned}
\text{RMSNorm: }&y=x\,r\,w,\ \ r=\big(\overline{x^2}+\epsilon\big)^{-1/2},\\
\text{LayerNorm: }&y=(x-\mu)\,r\,w+b,\\
&r=\big(\sigma^2+\epsilon\big)^{-1/2},
\end{aligned}
$$
with $\overline{x^2}$ the mean of the squares and $\sigma^2$ the population variance over all $C$ entries. Use $\epsilon>0$. Pass gain and bias vectors of length $C$ on the input device. These wrappers assume the correct lengths and load at unit stride. Each kernel takes a row per program, loads it with `other=0.0`, the value a sum ignores, and computes in float32:

```python norun
@triton.jit
def rmsnorm_fwd_kernel(x_ptr, w_ptr, y_ptr, rstd_ptr, stride, n_cols, eps, BLOCK: tl.constexpr, ACC: tl.constexpr):
    row = tl.program_id(0).to(tl.int64)
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(ACC)
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    rstd = 1 / tl.sqrt(tl.sum(x * x, axis=0) / n_cols + eps)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * stride + cols, (x * rstd * w).to(y_ptr.dtype.element_ty), mask=mask)
```

`ACC` is the type the kernel computes in: float32, or float64 when Module 5 tests the kernel with `gradcheck`. The line to notice is `tl.store(rstd_ptr + row, rstd)`: the kernel keeps $r$, one float32 number per row in our fp16 and fp32 runs, for the backward pass. The gradient with respect to $x$ needs the normalised row $\hat x=x\,r$, and with $x$ already kept as the layer's input, $r$ rebuilds $\hat x$ for 4 bytes per row instead of a second copy of the row. LayerNorm's kernel, which follows Triton's tutorial 05 with the row in one block, keeps $\mu$ and $r$: two numbers per row. PyTorch's own `native_layer_norm`, the single operator behind `F.layer_norm`, returns the same pair beside its output, as the compute block prints. Module 5 writes the backward passes that use them.

Masks need one more thought in LayerNorm. A masked lane loads 0, which is right for the mean, but after the mean is subtracted it holds $-\mu$, and its square would add $\mu^2$ to the sum of squares. The kernel zeroes those lanes before squaring, as tutorial 05 does:

```python norun
    mean = tl.sum(x, axis=0) / n_cols
    xc = tl.where(mask, x - mean, 0.0)    # masked lanes would otherwise add mean^2 to the variance
    rstd = 1 / tl.sqrt(tl.sum(xc * xc, axis=0) / n_cols + eps)
```

Without the `tl.where`, each of the $\text{BLOCK}-C$ masked lanes adds $\mu^2$, so the variance comes out too large by $(\text{BLOCK}-C)\,\mu^2/C$. A test whose rows have a power-of-two width cannot see this, since no lane is masked. The 124M model's width, $d=768$, is not a power of two: its rows sit in blocks of 1,024 with 256 lanes masked, and the variance would be too large by $\mu^2/3$, the excess the compute block measures on rows of 768 with a mean near 1. Subtracting the mean before squaring, rather than computing $\overline{x^2}-\mu^2$ in one sweep, also protects the variance from cancellation (Exercise 2.3); with the row held in registers, the second reduction costs no extra memory traffic.

::: example A ragged row
Take [Foundation Models, Module 17](../llm/module_17_EN.html#norm)'s vector $(1,3,-1,5)$ and append a 2. The row's mean is 2, its mean square $40/5=8$, so ignoring the tiny stabiliser, RMSNorm saves $r=1/\sqrt8\approx0.3536$. Centred, it is $(-1,1,-3,3,0)$, with variance $20/5=4$, so LayerNorm saves $\mu=2$ and $r=0.5000$ (the $\epsilon$ of $10^{-5}$ moves $r$ by $6\times10^{-7}$). With five entries, `BLOCK` is 8, and three lanes are masked. Without zeroing them after the subtraction, each adds $(0-2)^2=4$, the variance becomes $(20+12)/5=6.4$, $r$ falls to 0.3953, and every nonzero centred value is scaled down by about 21% relative to the correct result, before applying the gain and bias. RMSNorm needs no such care: its masked lanes load 0, and $0^2$ adds nothing. The original four entries fill a block of 4 exactly, and there the mistake is invisible.
```check
x_ = [1, 3, -1, 5, 2]
mu_ = Rational(sum(x_), 5)
same(mu_, 2)
same(Rational(sum(v_**2 for v_ in x_), 5), 8)
rounds(1/sqrt(8), "0.3536")
same([v_ - mu_ for v_ in x_], [-1, 1, -3, 3, 0])
var_ = Rational(sum((v_ - mu_)**2 for v_ in x_), 5)
same(var_, 4)
rounds(1/sqrt(var_ + Rational(1, 10**5)), "0.5000")
rounds(Rational(1, 2) - 1/sqrt(var_ + Rational(1, 10**5)), "6e-7")
same(Rational(sum((v_ - mu_)**2 for v_ in x_) + 3*mu_**2, 5), Rational(32, 5))
rounds(1/sqrt(Rational(32, 5)), "0.3953")
rounds((1 - (1/sqrt(Rational(32, 5)))/(1/sqrt(4)))*100, "21")
same(Rational((1024 - 768), 768), Rational(1, 3))
```
:::

## Bytes and instructions {#bytes}

Eager PyTorch runs one operator at a time, and each returns a whole tensor: every intermediate result is written to memory and read back by the next operator. A softmax written as eager operators, the decomposition Triton's tutorial 02 counts, takes five: the row maximum, the subtraction, the exponential, the row sum and the division. For an $R\times C$ matrix they read $5RC+2R$ elements and write $3RC+2R$:
$$
\text{eager: }8RC+4R,\qquad\text{fused: }2RC .
$$
The fused kernel reads each element once and writes it once. The looped version reads it twice, for $3RC$ elements in all. The lab counts tensor operands and results at the PyTorch dispatcher. Cache reuse and extra transfers can change actual HBM traffic. One operator such as `torch.softmax` (`aten._softmax` here) can hide multiple passes. We compare with the five-operator decomposition in [Triton's tutorial 02](https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html), using the maximum alone to avoid writing row indices. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion) discusses fusion. Module 10 looks at what `torch.compile` generates for such a chain.

In this CPU build of PyTorch 2.16, `F.rms_norm` dispatches six operations on the sample, moving $7RC+6R+C$ elements under this accounting. For our fused kernel we charge $2RC+C$ elements and 4 bytes per row. This counts the gain vector once, assuming it stays in cache as the rows reuse it. In float32 the estimated traffic falls by a factor of about 3.5. Here `F.layer_norm` dispatches a single operator. Dispatch paths can change with device, version and dtype. In [Liger Kernel's A100 experiments](https://arxiv.org/pdf/2410.10989#page=9), at hidden size 16,384 their RMSNorm took about a seventh of the baseline time. They also reported about a 30% reduction in LayerNorm time. Comparing different baselines does not isolate the effect of fusion.

::: example One micro-batch of logits
[Pretraining in Practice](../pretrain/module_03_EN.html#memory) plans the 124M model with micro-batches of $b=64$ sequences of $T=1{,}024$ tokens: $R=65{,}536$ rows of $V=50{,}304$ bf16 logits, 6.59 GB. The five eager operators move $(8RV+4R)\times2$ bytes, 52.7 GB, an estimated 15.7 ms at the H100 SXM's 3.35 TB/s if all that traffic reaches HBM. A kernel that held each row in one block would move $4RV$ bytes, 13.2 GB in 3.94 ms, four times fewer; the looped kernel, which reads each row twice, 19.8 GB in 5.90 ms, still 2.67 times fewer than eager. For comparison, consider exponential throughput alone. The $RV=3.30\times10^9$ exponentials run on the special-function units, which [Shah et al. (2024)](https://arxiv.org/pdf/2407.08608#page=5) put at 16 per multiprocessor per clock, 3.9 TFLOP/s over 132 multiprocessors at 1,830 MHz, and take 0.85 ms; counting the two main passes of the looped kernel and ignoring rescaling doubles this estimate to 1.7 ms, still well under its 5.90 ms. RMSNorm over the same tokens' float32 activations ($d=768$, 201 MB) moves 1.41 GB as six eager operators and 0.403 GB fused: 421 µs against 120 µs.
```check
R_, V_, dm_ = 65536, 50304, 768
same(64*1024, R_)
rounds(Float(2*R_*V_)/10**9, "6.59")
bw_ = Rational(335, 100)*10**12
eag_ = (8*R_*V_ + 4*R_)*2
rounds(Float(eag_)/10**9, "52.7")
rounds(eag_/bw_*1000, "15.7")
rounds(Float(4*R_*V_)/10**9, "13.2")
rounds(4*R_*V_/bw_*1000, "3.94")
rounds(Rational(eag_, 4*R_*V_), "4.00")
rounds(Float(6*R_*V_)/10**9, "19.8")
rounds(6*R_*V_/bw_*1000, "5.90")
rounds(Rational(eag_, 6*R_*V_), "2.67")
rounds(Float(R_*V_)/10**9, "3.30")
holds((R_ - 1)*V_ > 2**31 - 1)
rounds(Float((R_ - 1)*V_)/10**9, "3.3")
rounds(Float(2**31 - 1)/10**9, "2.1")
sfu_ = 16*132*Rational(183, 100)*10**9
rounds(sfu_/10**12, "3.9")
rounds(R_*V_/sfu_*1000, "0.85")
rounds(2*R_*V_/sfu_*1000, "1.7")
rounds(Float(4*R_*dm_)/10**6, "201")
re_ = (7*R_*dm_ + 6*R_ + dm_)*4
rf_ = 2*R_*dm_*4 + dm_*4 + 4*R_
rounds(Float(re_)/10**9, "1.41")
rounds(Float(rf_)/10**9, "0.403")
rounds(re_/bw_*10**6, "421")
rounds(rf_/bw_*10**6, "120")
rounds(Rational(re_, rf_), "3.5")
```
:::

What does the compiler make of `tl.max` and `tl.sum`? Compiled for an H100 in float16 with `BLOCK` 1,024 and 4 warps, and with `n_cols` and the strides marked as multiples of 16, as a launch with such sizes marks them (Module 1), the softmax is short enough to read whole; Module 3 walks through the stages that produce it. The 128 threads hold 8 elements each. Each thread loads its 8 with one 128-bit load, predicated on the mask, into registers preset to `0xfc00fc00`: two float16 −inf values, which is `other=` in the machine's terms. Then each reduction runs at three levels, as `ReduceOpToLLVM.cpp` lays them out:

1. **within a thread**: 7 `max.f32` combine its 8 values as a tree;
2. **within a warp**: 5 `shfl.sync.bfly` instructions, butterfly shuffles with offsets 16, 8, 4, 2 and 1, each followed by a `max.f32`; lane $i$ swaps values with lane $i$ XOR the offset, so after five steps every lane of the warp holds the warp's maximum;
3. **across warps**: each warp writes its result to shared memory, a `bar.sync` barrier waits for all of them, and each thread reads back one of the 4 warps' values, which two more shuffles, offsets 2 and 1, combine. That makes 14 `max.f32` in all: 7, then 5, then 2.

The exponential follows: each element is multiplied by `0f3FB8AA3B`, which is $\log_2e\approx1.4426950$ rounded to float32, and passed to `ex2.approx.f32`, since $e^x=2^{x\log_2e}$. This is how the NVIDIA backend lowers float32 `tl.exp` here (float64 calls a library function instead); tutorial 02 warns that Triton's exponential is "fast but approximate". The interpreter computes with NumPy's `exp`, so GPU results can differ. Validate the tolerances again on hardware. A second barrier guards the shared memory before the sum reuses it, and the sum runs the same three levels with `add.f32`. Last come eight `div.full.f32`, which is what `/` means for float32 in Triton (`tl.fdiv` with `ieee_rounding=True` asks for the correctly rounded kind), conversion to float16 and one predicated 128-bit store. In the machine code that `ptxas` makes of this, the exponentials become `MUFU.EX2` instructions on the multi-function unit, and the eight divisions by one sum share a single reciprocal, `MUFU.RCP`.

`num_warps` decides how the work splits between those levels. In the H100 compiles with $w$ warps, each thread holds $1{,}024/(32w)$ elements, and each reduction needs $\log_2 32+\log_2 w$ shuffles and 4 bytes of shared memory per warp when $w>1$. One warp needs no shared memory and no barrier, but its threads hold 32 elements each and need 50 registers; 16 warps hold 2 each in 15 registers and shuffle 18 times. The A100 (`sm_80`) has the same PTX opcode counts as the H100 for 4 warps. The B200 (`sm_100`) does not: Triton's backend replaces the float32 maximum's shuffles with `redux.sync.max.f32`, one instruction per level, while the sum still shuffles. Which `num_warps` is fastest depends on what else limits the multiprocessor, which Module 3 works out from registers and shared memory and Module 9 measures; tutorial 02 uses 8.

::: example Counting the shuffles
At 4 warps a reduction takes $5+2=7$ shuffles, and the softmax's two reductions take 14, with 16 bytes of shared memory and three barriers. At 16 warps it is $2\times(5+4)=18$ shuffles and 64 bytes; at 1 warp, $2\times5=10$ shuffles, no shared memory and no barrier. On the B200 at 4 warps the maximum takes 2 `redux.sync` instead of 7 shuffles, leaving the sum's 7. In every case each thread computes $1{,}024/(32w)$ exponentials: 8 at 4 warps, 32 at 1.
```check
def shfl_(w_):
    return 2*(log(32, 2) + log(w_, 2))
same(shfl_(4), 14)
same(shfl_(16), 18)
same(shfl_(1), 10)
same(shfl_(2), 12)
same(shfl_(8), 16)
same([4*w_ for w_ in (2, 4, 8, 16)], [8, 16, 32, 64])
same(log(32, 2) + log(4, 2), 7)
same(Rational(1024, 32*4), 8)
same(Rational(1024, 32*1), 32)
same(Rational(1024, 32*16), 2)
import struct
same(-67044352 % 2**32, 0xFC00FC00)
holds(struct.unpack('>e', bytes.fromhex('FC00'))[0] == -float('inf'))
rounds(struct.unpack('>f', bytes.fromhex('3FB8AA3B'))[0], "1.4426950")
rounds(log(E, 2), "1.4426950")
same(65536//1024, 64)
```
:::

::: compute Seven checks of four kernels
The first block is the part of the project's `kernels.py` this lesson needs: the helpers that compile for a named GPU and read the result, the roofline, and this lesson's kernels with their launchers, PyTorch references and byte counts, as in the library. New in this lesson's copy are `cuobjdump`, which runs the disassembler in Triton's wheel for `compiled_facts` and `sass_opcodes`; `sass_opcodes`, which counts the machine instructions `ptxas` produced; `softmax_demo_kernel`, the softmax with switches for the masked lanes' fill value and for the subtraction of the maximum; `row_variance_kernel`, LayerNorm's variance with and without zeroing the masked lanes; and `softmax_eager`, the five-operator softmax. From Module 1 come `worst`, the error measure, and `tensor_bytes` and `Traffic`, a `TorchDispatchMode` (the hook behind PyTorch's `FlopCounterMode`) that records every operator PyTorch dispatches with the bytes it reads and writes. The second block adds `padded_rows`, Module 1's poisoned padding for the rows of a matrix, and prints (1) every kernel against PyTorch in float32 and float16, including rows of 50,304 for the looped softmax; (2) the masks against the poison; (3) the fill values and the variance on the examples' rows; and (4) large logits with and without the subtraction. The third prints (5) the operators and bytes of eager PyTorch, (6) the H100 roofline for one micro-batch of the 124M model, and (7) the compiled softmax for A100, H100 and B200 at 1 to 16 warps. Interpreted tensors are kept small; the whole run takes about 15 seconds, about half of it compiling, and prints no timings.
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors, one program at a time (Module 1); set it to 0 to run the same kernels on a GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import base64
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
from collections import Counter
from types import SimpleNamespace

import numpy as np
import torch
import torch.nn.functional as F
import triton
import triton.language as tl
from torch.utils._python_dispatch import TorchDispatchMode


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


# ------------------------------------------------------------------------- compiling for a GPU we do not have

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
    """Compile a @triton.jit kernel for a GPU this machine does not have, in a fresh Python process without the
    interpreter (Module 1). signature maps each runtime argument to its type ("*fp16", "i32", "fp32"); pass
    integers the launcher would fix (unit strides) in constexprs and name multiples of 16 in `aligned`, as a
    GPU launch would. Returns .asm (each stage's text; the binary as bytes) and .metadata."""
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
    """Instructions in PTX or AMDGCN text whose opcode starts with `mnemonic`. A predicate (@%p1) is skipped."""
    n = 0
    for line in code.splitlines():
        words = line.split()
        if words and words[0].startswith("@"):
            words = words[1:]
        n += bool(words) and words[0].rstrip(";").startswith(mnemonic)
    return n


def cuobjdump(cubin, flag):
    tool = os.path.join(os.path.dirname(triton.__file__), "backends", "nvidia", "bin", "cuobjdump")
    with tempfile.NamedTemporaryFile(suffix=".cubin") as f:
        f.write(cubin)
        f.flush()
        return subprocess.run([tool, flag, f.name], capture_output=True, text=True, check=True).stdout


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
        usage = cuobjdump(compiled.asm["cubin"], "-res-usage")
        facts["registers"] = int(re.search(r"REG:(\d+)", usage).group(1))
        facts["spill_bytes"] = int(re.search(r"STACK:(\d+)", usage).group(1))   # stack frame size, a spill indicator
    else:
        facts["registers"] = int(re.search(r"; NumVgprs: (\d+)", code).group(1))
        facts["spill_bytes"] = int(re.search(r"; ScratchSize: (\d+)", code).group(1))
        facts["occupancy"] = int(re.search(r"; Occupancy: (\d+)", code).group(1))   # waves per SIMD
    return facts


def sass_opcodes(compiled):
    """New in Module 2: the machine instructions ptxas made of the PTX (SASS), counted by opcode."""
    sass = cuobjdump(compiled.asm["cubin"], "-sass")
    return Counter(re.findall(r"/\*[0-9a-f]{4}\*/\s+(?:@!?U?P\w+\s+)?([A-Z0-9_.]+)", sass))


# -------------------------------------------------------------------------------- speed by arithmetic

GPUS = {   # H100 SXM: HBM3 bandwidth (bytes/s) and dense bf16 tensor-core FLOP/s, as in Pretraining in Practice
    "H100": {"bandwidth": 3.35e12, "flops": 989e12},
}


def roofline(nbytes, flops=0, gpu="H100"):
    """Idealized roofline time for the supplied traffic and dense tensor-core work, where applicable.
    Pass zero FLOPs for the memory-only estimate used for elementwise kernels."""
    g = GPUS[gpu]
    memory, compute = nbytes / g["bandwidth"], flops / g["flops"]
    return {"seconds": max(memory, compute), "memory_s": memory, "compute_s": compute,
            "bound": "memory" if memory >= compute else "compute", "intensity": flops / nbytes}


# ------------------------------------------------------------- Lesson 2: reductions, softmax and norms

@triton.jit
def softmax_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # As tutorial 02-fused-softmax, one row per program (the tutorial loops over rows in persistent programs).
    row = tl.program_id(0).to(tl.int64)   # int64: row * in_stride passes 2^31 for 65,536 rows of 50,304
    cols = tl.arange(0, BLOCK)       # BLOCK >= n_cols: the whole row in one block
    mask = cols < n_cols
    x = tl.load(in_ptr + row * in_stride + cols, mask=mask, other=-float("inf")).to(tl.float32)
    x = x - tl.max(x, axis=0)        # masked lanes hold -inf: they change neither the max nor the sum
    num = tl.exp(x)
    y = num / tl.sum(num, axis=0)
    tl.store(out_ptr + row * out_stride + cols, y.to(out_ptr.dtype.element_ty), mask=mask)


def softmax(x):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=triton.next_power_of_2(n_cols))
    return out


@triton.jit
def softmax_looped_kernel(out_ptr, in_ptr, in_stride, out_stride, n_cols, BLOCK: tl.constexpr):
    # Rows longer than a block: pass 1 keeps a running max m and a running sum d of exp(x - m), rescaling d
    # whenever m grows (the online softmax of Milakov and Gimelshein, 2018); pass 2 writes exp(x - m) / d.
    row = tl.program_id(0).to(tl.int64)
    in_ptr += row * in_stride
    out_ptr += row * out_stride
    m = tl.full([], -float("inf"), tl.float32)
    d = tl.zeros([], tl.float32)
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(in_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(tl.float32)
        m_new = tl.maximum(m, tl.max(x, axis=0))
        d = d * tl.exp(m - m_new) + tl.sum(tl.exp(x - m_new), axis=0)
        m = m_new
    for start in range(0, n_cols, BLOCK):
        cols = start + tl.arange(0, BLOCK)
        x = tl.load(in_ptr + cols, mask=cols < n_cols, other=-float("inf")).to(tl.float32)
        tl.store(out_ptr + cols, (tl.exp(x - m) / d).to(out_ptr.dtype.element_ty), mask=cols < n_cols)


def softmax_looped(x, block=256):
    rows, n_cols = x.shape
    assert x.stride(1) == 1
    out = torch.empty_like(x)
    softmax_looped_kernel[(rows,)](out, x, x.stride(0), out.stride(0), n_cols, BLOCK=block)
    return out


def softmax_ref(x):
    return torch.softmax(x.float(), dim=-1).to(x.dtype)


def softmax_bytes(rows, cols, elem, kind="fused"):
    """Bytes moved: "fused" reads the matrix once and writes it once; "looped" reads it twice; "eager" counts
    tutorial 02's naive_softmax, five PyTorch kernels that read 5RC + 2R and write 3RC + 2R elements."""
    n = {"fused": 2 * rows * cols, "looped": 3 * rows * cols, "eager": 8 * rows * cols + 4 * rows}[kind]
    return n * elem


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


def rmsnorm_ref(x, weight, eps=1e-5):
    return F.rms_norm(x.float(), (x.shape[-1],), weight.float(), eps).to(x.dtype)


@triton.jit
def layernorm_fwd_kernel(x_ptr, w_ptr, b_ptr, y_ptr, mean_ptr, rstd_ptr, stride, n_cols, eps, BLOCK: tl.constexpr):
    # As tutorial 05-layer-norm's forward pass, with the whole row in one block instead of a loop over blocks.
    row = tl.program_id(0).to(tl.int64)   # int64, as in softmax_kernel
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(tl.float32)
    mean = tl.sum(x, axis=0) / n_cols
    xc = tl.where(mask, x - mean, 0.0)    # masked lanes would otherwise add mean^2 to the variance
    rstd = 1 / tl.sqrt(tl.sum(xc * xc, axis=0) / n_cols + eps)
    w = tl.load(w_ptr + cols, mask=mask).to(tl.float32)
    b = tl.load(b_ptr + cols, mask=mask).to(tl.float32)
    tl.store(mean_ptr + row, mean)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * stride + cols, (xc * rstd * w + b).to(y_ptr.dtype.element_ty), mask=mask)


def layernorm_forward(x, weight, bias, eps=1e-5):
    shape, n_cols = x.shape, x.shape[-1]
    if weight.shape != (n_cols,) or weight.device != x.device or n_cols == 0:
        raise ValueError("expected a gain vector matching the nonempty last dimension on the input device")

    x = x.reshape(-1, n_cols).contiguous()
    if bias.shape != (n_cols,) or bias.device != x.device:
        raise ValueError("expected a bias vector matching the last dimension on the input device")
    weight, bias = weight.contiguous(), bias.contiguous()   # read at unit stride, like the gain of RMSNorm
    y = torch.empty_like(x)
    mean = torch.empty(x.shape[0], dtype=torch.float32, device=x.device)
    rstd = torch.empty_like(mean)
    layernorm_fwd_kernel[(x.shape[0],)](x, weight, bias, y, mean, rstd, x.stride(0), n_cols, eps,
                                        BLOCK=triton.next_power_of_2(n_cols))
    return y.reshape(shape), mean, rstd


def layernorm_ref(x, weight, bias, eps=1e-5):
    return F.layer_norm(x.float(), (x.shape[-1],), weight.float(), bias.float(), eps).to(x.dtype)


def norm_bytes(rows, cols, elem, params=1):
    """A norm's forward pass: read x, write y (rows x cols each), read `params` vectors of cols (w; w and b),
    write one or two fp32 numbers per row (1/rms; mean and 1/std)."""
    return 2 * rows * cols * elem + params * cols * elem + params * 4 * rows


# ------------------------------------------------------------------ new in Module 2: experiments

@triton.jit
def softmax_demo_kernel(out_ptr, in_ptr, stride, n_cols, BLOCK: tl.constexpr, OTHER: tl.constexpr,
                        STABLE: tl.constexpr):
    # softmax_kernel with two switches, to watch each go wrong: the masked lanes' fill value, and the max.
    row = tl.program_id(0)
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(in_ptr + row * stride + cols, mask=mask, other=OTHER).to(tl.float32)
    if STABLE:
        x = x - tl.max(x, axis=0)
    num = tl.exp(x)
    tl.store(out_ptr + row * stride + cols, (num / tl.sum(num, axis=0)).to(out_ptr.dtype.element_ty), mask=mask)


@triton.jit
def row_variance_kernel(x_ptr, var_ptr, stride, n_cols, BLOCK: tl.constexpr, CENTRE_MASKED: tl.constexpr):
    # LayerNorm's variance alone, with and without zeroing the masked lanes after the mean is subtracted.
    row = tl.program_id(0)
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * stride + cols, mask=mask, other=0.0).to(tl.float32)
    xc = x - tl.sum(x, axis=0) / n_cols
    if CENTRE_MASKED:
        xc = tl.where(mask, xc, 0.0)
    tl.store(var_ptr + row, tl.sum(xc * xc, axis=0) / n_cols)


def softmax_eager(x):
    """Softmax as five eager PyTorch operators, the decomposition tutorial 02 counts (amax instead of max,
    which would also write an index per row)."""
    m = x.amax(dim=-1, keepdim=True)
    e = torch.exp(x - m)
    return e / e.sum(dim=-1, keepdim=True)


def tensor_bytes(tree):
    """Bytes of the tensors in a nested structure; a broadcast view (an expand, as autograd makes of a mean's
    gradient) counts at the size of its storage, not of its shape."""
    return sum(min(x.numel() * x.element_size(), x.untyped_storage().nbytes())
               for x in torch.utils._pytree.tree_leaves(tree) if isinstance(x, torch.Tensor))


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
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


TOL = {torch.float32: 1e-5, torch.float16: 2 ** -10}   # fp16: twice the unit roundoff for normal values
```
```python
g = torch.Generator().manual_seed(0)


def randn(*shape, dtype=torch.float32, scale=1.0):
    return (scale * torch.randn(*shape, generator=g)).to(dtype)


print("1. Against PyTorch, fp32 and fp16: largest error relative to the largest output, and the tolerance")
cases = [("softmax, one block", [(1, 1), (37, 300), (64, 781), (5, 1024), (3, 4097)]),
         ("softmax, looped", [((37, 300), 128), ((8, 4097), 256), ((16, 50304), 4096)]),
         ("RMSNorm", [(1, 16), (37, 100), (64, 768), (2, 17, 96)]),
         ("LayerNorm", [(1, 16), (37, 100), (64, 768), (2, 17, 96)])]
for name, shapes in cases:
    for dtype in (torch.float32, torch.float16):
        largest = 0.0
        for shape in shapes:
            if name == "softmax, one block":
                x = randn(*shape, dtype=dtype, scale=3.0)
                e = worst(softmax(x), softmax_ref(x.float()))
            elif name == "softmax, looped":
                shape, block = shape
                x = randn(*shape, dtype=dtype, scale=3.0)
                e = worst(softmax_looped(x, block), softmax_ref(x.float()))
            elif name == "RMSNorm":
                x, w = randn(*shape, dtype=dtype), randn(shape[-1], dtype=dtype)
                e = worst(rmsnorm_forward(x, w)[0], rmsnorm_ref(x.float(), w.float()))
            else:
                x, w, b = randn(*shape, dtype=dtype), randn(shape[-1], dtype=dtype), randn(shape[-1], dtype=dtype)
                e = worst(layernorm_forward(x, w, b)[0], layernorm_ref(x.float(), w.float(), b.float()))
            largest = max(largest, e)
        print(f"   {name:18s} {str(dtype)[6:]:8s} {len(shapes)} shapes: largest error {largest:.0e}, "
              f"within {TOL[dtype]:.1e}: {largest <= TOL[dtype]}")
x = randn(16, 50304, scale=3.0)
print(f"   looped softmax over 16 rows of 50,304 in blocks of 4,096: every row sums to 1 within 1e-6: "
      f"{(softmax_looped(x, 4096).double().sum(-1) - 1).abs().max().item() < 1e-6}")


def padded_rows(x, pad, fill):
    """Module 1's padded for rows: x inside a wider buffer, each row followed by `pad` copies of `fill`, which a
    kernel launched with the buffer's row stride must neither read (NaN would spread) nor overwrite."""
    buf = torch.full((x.shape[0], x.shape[1] + pad), fill, dtype=x.dtype)
    buf[:, :x.shape[1]] = x
    return buf


print("2. Masks: 37 rows of 100, each followed by 28 NaNs in the input and 28 canaries, -7, in the output")
R, C, pad = 37, 100, 28
x, w, b = randn(R, C), randn(C), randn(C)
for name in ("softmax", "softmax, looped (BLOCK 32)", "RMSNorm", "LayerNorm"):
    xin, out = padded_rows(x, pad, float("nan")), padded_rows(torch.zeros(R, C), pad, -7.0)
    stats = torch.empty(R), torch.empty(R)
    if name == "softmax":
        softmax_kernel[(R,)](out, xin, xin.stride(0), out.stride(0), C, BLOCK=128)
        ref = softmax_ref(x)
    elif name.startswith("softmax, looped"):
        softmax_looped_kernel[(R,)](out, xin, xin.stride(0), out.stride(0), C, BLOCK=32)
        ref = softmax_ref(x)
    elif name == "RMSNorm":
        rmsnorm_fwd_kernel[(R,)](xin, w, out, stats[0], xin.stride(0), C, 1e-5, BLOCK=128, ACC=tl.float32)
        ref = rmsnorm_ref(x, w)
    else:
        layernorm_fwd_kernel[(R,)](xin, w, b, out, stats[0], stats[1], xin.stride(0), C, 1e-5, BLOCK=128)
        ref = layernorm_ref(x, w, b)
    print(f"   {name:27s} error {worst(out[:, :C], ref):.0e}; canaries untouched: {bool((out[:, C:] == -7.0).all())}")

print("3. The masked lanes' fill value, on one row of 5 logits in a block of 8")
row = torch.tensor([[-1.0, -3.0, -2.0, -5.0, -4.0]])
for other in (-float("inf"), 0.0):
    y = torch.empty_like(row)
    softmax_demo_kernel[(1,)](y, row, row.stride(0), 5, BLOCK=8, OTHER=other, STABLE=True)
    print(f"   other={other}: probabilities {[round(v, 4) for v in y[0].tolist()]}, sum {y.sum().item():.4f}")
print(f"   PyTorch: {[round(v, 4) for v in torch.softmax(row, -1)[0].tolist()]}")
row = torch.tensor([[1.0, 3.0, -1.0, 5.0, 2.0]])
for centre in (True, False):
    var = torch.empty(1)
    row_variance_kernel[(1,)](row, var, row.stride(0), 5, BLOCK=8, CENTRE_MASKED=centre)
    print(f"   variance of (1, 3, -1, 5, 2), masked lanes {'zeroed' if centre else 'left at -mean'}: {var.item():.4f}")
y, mean, rstd = layernorm_forward(row, torch.ones(5), torch.zeros(5))
print(f"   LayerNorm saves mean {mean.item():.4f} and 1/std {rstd.item():.4f}; "
      f"RMSNorm saves 1/rms {rmsnorm_forward(row, torch.ones(5))[1].item():.4f}")
x = randn(64, 768) + 1.0
var = torch.empty(64), torch.empty(64)
for i, centre in enumerate((True, False)):
    row_variance_kernel[(64,)](x, var[i], x.stride(0), 768, BLOCK=1024, CENTRE_MASKED=centre)
excess = (var[1] - var[0]) / x.mean(-1) ** 2
print(f"   64 rows of 768 (BLOCK 1,024), mean near 1: without zeroing, each variance is too large by "
      f"{excess.mean().item():.4f} x mean^2")

print("4. Large logits: rows of 100 + 10 x N(0, 1), fp32")
x = randn(4, 1000, scale=10.0) + 100.0
for stable in (False, True):
    y = torch.empty_like(x)
    with np.errstate(over="ignore", invalid="ignore"):   # the interpreter computes in NumPy, which would warn
        softmax_demo_kernel[(4,)](y, x, x.stride(0), 1000, BLOCK=1024, OTHER=-float("inf"), STABLE=stable)
    label = "stable (max subtracted)" if stable else "naive (no max)"
    error = float("nan") if y.isnan().any() else worst(y, softmax_ref(x))
    print(f"   {label:24s} NaN in every row: {bool(y.isnan().any(-1).all())}; error {error:.0e}")
print(f"   largest logit {x.max().item():.1f}; exp overflows fp32 above {np.log(np.finfo(np.float32).max):.2f} "
      f"and fp16 above {np.log(np.finfo(np.float16).max):.2f}")
print(f"   torch.exp in fp16 of 11 and 12: {torch.exp(torch.tensor([11.0, 12.0], dtype=torch.float16)).tolist()}")
```
```output
1. Against PyTorch, fp32 and fp16: largest error relative to the largest output, and the tolerance
   softmax, one block float32  5 shapes: largest error 2e-07, within 1.0e-05: True
   softmax, one block float16  5 shapes: largest error 3e-04, within 9.8e-04: True
   softmax, looped    float32  3 shapes: largest error 1e-06, within 1.0e-05: True
   softmax, looped    float16  3 shapes: largest error 3e-04, within 9.8e-04: True
   RMSNorm            float32  4 shapes: largest error 1e-07, within 1.0e-05: True
   RMSNorm            float16  4 shapes: largest error 4e-04, within 9.8e-04: True
   LayerNorm          float32  4 shapes: largest error 2e-07, within 1.0e-05: True
   LayerNorm          float16  4 shapes: largest error 4e-04, within 9.8e-04: True
   looped softmax over 16 rows of 50,304 in blocks of 4,096: every row sums to 1 within 1e-6: True
2. Masks: 37 rows of 100, each followed by 28 NaNs in the input and 28 canaries, -7, in the output
   softmax                     error 7e-08; canaries untouched: True
   softmax, looped (BLOCK 32)  error 7e-08; canaries untouched: True
   RMSNorm                     error 8e-08; canaries untouched: True
   LayerNorm                   error 1e-07; canaries untouched: True
3. The masked lanes' fill value, on one row of 5 logits in a block of 8
   other=-inf: probabilities [0.6364, 0.0861, 0.2341, 0.0117, 0.0317], sum 1.0000
   other=0.0: probabilities [0.1028, 0.0139, 0.0378, 0.0019, 0.0051], sum 0.1616
   PyTorch: [0.6364, 0.0861, 0.2341, 0.0117, 0.0317]
   variance of (1, 3, -1, 5, 2), masked lanes zeroed: 4.0000
   variance of (1, 3, -1, 5, 2), masked lanes left at -mean: 6.4000
   LayerNorm saves mean 2.0000 and 1/std 0.5000; RMSNorm saves 1/rms 0.3536
   64 rows of 768 (BLOCK 1,024), mean near 1: without zeroing, each variance is too large by 0.3333 x mean^2
4. Large logits: rows of 100 + 10 x N(0, 1), fp32
   naive (no max)           NaN in every row: True; error nan
   stable (max subtracted)  NaN in every row: False; error 2e-07
   largest logit 137.5; exp overflows fp32 above 88.72 and fp16 above 11.09
   torch.exp in fp16 of 11 and 12: [59872.0, inf]
```
```python
print("5. Bytes, counted operator by operator as eager PyTorch runs them (fp32, 64 rows of 781)")
R, C = 64, 781
x, w, b = randn(R, C), randn(C), randn(C)
counted = {}
for name, run in (("softmax as five operators", lambda: softmax_eager(x)),
                  ("torch.softmax", lambda: torch.softmax(x, -1)),
                  ("F.rms_norm", lambda: F.rms_norm(x, (C,), w, 1e-5)),
                  ("F.layer_norm", lambda: F.layer_norm(x, (C,), w, b, 1e-5))):
    with Traffic() as counted[name]:
        run()
    ops = counted[name].ops
    print(f"   {name:26s} {len(ops)} operator{'s' if len(ops) > 1 else ''}: {', '.join(ops)}")
t = counted["softmax as five operators"]
for op, (r, wr) in zip(t.ops, t.moves):
    print(f"      {op:5s} reads {r // 4:6,} and writes {wr // 4:6,} elements")
eager = t.bytes
print(f"   softmax: eager {eager:,} bytes = (8RC + 4R) x 4: {eager == softmax_bytes(R, C, 4, 'eager')}; "
      f"fused {softmax_bytes(R, C, 4):,}; looped {softmax_bytes(R, C, 4, 'looped'):,}")
eager = counted["F.rms_norm"].bytes
print(f"   RMSNorm: eager {eager:,} bytes = (7RC + 6R + C) x 4: {eager == (7 * R * C + 6 * R + C) * 4}; "
      f"fused {norm_bytes(R, C, 4):,}")
y, mean, rstd = torch.ops.aten.native_layer_norm(x, [C], w, b, 1e-5)
print(f"   native_layer_norm returns shapes {[tuple(t.shape) for t in (y, mean, rstd)]}; the second is the mean: "
      f"{torch.allclose(mean[:, 0], x.mean(-1))}, the third 1/std: "
      f"{torch.allclose(rstd[:, 0], (x.var(-1, unbiased=False) + 1e-5).rsqrt())}")

print("6. On an H100's roofline: 65,536 tokens of the 124M model (b = 64, T = 1,024)")
R, V, d = 65536, 50304, 768
rows = [("softmax of bf16 logits, eager", softmax_bytes(R, V, 2, "eager")),
        ("softmax, one block per row", softmax_bytes(R, V, 2)),
        ("softmax, looped", softmax_bytes(R, V, 2, "looped")),
        ("RMSNorm of fp32 activations, eager", (7 * R * d + 6 * R + d) * 4),
        ("RMSNorm, fused", norm_bytes(R, d, 4))]
for name, nbytes in rows:
    print(f"   {name:35s} {nbytes / 1e9:7.3f} GB  {roofline(nbytes)['seconds'] * 1e6:8.1f} us")
exps = R * V   # one exp per logit, on the special-function units: 16 per SM per clock, 132 SMs, 1,830 MHz
print(f"   the softmax's {exps:,} exponentials at 16 x 132 x 1.83 GHz: {exps / (16 * 132 * 1.83e9) * 1e6:.1f} us")

print("7. Compiled: softmax_kernel, fp16, BLOCK 1,024 (n_cols and strides multiples of 16, as a GPU launch marks them)")
sig = {"out_ptr": "*fp16", "in_ptr": "*fp16", "in_stride": "i32", "out_stride": "i32", "n_cols": "i32"}
count = ("ld.global.v4", "st.global.v4", "max.f32", "add.f32", "ex2.approx", "shfl.sync", "bar.sync", "div.full",
         "redux.sync")
mix = {}
print(f"   {'target':7s} {'warps':>5s} {'exp/thread':>10s} {'shfl':>4s} {'bar':>3s} {'shared':>6s} {'regs':>4s}")
for target, warps in (("sm_80", 4), ("sm_90", 1), ("sm_90", 2), ("sm_90", 4), ("sm_90", 8), ("sm_90", 16),
                      ("sm_100", 4)):
    c = compile_for(softmax_kernel, target, sig, {"BLOCK": 1024}, num_warps=warps,
                    aligned=("in_stride", "out_stride", "n_cols"))
    f = compiled_facts(c, count)
    n = f["count"]
    print(f"   {target:7s} {warps:5d} {n['ex2.approx']:10d} {n['shfl.sync']:4d} {n['bar.sync']:3d} {f['shared']:6d} "
          f"{f['registers']:4d}" + (f"   + {n['redux.sync']} redux.sync" if n["redux.sync"] else ""))
    if warps == 4 and target != "sm_100":
        mix[target] = Counter(re.findall(r"^\s+(?:@%p\d+\s+)?([a-z][\w.]*)", c.asm["ptx"], re.M))
    if (target, warps) == ("sm_90", 4):
        ptx, sass, n90 = c.asm["ptx"], sass_opcodes(c), n
    if target == "sm_100":
        redux = sorted(set(re.findall(r"(redux\.sync\.\S+)\s", c.asm["ptx"])))
offsets = [int(o) for o in re.findall(r"shfl\.sync\.bfly\.b32\s+\S+\s+\S+\s+(\d+),", ptx)]
preset = int(re.search(r"mov\.b32\s+%r\d+, (-\d+);", ptx).group(1)) % 2 ** 32
log2e = re.search(r"mul\.f32\s+\S+ \S+ 0f([0-9A-F]{8});", ptx).group(1)
print(f"   sm_90, 4 warps, per thread: {n90['ld.global.v4']} predicated ld.global.v4 into registers preset to "
      f"{preset:#010x}; {n90['max.f32']} max.f32 and {n90['add.f32']} add.f32; exp as x times 0f{log2e} = "
      f"{np.frombuffer(bytes.fromhex(log2e)[::-1], np.float32)[0]:.7f}, then ex2.approx; {n90['div.full']} div.full; "
      f"{n90['st.global.v4']} st.global.v4")
print(f"   shuffle offsets in order: {offsets}; sm_80 and sm_90 PTX hold the same instructions, "
      f"{sum(mix['sm_90'].values())} of them: {mix['sm_80'] == mix['sm_90']}")
print(f"   SASS: {sass['MUFU.EX2']} MUFU.EX2, {sass['MUFU.RCP']} MUFU.RCP, {sass['SHFL.BFLY']} SHFL.BFLY; "
      f"sm_100 uses {', '.join(redux)}")
sig16 = dict(sig, out_ptr="*bf16", in_ptr="*bf16")
for kernel, block, warps in ((softmax_kernel, 65536, 32), (softmax_looped_kernel, 4096, 8)):
    f = compiled_facts(compile_for(kernel, "sm_90", sig16, {"BLOCK": block}, num_warps=warps,
                                   aligned=("in_stride", "out_stride", "n_cols")))
    print(f"   sm_90 bf16 {kernel.fn.__name__:21s} BLOCK {block:6,} x {warps:2d} warps: "
          f"{f['registers']} registers, {f['spill_bytes']} bytes spilled per thread")
```
```output
5. Bytes, counted operator by operator as eager PyTorch runs them (fp32, 64 rows of 781)
   softmax as five operators  5 operators: amax, sub, exp, sum, div
   torch.softmax              1 operator: _softmax
   F.rms_norm                 6 operators: pow, mean, add_, rsqrt, mul, mul
   F.layer_norm               1 operator: native_layer_norm
      amax  reads 49,984 and writes     64 elements
      sub   reads 50,048 and writes 49,984 elements
      exp   reads 49,984 and writes 49,984 elements
      sum   reads 49,984 and writes     64 elements
      div   reads 50,048 and writes 49,984 elements
   softmax: eager 1,600,512 bytes = (8RC + 4R) x 4: True; fused 399,872; looped 599,808
   RMSNorm: eager 1,404,212 bytes = (7RC + 6R + C) x 4: True; fused 403,252
   native_layer_norm returns shapes [(64, 781), (64, 1), (64, 1)]; the second is the mean: True, the third 1/std: True
6. On an H100's roofline: 65,536 tokens of the 124M model (b = 64, T = 1,024)
   softmax of bf16 logits, eager        52.748 GB   15745.7 us
   softmax, one block per row           13.187 GB    3936.4 us
   softmax, looped                      19.780 GB    5904.6 us
   RMSNorm of fp32 activations, eager    1.411 GB     421.2 us
   RMSNorm, fused                        0.403 GB     120.3 us
   the softmax's 3,296,722,944 exponentials at 16 x 132 x 1.83 GHz: 853.0 us
7. Compiled: softmax_kernel, fp16, BLOCK 1,024 (n_cols and strides multiples of 16, as a GPU launch marks them)
   target  warps exp/thread shfl bar shared regs
   sm_80       4          8   14   3     16   21
   sm_90       1         32   10   0      0   50
   sm_90       2         16   12   3      8   31
   sm_90       4          8   14   3     16   21
   sm_90       8          4   16   3     32   18
   sm_90      16          2   18   3     64   15
   sm_100      4          8    7   3     16   20   + 2 redux.sync
   sm_90, 4 warps, per thread: 1 predicated ld.global.v4 into registers preset to 0xfc00fc00; 14 max.f32 and 14 add.f32; exp as x times 0f3FB8AA3B = 1.4426950, then ex2.approx; 8 div.full; 1 st.global.v4
   shuffle offsets in order: [16, 8, 4, 2, 1, 2, 1, 16, 8, 4, 2, 1, 2, 1]; sm_80 and sm_90 PTX hold the same instructions, 131 of them: True
   SASS: 8 MUFU.EX2, 1 MUFU.RCP, 14 SHFL.BFLY; sm_100 uses redux.sync.max.f32
   sm_90 bf16 softmax_kernel        BLOCK 65,536 x 32 warps: 64 registers, 184 bytes spilled per thread
   sm_90 bf16 softmax_looped_kernel BLOCK  4,096 x  8 warps: 31 registers, 0 bytes spilled per thread
```
:::

On these samples the largest scaled fp32 errors are of order $10^{-7}$ for the single-block kernels and $10^{-6}$ for the looped softmax. The fp16 tests allow $2^{-10}$ relative to the largest absolute reference output, about twice the normal fp16 unit roundoff. All pass. The input padding leaves no visible NaNs and the output sentinels are intact. Zero padding makes the five-logit example sum to 0.1616. Omitting `tl.where` adds $\mu^2/3$ to the variance in the 768-column example. The one-block compile for 50,304 columns reports 184 bytes of stack per thread, versus zero in the looped version. The output calls this “spilled”. Stack size can signal register pressure but cannot measure spill traffic.

The interpreter checks selected cases. Use a fresh GPU process with `TRITON_INTERPRET=0` set before imports, taking only the definitions from the first block. Check the GPU results before timing. This harness compares the three softmaxes at the bandwidth of the traffic they cannot avoid, $2RC$ elements, as tutorial 02 reports its results. It was not run here, and Module 9 explains how to time kernels properly.

```python norun
x = torch.randn(4096, 50304, device="cuda", dtype=torch.bfloat16)   # 4,096 rows of logits
for name, fn in (("eager, five operators", softmax_eager), ("torch.softmax", lambda x: torch.softmax(x, -1)),
                 ("Triton, looped", lambda x: softmax_looped(x, 4096))):
    ms = triton.testing.do_bench(lambda: fn(x))
    print(f"{name:22s} {ms:.3f} ms, {2 * x.numel() * x.element_size() / ms / 1e6:.0f} GB/s of useful traffic")
```

## Elsewhere on this site {#elsewhere}

[Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion) explains why fusion pays for memory-bound work and [counts what FlashAttention saves](../ai-systems/module_05_EN.html#flash); [its Module 4](../ai-systems/module_04_EN.html#execution) follows warps through a multiprocessor. [AI Module 6](../ai/module_06_EN.html#s10) proves the online softmax exact. [Foundation Models, Module 17](../llm/module_17_EN.html#norm) explains why transformers normalise with RMSNorm before each sublayer, and [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) switches on fused kernels in a training step. [Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) gives the ranges of float16 and bf16 behind the overflow thresholds, and [its Module 20](../ai-maths/module_20_EN.html#roofline) the roofline behind the times. In this series, Module 1 introduced the grid, masks and the interpreter; Module 3 reads the compiler's stages, vector loads and spills; Module 5 writes the norms' backward passes from the saved $r$ and $\mu$; Module 6 turns the online log-sum-exp into a fused cross-entropy; and Module 7 carries the rescaling into FlashAttention.

## Exercises {#exercises}

:::: exercise Fill values {#ex-2-1} ★
(a) A kernel reduces each row with a masked load. What should `other=` be for a row minimum, a sum of squares, a product, and a log-sum-exp computed as in the softmax? (b) The softmax kernel is given the row $(2,0,1)$ in a block of 4, with `other=0.0`. What does it return, and what do its outputs sum to?
::: solution
(a) The value each reduction ignores: $+\infty$ for a minimum, 0 for a sum of squares, 1 for a product, and $-\infty$ for a log-sum-exp, which takes a maximum and then sums exponentials, exactly as the softmax does.

(b) The maximum stays 2, since the masked lane's 0 is smaller, but the masked lane adds $e^{0-2}=0.1353$ to the sum, which grows from 1.5032 to 1.6386. The kernel returns $(0.6103, 0.0826, 0.2245)$ instead of $(0.6652, 0.0900, 0.2447)$, and the outputs sum to 0.9174. A test that checked only that the outputs are positive and sorted like the inputs would pass.
```check
s3_ = exp(0) + exp(-2) + exp(-1)
rounds(exp(-2), "0.1353")
rounds(s3_, "1.5032")
rounds(s3_ + exp(-2), "1.6386")
w3_ = s3_ + exp(-2)
rounds(1/w3_, "0.6103")
rounds(exp(-2)/w3_, "0.0826")
rounds(exp(-1)/w3_, "0.2245")
rounds(1/s3_, "0.6652")
rounds(exp(-2)/s3_, "0.0900")
rounds(exp(-1)/s3_, "0.2447")
rounds(s3_/w3_, "0.9174")
```
:::
::::

:::: exercise Two programs share a row {#ex-2-2} ★★
The logits $(2,5,1,7,3,6)$ are split between two programs, which each return the running pair $(m,d)$ for their half, as the looped kernel's first pass would. (a) Compute both pairs. (b) Write the merge that gives the pair of the whole row, apply it, and check it against the direct sum. (c) What is the row's log-sum-exp, $\ln\sum_je^{x_j}$, which Module 6's cross-entropy needs? (d) Why can partial pairs be merged in any order, and what would running the merge as one `tl.reduce` need?
::: solution
(a) The first half has $m_1=5$ and $d_1=e^{-3}+1+e^{-4}\approx1.0681$; the second $m_2=7$ and $d_2=1+e^{-4}+e^{-1}\approx1.3862$.

(b) Rescale both sums to the larger maximum and add: $m=\max(m_1,m_2)=7$ and $d=d_1e^{m_1-m}+d_2e^{m_2-m}\approx1.5307$, which is $\sum_je^{x_j-7}$ over all six logits. The looped kernel's update is this merge with a block as the second part.

(c) $\ln\sum_je^{x_j}=m+\ln d\approx7.4258$.

(d) The merge combines disjoint groups of positions, retaining repeated values. In exact arithmetic the maximum and the shifted exponential sum depend only on those positions, so the merge is associative and commutative. Floating-point order can affect rounding. Within a single program, `tl.reduce` can combine tuples via a `@triton.jit` function. Start a valid lane at $(x_j,1)$ and a masked lane at $(-\infty,0)$. Handle empty groups explicitly to avoid $e^{-\infty-(-\infty)}$. Two independent programs must first make their pairs available to a common reduction, for example in a second kernel. Computing the normaliser still leaves the output probabilities to write.
```check
m1_, m2_ = 5, 7
dd1_ = exp(2 - 5) + exp(5 - 5) + exp(1 - 5)
dd2_ = exp(7 - 7) + exp(3 - 7) + exp(6 - 7)
rounds(dd1_, "1.0681")
rounds(dd2_, "1.3862")
dd_ = dd1_*exp(m1_ - 7) + dd2_*exp(m2_ - 7)
rounds(exp(m1_ - 7), "0.1353")
rounds(dd_, "1.5307")
same(simplify(dd_ - sum(exp(v_ - 7) for v_ in (2, 5, 1, 7, 3, 6))), 0)
rounds(log(dd_), "0.4258")
rounds(7 + log(dd_), "7.4258")
rounds(log(sum(exp(v_) for v_ in (2, 5, 1, 7, 3, 6))), "7.4258")
```
:::
::::

:::: exercise One pass for the variance? {#ex-2-3} ★★★
A looped LayerNorm, for rows too long for one block, reads each row three times, as Triton's tutorial 05 does: once for the mean, once for the variance of the centred values, once to normalise. A colleague proposes to read the row once for both statistics, summing $x$ and $x^2$ and taking $\sigma^2=\overline{x^2}-\mu^2$. (a) For float32 rows of 768 with mean 1,000 and standard deviation 1, how far apart are float32 numbers near $\overline{x^2}$, and what does that mean for a variance of 1? Run both formulas on such rows, and on rows with a standard deviation of 0.1. (b) Two blocks of a row hold $n_a$ and $n_b$ elements, with means $\mu_a$, $\mu_b$ and sums of squared deviations $M_a$, $M_b$. Show that the whole row has $M=M_a+M_b+\delta^2n_an_b/(n_a+n_b)$, with $\delta=\mu_b-\mu_a$, and check it on the blocks $(1,3,-1)$ and $(5,2)$. (c) How many elements does each scheme move per row of $C$, and which would you use?
::: solution
(a) $\overline{x^2}$ is about $10^6+1$, which lies between $2^{19}$ and $2^{20}$, where float32 numbers are $2^{19-23}=0.0625$ apart. Rounding $\overline{x^2}$ and $\mu^2$ once each can already cost up to 0.03125 apiece, several percent of the true variance of 1, before any error from adding 768 terms of a million. The difference cancels everything the two terms share and keeps their errors. The run compares float32 calculations with the variances of the original float64 samples, so it includes input conversion error. It finds one-pass variances up to 28% wrong at a standard deviation of 1. At 0.1, the population variance of 0.01 is below the spacing, and 37 of 64 rows come out zero or negative, where $1/\sqrt{\sigma^2+\epsilon}$ may be badly biased or undefined. Subtracting the mean first, as the lesson's kernel does, stays within $10^{-4}$.

```python
import torch

g = torch.Generator().manual_seed(0)
for std in (1.0, 0.1):
    x = 1000.0 + std * torch.randn(64, 768, generator=g, dtype=torch.float64)
    truth, x32 = x.var(-1, unbiased=False), x.float()
    one = (x32 * x32).mean(-1) - x32.mean(-1) ** 2                       # one pass: E[x^2] - E[x]^2
    two = ((x32 - x32.mean(-1, keepdim=True)) ** 2).mean(-1)             # centre first, as the kernel does
    worst = lambda v: ((v.double() - truth) / truth).abs().max().item()
    print(f"std {std}: one pass worst relative error {worst(one):.2f}, rows <= 0: {int((one <= 0).sum())}; "
          f"centred first {worst(two):.0e}")
```
```output
std 1.0: one pass worst relative error 0.28, rows <= 0: 0; centred first 4e-06
std 0.1: one pass worst relative error 31.22, rows <= 0: 37; centred first 3e-05
```

(b) With $n=n_a+n_b$, the whole row's mean is $\mu=(n_a\mu_a+n_b\mu_b)/n$, so $\mu_a-\mu=-n_b\delta/n$ and $\mu_b-\mu=n_a\delta/n$. Over block $a$, $\sum(x-\mu)^2=\sum\big((x-\mu_a)+(\mu_a-\mu)\big)^2=M_a+n_a(\mu_a-\mu)^2$, since the cross term sums to zero; likewise for $b$. Adding, $M=M_a+M_b+(n_an_b^2+n_bn_a^2)\delta^2/n^2=M_a+M_b+\delta^2n_an_b/n$. For $(1,3,-1)$, $n_a=3$, $\mu_a=1$ and $M_a=0+4+4=8$; for $(5,2)$, $n_b=2$, $\mu_b=3.5$ and $M_b=4.5$; $\delta=2.5$, and $M=8+4.5+6.25\times6/5=20$: the sum of squared deviations of $(1,3,-1,5,2)$, whose variance $20/5=4$ the lesson's example found. The final sum combines nonnegative terms, avoiding the subtraction of two large second moments.

(c) Counting only input and output elements, three reads and a write move $4C$ elements per row. Merging the blocks' $(n,\mu,M)$ as in (b) gives the statistics in one read, like the online softmax: two reads and a write, $3C$, without the cancellation. The one-pass formula would also move $3C$, but it can lose precision when the mean is large next to the spread. Use the merge for long rows, and a single block, $2C$, whenever the row fits, as the 124M model's 768 do.
```check
holds(2**19 <= 10**6 + 1)
holds(10**6 + 1 < 2**20)
same(Rational(2**19, 2**23), Rational(1, 16))
rounds(Rational(1, 32), "0.03")
na_, nb_ = symbols('na_ nb_', positive=True)
ma_, mb_, Ma_, Mb_ = symbols('ma_ mb_ Ma_ Mb_')
mu_all_ = (na_*ma_ + nb_*mb_)/(na_ + nb_)
same(simplify(Ma_ + na_*(ma_ - mu_all_)**2 + Mb_ + nb_*(mb_ - mu_all_)**2
              - (Ma_ + Mb_ + (mb_ - ma_)**2*na_*nb_/(na_ + nb_))), 0)
a_, b_ = [1, 3, -1], [5, 2]
mua_, mub_ = Rational(sum(a_), 3), Rational(sum(b_), 2)
same(mua_, 1)
same(mub_, Rational(7, 2))
Ma0_ = sum((v_ - mua_)**2 for v_ in a_)
Mb0_ = sum((v_ - mub_)**2 for v_ in b_)
same(Ma0_, 8)
same(Mb0_, Rational(9, 2))
same(Ma0_ + Mb0_ + (mub_ - mua_)**2*3*2/5, 20)
same((mub_ - mua_)**2, Rational(25, 4))
same(Rational(20, 5), 4)
same(3 + 1, 4)   # three reads and a write
same(2 + 1, 3)   # two reads and a write
```
:::
::::

## Check yourself {#quiz}

```quiz
? A kernel loads a ragged row with a mask and passes it to `tl.max`. What should `other=` be?
- [ ] 0
- [x] −inf
- [ ] Nothing: masked lanes are left out of the reduction
> Masked lanes take part in the reduction with whatever value they hold, and without `other=` that value is undefined. −inf never wins a maximum; 0 would win whenever the row's entries are all negative.

? In the online softmax, why is the running sum multiplied by $e^{m-m'}$ when a block raises the maximum from $m$ to $m'$?
- [ ] To keep the sum from overflowing, at the price of a small error
- [x] The old terms were computed as $e^{x-m}$, and the sum must count them as $e^{x-m'}$ like the new ones
- [ ] To give earlier blocks less weight than later ones
> In exact arithmetic, after every block, $d=\sum e^{x_j-m}$ over the elements seen so far.

? The compiled softmax multiplies each element by `0f3FB8AA3B` before `ex2.approx.f32`. Why?
- [ ] To convert float16 to float32
- [x] The GPU computes $2^x$, and $e^x=2^{x\log_2e}$; the constant is $\log_2e$ in float32
- [ ] To scale the logits for numerical stability
> In this NVIDIA compile, float32 `tl.exp` uses this conversion and a base-2 exponential on the special-function units.
```
