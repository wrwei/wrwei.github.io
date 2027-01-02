---
title: Backward passes and autograd
part: 2
minutes: 90
needs: Modules 1 and 2; [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html), helps
lead: Put Triton kernels behind PyTorch's autograd. Decide what the forward pass keeps, derive and write the backward passes of RMSNorm and SwiGLU, sum a weight's gradient over rows with atomics or in two stages, and test the gradients with gradcheck.
goals:
  - Wrap a forward and a backward kernel in `torch.autograd.Function`, saving tensors with `ctx.save_for_backward`, returning one gradient per input (None for the rest), skipping a frozen gain's gradient by `ctx.needs_input_grad` and making incoming gradients contiguous; then test it with `gradcheck` in float64, and know what that runs and why the defaults are unreliable in float32
  - Derive RMSNorm's backward pass, $dx=r\,(g-\hat x\,\overline{g\odot\hat x})$ with $g=dy\odot w$ and $dw=\sum dy\odot\hat x$ over rows, and SwiGLU's, and keep only what they need: in float32, 4 extra bytes per row for RMSNorm where RMSNorm written as eager operators keeps 3,076 at width 768, so 6.55 MB instead of 5.04 GB for the 25 norms of one micro-batch of the 124M model
  - Sum a weight's gradient over rows with `tl.atomic_add` or with partial sums and a second pass, explain why atomics can change a GPU's result in its last bits from run to run while the interpreter always adds in program order, and bound the difference: for 132 partial sums in float32, at most $2\gamma_{131}=1.56\times10^{-5}$ of the sum of their magnitudes
---

Part 1's kernels compute forward passes. Training also needs their gradients, and PyTorch's autograd differentiates only the operations it has recorded. A Triton kernel is not one of them: autograd sees a tensor that a launch wrote into, with no record of how, and the result of Module 2's RMSNorm kernel comes back with `requires_grad` false even when its input requires gradients. Here we support first-order gradients with a pair, a forward kernel and a backward kernel, joined by a `torch.autograd.Function` that tells autograd what the forward pass keeps and how to turn the gradient of the output into gradients of the inputs. This lesson writes the pairs for RMSNorm, whose forward kernel Module 2 wrote, and for SwiGLU's activation from Module 1. It derives both backward passes by hand and decides what the forward pass should keep, which is where much of a fused kernel's memory saving lies. Then it meets the first computation in this series in which programs must combine their results: the gain's gradient, a sum over every row of the batch. Atomic additions and a two-stage reduction give the same answer to within rounding, but only the second fixes the addition order for a given GPU binary and launch configuration, and the interpreter cannot show the difference, because it runs one program at a time. The gradients are tested two ways: `torch.autograd.gradcheck` compares the backward kernels with finite differences in float64, and float32 and float16 runs are compared with PyTorch's own autograd.

## A kernel behind autograd {#function}

Here we define two static methods of `torch.autograd.Function`. `forward(ctx, *inputs)` computes the output, here by launching kernels, and leaves on `ctx` what the backward pass will need. `backward(ctx, *grad_outputs)` receives the gradient of the loss with respect to each output and returns the gradient with respect to each input. That is a **vector–Jacobian product**: the incoming gradient, a row vector, times the Jacobian of the outputs with respect to the inputs, computed without ever forming the Jacobian, as reverse-mode automatic differentiation does for every operation ([AI Module 2](../ai/module_02_EN.html#s4)). The Function is called through `.apply`, and autograd records it when gradient tracking is enabled and an input needs gradients. The project's RMSNorm:

```python norun
class RMSNormFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, weight, eps=1e-5, dw_mode="two-stage"):
        y, rstd = rmsnorm_forward(x, weight, eps)
        ctx.save_for_backward(x, weight, rstd)   # 1/rms per row: 4 bytes a row spare recomputing the sum of squares
        ctx.dw_mode = dw_mode                    # not a tensor: kept on ctx
        return y

    @staticmethod
    def backward(ctx, dy):
        x, weight, rstd = ctx.saved_tensors
        dw_mode = ctx.dw_mode if ctx.needs_input_grad[1] else None   # a frozen gain skips dweight
        dx, dw = rmsnorm_backward(dy, x, weight, rstd, dw_mode)
        return dx, dw, None, None                # one gradient per input of forward; None for eps and dw_mode


def rmsnorm(x, weight, eps=1e-5, dw_mode="two-stage"):
    return RMSNormFunction.apply(x, weight, eps, dw_mode)
```

Four details matter for the [PyTorch Function interface](https://github.com/pytorch/pytorch/blob/main/torch/autograd/function.py). The lab explores them in PyTorch 2.16.

- **One slot per input.** Return `None` for each non-tensor input. A frozen tensor can also take `None`. Here `eps` and `dw_mode` are a float and a string, so the last two slots are `None`. Return just two values and autograd raises a gradient-count error. Return a tensor for `eps` and it rejects a gradient at a non-tensor position.
- **Tensors through `save_for_backward`, other values on `ctx`.** Call it at most once with tensors or `None` and retrieve them from `ctx.saved_tensors`. In the lab a PyTorch in-place change between passes triggers a version error. Storing `ctx.x` directly bypasses the check and silently corrupts $dx$ by 81% of the largest absolute reference entry. Keep saved data immutable. The [version check](https://github.com/pytorch/pytorch/blob/main/torch/csrc/autograd/saved_variable.cpp) is skipped with saved-tensor hooks like our byte counter, and raw pointer writes need not advance a tensor's version.
- **`ctx.needs_input_grad`** is a tuple of booleans, one per input. When the gain is frozen, as in fine-tuning that trains only some weights, its gradient is wasted work: a sum over every row of the batch. The backward kernel has a `COMPUTE_DW` switch, and the Function passes `dw_mode=None` when `needs_input_grad[1]` is false, as the RMSNorm of Liger Kernel (Hsu and others, 2024) does in its source at commit b8acbbe. Compiled for an H100, the kernel without the sum needs 40 registers per thread instead of 56 and 16 bytes of shared memory per program instead of 4,096 in the 1,024-wide build below.
- **Contiguity.** The incoming gradient may have different strides from the output. For instance, `y.sum().backward()` sends back a single 1 broadcast to the shape of `y`, a tensor with strides (0, 0). The backward kernel reads `dy` as rows `stride` elements apart, so given that tensor it would read far past a storage of one element, and the interpreter has no bounds checks to catch it (Module 1). `rmsnorm_backward` calls `.contiguous()` on `dy`, and on the gain, which the kernel also reads at unit stride; it copies only when it must; Liger wraps both methods in an `ensure_contiguous` decorator that does the same for every tensor argument.

Saving an input can extend its lifetime without copying it. Saving an intermediate may keep a new allocation alive until backward. RMSNorm needs $\hat x=x\,r$ and $r=1/\mathrm{rms}$ as well as the gain. We could save $\hat x$ and $r$, or save $x$ and recompute $r$ with a reduction. We keep $x$ and the $r$ already written by Module 2's forward kernel. The fused PyTorch path (`aten._fused_rms_norm`) also returns the inverse RMS. Which path runs depends on the backend and inputs. In the CPU configuration measured here, the eager decomposition saves $\hat x$ as well as the input and row statistic. For SwiGLU we keep only $a$ and $b$ and recompute $\sigma(a)$. [Hsu et al.](https://arxiv.org/pdf/2410.10989#page=9) report similar speed to their baseline with roughly 1/1.6 of the peak memory at sequence length 16,384 in their benchmark.

::: example What RMSNorm keeps
For 64 rows of 768 in float32, the Function keeps 256 bytes beyond its inputs, one $r$ per row. `F.rms_norm` on this CPU build, six eager operators, keeps 196,864: $\hat x$, $64\times768\times4=196{,}608$ bytes, and the same 256 bytes of $r$. Per row that is $4C+4=3{,}076$ bytes against 4, 769 times as much. The 124M model of Pretraining in Practice has 25 RMSNorms, two in each of its 12 blocks and one before the output layer, and they run in float32 even under autocast ([Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#memory)). For one micro-batch of 65,536 tokens, the eager implementation of the model’s `nn.RMSNorm` observed on this CPU build would keep $25\times65{,}536\times3{,}076$ bytes, 5.04 GB, where the Function keeps $25\times65{,}536\times4$, 6.55 MB. SwiGLU's activation keeps $a$ and $b$ either way, but `F.silu(a) * b` also keeps $\mathrm{silu}(a)$: at $d_{\rm ff}=2{,}048$ in bf16 that is 4,096 bytes per token in each of 12 layers, 3.22 GB per micro-batch that the fused kernel recomputes instead. These are extra saved intermediates without checkpointing, not total or peak memory.
```check
same(64*768*4, 196608)
same(196608 + 64*4, 196864)
same(4*768 + 4, 3076)
same(Rational(196864, 256), 769)
same(Rational(3076, 4), 769)
same(12*2 + 1, 25)
same(64*1024, 65536)
rounds(Float(25*65536*3076)/10**9, "5.04")
rounds(Float(25*65536*4)/10**6, "6.55")
same(2048*2, 4096)
rounds(Float(12*65536*4096)/10**9, "3.22")
```
:::

## Deriving the backward passes {#derive}

Take one row of $C$ numbers, with $r=(\overline{x^2}+\epsilon)^{-1/2}$, $\hat x=x\,r$ and $y=\hat x\odot w$, as in Module 2, and let $dy$ be the gradient of the loss with respect to $y$. The output depends on $x$ only through $\hat x$, so the gradient with respect to $\hat x$ is $g=dy\odot w$. Each $\hat x_k=x_k\,r$ depends on $x_j$ directly, when $k=j$, and through $r$, for which $\partial r/\partial x_j=-r^3x_j/C$:
$$
\frac{\partial\hat x_k}{\partial x_j}=r\,\delta_{jk}-\frac{r^3x_jx_k}{C}.
$$
Multiplying by $g_k$ and summing over $k$ gives the backward pass; the gain's gradient is the same product as in any elementwise scaling, summed over every row that used the gain:
$$
\begin{aligned}
dx&=r\,\big(g-\hat x\;\overline{g\odot\hat x}\,\big),\\
dw&=\textstyle\sum_{\text{rows}}dy\odot\hat x,
\end{aligned}
$$
with the bar a mean over the row's $C$ entries. This is equation (2) of the Liger paper, and Triton's tutorial 05 has the same formula for LayerNorm with one more term for the mean (Exercise 5.2). Two shapes of computation sit in it. $dx$ needs one reduction per row, $\sum_j g_j\hat x_j$, and then elementwise work: Module 2's pattern, a row per program. $dw$ is a sum over all rows, which lie in different programs; the next section is about that sum. The subtracted term has a meaning. With zero epsilon, a nonzero row and $c>0$, RMSNorm gives the same output for $x$ and $cx$, so moving $x$ along itself changes nothing, and with $\epsilon=0$ the gradient has no component along $x$: $x\cdot dx=0$ (Exercise 5.1). The kernel computes both in one pass, a run of consecutive rows per program:

```python norun
@triton.jit
def rmsnorm_bwd_kernel(dy_ptr, x_ptr, w_ptr, rstd_ptr, dx_ptr, dw_ptr, stride, n_rows, n_cols, rows_per_program,
                       BLOCK: tl.constexpr, ACC: tl.constexpr, ATOMIC: tl.constexpr, COMPUTE_DW: tl.constexpr):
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
```

With finite row statistics and weights the masked loads suffice: they load $x=0$ and $dy=0$, so $\hat x$, $g$ and their product are 0 there and add nothing to the row's sum. Each program loads $w$ once for all its rows and keeps its share of $dw$ in registers, in `ACC`: float32 for training, float64 when `gradcheck` tests the same code. $dx$ is rounded to the input's type once, at the store. The program number is widened to int64, as in Module 2's row kernels and Liger's, so that `row * stride` avoids 32-bit overflow.

SwiGLU's activation, $\mathrm{out}=\mathrm{silu}(a)\odot b$ with $\mathrm{silu}(a)=a\,\sigma(a)$, is elementwise, so its backward pass is too. With $\sigma'=\sigma(1-\sigma)$, the product rule gives $\mathrm{silu}'(a)=\sigma(a)+a\,\sigma(a)(1-\sigma(a))$, and with $d_{\rm out}$ the incoming gradient:
$$
\begin{aligned}
db&=d_{\rm out}\odot\mathrm{silu}(a),\\
da&=d_{\rm out}\odot b\odot\sigma(a)\big(1+a(1-\sigma(a))\big).
\end{aligned}
$$
Liger's equation (9) writes the SiLU derivative as $\sigma+\mathrm{silu}\,(1-\sigma)$, the same thing, and Foundation Models, Module 17's NumPy model uses this derivative for its [gated MLP](../llm/module_17_EN.html#mlp-attention). `swiglu_bwd_kernel` reads $a$, $b$ and $d_{\rm out}$, recomputes $\sigma(a)$ and writes both gradients in one pass.

::: example One row by hand
Take $x=(1,3,-1,5)$, the vector of [Foundation Models, Module 17](../llm/module_17_EN.html#norm), with $w=(2,1,1,1)$, $dy=(1,-2,0,1)$ and $\epsilon=0$. The mean square is 9, so $r=1/3$ and $\hat x=(1/3,1,-1/3,5/3)$. Then $g=(2,-2,0,1)$, $g\odot\hat x=(2/3,-2,0,5/3)$ with mean $1/12$, and
$$
\begin{aligned}
dx&=\tfrac13\big(g-\hat x/12\big)\\
&=\big(\tfrac{71}{108},-\tfrac{25}{36},\tfrac1{108},\tfrac{31}{108}\big),
\end{aligned}
$$
that is $(0.6574,-0.6944,0.0093,0.2870)$, while this row's share of $dw$ is $dy\odot\hat x=(0.3333,-2,0,1.6667)$. The compute block's kernels return exactly these to four places. Check: $x\cdot dx=(71-225-1+155)/108=0$. Drop the mean term, the common slip, and $dx=r\,g=(0.6667,-0.6667,0,0.3333)$, wrong by 1.4% in its first entry but with $x\cdot dx=1/3$. For SwiGLU at $a=2$, $\sigma(2)=0.8808$, $\mathrm{silu}(2)=1.7616$ and $\mathrm{silu}'(2)=0.8808\times(1+2\times0.1192)=1.0908$, so with $b=3$ and $d_{\rm out}=1$, $da=3.2724$ and $db=1.7616$; at $a=0$, $\mathrm{silu}'(0)=1/2$, so $da=1.5$ and $db=0$.
```check
x_, w_, dy_ = [1, 3, -1, 5], [2, 1, 1, 1], [1, -2, 0, 1]
same(Rational(sum(v_**2 for v_ in x_), 4), 9)
r_ = Rational(1, 3)
xh_ = [v_*r_ for v_ in x_]
same(xh_, [Rational(1, 3), 1, Rational(-1, 3), Rational(5, 3)])
g_ = [a_*b_ for a_, b_ in zip(dy_, w_)]
same(g_, [2, -2, 0, 1])
same([a_*b_ for a_, b_ in zip(g_, xh_)], [Rational(2, 3), -2, 0, Rational(5, 3)])
m_ = Rational(sum(a_*b_ for a_, b_ in zip(g_, xh_)), 4)
same(m_, Rational(1, 12))
dx_ = [r_*(a_ - b_*m_) for a_, b_ in zip(g_, xh_)]
same(dx_, [Rational(71, 108), Rational(-25, 36), Rational(1, 108), Rational(31, 108)])
for v_, t_ in zip(dx_, ("0.6574", "-0.6944", "0.0093", "0.2870")):
    rounds(v_, t_)
for v_, t_ in zip([a_*b_ for a_, b_ in zip(dy_, xh_)], ("0.3333", "-2", "0", "1.6667")):
    rounds(v_, t_)
same(sum(a_*b_ for a_, b_ in zip(x_, dx_)), 0)
same(71 - 225 - 1 + 155, 0)
same([r_*v_ for v_ in g_], [Rational(2, 3), Rational(-2, 3), 0, Rational(1, 3)])
rounds((Rational(2, 3) - Rational(71, 108))/Rational(71, 108)*100, "1.4")
same(sum(a_*r_*b_ for a_, b_ in zip(x_, g_)), Rational(1, 3))
s2_ = 1/(1 + exp(-2))
rounds(s2_, "0.8808")
rounds(2*s2_, "1.7616")
rounds(1 - s2_, "0.1192")
rounds(s2_*(1 + 2*(1 - s2_)), "1.0908")
rounds(3*s2_*(1 + 2*(1 - s2_)), "3.2724")
same(diff(t*(1/(1 + exp(-t))), t).subs(t, 0), Rational(1, 2))
same(simplify(diff(t/(1 + exp(-t)), t) - (1/(1 + exp(-t)))*(1 + t*(1 - 1/(1 + exp(-t))))), 0)
```
:::

How do you know a backward kernel is right? `torch.autograd.gradcheck` compares it with finite differences. In PyTorch 2.16's [`gradcheck.py`](https://github.com/pytorch/pytorch/blob/main/torch/autograd/gradcheck.py) it builds the Jacobian in two ways. The **numerical** Jacobian is built column by column: each input element in turn is nudged by $\pm h$, with $h=10^{-6}$ by default, and the **central difference**
$$
\frac{f(x+h)-f(x-h)}{2h}
$$
of every output gives one column, at two forward passes per input element. The **analytical** Jacobian is built row by row from the backward pass, one call per output element with a one-hot output gradient. It is built twice, and the two must agree exactly unless `nondet_tol` is given, or gradcheck reports that the "backward is not reentrant". Then the two Jacobians are compared with `torch.allclose`: every entry must satisfy $|a-n|\le10^{-5}+10^{-3}|n|$, for analytical $a$ and numerical $n$. Two more backward calls follow, one with a zero output gradient, which must give zero gradients, and one with undefined output gradients. For RMSNorm on a $3\times20$ input with its gain, 80 input elements and 60 outputs, that is $1+160+1=162$ forward passes, the last one made for the call with undefined gradients, and $120+2=122$ backward passes, which the compute block counts. The check catches a plausible wrong derivative at once: a SwiGLU backward that takes $\mathrm{silu}'(a)$ to be $\sigma(a)$, forgetting the product rule, stops with "Jacobian mismatch for output 0 with respect to input 0". With `fast_mode=True`, gradcheck compares for real tensors, one random projection per input–output pair $v^\top Ju$ of the Jacobian instead of all of it, which Module 8 needs for attention: a full check of even a small grouped-query attention, with 1,536 input elements, uses 3,072 forward passes for the differences alone.

The default tolerances are intended for float64. Setting `ACC` to float64 checks the same source but a different precision. We also compare float32 and float16 gradients to PyTorch autograd in float32 on the same rounded inputs. We divide the maximum absolute error by the largest absolute reference gradient. Our thresholds are $10^{-5}$ and $2^{-10}$ respectively. The latter is float16's spacing near 1, not a per-element guarantee. Arithmetic already rounds in float32 before the final conversion.

::: example Why use float64 for gradcheck?
An input near 3 lies between 2 and 4, where float32 numbers are $2^{-22}=2.38\times10^{-7}$ apart. Each of $x\pm10^{-6}$ is rounded by up to half of that, so the step that is really taken, nominally $2\times10^{-6}$, has a conservative error bound of $2.38\times10^{-7}$, 11.9% of it, before the two outputs are rounded too. gradcheck allows 0.1% plus $10^{-5}$. In float64 the numbers there are $2^{-51}=4.44\times10^{-16}$ apart, and the step is off by at most $2.2\times10^{-10}$ of itself. What the central difference itself neglects, $h^2|f'''|/6=1.7\times10^{-13}|f'''|$, uses a third derivative evaluated somewhere in the interval and is small when that derivative is moderate. The lab measures the total error on separate SwiGLU samples: central differences in float32 miss by up to a tenth of the largest derivative, and 18 of 20 entries fail gradcheck's test; in float64 they miss by $2\times10^{-10}$, and none fails.
```check
same(floor(log(3, 2)), 1)
same(Float(2)**(floor(log(3, 2)) - 23), Float(2)**-22)
rounds(Float(2)**-22, "2.38e-7")
rounds(Float(2)**-22/(2*Rational(1, 10**6))*100, "11.9")
same(Float(2)**(floor(log(3, 2)) - 52), Float(2)**-51)
rounds(Float(2)**-51, "4.44e-16")
rounds(Float(2)**-51/(2*Rational(1, 10**6)), "2.2e-10")
rounds(Rational(1, 10**12)/6, "1.7e-13")
holds(Rational(119, 1000) > Rational(1, 1000))
same(1 + 2*80 + 1, 162)
same(2*60 + 2, 122)
same(3*20 + 20, 80)
same(3*20, 60)
same(2*1536, 3072)
```
:::

## Summing over rows: atomics or two stages {#reduce}

The gain's gradient is a sum over every row of the batch, 65,536 rows for one micro-batch of the 124M model, and the rows are spread over many programs, none of which can see another's registers. There are two ways to combine their shares. **Atomics**: [`tl.atomic_add(pointer, val, mask)`](https://triton-lang.org/main/python-api/generated/triton.language.atomic_add.html) reads each addressed element, adds, and writes the sum back as one indivisible step, so that no other program's update can fall in between; it returns the old values. Its default memory semantics are `"acq_rel"` and its default scope the whole GPU (its docstring in `triton/language/core.py` at v3.9.0). With `ATOMIC=True`, each program adds its partial row into one zeroed float32 row. **Two stages**: each program writes its partial row to row `pid` of a buffer of `programs` × $C$ float32 numbers, and a second kernel, `sum_rows_kernel`, adds the rows column by column, like tutorial 05's `_layer_norm_bwd_dwdb`. For rows as wide as the 124M model's, Liger sizes its backward grid by the streaming multiprocessor count, gives each program up to $\lceil R/\text{SMs}\rceil$ consecutive rows, and finishes with PyTorch's `_dW.sum(dim=0)`. Its paper benchmarked three ways of summing: plain aggregation in PyTorch, a two-stage aggregation taken from FlashAttention's Triton LayerNorm, and the atomic-based one of tutorial 05. The last two "perform much better" than the first, and Liger adopted the two-stage one (Hsu and others, 2024, footnote 8). [Tutorial 05 itself](https://triton-lang.org/main/getting-started/tutorials/05-layer-norm.html) guards each of its 64 to 256 partial buffers with a lock, a spin on `tl.atomic_cas`, so that one program at a time adds its row into it, and then sums the buffers in a second kernel.

**Contention** arises when many programs update the same address. The updates must take effect in some order. Each program can sum several rows locally to reduce their number. The two-stage version uses a separate buffer instead. For $d=768$ in bf16 with a block of 1,024, 4 warps and the alignment assumptions below, the `sm_90` PTX contains two `atom.global.gpu.acq_rel.add.v4.f32` instructions in the thread code. Each handles four float32 elements, [atomic separately](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#parallel-synchronization-and-communication-instructions-atom), not as one 128-bit transaction. The `sm_80` build uses eight scalar `.add.f32` instructions instead. These are static counts. The mask suppresses updates past the row end. The two atomic builds each reserve 4,096 bytes of shared memory per program but use 56 and 48 registers per thread respectively. On `sm_90` the two-stage first kernel also uses 56 registers and 4,096 bytes. With an unused result and relaxed or release semantics, the [NVIDIA backend](https://github.com/triton-lang/triton/blob/main/third_party/nvidia/lib/TritonNVIDIAGPUToLLVM/LoadStoreOpToLLVM.cpp) can emit `red` instead of `atom`.

::: example Contention in one micro-batch
One micro-batch of the 124M model has $R=65{,}536$ rows of $C=768$. One program per row with atomics makes $65{,}536\times768=50{,}331{,}648$ atomic additions, 65,536 on each address of $dw$. Sizing the grid for the 132 SMs of an H100 SXM gives up to $\lceil65{,}536/132\rceil=497$ rows per program, which needs $\lceil65{,}536/497\rceil=132$ programs: 132 additions per address instead of 65,536, 101,376 in all, 496.5 times fewer. The two-stage version writes $132\times768\times4=405{,}504$ bytes of partial sums and reads them back, 811,008 bytes, 0.13% of the backward pass's 605 MB in float32 (compute block); the 101,376 atomic additions, counted the same way, read and write the same 811,008 bytes. On an A100's 108 multiprocessors the limit is 607 rows. The final programs handle 429 rows on this H100 and 587 on the A100. The grid size does not pin a program to each SM. Logical bytes do not measure HBM traffic.
```check
R_, C_ = 65536, 768
same(R_*C_, 50331648)
same(ceiling(Rational(R_, 132)), 497)
same(ceiling(Rational(R_, 497)), 132)
holds(497*131 < R_)
holds(497*132 >= R_)
same(132*C_, 101376)
rounds(Rational(R_*C_, 132*C_), "496.5")
same(132*C_*4, 405504)
same(2*132*C_*4, 811008)
bwd_ = 3*R_*C_*4 + C_*4 + 4*R_ + 2*132*C_*4 + C_*4
same(bwd_, 605059072)
rounds(Float(bwd_)/10**6, "605")
rounds(Rational(811008, bwd_)*100, "0.13")
same(101376*4*2, 811008)
same(ceiling(Rational(R_, 108)), 607)
```
:::

Atomics bring a second cost: the result can change from run to run. Each addition is indivisible, so none is lost, but the order in which the programs' additions reach an address depends on when each program runs and finishes, which the hardware decides afresh on every launch. Floating-point addition is not associative ([Systems for AI, Module 2](../ai-systems/module_02_EN.html#ai)), so the sum can change in its last bits. The interpreter hides this completely. It runs the programs one at a time, in grid order (`interpreter.py` loops over the grid's three axes), so its atomics always add in program order: the compute block's two atomic runs agree bit for bit, and equal the partial rows added one by one in program order. The two-stage version adds in an order its code fixes, so we expect repeatability with fixed inputs, binary, device and launch configuration, though not necessarily the interpreter's bits: the GPU's `tl.sum` follows the compiler's reduction tree, not NumPy's, and the compiled code fuses multiply-adds. The documentation of PyTorch's `use_deterministic_algorithms` lists `scatter_add_` and the backward pass of `nn.Embedding` on CUDA among its "normally-nondeterministic" operations, and `gradcheck`'s `nondet_tol` exists for backward passes of this kind; [Pretraining in Practice, Module 1](../pretrain/module_01_EN.html#determinism) says what reproducibility is worth. PyTorch’s flag does not make a custom Triton atomic reduction deterministic.

To isolate the effect of order, the compute block takes the 132 partial rows that the kernel itself produced for 264 rows and adds them in float32 one at a time, as atomics arriving in that order would: in program order, in reverse, and in 1,000 random orders. How far apart can the results be? Assume fixed partials, $(n-1)u<1$, no overflow and no subnormal inputs or results (global float32 atomics can flush them to zero). Each addition rounds its result to the nearest float32, an error of at most $u=2^{-24}$ of the result ([Maths for AI and LLMs, Module 7](../ai-maths/module_07_EN.html#precision)), and a term passes through at most $n-1$ additions in any order, so
$$
\begin{aligned}
|\hat s-s|&\le\gamma_{n-1}\sum_i|p_i|,\\
\gamma_m&=\frac{mu}{1-mu},
\end{aligned}
$$
since $(1+u)^m-1\le e^{mu}-1\le mu/(1-mu)$. Any two orders differ by at most twice that. The bound is relative to the sum of the magnitudes, not to the sum, because where the terms nearly cancel the sum is small and rounding can dominate its low bits.

::: example Order matters in float32
Float32 has 24 significant bits, so from $2^{24}=16{,}777{,}216$ up to $2^{25}$ consecutive numbers are 2 apart. $(2^{24}+1)+1$ rounds $16{,}777{,}217$ to the neighbour with even significand $16{,}777{,}216$ at the first addition and again at the second, while $2^{24}+(1+1)=16{,}777{,}218$ is exact: the same three numbers, two sums. For the compute block's 132 partial sums, $\gamma_{131}=131u/(1-131u)=7.81\times10^{-6}$, so two orders can differ by at most $1.56\times10^{-5}$ of a column's $\sum_i|p_i|$; the block observes at most $6.2\times10^{-7}$, 25 times less, since roundings partly cancel.
```check
import struct
def f32_(v_):
    return struct.unpack('f', struct.pack('f', float(v_)))[0]
same(2**24, 16777216)
same(f32_(2**24 + 1), 2**24)
same(f32_(f32_(2**24 + 1) + 1), 2**24)
same(f32_(2**24 + f32_(1 + 1)), 16777218)
same(f32_(2**24 + 2), 2**24 + 2)
u_ = Rational(1, 2**24)
g131_ = 131*u_/(1 - 131*u_)
rounds(g131_, "7.81e-6")
rounds(2*g131_, "1.56e-5")
holds(exp(131*u_) - 1 <= g131_)
holds((1 + u_)**131 - 1 <= exp(131*u_) - 1)
rounds(Rational(156, 10**7)/Rational(62, 10**8), "25")
```
:::

::: compute Two backward passes, tested, summed and compiled
The first block is the part of the project's `kernels.py` this lesson needs: `acc_type`, the roofline and `saved_bytes`; SwiGLU's forward kernel from Module 1 and RMSNorm's from Module 2; and the library's section for this lesson, with the backward kernels, launchers, Functions and byte counts; `rmsnorm_bwd_kernel` has the `COMPUTE_DW` switch, `rmsnorm_backward` accepts `dw_mode=None`, and `RMSNormFunction.backward` consults `ctx.needs_input_grad`. From Module 1 come `worst`, the error measure, and `Traffic` with `tensor_bytes`, the counter of the bytes each eager operator reads and writes, which leaves views out and counts a broadcast view, as autograd makes of a mean's gradient, at the size of its storage: both matter in backward passes. New are `counted`, which tallies a Function's forward and backward passes, and `ordered_sum`, which adds float32 rows one at a time in a given order. The second block prints (1) the contract of `autograd.Function`, broken on purpose; (2) the gradients against PyTorch's autograd in float32 and float16, with the example's row; and (3) gradcheck in float64, with its counts, a wrong derivative it rejects, and why float32 fails. The third adds the library's `compile_for` and `compiled_facts` (Module 1) and prints (4) the two reductions of $dw$ and the order of a sum, (5) bytes kept and moved against eager PyTorch, with the H100 roofline for one micro-batch of the 124M model, and (6) the compiled backward kernels. Interpreted tensors are kept small; the run takes about 25 seconds, a third of it compiling, and prints no timings.

Use nonempty finite floating-point inputs on one device, matching dtypes and shapes for SwiGLU, contiguous SwiGLU inputs, and exactly one RMSNorm gain per column. Use positive epsilon unless every row has nonzero norm. Keep the padded flat indices in SwiGLU and partial-buffer indices within signed 32-bit range. The launchers do not validate all these conditions. The offline builds assume 16-byte-aligned pointers, which offset views need not have. The printed spill field is stack size (scratch on AMD), not a count of spill loads or stores.
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors, one program at a time (Module 1); set it to 0 to run the same kernels on a GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import warnings
from collections import Counter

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


# -------------------------------------------------------------------------------- speed by arithmetic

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


def swiglu_ref(a, b):
    """Three eager kernels, each reading its inputs from memory and writing its result back."""
    return a * torch.sigmoid(a) * b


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


def rmsnorm_ref(x, weight, eps=1e-5):
    return F.rms_norm(x.float(), (x.shape[-1],), weight.float(), eps).to(x.dtype)


def norm_bytes(rows, cols, elem, params=1):
    """A norm's forward pass: read x, write y (rows x cols each), read `params` vectors of cols (w; w and b),
    write one or two fp32 numbers per row (1/rms; mean and 1/std)."""
    return 2 * rows * cols * elem + params * cols * elem + params * 4 * rows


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


class RMSNormFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x, weight, eps=1e-5, dw_mode="two-stage"):
        y, rstd = rmsnorm_forward(x, weight, eps)
        ctx.save_for_backward(x, weight, rstd)   # 1/rms per row: 4 bytes a row spare recomputing the sum of squares
        ctx.dw_mode = dw_mode                    # not a tensor: kept on ctx
        return y

    @staticmethod
    def backward(ctx, dy):
        x, weight, rstd = ctx.saved_tensors
        dw_mode = ctx.dw_mode if ctx.needs_input_grad[1] else None   # a frozen gain skips dweight
        dx, dw = rmsnorm_backward(dy, x, weight, rstd, dw_mode)
        return dx, dw, None, None                # one gradient per input of forward; None for eps and dw_mode


def rmsnorm(x, weight, eps=1e-5, dw_mode="two-stage"):
    return RMSNormFunction.apply(x, weight, eps, dw_mode)


def rmsnorm_bwd_bytes(rows, cols, elem, programs):
    """Read dy and x, write dx (rows x cols each), read w, read 1/rms (fp32, a row each); two-stage dweight writes
    and rereads `programs` fp32 rows of partial sums and writes dweight."""
    return 3 * rows * cols * elem + cols * elem + 4 * rows + 2 * programs * cols * 4 + cols * elem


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


class SwiGLUFunction(torch.autograd.Function):
    @staticmethod
    def forward(ctx, a, b):
        ctx.save_for_backward(a, b)   # the inputs only: silu(a) costs less to recompute than to store and reload
        return swiglu_forward(a, b)

    @staticmethod
    def backward(ctx, dout):
        a, b = ctx.saved_tensors
        return swiglu_backward(a, b, dout)


def swiglu(a, b):
    return SwiGLUFunction.apply(a, b)


# ------------------------------------------------------------------ new in this lesson: measurements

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


def counted(function):
    """The autograd.Function `function` with a tally of how often its forward and backward passes run."""
    calls = Counter()

    class Counted(function):
        @staticmethod
        def forward(ctx, *args):
            calls["forward"] += 1
            return function.forward(ctx, *args)

        @staticmethod
        def backward(ctx, *grads):
            calls["backward"] += 1
            return function.backward(ctx, *grads)

    return Counted, calls


def ordered_sum(rows, order):
    """Add the rows of a float32 array one at a time in the given order, rounding to float32 after every
    addition, as atomic adds arriving in that order would."""
    acc = np.zeros(rows.shape[1], dtype=np.float32)
    for i in order:
        acc = acc + rows[i]
    return acc


def worst(out, ref):
    """The largest error of out against a reference, relative to the reference's largest value, in float64."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")


TOL = {torch.float32: 1e-5, torch.float16: 2 ** -10}   # fp16: within one rounding of the fp32 result
```
```python
g = torch.Generator().manual_seed(0)


def randn(*shape, dtype=torch.float32, scale=1.0):
    return (scale * torch.randn(*shape, generator=g)).to(dtype)


def vec(t):
    return "(" + ", ".join(f"{v:.4f}" for v in t.tolist()) + ")"


print("1. The contract of torch.autograd.Function, on RMSNorm (4 rows of 8)")
x, w = randn(4, 8).requires_grad_(), randn(8).requires_grad_()
xr, wr = x.detach().clone().requires_grad_(), w.detach().clone().requires_grad_()
F.rms_norm(xr, (8,), wr, 1e-5).sum().backward()   # the reference gradients of rms_norm(x, w).sum()
y, _ = rmsnorm_forward(x, w)
print(f"   the forward kernel alone: requires_grad {y.requires_grad}, grad_fn {y.grad_fn}; "
      f"through the Function: grad_fn {type(rmsnorm(x, w).grad_fn).__name__}")


class TwoGradients(RMSNormFunction):    # forgets the Nones for eps and dw_mode
    @staticmethod
    def backward(ctx, dy):
        return RMSNormFunction.backward(ctx, dy)[:2]


class GradientForEps(RMSNormFunction):  # returns a tensor for eps, which is a float
    @staticmethod
    def backward(ctx, dy):
        dx, dw, _, _ = RMSNormFunction.backward(ctx, dy)
        return dx, dw, torch.zeros(()), None


for function in (TwoGradients, GradientForEps):
    try:
        function.apply(x, w, 1e-5, "two-stage").sum().backward()
    except RuntimeError as e:
        print(f"   {function.__name__}: {e}")
h = x * 1.0
y = rmsnorm(h, w)
h.mul_(2)                                 # changes a tensor that forward saved
try:
    y.sum().backward()
except RuntimeError as e:
    print(f"   saved input changed in place: {str(e).split(' Hint')[0]}")


class OnCtx(RMSNormFunction):             # keeps its tensors as attributes of ctx, out of autograd's sight
    @staticmethod
    def forward(ctx, x, weight, eps=1e-5, dw_mode="two-stage"):
        y, rstd = rmsnorm_forward(x, weight, eps)
        ctx.x, ctx.weight, ctx.rstd = x, weight, rstd
        return y

    @staticmethod
    def backward(ctx, dy):
        return (*rmsnorm_backward(dy, ctx.x, ctx.weight, ctx.rstd), None, None)


x.grad = w.grad = None
h = x * 1.0
y = OnCtx.apply(h, w)
h.mul_(2)
y.sum().backward()                        # no error
print(f"   the same change with the tensors kept on ctx: no error, and dx off by {worst(x.grad, xr.grad):.0%} "
      f"of its largest entry")
x.grad = w.grad = None
seen = {}


class Peek(torch.autograd.Function):      # the identity, recording the gradient it receives
    @staticmethod
    def forward(ctx, x):
        return x.clone()

    @staticmethod
    def backward(ctx, dy):
        seen["strides"], seen["contiguous"] = dy.stride(), dy.is_contiguous()
        return dy


Peek.apply(x).sum().backward()
print(f"   gradient that y.sum() sends back: strides {seen['strides']}, contiguous {seen['contiguous']}")
x.grad = w.grad = None
rmsnorm(x, w).sum().backward()
print(f"   rmsnorm(x, w).sum(), with that gradient: dx and dw within 1e-6 of PyTorch's: "
      f"{worst(x.grad, xr.grad) < 1e-6 and worst(w.grad, wr.grad) < 1e-6}")
x.grad, w_frozen = None, w.detach()
rmsnorm(x, w_frozen).sum().backward()
print(f"   gain frozen: needs_input_grad[1] False, dweight skipped (grad {w_frozen.grad}); "
      f"dx still right: {worst(x.grad, xr.grad) < 1e-6}")

print("2. Gradients against PyTorch autograd: largest error relative to the largest gradient")
row = torch.tensor([[1.0, 3.0, -1.0, 5.0]])
y, rstd = rmsnorm_forward(row, torch.tensor([2.0, 1.0, 1.0, 1.0]), eps=0.0)
dx, dw = rmsnorm_backward(torch.tensor([[1.0, -2.0, 0.0, 1.0]]), row, torch.tensor([2.0, 1.0, 1.0, 1.0]), rstd)
print(f"   the example's row: r {rstd.item():.4f}, dx {vec(dx[0])}, dw {vec(dw)}; "
      f"|x . dx| below 1e-6: {abs((row * dx).sum().item()) < 1e-6}")
da, db = swiglu_backward(torch.tensor([0.0, 2.0]), torch.tensor([3.0, 3.0]), torch.tensor([1.0, 1.0]))
print(f"   SwiGLU at a = (0, 2), b = 3, dout = 1: da {vec(da)}, db {vec(db)}")
for dtype in (torch.float32, torch.float16):
    largest = Counter()
    for shape in [(37, 100), (130, 96), (3, 5, 33)]:
        x, w, dy = randn(*shape, dtype=dtype), randn(shape[-1], dtype=dtype), randn(*shape, dtype=dtype)
        xr, wr = x.float().clone().requires_grad_(), w.float().clone().requires_grad_()
        F.rms_norm(xr, (shape[-1],), wr, 1e-5).backward(dy.float())   # the reference, in fp32
        for mode in ("atomic", "two-stage"):
            xt, wt = x.clone().requires_grad_(), w.clone().requires_grad_()
            rmsnorm(xt, wt, 1e-5, mode).backward(dy)
            largest[f"RMSNorm, {mode}"] = max(largest[f"RMSNorm, {mode}"], worst(xt.grad, xr.grad),
                                             worst(wt.grad, wr.grad))
    for n in (1000, 4097):
        a, b, dout = randn(n, dtype=dtype, scale=2.0), randn(n, dtype=dtype), randn(n, dtype=dtype)
        ar, br = a.float().clone().requires_grad_(), b.float().clone().requires_grad_()
        (F.silu(ar) * br).backward(dout.float())
        at, bt = a.clone().requires_grad_(), b.clone().requires_grad_()
        swiglu(at, bt).backward(dout)
        largest["SwiGLU"] = max(largest["SwiGLU"], worst(at.grad, ar.grad), worst(bt.grad, br.grad))
    for name, e in largest.items():
        print(f"   {name:20s} {str(dtype)[6:]:8s} largest error {e:.0e}, within {TOL[dtype]:.1e}: {e <= TOL[dtype]}")

print("3. gradcheck in float64: central differences against the backward pass")
x = randn(3, 20, dtype=torch.float64).requires_grad_()
w = randn(20, dtype=torch.float64).requires_grad_()
for mode in ("atomic", "two-stage"):
    Counted, calls = counted(RMSNormFunction)
    ok = torch.autograd.gradcheck(lambda x, w: Counted.apply(x, w, 1e-5, mode), (x, w))
    print(f"   RMSNorm 3 x 20, {mode:9s}: passes {ok}; forward passes {calls['forward']}, "
          f"backward passes {calls['backward']}")
ok = torch.autograd.gradcheck(lambda x: rmsnorm(x, w.detach()), (x,))
print(f"   RMSNorm 3 x 20, gain frozen: passes {ok}")
a, b = randn(2, 37, dtype=torch.float64, scale=2.0).requires_grad_(), randn(2, 37, dtype=torch.float64).requires_grad_()
Counted, calls = counted(SwiGLUFunction)
ok = torch.autograd.gradcheck(Counted.apply, (a, b))
print(f"   SwiGLU 2 x 37: passes {ok}; forward passes {calls['forward']}, backward passes {calls['backward']}")


class WrongSiLU(SwiGLUFunction):         # takes silu'(a) to be sigmoid(a), forgetting the product rule
    @staticmethod
    def backward(ctx, dout):
        a, b = ctx.saved_tensors
        return dout * b * torch.sigmoid(a), dout * F.silu(a)


try:
    torch.autograd.gradcheck(WrongSiLU.apply, (a[0, :8], b[0, :8]))
except RuntimeError as e:                 # gradcheck's GradcheckError
    print(f"   SwiGLU with silu' taken as sigmoid: {str(e).splitlines()[0]}")
for dtype in (torch.float64, torch.float32):
    a, b = randn(20, dtype=dtype, scale=2.0), randn(20, dtype=dtype)
    eps = 1e-6                                     # gradcheck's default step
    numerical = (swiglu_forward(a + eps, b) - swiglu_forward(a - eps, b)).double() / (2 * eps)
    s = torch.sigmoid(a.double())
    exact = b.double() * s * (1 + a.double() * (1 - s))   # d out / d a, the diagonal of the Jacobian
    fails = int(((numerical - exact).abs() > 1e-5 + 1e-3 * numerical.abs()).sum())
    print(f"   {str(dtype)[6:]}: d out / d a by central differences, step 1e-6: largest error "
          f"{worst(numerical, exact):.0e} of the largest derivative; entries outside 1e-5 + 1e-3 |n|: {fails} of 20")
a32, b32 = randn(20, scale=2.0).requires_grad_(), randn(20).requires_grad_()
with warnings.catch_warnings():
    warnings.simplefilter("ignore")      # gradcheck warns that float32 inputs will likely fail
    ok = torch.autograd.gradcheck(swiglu, (a32, b32), raise_exception=False)
print(f"   gradcheck of SwiGLU in float32: passes {ok}")
```
```output
1. The contract of torch.autograd.Function, on RMSNorm (4 rows of 8)
   the forward kernel alone: requires_grad False, grad_fn None; through the Function: grad_fn RMSNormFunctionBackward
   TwoGradients: function TwoGradientsBackward returned an incorrect number of gradients (expected 4, got 2)
   GradientForEps: function GradientForEpsBackward returned a gradient different than None at position 3, but the corresponding forward input was not a Variable
   saved input changed in place: one of the variables needed for gradient computation has been modified by an inplace operation: [torch.FloatTensor [4, 8]], which is output 0 of Mul, is at version 1; expected version 0 instead.
   the same change with the tensors kept on ctx: no error, and dx off by 81% of its largest entry
   gradient that y.sum() sends back: strides (0, 0), contiguous False
   rmsnorm(x, w).sum(), with that gradient: dx and dw within 1e-6 of PyTorch's: True
   gain frozen: needs_input_grad[1] False, dweight skipped (grad None); dx still right: True
2. Gradients against PyTorch autograd: largest error relative to the largest gradient
   the example's row: r 0.3333, dx (0.6574, -0.6944, 0.0093, 0.2870), dw (0.3333, -2.0000, 0.0000, 1.6667); |x . dx| below 1e-6: True
   SwiGLU at a = (0, 2), b = 3, dout = 1: da (1.5000, 3.2724), db (0.0000, 1.7616)
   RMSNorm, atomic      float32  largest error 3e-07, within 1.0e-05: True
   RMSNorm, two-stage   float32  largest error 1e-07, within 1.0e-05: True
   SwiGLU               float32  largest error 1e-07, within 1.0e-05: True
   RMSNorm, atomic      float16  largest error 4e-04, within 9.8e-04: True
   RMSNorm, two-stage   float16  largest error 4e-04, within 9.8e-04: True
   SwiGLU               float16  largest error 3e-04, within 9.8e-04: True
3. gradcheck in float64: central differences against the backward pass
   RMSNorm 3 x 20, atomic   : passes True; forward passes 162, backward passes 122
   RMSNorm 3 x 20, two-stage: passes True; forward passes 162, backward passes 122
   RMSNorm 3 x 20, gain frozen: passes True
   SwiGLU 2 x 37: passes True; forward passes 298, backward passes 150
   SwiGLU with silu' taken as sigmoid: Jacobian mismatch for output 0 with respect to input 0,
   float64: d out / d a by central differences, step 1e-6: largest error 2e-10 of the largest derivative; entries outside 1e-5 + 1e-3 |n|: 0 of 20
   float32: d out / d a by central differences, step 1e-6: largest error 1e-01 of the largest derivative; entries outside 1e-5 + 1e-3 |n|: 18 of 20
   gradcheck of SwiGLU in float32: passes False
```
```python
import base64
import inspect
import json
import re
import subprocess
import sys
import tempfile
import textwrap
from types import SimpleNamespace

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


print("4. Summing dweight over 264 rows with 132 programs, one per H100 SM, as Liger launches (fp32, d 768)")
R, C, P = 264, 768, 132
x, w, dy = randn(R, C), randn(C), randn(R, C)
y, rstd = rmsnorm_forward(x, w)
partials = torch.empty(P, C)              # stage 1 alone: the 132 rows of partial sums, which atomics would add
rmsnorm_bwd_kernel[(P,)](dy, x, w, rstd, torch.empty_like(x), partials, C, R, C, R // P,
                         BLOCK=1024, ACC=tl.float32, ATOMIC=False, COMPUTE_DW=True)
two_stage = torch.empty(C)
sum_rows_kernel[(triton.cdiv(C, 128),)](partials, two_stage, P, C, BLOCK_R=16, BLOCK_C=128)
runs = [rmsnorm_backward(dy, x, w, rstd, "atomic", programs=P)[1] for _ in range(2)]
p = partials.numpy()
in_order = ordered_sum(p, range(P))
print(f"   atomic: two runs identical bit for bit: {torch.equal(runs[0], runs[1])}; "
      f"identical to adding the partials in program order: {np.array_equal(runs[0].numpy(), in_order)}")
print(f"   two-stage (sum_rows_kernel) differs from the atomic result in {int((two_stage.numpy() != in_order).sum())} "
      f"of {C} columns; in reverse program order, {int((ordered_sum(p, range(P - 1, -1, -1)) != in_order).sum())}")
rng = np.random.default_rng(0)
orders = np.stack([ordered_sum(p, rng.permutation(P)) for _ in range(1000)])
distinct = np.array([len(np.unique(orders[:, j])) for j in range(C)])
spread = orders.max(0).astype(np.float64) - orders.min(0).astype(np.float64)
ulps = spread / np.spacing(np.abs(in_order)).astype(np.float64)
scale = np.abs(p).astype(np.float64).sum(0)          # sum of |partials|, column by column
bound = 2 * (P - 1) * 2.0 ** -24 / (1 - (P - 1) * 2.0 ** -24)
j = int(ulps.argmax())
print(f"   1,000 random orders: distinct results per column {distinct.min()} to {distinct.max()} "
      f"(median {np.median(distinct):.0f}); spread over a median {np.median(ulps):.0f} units in the last place, "
      f"and {ulps[j]:,.0f} in column {j}, whose sum is {abs(in_order[j]) / scale[j]:.0e} of its sum of |partials|")
gap = np.abs(two_stage.numpy().astype(np.float64) - in_order)
print(f"   largest spread {(spread / scale).max():.1e} and atomic against two-stage {(gap / scale).max():.1e} "
      f"of the column's sum of |partials|; bound 2 gamma_{P - 1} = {bound:.2e}: {(spread / scale).max() <= bound}")

print("5. Bytes kept for the backward pass and bytes moved, against eager PyTorch (fp32)")
R, C = 64, 768
x, w = randn(R, C).requires_grad_(), randn(C).requires_grad_()
mine, _ = saved_bytes(rmsnorm, x, w)
eager, _ = saved_bytes(lambda x, w: F.rms_norm(x, (C,), w, 1e-5), x, w)
print(f"   RMSNorm {R} x {C}: Function keeps {mine:,} bytes beyond its inputs, F.rms_norm {eager:,} "
      f"({eager // R:,} per row)")
a, b = randn(1000).requires_grad_(), randn(1000).requires_grad_()
for name, fn in (("SwiGLUFunction", swiglu), ("F.silu(a) * b", lambda a, b: F.silu(a) * b),
                 ("a * sigmoid(a) * b", swiglu_ref)):
    print(f"   SwiGLU, 1,000 elements, {name:18s} keeps {saved_bytes(fn, a, b)[0]:5,} bytes beyond its inputs")
R, C = 64, 781
x, w, dy = randn(R, C).requires_grad_(), randn(C).requires_grad_(), randn(R, C)
with Traffic() as fwd:
    y = F.rms_norm(x, (C,), w, 1e-5)
with Traffic() as bwd:
    y.backward(dy)
print(f"   F.rms_norm backward, {len(bwd.ops)} operators: {', '.join(bwd.ops)}")
print(f"   eager bytes = (7RC + 6R + C) x 4 forward: {fwd.bytes == (7 * R * C + 6 * R + C) * 4}; "
      f"(21RC + 12R + 2C) x 4 backward: {bwd.bytes == (21 * R * C + 12 * R + 2 * C) * 4}")
n = 1000
dout = torch.ones(n)
for name, fn, per in (("F.silu(a) * b", lambda a, b: F.silu(a) * b, (5, 9)),
                      ("a * sigmoid(a) * b", swiglu_ref, (8, 18))):
    a, b = randn(n).requires_grad_(), randn(n).requires_grad_()   # fresh leaves: no gradient to accumulate into
    with Traffic() as fwd:
        out = fn(a, b)
    with Traffic() as bwd:
        out.backward(dout)
    exact = (fwd.bytes, bwd.bytes) == (4 * n * per[0], 4 * n * per[1])
    print(f"   SwiGLU {name:18s} {len(fwd.ops)} operators forward, {len(bwd.ops)} backward: "
          f"{fwd.bytes // (4 * n)}n and {bwd.bytes // (4 * n)}n elements: {exact}")
R, C, ff, P = 65536, 768, 2048, 132      # one micro-batch of the 124M model (b 64, T 1,024); an H100 has 132 SMs
rows = [("RMSNorm fp32, eager forward", (7 * R * C + 6 * R + C) * 4),
        ("RMSNorm fp32, eager backward", (21 * R * C + 12 * R + 2 * C) * 4),
        ("RMSNorm fp32, Triton forward", norm_bytes(R, C, 4)),
        ("RMSNorm fp32, Triton backward", rmsnorm_bwd_bytes(R, C, 4, P)),
        ("SwiGLU bf16, eager forward", 5 * R * ff * 2),
        ("SwiGLU bf16, eager backward", 9 * R * ff * 2),
        ("SwiGLU bf16, Triton forward", 3 * R * ff * 2),
        ("SwiGLU bf16, Triton backward", 5 * R * ff * 2)]
print(f"   On an H100's roofline, {R:,} tokens, d {C}, d_ff {ff}:")
for name, nbytes in rows:
    print(f"      {name:30s} {nbytes / 1e9:6.3f} GB {roofline(nbytes)['seconds'] * 1e6:7.1f} us")
print(f"   dweight: one program per row puts {R:,} atomic adds on each of {C} addresses ({R * C:,} in all); "
      f"{P} programs put {P} ({P * C:,}); two-stage partials {P * C * 4:,} bytes")

print("6. Compiled for an H100 (sm_90), bf16 data and fp32 arithmetic")
sig = {"dy_ptr": "*bf16", "x_ptr": "*bf16", "w_ptr": "*bf16", "rstd_ptr": "*fp32", "dx_ptr": "*bf16", "dw_ptr": "*fp32",
       "stride": "i32", "n_rows": "i32", "n_cols": "i32", "rows_per_program": "i32"}
count = ("ld.global.v4", "st.global", "st.shared")
for target, block, warps, mode in (("sm_90", 1024, 4, "atomic"), ("sm_90", 1024, 4, "two-stage"),
                                   ("sm_90", 1024, 4, None), ("sm_80", 1024, 4, "atomic"),
                                   ("sm_90", 4096, 8, "atomic")):
    c = compile_for(rmsnorm_bwd_kernel, target, sig, {"BLOCK": block, "ACC": tl.float32, "ATOMIC": mode == "atomic",
                                                      "COMPUTE_DW": mode is not None},
                    num_warps=warps, aligned=("stride", "n_cols"))
    f = compiled_facts(c, count)
    atoms = Counter(re.findall(r"\b(atom\.global\.[\w.]+)", c.asm["ptx"]))
    print(f"   rmsnorm_bwd_kernel {target} BLOCK {block:4d} x {warps} warps, {mode or 'no dweight':9s}: "
          f"{f['registers']:3d} registers, {f['spill_bytes']} B stack, {f['shared']:5,} B shared; "
          f"{f['count']['ld.global.v4']} ld.global.v4, "
          f"{f['count']['st.global']} st.global, {f['count']['st.shared']} st.shared"
          + "".join(f"; {k} x {v}" for k, v in atoms.items()))
c = compile_for(sum_rows_kernel, "sm_90", {"in_ptr": "*fp32", "out_ptr": "*fp32", "n_rows": "i32", "n_cols": "i32"},
                {"BLOCK_R": 16, "BLOCK_C": 128}, aligned=("n_cols",))
f = compiled_facts(c, count)
print(f"   sum_rows_kernel 16 x 128: {f['registers']} registers, {f['spill_bytes']} B stack, {f['shared']:,} B shared, "
      f"{f['count']['ld.global.v4']} ld.global.v4 per thread")
c = compile_for(swiglu_bwd_kernel, "sm_90", {"a_ptr": "*bf16", "b_ptr": "*bf16", "dout_ptr": "*bf16", "da_ptr": "*bf16",
                                             "db_ptr": "*bf16", "n": "i32"}, {"BLOCK": 1024, "ACC": tl.float32},
                aligned=("n",))
f = compiled_facts(c, ("ld.global.v4", "st.global.v4", "ex2.approx", "fma.rn.f32"))
print(f"   swiglu_bwd_kernel BLOCK 1024: {f['registers']} registers, {f['spill_bytes']} B stack; per thread "
      f"{f['count']['ld.global.v4']} ld.global.v4, {f['count']['st.global.v4']} st.global.v4, "
      f"{f['count']['ex2.approx']} ex2.approx, {f['count']['fma.rn.f32']} fma.rn.f32")
```
```output
4. Summing dweight over 264 rows with 132 programs, one per H100 SM, as Liger launches (fp32, d 768)
   atomic: two runs identical bit for bit: True; identical to adding the partials in program order: True
   two-stage (sum_rows_kernel) differs from the atomic result in 671 of 768 columns; in reverse program order, 684
   1,000 random orders: distinct results per column 10 to 328 (median 23); spread over a median 25 units in the last place, and 35,456 in column 232, whose sum is 6e-05 of its sum of |partials|
   largest spread 6.2e-07 and atomic against two-stage 3.4e-07 of the column's sum of |partials|; bound 2 gamma_131 = 1.56e-05: True
5. Bytes kept for the backward pass and bytes moved, against eager PyTorch (fp32)
   RMSNorm 64 x 768: Function keeps 256 bytes beyond its inputs, F.rms_norm 196,864 (3,076 per row)
   SwiGLU, 1,000 elements, SwiGLUFunction     keeps     0 bytes beyond its inputs
   SwiGLU, 1,000 elements, F.silu(a) * b      keeps 4,000 bytes beyond its inputs
   SwiGLU, 1,000 elements, a * sigmoid(a) * b keeps 8,000 bytes beyond its inputs
   F.rms_norm backward, 14 operators: mul, mul, sum, mul, mul, sum, pow, mul, mul, div, pow, mul, mul, add
   eager bytes = (7RC + 6R + C) x 4 forward: True; (21RC + 12R + 2C) x 4 backward: True
   SwiGLU F.silu(a) * b      2 operators forward, 3 backward: 5n and 9n elements: True
   SwiGLU a * sigmoid(a) * b 3 operators forward, 6 backward: 8n and 18n elements: True
   On an H100's roofline, 65,536 tokens, d 768, d_ff 2048:
      RMSNorm fp32, eager forward     1.411 GB   421.2 us
      RMSNorm fp32, eager backward    4.231 GB  1263.0 us
      RMSNorm fp32, Triton forward    0.403 GB   120.3 us
      RMSNorm fp32, Triton backward   0.605 GB   180.6 us
      SwiGLU bf16, eager forward      1.342 GB   400.6 us
      SwiGLU bf16, eager backward     2.416 GB   721.2 us
      SwiGLU bf16, Triton forward     0.805 GB   240.4 us
      SwiGLU bf16, Triton backward    1.342 GB   400.6 us
   dweight: one program per row puts 65,536 atomic adds on each of 768 addresses (50,331,648 in all); 132 programs put 132 (101,376); two-stage partials 405,504 bytes
6. Compiled for an H100 (sm_90), bf16 data and fp32 arithmetic
   rmsnorm_bwd_kernel sm_90 BLOCK 1024 x 4 warps, atomic   :  56 registers, 0 B stack, 4,096 B shared; 3 ld.global.v4, 1 st.global, 3 st.shared; atom.global.gpu.acq_rel.add.v4.f32 x 2
   rmsnorm_bwd_kernel sm_90 BLOCK 1024 x 4 warps, two-stage:  56 registers, 0 B stack, 4,096 B shared; 3 ld.global.v4, 3 st.global, 3 st.shared
   rmsnorm_bwd_kernel sm_90 BLOCK 1024 x 4 warps, no dweight:  40 registers, 0 B stack,    16 B shared; 3 ld.global.v4, 1 st.global, 1 st.shared
   rmsnorm_bwd_kernel sm_80 BLOCK 1024 x 4 warps, atomic   :  48 registers, 0 B stack, 4,096 B shared; 3 ld.global.v4, 1 st.global, 3 st.shared; atom.global.gpu.acq_rel.add.f32 x 8
   rmsnorm_bwd_kernel sm_90 BLOCK 4096 x 8 warps, atomic   : 104 registers, 0 B stack, 8,192 B shared; 6 ld.global.v4, 2 st.global, 5 st.shared; atom.global.gpu.acq_rel.add.v4.f32 x 4
   sum_rows_kernel 16 x 128: 40 registers, 0 B stack, 2,048 B shared, 4 ld.global.v4 per thread
   swiglu_bwd_kernel BLOCK 1024: 32 registers, 0 B stack; per thread 3 ld.global.v4, 2 st.global.v4, 8 ex2.approx, 8 fma.rn.f32
```
:::

All sampled gradients pass the comparison with PyTorch, with scaled errors of order $10^{-7}$ in float32 and at most 0.0004 in float16, on ragged rows, three rows per program and a three-dimensional input. gradcheck passes in float64 for both reductions, with the gain frozen, and for SwiGLU; it rejects the forgotten product rule, and it fails the correct SwiGLU in float32, as the arithmetic of the step predicts. The two reductions of $dw$ differ in the last bits of 671 of the 768 columns, by at most $3.4\times10^{-7}$ of a column's $\sum_i|p_i|$, inside the bound, and 1,000 orders of the same partial sums give between 10 and 328 different float32 results per column. The interpreter adds in program order. GPU orders can differ even between columns, and the GPU can compute different partials. The 1,000 permutations neither exhaust possible results nor measure GPU variability.

These are logical traffic and ideal bandwidth estimates. We count the gain once across programs and assume no layout copies. RMSNorm's backward pass as eager operators, on this CPU build, runs 14 operators and moves $21RC+12R+2C$ elements, 4.23 GB for one micro-batch of the 124M model, seven times the kernel's 0.605 GB: 1,263 µs against 181 µs at the H100's bandwidth, and with the forward pass 1,684 µs against 301 µs. For SwiGLU's activation the eager `F.silu(a) * b` moves $5n$ elements forward and $9n$ backward, the kernels $3n$ and $5n$: 3.76 GB against 2.15 GB, 1,122 µs against 641 µs; written as three operators, the activation moves $26n$. Compiled, the atomic in the backward kernel is a vector atomic on the H100, the atomic kernel reports 104 registers per thread and zero stack bytes at a width of 4,096 with 8 warps, and SwiGLU's backward kernel computes one exponential per element, 8 `ex2.approx` per thread, in 32 registers.
```check
rounds(Rational(4231, 605), "7.0")
R_, C_, P_ = 65536, 768, 132
fe_, be_ = (7*R_*C_ + 6*R_ + C_)*4, (21*R_*C_ + 12*R_ + 2*C_)*4
ft_, bt_ = 2*R_*C_*4 + C_*4 + 4*R_, 3*R_*C_*4 + C_*4 + 4*R_ + 2*P_*C_*4 + C_*4
bw_ = Rational(335, 100)*10**12
rounds(Float(be_)/10**9, "4.23")
rounds(Float(bt_)/10**9, "0.605")
rounds(Rational(be_, bt_), "7.0")
rounds(be_/bw_*10**6, "1263")
rounds(bt_/bw_*10**6, "181")
rounds((fe_ + be_)/bw_*10**6, "1684")
rounds((ft_ + bt_)/bw_*10**6, "301")
n_ = R_*2048
rounds(Float((5 + 9)*n_*2)/10**9, "3.76")
rounds(Float((3 + 5)*n_*2)/10**9, "2.15")
rounds((5 + 9)*n_*2/bw_*10**6, "1122")
rounds((3 + 5)*n_*2/bw_*10**6, "641")
same(8 + 18, 26)
same(Rational(1024, 4*32), 8)
```

The interpreter tests sampled gradients. A GPU can probe repeatability and time the reductions. In a fresh CUDA-enabled environment with device 0 current, set `TRITON_INTERPRET=0` before imports and run just the first block of definitions and the optional code below. Keep the CPU tests separate. This unrun example repeats the atomic calculation twenty times. Even twenty identical results would not guarantee determinism. Both timings include launcher work such as output allocation, and both use the same two-stage H100 bandwidth estimate as a reference. See Module 9 for benchmarking.

```python norun
torch.manual_seed(0)
x = torch.randn(65536, 768, device="cuda")                      # one micro-batch of the 124M model, float32
w, dy = torch.randn(768, device="cuda"), torch.randn_like(x)
y, rstd = rmsnorm_forward(x, w)
sms = torch.cuda.get_device_properties(0).multi_processor_count  # one program per SM, as Liger launches
runs = {rmsnorm_backward(dy, x, w, rstd, "atomic", programs=sms)[1].cpu().numpy().tobytes() for _ in range(20)}
print(f"20 atomic runs: {len(runs)} different results for dweight")
for mode in ("atomic", "two-stage"):
    ms = triton.testing.do_bench(lambda: rmsnorm_backward(dy, x, w, rstd, mode, programs=sms))
    floor = roofline(rmsnorm_bwd_bytes(65536, 768, 4, sms))["seconds"]
    print(f"{mode:9s} {ms * 1e3:6.1f} us, against {floor * 1e6:.0f} us on the roofline")
```

## Elsewhere on this site {#elsewhere}

[AI Module 2](../ai/module_02_EN.html#s4) explains reverse-mode automatic differentiation, whose vector–Jacobian products a Function supplies, and [Pretraining in Practice, Module 1](../pretrain/module_01_EN.html#tensors) what `loss.backward()` does in a training loop. [Foundation Models, Module 5](../llm/module_05_EN.html#training) checks hand-written gradients by finite differences, and [its Module 17](../llm/module_17_EN.html#norm) explains RMSNorm and [SwiGLU](../llm/module_17_EN.html#mlp-attention) and computes both backward passes in NumPy. [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#memory) counts every tensor a block keeps for the backward pass with saved-tensor hooks, and [Systems for AI, Module 8](../ai-systems/module_08_EN.html#memory) plans a cluster's memory with the activations a block saves. [Systems for AI, Module 2](../ai-systems/module_02_EN.html#ai) shows why the order of a sum changes its result and what atomics do to it, [Pretraining in Practice, Module 1](../pretrain/module_01_EN.html#determinism) what bit-for-bit reproducibility is worth and how threads break it, and [Maths for AI and LLMs, Module 7](../ai-maths/module_07_EN.html#precision) how rounding works. In this series, Module 1 wrote SwiGLU's forward kernel and Module 2 RMSNorm's; Module 3 reads registers and shared memory; Module 6 can cache a cross-entropy gradient computed during forward; Module 8 writes FlashAttention's backward pass, in which grouped-query attention needs no atomics; Module 10 registers Functions like these as custom operators that `torch.compile` can trace; and Module 12 puts them into the 124M model.

## Exercises {#exercises}

:::: exercise The direction RMSNorm ignores {#ex-5-1} ★
(a) Show that RMSNorm's input gradient satisfies $x\cdot dx=\epsilon\,r^2\sum_jg_j\hat x_j$, so that with $\epsilon=0$ it is orthogonal to $x$, and say why it must be. (b) Evaluate $x\cdot dx$ for the example's row, $x=(1,3,-1,5)$, $w=(2,1,1,1)$, $dy=(1,-2,0,1)$, with $\epsilon=10^{-5}$. (c) A colleague's kernel drops the mean term and returns $dx=r\,g$. Which of the lesson's tests catch it, and what is $x\cdot dx$ for the example's row with $\epsilon=0$?
::: solution
(a) Write $m=\overline{g\odot\hat x}=\tfrac1C\sum_jg_j\hat x_j$ and use $r\,x_j=\hat x_j$. Then $x\cdot dx=\sum_jr\,x_jg_j-m\sum_jr\,x_j\hat x_j=Cm-m\sum_j\hat x_j^2$. Since $\sum_j\hat x_j^2=C\,r^2\,\overline{x^2}=C\,r^2(r^{-2}-\epsilon)=C(1-\epsilon r^2)$, this is $Cm\,\epsilon r^2=\epsilon r^2\sum_jg_j\hat x_j$. With $\epsilon=0$, RMSNorm gives the same output for $cx$ as for $x$, for any $c>0$, so the loss does not change as $x$ moves along itself, and the derivative in that direction, $x\cdot dx$, is 0. Positive $\epsilon$ breaks this invariance, especially for rows with small mean square.

(b) The mean square is 9, so $r^2=1/(9+10^{-5})$. $\sum_jg_j\hat x_j=r\sum_jg_jx_j=r\,(2-6+0+5)=r$, so $x\cdot dx=\epsilon r^3=10^{-5}\times(9.00001)^{-3/2}=3.70\times10^{-7}$.

(c) gradcheck fails at once, since the analytical Jacobian lacks the second term, and so does the comparison with PyTorch's autograd. With $\epsilon=0$ the wrong gradient has $x\cdot dx=r\sum_jg_jx_j=1/3$ instead of 0: a one-line test that needs no reference.
```check
x0_, x1_, x2_, g0_, g1_, g2_ = symbols('x0_ x1_ x2_ g0_ g1_ g2_', real=True)
ep_ = symbols('ep_', positive=True)
xs_, gs_ = [x0_, x1_, x2_], [g0_, g1_, g2_]
rr_ = 1/sqrt(sum(v_**2 for v_ in xs_)/3 + ep_)
xhs_ = [v_*rr_ for v_ in xs_]
mm_ = sum(a_*b_ for a_, b_ in zip(gs_, xhs_))/3
dxs_ = [rr_*(a_ - b_*mm_) for a_, b_ in zip(gs_, xhs_)]
same(simplify(sum(a_*b_ for a_, b_ in zip(xs_, dxs_)) - ep_*rr_**2*sum(a_*b_ for a_, b_ in zip(gs_, xhs_))), 0)
Lg_ = sum(a_*b_ for a_, b_ in zip(gs_, xhs_))
same([simplify(diff(Lg_, v_) - d_) for v_, d_ in zip(xs_, dxs_)], [0, 0, 0])
same(2*1 + (-2)*3 + 0*(-1) + 1*5, 1)
r5_ = 1/sqrt(9 + Rational(1, 10**5))
rounds(Rational(1, 10**5)*r5_**3, "3.70e-7")
same(Rational(1, 3)*(2*1 + (-2)*3 + 0*(-1) + 1*5), Rational(1, 3))
```
:::
::::

:::: exercise LayerNorm's backward pass {#ex-5-2} ★★
Module 2's LayerNorm computes $y=\hat x\odot w+b$ with $\hat x=(x-\mu)\,r$ and $r=(\sigma^2+\epsilon)^{-1/2}$, where $\mu$ and $\sigma^2$ are the row's mean and variance. (a) Derive $dx$, $dw$ and $db$, and compare with Triton's tutorial 05. (b) Evaluate $dx$ for the row $x=(1,3,-1,5)$ with $w=(2,1,1,1)$, $dy=(1,-2,0,1)$ and $\epsilon=0$, and explain why its entries sum to zero. (c) What must the forward pass keep, and what changes in the backward kernel, masked lanes included?
::: solution
(a) Now $\hat x_k=(x_k-\mu)\,r$, with $\partial\mu/\partial x_j=1/C$ and $\partial r/\partial x_j=-r^3(x_j-\mu)/C$, so $\partial\hat x_k/\partial x_j=r(\delta_{jk}-1/C)-r\,\hat x_j\hat x_k/C$. With $g=dy\odot w$ as before:
$$
dx=r\,\big(g-\bar g-\hat x\;\overline{g\odot\hat x}\,\big),
$$
$dw=\sum dy\odot\hat x$ and $db=\sum dy$ over rows. Tutorial 05 names the two means $c_1=\overline{\hat x\odot g}$ and $c_2=\bar g$ and computes `dx = (wdy - (xhat * c1 + c2)) * rstd`: the same formula.

(b) $\mu=2$, $x-\mu=(-1,1,-3,3)$, $\sigma^2=5$, $r=1/\sqrt5$ and $\hat x=(-1,1,-3,3)/\sqrt5$. With $g=(2,-2,0,1)$ we get $\bar g=1/4$ and

$$
\overline{g\odot\hat x}=\frac{-2-2+0+3}{4\sqrt5}=-\frac1{4\sqrt5}.
$$

Substitute these averages into the backward pass.

$$
\begin{aligned}
dx&=\frac{g-\tfrac14+(x-\mu)/20}{\sqrt5}\\
  &=\frac{(1.7,-2.2,-0.4,0.9)}{\sqrt5}\\
  &\approx(0.7603,-0.9839,-0.1789,0.4025).
\end{aligned}
$$

Adding a constant to every entry of $x$ leaves LayerNorm's output unchanged, so the derivative along $(1,1,\dots,1)$, the sum of $dx$, is zero. As for RMSNorm, $(x-\mu)\cdot dx=0$ when $\epsilon=0$.

(c) Beyond the inputs, save $\mu$ and $r$ to avoid recomputation, 8 bytes per row in float32, which Module 2's forward kernel already writes. The kernel needs two reductions per row, $\sum_jg_j$ and $\sum_jg_j\hat x_j$, and two weight gradients summed over rows, so two rows of partial sums per program, or two rows of atomics. Masked lanes now matter: $x$ loads 0 there, so $\hat x=-\mu r$ can be nonzero. It would add nothing if $g$ were 0 on those lanes, but tutorial 05 loads $w$ without `other=`, an undefined value, so it zeroes both $\hat x$ and $w\odot dy$ on masked lanes with `tl.where`. RMSNorm's $\hat x$ is 0 there by itself.
```check
y0_, y1_, y2_, y3_ = symbols('y0_ y1_ y2_ y3_', real=True)
ys_ = [y0_, y1_, y2_, y3_]
mu4_ = sum(ys_)/4
r4_ = 1/sqrt(sum((v_ - mu4_)**2 for v_ in ys_)/4)
xh4_ = [(v_ - mu4_)*r4_ for v_ in ys_]
L4_ = sum(d_*h_*ww_ for d_, h_, ww_ in zip([1, -2, 0, 1], xh4_, [2, 1, 1, 1]))
at_ = dict(zip(ys_, [1, 3, -1, 5]))
gr4_ = [simplify(diff(L4_, v_).subs(at_)) for v_ in ys_]
same(gr4_, [v_/sqrt(5) for v_ in (Rational(17, 10), Rational(-22, 10), Rational(-4, 10), Rational(9, 10))])
for v_, t_ in zip(gr4_, ("0.7603", "-0.9839", "-0.1789", "0.4025")):
    rounds(v_, t_)
same(simplify(sum(gr4_)), 0)
same(simplify(sum(a_*b_ for a_, b_ in zip([-1, 1, -3, 3], gr4_))), 0)
g4_ = [2, -2, 0, 1]
xc_ = [-1, 1, -3, 3]
same(Rational(sum(v_**2 for v_ in xc_), 4), 5)
same(Rational(sum(g4_), 4), Rational(1, 4))
same(sum(a_*b_ for a_, b_ in zip(g4_, xc_)), -1)
form_ = [(a_ - Rational(1, 4) - (b_/sqrt(5))*(-1/(4*sqrt(5))))/sqrt(5) for a_, b_ in zip(g4_, xc_)]
same([simplify(a_ - b_) for a_, b_ in zip(form_, gr4_)], [0, 0, 0, 0])
same([a_ - Rational(1, 4) + Rational(b_, 20) for a_, b_ in zip(g4_, xc_)],
     [Rational(17, 10), Rational(-22, 10), Rational(-4, 10), Rational(9, 10)])
same(4 + 4, 8)
```
:::
::::

:::: exercise A reduction order independent of SM count {#ex-5-3} ★★★
Liger's RMSNorm backward launches one program per multiprocessor and sums the partial rows with `_dW.sum(dim=0)`. (a) For one micro-batch of the 124M model, 65,536 rows of 768, how many rows does each program take on an A100 (108 multiprocessors) and on an H100 (132)? Why might each GPU repeat its own $dw$ bit for bit even when the two disagree? (b) Design a two-stage scheme whose order of additions does not depend on the number of multiprocessors, and count its extra traffic in float32 for chunks of 512 and of 64 rows. Which would you choose? (c) The simulated addition orders differ by at most a few parts in $10^7$ of $\sum_i|p_i|$ in the compute block, a small fraction. Why might a team still pay for determinism?
::: solution
(a) On an A100, up to $\lceil65{,}536/108\rceil=607$ rows per program, with 587 in the last. On an H100, up to 497, with 429 in the last. If the binary and second-stage reduction tree stay fixed, each GPU can repeat its own sum. The grouping differs between GPUs, so rounding can differ. The 132-partial bound assumes identical partials and cannot be applied across these two grids.

(b) Tie the grouping to the data instead of the GPU: a fixed number of rows per program, hence a fixed number of partial rows, added by a second stage whose order the code fixes completely, such as `sum_rows_kernel` with `BLOCK_R=1`, which adds each column's partial sums strictly one after another (with 16 rows at a time, its final `tl.sum` follows whatever tree the compiler builds). Chunks of 512 rows give 128 partial rows: $128\times768\times4=393{,}216$ bytes written and read back, 786,432 bytes, 0.13% of the backward pass's 605 MB. Chunks of 64 rows give 1,024 partial rows and 6,291,456 bytes, 1.0%. Only 128 programs leave at least 4 SMs unused on this H100. On an A100 at least 20 programs must share an SM with other programs, possibly concurrently. I would benchmark the 64-row option for its extra parallelism. Its second stage is longer, 1,024 terms per column, so its bound is $\gamma_{1023}$ instead of $\gamma_{127}$; this bound covers only the second stage. A fixed order alone does not guarantee identical bits across compilers and devices.

(c) Exact repeats simplify debugging and comparisons of interrupted and uninterrupted runs. Small changes can propagate through training. Pretraining in Practice, Module 1 observed losses of 7.38393 and 7.38499 after 30 steps with one and two threads. The bound $1.56\times10^{-5}$ scales with $\sum_i|p_i|$. Its coefficient is about 250 times smaller than $2^{-8}$, a lower bound on relative spacing for normal bf16 values. But the scales differ when terms cancel. Even a tiny change can cross a rounding boundary. Reproducibility does not imply accuracy.
```check
same(ceiling(Rational(65536, 108)), 607)
same(ceiling(Rational(65536, 607)), 108)
same(65536 - 107*607, 587)
same(65536 - 131*497, 429)
same(ceiling(Rational(65536, 132)), 497)
same(65536//512, 128)
same(128*768*4, 393216)
same(2*128*768*4, 786432)
rounds(Rational(786432, 605059072)*100, "0.13")
same(65536//64, 1024)
same(2*1024*768*4, 6291456)
rounds(Rational(6291456, 605059072)*100, "1.0")
same(132 - 128, 4)
same(128 - 108, 20)
rounds(Rational(1, 2**8)/Rational(156, 10**7), "250")
```
:::
::::

## Check yourself {#quiz}

```quiz
? `forward(ctx, x, weight, eps, dw_mode)` returns `y`, with `eps` a float and `dw_mode` a string. What must `backward(ctx, dy)` return?
- [ ] `dx` and `dw`
- [x] `dx`, `dw`, None, None
- [ ] `dx`, `dw` and the saved 1/rms
> One gradient per input of `forward`, in order, and None for inputs that are not tensors. Returning two values raises "returned an incorrect number of gradients (expected 4, got 2)".

? In the interpreter, two runs of the atomic RMSNorm backward pass give identical bits. What does that say about an H100?
- [ ] The atomic version is deterministic on a GPU too
- [x] Nothing: the interpreter runs the programs one at a time in grid order, so its atomics always add in program order
- [ ] Float32 addition is associative for these values
> On a GPU the order in which programs' additions arrive can change from run to run; 1,000 orders of the same 132 partial sums gave up to 328 different float32 results in one column.

? Why does gradcheck run in float64?
- [ ] The backward kernel can compute only in float64
- [x] Its central differences, with a step of $10^{-6}$, can suffer large rounding errors in float32
- [ ] PyTorch's autograd cannot form float32 Jacobians
> Near 3, float32 numbers are $2.4\times10^{-7}$ apart, so even the rounded input separation has a 12% worst-case error bound. The defaults allow 0.1% relative plus 0.00001 absolute error.
```
