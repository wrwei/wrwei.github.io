---
title: Kernels inside PyTorch
part: 3
minutes: 90
needs: this series' Modules 1, 2 and 5; [Pretraining in Practice, Module 3](../pretrain/module_03_EN.html)
lead: Turn a Triton kernel into an operator that PyTorch understands, one that torch.compile captures without a graph break, autograd differentiates, a fake implementation describes for tracing and opcheck tests; then manage what crosses the boundary, from strides and dtypes to sizes that change between calls, and see what Inductor does with a kernel of your own.
goals:
  - Register a kernel with `torch.library.custom_op`, `register_fake` and `register_autograd`, its backward launch as a second operator, so that `torch.compile` with `fullgraph=True` captures it in one graph with no break, where Module 5's plain `autograd.Function` around the same launch fails inside Dynamo here; and know when `triton_op` with `wrap_triton` is the better choice on a GPU and what Inductor then sees
  - Write a fake implementation that matches the real one in shape, dtype, strides and device, with symbolic sizes, and test it with `torch.library.opcheck`, which catches a 1/rms buffer declared float16 instead of float32, an output whose strides follow a transposed input, and a mutation the schema does not declare
  - Estimate the boundary's cost in this model: an operator Inductor cannot see into stops it fusing the residual addition into the norm, 0.202 GB more for each of the 24 norms that follow an addition in the 124M model, 1.44 ms per micro-batch on an H100; a strided input made contiguous almost doubles RMSNorm's forward traffic in bf16, from 0.202 GB to 0.403 GB; and four row counts here need two graphs by default, four with `dynamic=False` and one with `dynamic=True`
---

Every kernel in this series so far has been launched straight from Python. Training code rarely runs that way. Pretraining in Practice's capstone compiles its model and its loss with `torch.compile`, and its [Module 3](../pretrain/module_03_EN.html#kernels) explains the three stages that do it: Dynamo, which reads Python bytecode as it runs and records tensor operations in a graph; AOTAutograd, which traces the backward pass with the forward; and Inductor, which generates fused kernels, in Triton on a GPU. A kernel dropped into such a model meets Dynamo, which must understand every line it traces, and later tracing stages need to reason about tensors without accessing their data. This lesson makes the library's RMSNorm an operator PyTorch understands: registered with `torch.library.custom_op`, described for tracing by a fake implementation, differentiated through `register_autograd`, tested by `torch.library.opcheck`, and given a PyTorch fallback for machines without a GPU. Then it deals with what crosses the boundary: strides, dtypes, devices and sizes that change from call to call. The runnable examples were checked on this machine's CPU, with the kernels in Triton's interpreter and `torch.compile` running both its `aot_eager` backend and Inductor's C++ backend. What Inductor does with a Triton kernel on a GPU, through `torch.library.triton_op`, is shown as GPU code and read from PyTorch 2.16's source; the series pins PyTorch 2.16 and Triton 3.9.0, and both matter here.

## What `torch.compile` does with a launch {#graph}

Dynamo runs a function's bytecode symbolically. Each tensor operation it meets becomes a node of an FX graph, and each assumption it makes, a tensor's shape or dtype, becomes a **guard** checked on every later call. With graph breaks allowed, an unsupported operation can end the graph. Python runs that piece and Dynamo can resume tracing afterwards: a **graph break**. What it records it runs on **fake tensors**, `FakeTensor`s that carry a shape, a dtype, strides and a device but no data, and so do AOTAutograd and Inductor. A kernel launch needs data: its arguments are pointers to memory. So a launch must either be something Dynamo knows how to record, or sit inside an operator that states, without running, what it would return.

What does Dynamo do with Module 5's `RMSNormFunction`? It does not treat `.apply` as a black box. When gradients are required, PyTorch 2.16 can trace an `autograd.Function`'s forward and backward methods into subgraphs and put a new Function, built from them, into the graph (`AutogradFunctionApplyVariable`, in Dynamo's `higher_order_ops.py`). Inside the forward method it reaches the launcher and then the launch. On a GPU the kernel is a `JITFunction`, and Dynamo has a rule for it (`variables/builder.py`): the launch becomes a node of a higher-order operator, `triton_kernel_wrapper_mutation`, and PyTorch compiles the kernel's source to Triton IR to find which pointer arguments it stores to, so that the launch can be rewritten as a functional operation that Inductor may reorder (`identify_accessed_tensors`, in `triton_kernel_wrap.py`). So on a GPU a plain Function around a launch can compile into one graph, provided Dynamo understands every line of the launcher. For a recoverable tracing failure with graph breaks allowed, since `AutogradFunctionApplyVariable` sets `_ALLOW_FALLBACK_TO_EAGER`, Dynamo can break around the whole Function. The compute block shows this with a stand-in, a Function whose forward method calls `torch._dynamo.graph_break()`: the step around it becomes three graphs and a break, the addition before the Function, the multiplication after it and, separately, the forward method's own code, which Dynamo compiles as a function of its own once the Function runs outside the graph; `fullgraph=True` refuses it.

The CPU interpreter path behaves differently. With `TRITON_INTERPRET=1`, `@triton.jit` returns an `InterpretedFunction`, not a `JITFunction`, and Dynamo has no rule for it. It traces Triton's interpreter as ordinary Python, meets C++ functions it cannot trace (it warns about `StorageBase.data_ptr` and Triton's `native_specialize_impl`), and then stops with an internal error inside `interpreter.py`. The compute block's compile of a pre-norm step, the residual addition $h\leftarrow h+a$ followed by Module 5's Function, fails with `InternalTorchDynamoError`, and with `fullgraph=True` with `Unsupported`; `torch._dynamo.explain`, which counts graphs and breaks, fails the same way. That is not a graph break but a failed compile. Wrapping the Function in `torch.compiler.disable` turns it into an honest graph break: one graph for the addition, one break, and the Function runs eagerly, but `fullgraph=True` still refuses. (The compute block counts breaks by `explain`'s list of break reasons; its `graph_break_count` is the number of graphs less one, which misses a break with nothing after it.)

A graph break costs more than a Python call. The graph ends there, so operations on either side of it cannot be fused; AOTAutograd's backward graph is split at the same place; and `fullgraph=True`, which demands one graph, fails. On a GPU, calling the kernel directly is one supported way to stay in the graph, and PyTorch 2.16 has two wrappers besides. The [`triton_op` documentation](https://docs.pytorch.org/docs/2.16/library.html#torch.library.triton_op) recommends a direct call for simplicity. Choose a `torch.library` wrapper for operator dispatch, for instance with tensor subclasses or a `TorchDispatchMode`. The interpreter, as just seen, needs a wrapper. The two differ in what the compiler sees:

| | sees the kernel | runs here |
|---|---|---|
| `custom_op` | no: one opaque node | eagerly and compiled |
| `triton_op` + `wrap_triton` | yes | eagerly only |

`torch.library.custom_op` registers a Python function as an operator, `triton_course::rmsnorm_fwd`, which Dynamo records as one node without tracing its implementation. The next section builds it. Compiled with `fullgraph=True`, the step becomes one graph with no breaks, and its outputs and gradients match eager mode's exactly in this test under both backends. AOTAutograd's forward graph holds the addition and `rmsnorm_fwd`, its backward graph `rmsnorm_bwd` and the addition, each operator an opaque node. A `TorchDispatchMode`, such as Module 1's byte counter, sees the operator as one named operation, `rmsnorm_fwd.default`; it sees Module 5's Function only as the launcher's allocations and, here, the interpreter's copies of each tensor, never as the kernel.

`torch.library.triton_op` builds on `custom_op`. Its body doubles as the fake implementation and can use only operations PyTorch understands and kernels wrapped with `wrap_triton`. During compilation AOTAutograd can expose that body to Inductor to lower the individual launches. In PyTorch 2.16, `torch.export` normally preserves the operator node. Here is RMSNorm’s forward pass as a `triton_op`. The backward pass uses a second `triton_op` with two wrapped launches. As with `custom_op`, `register_autograd` connects the two.

```python norun
from torch.library import triton_op, wrap_triton


@triton_op("triton_course::rmsnorm_fwd_traced", mutates_args={})
def rmsnorm_fwd_traced(x: torch.Tensor, weight: torch.Tensor, eps: float) -> tuple[torch.Tensor, torch.Tensor]:
    x2 = x.reshape(-1, x.shape[-1]).contiguous()
    y = torch.empty_like(x2)
    rstd = x2.new_empty(x2.shape[0], dtype=torch_dtype(acc_type(x2)))
    wrap_triton(rmsnorm_fwd_kernel)[(x2.shape[0],)](x2, weight.contiguous(), y, rstd, x2.stride(0), x2.shape[1],
                                                    eps, BLOCK=triton.next_power_of_2(x2.shape[1]), ACC=acc_type(x2))
    return y.reshape(x.shape), rstd


model_step = torch.compile(step_traced, fullgraph=True)   # on a GPU, with TRITON_INTERPRET=0
```

In the compute block both `triton_op`s run eagerly and give the same outputs and gradients as the custom operators, in this test; `wrap_triton` hands an `InterpretedFunction` back unchanged. Compiled, they fail here with `TorchRuntimeError`: the body runs on fake tensors, and the interpreter cannot read their data. On a GPU, Inductor's output code, which `TORCH_LOGS=output_code` prints, may hold the kernel's own source under an Inductor decorator, `user_autotune`, and launch it under a name such as `rmsnorm_fwd_kernel_0.run` (Inductor's `codegen/wrapper.py`). Around it stand Inductor's own kernels, named by the decorator they carry: `triton_poi_fused_...` for a pointwise kernel, `triton_per_fused_...` for a **persistent reduction**, which holds a whole row in one block as Module 2's kernels do and for which Inductor uses a base threshold of 1,024 elements for inner reductions (Inductor's `choices.py`), and `triton_red_fused_...` for a reduction that loops over its row. Do not assume that exposing a kernel enables automatic fusion. An optional epilogue fusion pass, off by default here, targets eligible kernels with a single `tl.store` (`UserDefinedTritonKernel` in Inductor's `ir.py`). With `custom_op`, the output code calls the operator through `torch.ops`, as `rmsnorm_fwd.default`, an external kernel, as it does on this CPU.

In this example, the custom operator blocks fusion. Compiled from PyTorch code, the step's addition and norm become one kernel: on this CPU, Inductor writes a single C++ kernel, named for the operations it fused, `add`, `mean`, `mul`, `pow` and `rsqrt`. With the custom operator it writes `cpp_fused_add_0` for the addition and then calls the operator, which reads the sum back.

::: example What an opaque operator costs
In Pretraining in Practice's 124M model the residual stream stays in float32 under autocast, so its norms run in float32 ([its Module 3](../pretrain/module_03_EN.html#kernels)). Take one micro-batch, $R=65{,}536$ tokens of width $C=768$, $RC=50{,}331{,}648$ elements. Model both addends in float32 and count forward traffic only. A fused kernel that adds and normalises reads $h$, $a$ and the gain and writes the new $h$ and $y$: $(4RC+C)\times4=805{,}309{,}440$ bytes, 0.805 GB, 240 µs at an H100's 3.35 TB/s. With the norm behind an operator, the addition reads two tensors and writes one, $3RC\times4=603{,}979{,}776$ bytes, and the operator reads the sum and the gain and writes $y$ and 1/rms, $(2RC+C)\times4+4R=402{,}918{,}400$ bytes: 1.007 GB in all, 301 µs, 25% more. The difference, $4RC+4R=201{,}588{,}736$ bytes, 0.202 GB or 60 µs, is the sum read back from memory by the norm, where the fused kernel still had it in registers, and the 1/rms that the operator writes. Of the model's 25 norms, 24 follow a residual addition, the first block's first norm being the exception, so the forward pass of one micro-batch moves 4.84 GB more, 1.44 ms on the roofline. This is a bandwidth estimate, conditional on the fused path avoiding a reread and an auxiliary write. A bf16 branch changes the absolute totals. Training may save additional tensors for backward, and GPU fusion must be checked separately. Exercise 10.3 moves the addition inside the operator.
```check
R_, C_ = 65536, 768
same(R_*C_, 50331648)
bw_ = Rational(335, 100)*10**12
fused_ = (4*R_*C_ + C_)*4
same(fused_, 805309440)
rounds(Float(fused_)/10**9, "0.805")
rounds(fused_/bw_*10**6, "240")
same(3*R_*C_*4, 603979776)
same((2*R_*C_ + C_)*4 + 4*R_, 402918400)
opaque_ = 3*R_*C_*4 + (2*R_*C_ + C_)*4 + 4*R_
rounds(Float(opaque_)/10**9, "1.007")
rounds(opaque_/bw_*10**6, "301")
rounds(Rational(opaque_, fused_)*100 - 100, "25")
same(opaque_ - fused_, 4*R_*C_ + 4*R_)
same(4*R_*C_ + 4*R_, 201588736)
rounds(Float(201588736)/10**9, "0.202")
rounds(201588736/bw_*10**6, "60")
same(2*12 + 1 - 1, 24)
rounds(Float(24*201588736)/10**9, "4.84")
rounds(24*201588736/bw_*10**3, "1.44")
```
:::

## A custom operator {#custom-op}

`torch.library.custom_op` turns a Python function with type hints into an operator. Its name has the form "namespace::name"; PyTorch's docstring asks for the project's name as the namespace, here `triton_course`. The hints become the operator's **schema**, the signature every part of PyTorch reads: `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)` for the forward pass. Inputs may be tensors, numbers, strings, dtypes, devices, flat lists of tensors or numbers, and optionals of these; an operator may return one or several tensors or numbers. `mutates_args` names the inputs the function writes into. An incorrect declaration gives undefined behaviour. The project's RMSNorm writes only new tensors, so `mutates_args=()`. The function itself is the launcher of Module 2, and is the default implementation until a device-specific one is registered. Here we assume supported floating-point inputs and a gain vector of the same dtype and device, one gain per column, nonempty rows, positive width and positive epsilon. Validate these before launching on external inputs. A fake implementation alone does not validate eager inputs.

```python norun
@torch.library.custom_op("triton_course::rmsnorm_fwd", mutates_args=())
def rmsnorm_fwd_op(x: torch.Tensor, weight: torch.Tensor, eps: float) -> tuple[torch.Tensor, torch.Tensor]:
    return rmsnorm_forward(x, weight, eps)   # Module 2's launcher, which copies a strided x or gain


@rmsnorm_fwd_op.register_fake
def rmsnorm_fwd_fake(x, weight, eps):
    torch._check(weight.shape[0] == x.shape[-1])
    rows = x.numel() // x.shape[-1]
    return x.new_empty(x.shape), x.new_empty(rows, dtype=torch_dtype(acc_type(x)))
```

The operator returns 1/rms as a second output. Module 5’s Function saved it directly on `ctx`. Here the setup callback sees only inputs and outputs, so an intermediate that we want to save without recomputing must be returned. It is a private auxiliary result. [`ctx.mark_non_differentiable`](https://docs.pytorch.org/docs/2.16/generated/torch.autograd.function.FunctionCtx.mark_non_differentiable.html) prevents users from requesting a gradient through it that the backward formula does not implement. The backward callback still accepts its placeholder gradient. This example supports first derivatives of the normalised output.

The **fake implementation**, registered with `register_fake`, is what runs on fake tensors. It computes the output metadata from the input metadata. The launcher returns $y$ contiguous, whatever the input's layout, because it copies a non-contiguous input before the kernel runs, and 1/rms with one number per row in `ACC`, float32, or float64 for float64 inputs. `x.new_empty(x.shape)` gives a contiguous tensor of $x$'s dtype on $x$'s device. Sizes may be **symbolic**, `SymInt`s standing for sizes that change from call to call (third section), so the fake computes with them and never asks for their values; `torch._check` states a precondition that holds for symbolic sizes too. An operator whose output size depends on the data, such as `nonzero`, gets a new symbol from `new_dynamic_size()`, a method of `torch.library.get_ctx()`. Without a fake, compiling this operator can fail, with `TorchRuntimeError`: "There was no fake impl registered".

`register_autograd(backward, setup_context=...)` gives the operator its gradient. `setup_context(ctx, inputs, output)` runs after the forward operator and saves what the backward needs, here $x$, the gain and 1/rms, with `ctx.save_for_backward`; `backward(ctx, dy, drstd)` receives one gradient per output and returns one per input, with the meaning of Module 5's `backward`: $dx$, $dw$ and None for `eps`. Incoming gradients can have arbitrary strides. Our kernel assumes a contiguous gradient, so `rmsnorm_backward` makes a contiguous copy when needed. Both callbacks must support tracing. AOTAutograd traces the backward pass by dispatching on fake tensors. An unwrapped Triton launch can escape this tracing, as the documentation of `wrap_triton` explains. Here the backward launch is a second operator, `triton_course::rmsnorm_bwd`, with its own fake. In AOTAutograd's backward graph it is the node `rmsnorm_bwd`.

[`torch.library.opcheck(op, args)`](https://docs.pytorch.org/docs/2.16/library.html#torch.library.opcheck) checks the registration with four tests by default.

- `test_schema`: the implementation keeps the schema's promises: it mutates exactly what the schema says, and returns new tensors, not existing ones or views of them;
- `test_autograd_registration`: for inputs that require gradients, the autograd formula is registered where it must be, through `register_autograd`;
- `test_faketensor`: the fake implementation exists and is correct: it runs the operator on real tensors and on fake ones and compares the outputs' sizes, strides, dtype, device, storage offset and `requires_grad`, strides counted only along dimensions longer than 1 (`CrossRefFakeMode`, in `fake_utils.py`);
- `test_aot_dispatch_dynamic`: the operator gives the same outputs, and gradients if it has them, compiled by AOTAutograd with dynamic shapes as in eager mode.

Use both tests when gradients are supported. opcheck tests the `torch.library` registration. Gradcheck compares the backward formula with numerical derivatives. The forward operator passes all four tests on float32 inputs that require gradients, on a float16 input of three dimensions and on a transposed view, the backward operator on float32 inputs, and gradcheck passes through both in float64. Two plausible mistakes in the fake are caught by `test_faketensor`. A fake that gives 1/rms the input's dtype is wrong for a float16 input: "Dtypes torch.float32 and torch.float16 are not equal!". A fake that returns `torch.empty_like(x)` is wrong for a transposed input, because `empty_like` keeps the layout of a dense input and the launcher does not: "Stride mismatch! Strides are (100, 1) and (1, 37)". Without opcheck the second mistake is caught late or never: `torch.compile` with `aot_eager` runs it without complaint, while Inductor's generated code checks each output of the operator against the fake, with a line `assert_tensor_metadata(buf1, ...)` that holds the fake's shape (37, 100) and strides (1, 37), and stops with `AssertionError` at run time, when the real strides turn out to be (100, 1). A function that writes 1/rms into a buffer it was passed, with `mutates_args=()`, fails `test_schema`: "Argument rstd is not defined as mutable but was mutated". Declared with `mutates_args={"rstd"}`, its schema marks the argument as written, `Tensor(a2!) rstd`, and `register_autograd` refuses it with `RuntimeError`: this API requires a functional operator, so an in-place kernel such as Module 6's cross-entropy, which writes its gradient over the logits, cannot be one operator with its own backward.

The last piece is the CPU fallback. `register_kernel(device_type)` gives one device its own implementation, which takes precedence over the default. The library's operators run the kernel on CPU tensors only with the interpreter on, as in this series, and otherwise PyTorch's own operations, so the same model runs on a machine without a GPU or Triton's interpreter:

```python norun
@rmsnorm_fwd_op.register_kernel("cpu")
def _(x, weight, eps):
    if KERNELS_ON_CPU:                                    # True with TRITON_INTERPRET=1
        return rmsnorm_forward(x, weight, eps)
    return rmsnorm_forward_torch(x, weight, eps)          # PyTorch, with the kernel's dtypes and layout
```

The fallback must keep the fake's promises too: `rmsnorm_forward_torch` makes its input contiguous before computing, as the launcher does, so that its output has the same strides, and it keeps 1/rms in `ACC`. With the kernels switched off, the step's outputs and gradients have a largest scaled error (maximum absolute difference divided by the reference maximum magnitude for each tensor) that rounds to $2\times10^{-7}$, and opcheck passes on both operators.

::: example What the fake must return
A float16 input of shape (2, 17, 96) has $2\times17=34$ rows of 96. Its strides are (1632, 96, 1), since one step along the first axis skips $17\times96=1{,}632$ elements. The launcher returns $y$ in float16 with the same shape and strides, and 1/rms in float32, 34 numbers, 136 bytes. The fake must return exactly these, and opcheck compares every one of them. Now take a $100\times37$ float32 tensor and transpose it: a $37\times100$ view with strides (1, 37), whose rows are not contiguous. The launcher copies it to a contiguous $37\times100$ tensor first, so $y$ has strides (100, 1). `torch.empty_like(x)` would give (1, 37): the same 3,700 elements and 14,800 bytes in another order, which a kernel reading $y$ by rows would misread. Both strides differ from the launcher's, so the test reports the mismatch at dimension 0.
```check
same(2*17, 34)
same(17*96, 1632)
same(34*4, 136)
same(37*100, 3700)
same(3700*4, 14800)
holds(37 > 1)
holds(100 > 1)
```
:::

## Strides, devices and changing sizes {#boundary}

A kernel indexes memory with the strides its author assumed. The RMSNorm kernels read element $j$ of row $i$ at `row * stride + cols`: unit steps along a row and one stride between rows. Many tensors that reach a norm are not like that. A slice of a fused projection's output, `qkv[:, :96]`, has rows 288 elements apart; the heads of attention after `.view(B, T, h, d_h).transpose(1, 2)`, as Pretraining in Practice's model lays them out, have no single stride between consecutive rows at all; and Module 5 met a gradient with strides (0, 0). The launchers handle all of them by copying: `.contiguous()` copies the slice and `reshape` copies the heads, each only when it must. The compute block counts the copies with a `TorchDispatchMode`: 24,576 bytes for the $64\times96$ float32 slice, every element once, and all 12,288 bytes of the heads. A copy reads and writes every element once, $2RCe$ bytes for $e$ bytes per element, about as much as the norm itself. The gain is a tensor too: the kernels read it at unit stride, so a strided view of a gain handed to a kernel gives a wrong result without a word, off by up to 8.2 in the compute block, and the library's launchers copy it first, as Module 2's do.

Under `torch.compile`, Inductor decides the layout of the tensors it produces, and a **layout constraint** on each operator says what the operator accepts. For custom operators PyTorch 2.16's default is `needs_exact_strides`, as the compute block prints from its configuration: the operator receives exactly the strides it would have received in eager mode, so its own copy remains. Tagged `needs_contiguous_strides`, one of the `torch.Tag`s, it receives contiguous inputs, and when Inductor produces an input itself it may be able to write it contiguous in the first place: in the compute block, `x * 2` for a transposed $x$ reaches the default operator with strides (1, 37) and the tagged one with (100, 1), with only one generated kernel in each case, so the operator's `.contiguous()` copies nothing. For Triton kernels that Inductor sees, through `triton_op` or a direct launch on a GPU, the default is `needs_fixed_stride_order`: the same order of strides as in eager mode, not necessarily the same strides.

::: example The price of a contiguous copy
Suppose a norm over one micro-batch, $R=65{,}536$ rows of $C=768$, gets a non-contiguous bf16 input with a contiguous bf16 gain (the 124M model's norms run in float32, which doubles every count of $RC$ bytes below but not their ratio). The copy reads and writes $RC=50{,}331{,}648$ elements of 2 bytes, $2RC\times2=201{,}326{,}592$ bytes, 60 µs at 3.35 TB/s. The norm's own forward pass moves $2RCe+Ce+4R=201{,}590{,}272$ bytes: $x$ in, $y$ out, the gain and one float32 1/rms per row. With the copy the operator moves 402,916,864 bytes, 0.403 GB against 0.202 GB, 120 µs against 60 µs: almost twice the traffic for the same result. Accepting a row stride, as Exercise 10.2 does, removes the copy for a slice; tagging the operator `needs_contiguous_strides` may remove it when Inductor produces the input.
```check
R_, C_ = 65536, 768
bw_ = Rational(335, 100)*10**12
copy_ = 2*R_*C_*2
same(copy_, 201326592)
rounds(copy_/bw_*10**6, "60")
norm_ = 2*R_*C_*2 + C_*2 + 4*R_
same(norm_, 201590272)
same(norm_ + copy_, 402916864)
rounds(Float(norm_ + copy_)/10**9, "0.403")
rounds(Float(norm_)/10**9, "0.202")
rounds((norm_ + copy_)/bw_*10**6, "120")
rounds(norm_/bw_*10**6, "60")
rounds(Rational(norm_ + copy_, norm_), "2.0")
```
:::

Dtypes and devices cross the same boundary. The operators take whatever the kernels take, tested in Modules 2 and 5: they compute in `ACC` and cast to the output dtype at the store, bf16 inputs are widened right after loading because the interpreter mishandles some bf16 operations (Module 11), and the fake says that 1/rms stays in float32, or float64 under gradcheck. The fake creates its outputs with `new_empty`, on the input's device, and opcheck's docstring asks for a run on every device an operator supports.

If no cached graph satisfies the guards, changing a size can cause **recompilation**. In [`torch.compile`](https://docs.pytorch.org/docs/2.16/generated/torch.compile.html), `dynamic` set to `True` requests symbolic sizes up front. Operations can still force specialisation. `False` specialises on sizes, and the default `None` attempts to generalise on recompilation. The compute block runs the step at 37, 64, 100 and 128 rows. With `dynamic=False` it compiles four graphs, with the default two, the first for 37 rows exactly and the second with the rows as a `SymInt`, and with `dynamic=True` one, symbolic from the start. A symbolic size reaches the fake as a `SymInt`, which is why the fake must compute with sizes rather than test their values. `torch._dynamo.mark_dynamic(x, 0)`, called before the compiled function first runs, makes one dimension symbolic from the start.

After `recompile_limit` compiles, 8 in Dynamo's `config.py`, in this test, sizes that miss all guards run eagerly, or under `fullgraph=True` raise `FailOnRecompileLimitHit` (Exercise 10.1). With `dynamic=True` Dynamo can also make Python float arguments symbolic, and a float that reaches an operator's `float` argument from a variable or a default argument must be specialised again, which restarts the trace (the log reports "Restarting analysis"); the step passes `eps` as a literal. For kernels it traces through `triton_op`, PyTorch specialises every `tl.constexpr` argument computed from a size, such as a `BLOCK` from `triton.next_power_of_2`, because Triton must compile a new kernel for each value anyway (the note "Specialize tl.constexpr args in user-defined triton kernels" in `triton_kernel_wrap.py`): a width change that changes the block size can force a new graph. Behind `custom_op`, the launcher sees real sizes at run time, and Triton's own cache keys its compiled kernels on the same constexprs.

::: compute An operator, compiled, tested and given strided inputs
The first block is the part of the project's `kernels.py` this lesson needs: `acc_type` and `torch_dtype`; RMSNorm's forward kernel, launcher and reference from Module 2; and its backward kernels, launcher and `autograd.Function` from Module 5, as in the library. New in this lesson are `rmsnorm_forward_torch` and `rmsnorm_backward_torch`, the PyTorch fallbacks, written to return the kernels' dtypes and layout; the two custom operators with their fakes, CPU implementations and autograd registration; the same pair as `triton_op`s with `wrap_triton`; three versions of a pre-norm step, the residual addition and RMSNorm, through the operators, through Module 5's Function and in PyTorch; and helpers that run a forward and backward pass, name an exception, capture AOTAutograd's graphs, list the kernels in Inductor's code, and log the operators a `TorchDispatchMode` sees and the bytes copied. The `triton_op`s launch the kernels themselves, so they copy a strided gain as the launchers do. The second block prints (1) what `torch.compile` does with the Function, with a stand-in for an untraceable launcher, behind `torch.compiler.disable` and as a custom operator, with both backends, and the code Inductor writes on this CPU; (2) the operators' contract, tested by opcheck and gradcheck, three mistakes it catches and the fallback; and (3) strides at the boundary and changing sizes. The run takes about 15 seconds once Inductor's cache is warm and about 15 more the first time on a machine, almost all of it compiling; it prints no timings.
```python
import os

# Read when triton and NumPy are imported, so they come first: TRITON_INTERPRET=1 runs every kernel in Triton's
# interpreter on CPU tensors, one program at a time (Module 1); set it to 0 to run the same kernels on a GPU.
os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")   # keep 3.9's default (multiply-adds fused), silence its warning
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
import re
import warnings

import torch
import torch._dynamo
import torch._functorch.config
import torch._inductor.config
import torch.nn.functional as F
import triton
import triton.language as tl
from torch._dynamo.backends.common import aot_autograd
from torch._dynamo.backends.registry import lookup_backend
from torch._dynamo.utils import counters
from torch._functorch.aot_autograd import make_boxed_func
from torch._inductor.utils import run_and_get_code
from torch.library import triton_op, wrap_triton
from torch.utils._python_dispatch import TorchDispatchMode

INTERPRET = triton.knobs.runtime.interpret   # read only: setting it would also write os.environ


def acc_type(t):
    """The dtype a kernel computes in: float32, or float64 for float64 inputs, so that gradcheck can test it."""
    return tl.float64 if t.dtype == torch.float64 else tl.float32


def torch_dtype(tl_dtype):
    return {tl.float32: torch.float32, tl.float64: torch.float64}[tl_dtype]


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


# ------------------------------------------------------- Lesson 10: the kernels as PyTorch operators

KERNELS_ON_CPU = INTERPRET   # CPU tensors run the Triton kernels only in the interpreter; otherwise PyTorch


def rmsnorm_forward_torch(x, weight, eps=1e-5):
    """The fallback for CPU tensors without the interpreter: rmsnorm_forward's results, with its dtypes and
    layout (y contiguous, in x's dtype; 1/rms in float32, or float64), computed by PyTorch."""
    x2 = x.reshape(-1, x.shape[-1]).contiguous().to(torch_dtype(acc_type(x)))
    rstd = torch.rsqrt(x2.pow(2).mean(-1) + eps)
    return (x2 * rstd[:, None] * weight).to(x.dtype).reshape(x.shape), rstd


def rmsnorm_backward_torch(dy, x, weight, rstd):
    """The fallback for rmsnorm_backward: Module 5's formulas in PyTorch, with its dtypes and layout."""
    x2 = x.reshape(-1, x.shape[-1]).to(rstd.dtype)
    xhat, g = x2 * rstd[:, None], dy.reshape(x2.shape).to(rstd.dtype) * weight
    dx = (g - xhat * (g * xhat).mean(-1, keepdim=True)) * rstd[:, None]
    return dx.to(x.dtype).reshape(x.shape).contiguous(), (dy.reshape(x2.shape) * xhat).sum(0).to(weight.dtype)


@torch.library.custom_op("triton_course::rmsnorm_fwd", mutates_args=())
def rmsnorm_fwd_op(x: torch.Tensor, weight: torch.Tensor, eps: float) -> tuple[torch.Tensor, torch.Tensor]:
    # The implementation for every device: a GPU, or this machine's CPU in the interpreter. Returns 1/rms as a
    # second output, because an operator's outputs are all that its forward pass can hand to its backward pass.
    return rmsnorm_forward(x, weight, eps)   # Module 2's launcher, which copies a strided x or gain


@rmsnorm_fwd_op.register_kernel("cpu")
def _(x, weight, eps):
    if KERNELS_ON_CPU:
        return rmsnorm_forward(x, weight, eps)
    return rmsnorm_forward_torch(x, weight, eps)


@rmsnorm_fwd_op.register_fake
def rmsnorm_fwd_fake(x, weight, eps):
    # What the implementation returns, without computing it: sizes (possibly symbolic), dtypes, strides, device.
    torch._check(weight.shape[0] == x.shape[-1])
    rows = x.numel() // x.shape[-1]
    return x.new_empty(x.shape), x.new_empty(rows, dtype=torch_dtype(acc_type(x)))


@torch.library.custom_op("triton_course::rmsnorm_bwd", mutates_args=())
def rmsnorm_bwd_op(dy: torch.Tensor, x: torch.Tensor, weight: torch.Tensor,
                   rstd: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    return rmsnorm_backward(dy, x, weight, rstd)


@rmsnorm_bwd_op.register_kernel("cpu")
def _(dy, x, weight, rstd):
    if KERNELS_ON_CPU:
        return rmsnorm_backward(dy, x, weight, rstd)
    return rmsnorm_backward_torch(dy, x, weight, rstd)


@rmsnorm_bwd_op.register_fake
def _(dy, x, weight, rstd):
    return x.new_empty(x.shape), torch.empty_like(weight)


def setup_context(ctx, inputs, output):   # runs after the forward operator, with its inputs and outputs
    x, weight, eps = inputs
    y, rstd = output
    ctx.mark_non_differentiable(rstd)   # saved auxiliary output, not a differentiable result
    ctx.save_for_backward(x, weight, rstd)


def backward(ctx, dy, drstd):   # drstd is a placeholder for the non-differentiable auxiliary output
    x, weight, rstd = ctx.saved_tensors
    dx, dw = rmsnorm_bwd_op(dy, x, weight, rstd)   # the kernel launch is an operator too, so it can be traced
    return dx, dw, None                            # one per input: x, weight, eps


rmsnorm_fwd_op.register_autograd(backward, setup_context=setup_context)


def rmsnorm_op(x, weight, eps=1e-5):
    return rmsnorm_fwd_op(x, weight, eps)[0]


# The same pair as triton_ops: the kernels are visible to torch.compile on a GPU, and run eagerly here.
@triton_op("triton_course::rmsnorm_fwd_traced", mutates_args={})
def rmsnorm_fwd_traced(x: torch.Tensor, weight: torch.Tensor, eps: float) -> tuple[torch.Tensor, torch.Tensor]:
    x2 = x.reshape(-1, x.shape[-1]).contiguous()
    y = torch.empty_like(x2)
    rstd = x2.new_empty(x2.shape[0], dtype=torch_dtype(acc_type(x2)))
    wrap_triton(rmsnorm_fwd_kernel)[(x2.shape[0],)](x2, weight.contiguous(), y, rstd, x2.stride(0), x2.shape[1],
                                                    eps, BLOCK=triton.next_power_of_2(x2.shape[1]), ACC=acc_type(x2))
    return y.reshape(x.shape), rstd


@triton_op("triton_course::rmsnorm_bwd_traced", mutates_args={})
def rmsnorm_bwd_traced(dy: torch.Tensor, x: torch.Tensor, weight: torch.Tensor,
                       rstd: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
    x2, dy2 = x.reshape(-1, x.shape[-1]).contiguous(), dy.reshape(-1, x.shape[-1]).contiguous()
    n_rows, n_cols = x2.shape
    rows_per_program = triton.cdiv(n_rows, 64)             # at most 64 programs, as rmsnorm_backward
    programs = triton.cdiv(n_rows, rows_per_program)
    dx, partial = torch.empty_like(x2), x2.new_empty(programs, n_cols, dtype=rstd.dtype)
    wrap_triton(rmsnorm_bwd_kernel)[(programs,)](dy2, x2, weight.contiguous(), rstd, dx, partial, x2.stride(0),
                                                 n_rows, n_cols, rows_per_program, BLOCK=triton.next_power_of_2(n_cols),
                                                 ACC=acc_type(x2), ATOMIC=False, COMPUTE_DW=True)
    dw = x2.new_empty(n_cols, dtype=rstd.dtype)
    wrap_triton(sum_rows_kernel)[(triton.cdiv(n_cols, 128),)](partial, dw, programs, n_cols, BLOCK_R=16, BLOCK_C=128)
    return dx.reshape(x.shape), dw.to(weight.dtype)


def backward_traced(ctx, dy, drstd):
    x, weight, rstd = ctx.saved_tensors
    return (*rmsnorm_bwd_traced(dy, x, weight, rstd), None)


rmsnorm_fwd_traced.register_autograd(backward_traced, setup_context=setup_context)


# --------------------------------------------------------------------- new in this lesson: measurements

def step(h, a, w):          # a pre-norm block's residual addition, then the next norm
    h = h + a
    return h, rmsnorm_op(h, w, 1e-5)


def step_traced(h, a, w):   # the same through the triton_ops
    h = h + a
    return h, rmsnorm_fwd_traced(h, w, 1e-5)[0]


def step_function(h, a, w):   # the same through Module 5's autograd.Function
    h = h + a
    return h, rmsnorm(h, w)


def step_torch(h, a, w):    # the same in PyTorch: the reference, and what Inductor fuses by itself
    h = h + a
    return h, F.rms_norm(h, (h.shape[-1],), w, 1e-5)


def forward_backward(fn, h, a, w, gh, gy):
    """The outputs of fn(h, a, w) and the gradients of h, a and w, given gradients gh and gy for the outputs."""
    h, a, w = (t.detach().clone().requires_grad_() for t in (h, a, w))
    outs = fn(h, a, w)
    return (*outs, *torch.autograd.grad(outs, (h, a, w), (gh, gy)))


def error_name(call):
    """The type of the exception call() raises, or "no error"."""
    try:
        call()
        return "no error"
    except Exception as e:
        return type(e).__name__


def aot_graphs(fn, *args):
    """The operators of the forward and backward graphs that AOTAutograd hands to a backend, getitem left out."""
    graphs = {}

    def keep(kind):
        def compiler(gm, example_inputs):
            graphs[kind] = [str(n.target).split(".")[1] if "." in str(n.target) else str(n.target)
                            for n in gm.graph.nodes if n.op == "call_function" and "getitem" not in str(n.target)]
            return make_boxed_func(gm.forward)
        return compiler

    torch._dynamo.reset()
    args = [t.detach().clone().requires_grad_() for t in args]
    outs = torch.compile(fn, backend=aot_autograd(fw_compiler=keep("forward"), bw_compiler=keep("backward")),
                         fullgraph=True)(*args)
    sum(o.sum() for o in outs).backward()
    return graphs


def inductor_code(fn, *args):
    """The kernels in the code Inductor writes for fn on this machine's CPU, and the operators it calls."""
    torch._dynamo.reset()
    _, code = run_and_get_code(torch.compile(fn, fullgraph=True), *args)
    code = "\n".join(code)
    return (sorted(set(re.findall(r"(cpp_fused_\w+?)\(", code))),
            sorted(set(re.findall(r"torch\.ops\.(\w+\.\w+)", code))))


class OpLog(TorchDispatchMode):
    """Inside `with OpLog() as log:`, records the name of every operator PyTorch dispatches, and the bytes that
    clones (copies to a new, contiguous tensor) write."""

    def __init__(self):
        super().__init__()
        self.ops, self.copied = [], 0

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = func(*args, **(kwargs or {}))
        self.ops.append(func.overloadpacket.__name__ if func.namespace == "aten" else str(func))
        if func.overloadpacket.__name__ == "clone":
            self.copied += out.numel() * out.element_size()
        return out


def worst(out, ref):
    """As in Module 1: the largest error of out against a reference, relative to the reference's largest value."""
    diff, scale = (out.double() - ref.double()).abs().max(), ref.double().abs().max()
    return (diff / scale if scale else diff).item() if torch.isfinite(diff) else float("inf")
```
```python
g = torch.Generator().manual_seed(0)


def randn(*shape, dtype=torch.float32):
    return torch.randn(*shape, generator=g).to(dtype)


R, C = 37, 100
h, a, w, gh, gy = randn(R, C), randn(R, C), randn(C), randn(R, C), randn(R, C)

print("1. torch.compile meets a kernel launch: h = h + a, then RMSNorm, 37 x 100 in fp32")
with warnings.catch_warnings(record=True) as caught:
    warnings.simplefilter("always")
    for fullgraph in (False, True):
        torch._dynamo.reset()
        compile_it = lambda: torch.compile(step_function, backend="aot_eager", fullgraph=fullgraph)(h, a, w)
        print(f"   Module 5's autograd.Function, fullgraph={fullgraph}: {error_name(compile_it)}")
    torch._dynamo.reset()
    print(f"   torch._dynamo.explain on it: {error_name(lambda: torch._dynamo.explain(step_function)(h, a, w))}")
met = sorted({m.group(1).split(".")[-1] for c in caught
              for m in [re.search(r"trace the builtin `(.+?)\.`", str(c.message))] if m})
print(f"   C++ functions inside Triton's interpreter that Dynamo could not trace: {', '.join(met)}")


class Untraceable(torch.autograd.Function):   # stands for a launcher with a line Dynamo cannot trace
    @staticmethod
    def forward(ctx, x, weight):
        torch._dynamo.graph_break()
        ctx.save_for_backward(x, weight)
        return x * weight

    @staticmethod
    def backward(ctx, dy):
        x, weight = ctx.saved_tensors
        return dy * weight, (dy * x).sum_to_size(weight.shape)


walled = torch.compiler.disable(rmsnorm)
for name, fn in (("a Function Dynamo cannot trace", lambda h, a, w: Untraceable.apply(h + a, w) * 2),
                 ("Module 5's Function behind torch.compiler.disable", lambda h, a, w: (h + a, walled(h + a, w))),
                 ("the custom operator", step)):
    torch._dynamo.reset()
    explained = torch._dynamo.explain(fn)(h, a, w)
    torch._dynamo.reset()
    print(f"   {name}: {explained.graph_count} graph(s), {len(explained.break_reasons)} break(s); "
          f"fullgraph=True: {error_name(lambda: torch.compile(fn, backend='aot_eager', fullgraph=True)(h, a, w))}")
eager = forward_backward(step, h, a, w, gh, gy)
reference = forward_backward(step_torch, h, a, w, gh, gy)
print(f"   eager: outputs and gradients within {max(worst(o, r) for o, r in zip(eager, reference)):.0e} of PyTorch's")
for backend in ("aot_eager", "inductor"):
    torch._dynamo.reset()
    compiled = forward_backward(torch.compile(step, backend=backend, fullgraph=True), h, a, w, gh, gy)
    print(f"   compiled with {backend}, fullgraph=True: outputs and gradients equal to eager bit for bit: "
          f"{all(torch.equal(c, e) for c, e in zip(compiled, eager))}")
graphs = aot_graphs(step, h, a, w)
print(f"   AOTAutograd's graphs: forward {graphs['forward']}; backward {graphs['backward']}")
with OpLog() as log:
    rmsnorm(h, w)
function_ops = sorted(set(log.ops))
with OpLog() as log:
    rmsnorm_op(h, w)
print(f"   a TorchDispatchMode sees the Function as {function_ops}, never the kernel; the operator as {log.ops}")
traced = forward_backward(step_traced, h, a, w, gh, gy)
torch._dynamo.reset()
print(f"   triton_op with wrap_triton, eagerly: outputs and gradients equal to the custom operator's: "
      f"{all(t.equal(e) for t, e in zip(traced, eager))}; compiled: "
      f"{error_name(lambda: torch.compile(step_traced, backend='aot_eager', fullgraph=True)(h, a, w))}")
for name, fn in (("PyTorch", step_torch), ("the custom operator", step)):
    kernels, ops = inductor_code(fn, h, a, w)
    print(f"   Inductor's CPU code for the step in {name}: kernels {kernels}, operators called {ops}")

print("2. The operators' contract, tested")
print(f"   schemas: {rmsnorm_fwd_op._opoverload._schema}")
print(f"            {rmsnorm_bwd_op._opoverload._schema}")
x16, w16 = randn(2, 17, 96, dtype=torch.float16), randn(96, dtype=torch.float16)
xt = randn(C, R).t()                                      # a transposed view, 37 x 100 with strides (1, 37)
y16, r16 = rmsnorm_fwd_op(x16, w16, 1e-5)
yt, _ = rmsnorm_fwd_op(xt, w, 1e-5)
print(f"   fp16 2 x 17 x 96 in: y {str(y16.dtype)[6:]} {tuple(y16.shape)} strides {y16.stride()}, "
      f"1/rms {str(r16.dtype)[6:]} {tuple(r16.shape)}")
print(f"   transposed 37 x 100 in, strides {xt.stride()}: y strides {yt.stride()}; "
      f"torch.empty_like(x) would have {torch.empty_like(xt).stride()}")
for name, args in (("fp32, requiring gradients", (h.clone().requires_grad_(), w.clone().requires_grad_(), 1e-5)),
                   ("fp16, 2 x 17 x 96", (x16, w16, 1e-5)), ("fp32, transposed", (xt, w, 1e-5))):
    passed = [k[5:] for k, v in torch.library.opcheck(rmsnorm_fwd_op, args).items() if v == "SUCCESS"]
    print(f"   opcheck(rmsnorm_fwd), {name}: {', '.join(passed)} pass")
y, rstd = rmsnorm_forward(h, w)
passed = [k[5:] for k, v in torch.library.opcheck(rmsnorm_bwd_op, (gy, h, w, rstd)).items() if v == "SUCCESS"]
print(f"   opcheck(rmsnorm_bwd): {', '.join(passed)} pass")
xg, wg = randn(3, 8, dtype=torch.float64).requires_grad_(), randn(8, dtype=torch.float64).requires_grad_()
assert not rmsnorm_fwd_op(xg, wg, 1e-5)[1].requires_grad
print(f"   gradcheck through both operators, float64, 3 x 8: {torch.autograd.gradcheck(rmsnorm_op, (xg, wg))}")
RECEIVED = []


def forward_op(name, fake, tags=()):
    """An operator like rmsnorm_fwd, with its own fake implementation and tags, that notes the strides it gets."""
    def impl(x: torch.Tensor, weight: torch.Tensor, eps: float) -> tuple[torch.Tensor, torch.Tensor]:
        RECEIVED.append(x.stride())
        return rmsnorm_forward(x, weight, eps)
    op = torch.library.custom_op(f"triton_course::{name}", impl, mutates_args=(), tags=tags)
    op.register_fake(fake)
    return op


def fake_rstd_in_x_dtype(x, weight, eps):
    return x.new_empty(x.shape), x.new_empty(x.numel() // x.shape[-1])


def fake_y_like_x(x, weight, eps):
    return torch.empty_like(x), x.new_empty(x.numel() // x.shape[-1], dtype=torch_dtype(acc_type(x)))


for name, fake, args in (("1/rms in x's dtype", fake_rstd_in_x_dtype, (x16, w16, 1e-5)),
                         ("y = torch.empty_like(x)", fake_y_like_x, (xt, w, 1e-5))):
    wrong = forward_op(fake.__name__, fake)
    result = torch.library.opcheck(wrong, args, raise_exception=False)
    failed = {k[5:]: str(v).split("metadata for ")[-1] for k, v in result.items() if v != "SUCCESS"}
    print(f"   a fake with {name}: opcheck fails {failed}")
for backend in ("aot_eager", "inductor"):
    torch._dynamo.reset()
    compile_it = lambda: torch.compile(lambda x, w: wrong(x, w, 1e-5)[0], backend=backend, fullgraph=True)(xt, w)
    print(f"   that second fake under torch.compile with {backend}, on the transposed x: {error_name(compile_it)}")


def write_rstd(x: torch.Tensor, weight: torch.Tensor, rstd: torch.Tensor, eps: float) -> torch.Tensor:
    y, r = rmsnorm_forward(x, weight, eps)
    rstd.copy_(r)                                         # writes into a buffer the caller passed in
    return y


undeclared = torch.library.custom_op("triton_course::write_rstd_undeclared", write_rstd, mutates_args=())
result = torch.library.opcheck(undeclared, (h, w, torch.empty(R), 1e-5), test_utils="test_schema",
                               raise_exception=False)
print(f"   1/rms written into an argument, mutates_args=(): test_schema fails: {result['test_schema']}")
declared = torch.library.custom_op("triton_course::write_rstd", write_rstd, mutates_args={"rstd"})
print(f"   with mutates_args={{'rstd'}}: schema {declared._opoverload._schema}")
register_it = lambda: declared.register_autograd(backward, setup_context=setup_context)
print(f"   register_autograd on it: {error_name(register_it)}")
KERNELS_ON_CPU = False                                    # as on a machine without a GPU or the interpreter
fallback = forward_backward(step, h, a, w, gh, gy)
passed = all(v == "SUCCESS" for v in torch.library.opcheck(rmsnorm_fwd_op, (xt, w, 1e-5)).values()) and \
    all(v == "SUCCESS" for v in torch.library.opcheck(rmsnorm_bwd_op, (gy, h, w, rstd)).values())
KERNELS_ON_CPU = INTERPRET
print(f"   the PyTorch fallback: outputs and gradients within {max(worst(f, e) for f, e in zip(fallback, eager)):.0e} "
      f"of the kernels'; opcheck of both operators passes: {passed}")

print("3. At the boundary: strides and changing sizes")
qkv, wq = randn(64, 3 * 96), randn(96)
q = qkv[:, :96]                                           # the first third of a fused projection's output
with OpLog() as log:
    rmsnorm_forward(q, wq)
print(f"   q = qkv[:, :96], 64 x 96: strides {q.stride()}; the launcher's .contiguous() copied {log.copied:,} bytes, "
      f"R x C x 4 = {64 * 96 * 4:,}")
heads = randn(2, 16, 4 * 24).view(2, 16, 4, 24).transpose(1, 2)   # (B, h, T, d_h), as attention lays out heads
with OpLog() as log:
    rmsnorm_forward(heads, randn(24))
print(f"   heads (B, h, T, d_h) = (2, 4, 16, 24) after transpose(1, 2): strides {heads.stride()}; the launcher's "
      f"reshape copied {log.copied:,} bytes, all {heads.numel():,} x 4")
w_strided = randn(2 * C)[::2]                             # a gain that is a view with stride 2
y_view = torch.empty_like(h)                              # the kernel launched on the view itself
rmsnorm_fwd_kernel[(R,)](h, w_strided, y_view, torch.empty(R), h.stride(0), C, 1e-5, BLOCK=128, ACC=tl.float32)
print(f"   a gain with stride {w_strided.stride()[0]}: largest error of the kernel given the view "
      f"{(y_view - rmsnorm_ref(h, w_strided)).abs().max():.1f}, of the launcher, which copies it, "
      f"{(rmsnorm_forward(h, w_strided)[0] - rmsnorm_ref(h, w_strided)).abs().max():.0e}")
print(f"   defaults: custom operators {torch._functorch.config.custom_op_default_layout_constraint}, Triton kernels "
      f"{torch._inductor.config.triton_kernel_default_layout_constraint}; epilogue fusion into user kernels "
      f"{torch._inductor.config.epilogue_fusion_user_defined_triton_kernel}")
for tags in ((), (torch.Tag.needs_contiguous_strides,)):
    tagged = forward_op(f"rmsnorm_fwd_tags_{len(tags)}", rmsnorm_fwd_fake, tags)
    RECEIVED.clear()
    tagged(xt * 2, w, 1e-5)
    eager_strides = RECEIVED[-1]
    torch._dynamo.reset()
    kernels, _ = inductor_code(lambda x, w: tagged(x * 2, w, 1e-5)[0], xt, w)
    print(f"   x * 2 for the transposed x into an operator tagged {[str(t)[4:] for t in tags] or 'with nothing'}: "
          f"strides {eager_strides} eagerly, {RECEIVED[-1]} compiled; Inductor's kernels {len(kernels)}")
for dynamic in (False, None, True):
    seen = []

    def recording(gm, example_inputs):   # notes whether the rows reach the graph as a number or as a symbol
        h_in = next(n.meta["example_value"] for n in gm.graph.nodes if n.op == "placeholder" and "h" in n.name)
        seen.append(type(h_in.shape[0]).__name__)
        return lookup_backend("aot_eager")(gm, example_inputs)

    torch._dynamo.reset()
    counters.clear()
    compiled = torch.compile(step, backend=recording, dynamic=dynamic, fullgraph=True)
    for rows in (37, 64, 100, 128):
        compiled(randn(rows, C), randn(rows, C), w)
    print(f"   dynamic={str(dynamic):5s}: rows 37, 64, 100, 128 compile {counters['stats']['unique_graphs']} graph(s); "
          f"the rows reach them as {seen}")
```
```output
1. torch.compile meets a kernel launch: h = h + a, then RMSNorm, 37 x 100 in fp32
   Module 5's autograd.Function, fullgraph=False: InternalTorchDynamoError
   Module 5's autograd.Function, fullgraph=True: Unsupported
   torch._dynamo.explain on it: InternalTorchDynamoError
   C++ functions inside Triton's interpreter that Dynamo could not trace: data_ptr, native_specialize_impl
   a Function Dynamo cannot trace: 3 graph(s), 1 break(s); fullgraph=True: Unsupported
   Module 5's Function behind torch.compiler.disable: 1 graph(s), 1 break(s); fullgraph=True: Unsupported
   the custom operator: 1 graph(s), 0 break(s); fullgraph=True: no error
   eager: outputs and gradients within 2e-07 of PyTorch's
   compiled with aot_eager, fullgraph=True: outputs and gradients equal to eager bit for bit: True
   compiled with inductor, fullgraph=True: outputs and gradients equal to eager bit for bit: True
   AOTAutograd's graphs: forward ['add', 'rmsnorm_fwd']; backward ['rmsnorm_bwd', 'add']
   a TorchDispatchMode sees the Function as ['copy_', 'empty', 'empty_like', 'new_empty', 'set_', 'view'], never the kernel; the operator as ['triton_course.rmsnorm_fwd.default']
   triton_op with wrap_triton, eagerly: outputs and gradients equal to the custom operator's: True; compiled: TorchRuntimeError
   Inductor's CPU code for the step in PyTorch: kernels ['cpp_fused_add_mean_mul_pow_rsqrt_0'], operators called []
   Inductor's CPU code for the step in the custom operator: kernels ['cpp_fused_add_0'], operators called ['triton_course.rmsnorm_fwd']
2. The operators' contract, tested
   schemas: triton_course::rmsnorm_fwd(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)
            triton_course::rmsnorm_bwd(Tensor dy, Tensor x, Tensor weight, Tensor rstd) -> (Tensor, Tensor)
   fp16 2 x 17 x 96 in: y float16 (2, 17, 96) strides (1632, 96, 1), 1/rms float32 (34,)
   transposed 37 x 100 in, strides (1, 37): y strides (100, 1); torch.empty_like(x) would have (1, 37)
   opcheck(rmsnorm_fwd), fp32, requiring gradients: schema, autograd_registration, faketensor, aot_dispatch_dynamic pass
   opcheck(rmsnorm_fwd), fp16, 2 x 17 x 96: schema, autograd_registration, faketensor, aot_dispatch_dynamic pass
   opcheck(rmsnorm_fwd), fp32, transposed: schema, autograd_registration, faketensor, aot_dispatch_dynamic pass
   opcheck(rmsnorm_bwd): schema, autograd_registration, faketensor, aot_dispatch_dynamic pass
   gradcheck through both operators, float64, 3 x 8: True
   a fake with 1/rms in x's dtype: opcheck fails {'faketensor': 'output[1]: Dtypes torch.float32 and torch.float16 are not equal!'}
   a fake with y = torch.empty_like(x): opcheck fails {'faketensor': 'output[0]: Stride mismatch! Strides are (100, 1) and (1, 37) (mismatched at 0)!'}
   that second fake under torch.compile with aot_eager, on the transposed x: no error
   that second fake under torch.compile with inductor, on the transposed x: AssertionError
   1/rms written into an argument, mutates_args=(): test_schema fails: Argument rstd is not defined as mutable but was mutated
   with mutates_args={'rstd'}: schema triton_course::write_rstd(Tensor x, Tensor weight, Tensor(a2!) rstd, float eps) -> Tensor
   register_autograd on it: RuntimeError
   the PyTorch fallback: outputs and gradients within 2e-07 of the kernels'; opcheck of both operators passes: True
3. At the boundary: strides and changing sizes
   q = qkv[:, :96], 64 x 96: strides (288, 1); the launcher's .contiguous() copied 24,576 bytes, R x C x 4 = 24,576
   heads (B, h, T, d_h) = (2, 4, 16, 24) after transpose(1, 2): strides (1536, 24, 96, 1); the launcher's reshape copied 12,288 bytes, all 3,072 x 4
   a gain with stride 2: largest error of the kernel given the view 8.2, of the launcher, which copies it, 5e-07
   defaults: custom operators needs_exact_strides, Triton kernels needs_fixed_stride_order; epilogue fusion into user kernels False
   x * 2 for the transposed x into an operator tagged with nothing: strides (1, 37) eagerly, (1, 37) compiled; Inductor's kernels 1
   x * 2 for the transposed x into an operator tagged ['needs_contiguous_strides']: strides (1, 37) eagerly, (100, 1) compiled; Inductor's kernels 1
   dynamic=False: rows 37, 64, 100, 128 compile 4 graph(s); the rows reach them as ['int', 'int', 'int', 'int']
   dynamic=None : rows 37, 64, 100, 128 compile 2 graph(s); the rows reach them as ['int', 'SymInt']
   dynamic=True : rows 37, 64, 100, 128 compile 1 graph(s); the rows reach them as ['SymInt']
```
:::

Module 5's Function does not survive `torch.compile` here: Dynamo walks into Triton's interpreter and fails with an internal error. The stand-in for an untraceable launcher illustrates one recoverable failure on this CPU, three graphs, a break and no `fullgraph=True`, and Module 5's Function behind `torch.compiler.disable` gives one graph and a break. The custom operator compiles into one graph with no break under both backends, with outputs and gradients matching eager mode exactly. The maximum scaled error against PyTorch rounds to $2\times10^{-7}$ for this run. The `triton_op` pair matches in eager mode. Inductor's code shows the price of opacity even on this CPU: one C++ kernel for the step written in PyTorch, against a kernel for the addition and a call to the operator. opcheck passes on both operators for every input tried, gradcheck passes through them, and each of the three mistakes is caught by the test meant for it, while `aot_eager` runs the wrong strides without complaint and Inductor stops at run time. At the boundary the launchers copied a $64\times96$ float32 slice, 24,576 bytes, and all 3,072 elements of the transposed heads, 12,288 bytes; the kernel handed a strided gain read it wrongly, by up to 8.2, and the launcher, which copies it, correctly; the tag made Inductor hand the operator a contiguous input from the same single kernel; and four row counts cost four graphs, two or one.
```check
same(64*96*4, 24576)
same(2*4*16*24, 3072)
same(3072*4, 12288)
same(3*96, 288)
same(4*16*24, 1536)
same(4*24, 96)
```

On a GPU the three versions of the step can be compared directly. With `TRITON_INTERPRET=0` set before the first block runs, this compiles each on one micro-batch of the 124M model, times it and prints an idealised H100 bandwidth estimate, from the example's byte counts. Run it as `TRITON_INTERPRET=0 TORCH_LOGS=output_code python step.py` to read the code Inductor writes. It was not run here; Module 9 explains how to time kernels properly.

```python norun
torch.manual_seed(0)
h, a = torch.randn(65536, 768, device="cuda"), torch.randn(65536, 768, device="cuda")   # the fp32 residual stream
w = torch.randn(768, device="cuda")
R, C = h.shape
opaque = 3 * R * C * 4 + (2 * R * C + C) * 4 + 4 * R     # the addition, then the operator
floor = {"PyTorch": (4 * R * C + C) * 4, "custom_op": opaque, "triton_op": opaque}
for name, fn in (("PyTorch", step_torch), ("custom_op", step), ("triton_op", step_traced)):
    compiled = torch.compile(fn, fullgraph=True)
    ms = triton.testing.do_bench(lambda: compiled(h, a, w), return_mode="median")
    print(f"{name:10s} {ms * 1e3:6.1f} us, roofline on an H100 {floor[name] / 3.35e12 * 1e6:4.0f} us")
```

```bash norun
TRITON_INTERPRET=0 TORCH_LOGS=output_code python step.py 2>&1 | grep -E "def (triton_|rmsnorm)|\.run\(|torch\.ops\.triton_course"
```

What to look for in that output, as PyTorch 2.16's Inductor source writes it (not run here): for the step in PyTorch, one kernel whose name starts `triton_per_fused_`, a persistent reduction over each row of 768; for the custom operator, a pointwise kernel for the addition and a call to the operator through `torch.ops`; for the `triton_op`, the same addition kernel and the kernel's own source under `user_autotune`, its `def` renamed `rmsnorm_fwd_kernel_0` (`_rename_kernel_module_globals` in `codegen/wrapper.py`), launched with `rmsnorm_fwd_kernel_0.run`. Kernel names and fusion choices vary. Inspect the actual reads, writes and saved outputs before attributing the example’s 0.202 GB to the boundary.

## Elsewhere on this site {#elsewhere}

[Pretraining in Practice, Module 3](../pretrain/module_03_EN.html#kernels) explains `torch.compile`'s three stages, what Inductor fuses in a training step and the `TORCH_LOGS` settings that report graph breaks and recompilations, and [its Module 12](../pretrain/module_12_EN.html#recipe) compiles the model and the loss of its capstone run, the setting this lesson's operators must survive. [Systems for AI, Module 5](../ai-systems/module_05_EN.html#fusion) counts what fusion saves, the saving an operator boundary can forfeit, and [its Module 6](../ai-systems/module_06_EN.html#timers) explains why the first, compiling call must be left out of any timing. [Foundation Models, Module 17](../llm/module_17_EN.html#norm) explains RMSNorm and where it sits in a pre-norm block. In this series, Module 1 says when to write a kernel at all and tries `torch.compile` first; Module 2 wrote the forward kernel and Module 5 its backward and the `autograd.Function` this lesson replaces; Module 6's cross-entropy writes its gradient in place, which an operator must declare in `mutates_args`; Module 9 measures kernels on a GPU; Module 11 explains the interpreter's bf16 bug; and Module 12 plugs the library's operators into the 124M model.

## Exercises {#exercises}

:::: exercise Sizes that change during an evaluation {#ex-10-1} ★
An evaluation loop runs the compiled softmax example below on batches of 4 sequences of 16 lengths, 64, 128, …, 1,024, everything else fixed. (a) How many graphs does Dynamo compile with `dynamic=False`, with the default and with `dynamic=True`? What happens to the later lengths with `dynamic=False`, with and without `fullgraph=True`? (b) In training, every micro-batch has 64 sequences except the epoch's last, which has 23. How many graphs does the default compile, and which dimension becomes symbolic? (c) Why might you mark that dimension with `torch._dynamo.mark_dynamic` instead of compiling with `dynamic=True`?
::: solution
(a) With `dynamic=False` every length is a new graph until `recompile_limit`, 8: the first eight lengths compile, and the other eight run eagerly, uncompiled, with a warning in the log, or with `fullgraph=True` raise `FailOnRecompileLimitHit`. With the default, two graphs: the first for length 64 exactly, the second, at 128, with the length symbolic, which serves the other fourteen. With `dynamic=True`, one. (b) Two: the first for 64 sequences, the second, at 23, with the batch dimension symbolic; the length stays fixed. (c) `dynamic=True` may make more sizes and Python floating-point arguments symbolic, including those that never change, as the section on [strides and sizes](#boundary) says; that is why the compute block passes `eps` as a literal. `mark_dynamic` names the one dimension that does, and its docstring promises an error if that dimension turns out to allow only one value. The run below, with a softmax standing in for the model, prints the counts.

```python
import logging
import os

os.environ.setdefault("TRITON_INTERPRET", "1")  # torch.compile imports triton, so this comes first, as in Module 1
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
import torch
import torch._dynamo
from torch._dynamo.utils import counters

torch._logging.set_logs(dynamo=logging.ERROR)   # the recompile_limit warning goes to the log otherwise


def layer(x):                                   # stands for a compiled model: a softmax over the sequence
    return torch.softmax(x, dim=-1) * 2


lengths = range(64, 1025, 64)                   # 16 sequence lengths, 4 sequences each
for dynamic in (False, None, True):
    for fullgraph in (False, True):
        torch._dynamo.reset()
        counters.clear()
        compiled = torch.compile(layer, backend="aot_eager", dynamic=dynamic, fullgraph=fullgraph)
        outcomes = []
        for T in lengths:
            try:
                compiled(torch.ones(4, T))
                outcomes.append("ran")
            except Exception as e:
                outcomes.append(type(e).__name__)
        print(f"dynamic={str(dynamic):5s} fullgraph={str(fullgraph):5s}: {counters['stats']['unique_graphs']} graphs; "
              + ", ".join(f"{outcomes.count(o)} {o}" for o in dict.fromkeys(outcomes)))
torch._dynamo.reset()
counters.clear()
compiled = torch.compile(layer, backend="aot_eager")
for b in (64, 64, 64, 23):                      # the last micro-batch of an epoch is short
    compiled(torch.ones(b, 1024))
print(f"micro-batches of 64, 64, 64 and 23 sequences, default: {counters['stats']['unique_graphs']} graphs")
```
```output
dynamic=False fullgraph=False: 8 graphs; 16 ran
dynamic=False fullgraph=True : 8 graphs; 8 ran, 8 FailOnRecompileLimitHit
dynamic=None  fullgraph=False: 2 graphs; 16 ran
dynamic=None  fullgraph=True : 2 graphs; 16 ran
dynamic=True  fullgraph=False: 1 graphs; 16 ran
dynamic=True  fullgraph=True : 1 graphs; 16 ran
micro-batches of 64, 64, 64 and 23 sequences, default: 2 graphs
```
```check
same(len(range(64, 1025, 64)), 16)
same(min(16, 8), 8)
same(16 - 8, 8)
same(16 - 2, 14)
```
:::
::::

:::: exercise A launcher that does not copy {#ex-10-2} ★★
A slice such as `qkv[:, :C]` has unit steps along each row and rows $3C$ elements apart, a layout the kernel could read as it is. (a) Change the forward kernel and its launcher so that they read $x$ with its own row stride and write a contiguous $y$, avoiding a copy when $x$ can be viewed as a matrix with last stride 1. Must the fake change? (b) For the 124M model's micro-batch in bf16, how many bytes does that save per call, and what does the forward pass then move? (c) Why does the change not help the heads after `transpose(1, 2)`, and what would?
::: solution
(a) The kernel takes two row strides, `x_stride` and `y_stride`, and the launcher keeps `x.reshape(-1, C)`, which is a view for a slice of a wider matrix, copying it only if its last stride is not 1; $y$ is allocated contiguous, as before. The fake does not change: it describes the outputs, and they are what they were, $y$ contiguous and 1/rms in float32 for this exercise’s fp16, bf16 or fp32 inputs. The run below finds no copy for the slice. (b) The copy, $2RC\times2=201{,}326{,}592$ bytes, 60 µs at 3.35 TB/s; the forward pass moves its own 201,590,272 bytes, 0.202 GB, half of what it moved with the copy. (c) After `transpose(1, 2)` consecutive rows of one head, $(b,h,t)$ and $(b,h,t+1)$, are $d$ elements apart, while the first rows of neighbouring heads are $d_h$ apart, so no single stride walks all the rows, and `reshape` must still copy: the run copies all 12,288 bytes. A kernel that takes three strides and computes each row's address from its three indices reads the heads where they are; so does fusing the norm into the kernel that produces or consumes them.

```python
import os

os.environ.setdefault("TRITON_INTERPRET", "1")
os.environ.setdefault("TRITON_DEFAULT_FP_FUSION", "1")
import torch
import torch.nn.functional as F
import triton
import triton.language as tl
from torch.utils._python_dispatch import TorchDispatchMode


@triton.jit
def rmsnorm_fwd_strided_kernel(x_ptr, w_ptr, y_ptr, rstd_ptr, x_stride, y_stride, n_cols, eps,
                               BLOCK: tl.constexpr, ACC: tl.constexpr):
    # Module 2's kernel with separate row strides for x and y; both still step by 1 along a row.
    row = tl.program_id(0).to(tl.int64)   # int64, as in Module 2: row * stride can pass 2^31
    cols = tl.arange(0, BLOCK)
    mask = cols < n_cols
    x = tl.load(x_ptr + row * x_stride + cols, mask=mask, other=0.0).to(ACC)
    w = tl.load(w_ptr + cols, mask=mask, other=0.0).to(ACC)
    rstd = 1 / tl.sqrt(tl.sum(x * x, axis=0) / n_cols + eps)
    tl.store(rstd_ptr + row, rstd)
    tl.store(y_ptr + row * y_stride + cols, (x * rstd * w).to(y_ptr.dtype.element_ty), mask=mask)


def rmsnorm_forward_strided(x, weight, eps=1e-5):
    """y contiguous and 1/rms in float32, as before; x is copied only if its rows are not one stride apart."""
    n_cols = x.shape[-1]
    x2 = x.reshape(-1, n_cols)                 # a view when it can be one, as for a slice of a wider matrix
    if x2.stride(-1) != 1:
        x2 = x2.contiguous()
    y = torch.empty(x2.shape, dtype=x.dtype, device=x.device)
    rstd = torch.empty(x2.shape[0], dtype=torch.float32, device=x.device)
    rmsnorm_fwd_strided_kernel[(x2.shape[0],)](x2, weight.contiguous(), y, rstd, x2.stride(0), y.stride(0), n_cols,
                                               eps, BLOCK=triton.next_power_of_2(n_cols), ACC=tl.float32)
    return y.reshape(x.shape), rstd


class Clones(TorchDispatchMode):               # counts the bytes that clones write
    def __init__(self):
        super().__init__()
        self.copied = 0

    def __torch_dispatch__(self, func, types, args=(), kwargs=None):
        out = func(*args, **(kwargs or {}))
        if func.overloadpacket.__name__ == "clone":
            self.copied += out.numel() * out.element_size()
        return out


g = torch.Generator().manual_seed(0)
qkv, w = torch.randn(64, 3 * 96, generator=g), torch.randn(96, generator=g)
q = qkv[:, :96]
with Clones() as clones:
    y, _ = rmsnorm_forward_strided(q, w)
print(f"slice with strides {q.stride()}: bytes copied {clones.copied}; y strides {y.stride()}; "
      f"largest error {(y - F.rms_norm(q, (96,), w, 1e-5)).abs().max():.0e}")
heads = torch.randn(2, 16, 4 * 24, generator=g).view(2, 16, 4, 24).transpose(1, 2)
with Clones() as clones:
    y, _ = rmsnorm_forward_strided(heads, w[:24])
print(f"heads with strides {heads.stride()}: bytes copied {clones.copied:,}; largest error "
      f"{(y - F.rms_norm(heads, (24,), w[:24], 1e-5)).abs().max():.0e}")
```
```output
slice with strides (288, 1): bytes copied 0; y strides (96, 1); largest error 1e-06
heads with strides (1536, 24, 96, 1): bytes copied 12,288; largest error 1e-06
```
```check
R_, C_ = 65536, 768
same(2*R_*C_*2, 201326592)
rounds(Rational(201326592, 335*10**10)*10**6, "60")
same(2*R_*C_*2 + C_*2 + 4*R_, 201590272)
rounds(Float(201590272)/10**9, "0.202")
rounds(Rational(201590272, 201590272 + 201326592), "0.50")
same(2*4*16*24*4, 12288)
```
:::
::::

:::: exercise Draw the boundary around the fusion {#ex-10-3} ★★★
Design one operator, `add_rmsnorm(h, a, w, eps) -> (h_new, y, rstd)`, that adds the residual and normalises in one kernel. (a) What does its fake return, and what must `setup_context` save? (b) Given gradients $g_h$ for the new $h$ and $dy$ for $y$, derive the gradients of $h$, $a$ and $w$, and say which kernels the backward operator needs. (c) Count the forward bytes for one micro-batch of the 124M model in float32 against the two versions of the compute block, and against the 24 norms of the model. Is the operator worth writing?
::: solution
(a) Assuming float32 inputs of matching residual shapes, return three new contiguous tensors: `h.new_empty(h.shape)` twice, for the sum and for $y$, and one float32 1/rms per row, `h.new_empty(rows, dtype=torch.float32)`, with rows computed from the sizes as before. `setup_context` saves the sum, the gain and 1/rms and marks 1/rms non-differentiable. The backward needs neither $h$ nor $a$ separately, because the norm sees only their sum $s=h+a$.

(b) The new $h$ is $s$ itself and $y=\mathrm{RMSNorm}(s)$, so the gradient reaching $s$ is $g_s=g_h+dx$, with $dx=r\,(g-\hat s\,\overline{g\odot\hat s})$ and $g=dy\odot w$ from Module 5 evaluated at $s$. Since $s=h+a$, both inputs receive it: $dh=da=g_s$. The gain's gradient is unchanged, $dw=\sum_{\text{rows}}dy\odot\hat s$. After handling any non-contiguous upstream gradients, Module 5's backward kernel needs one more pointer, $g_h$, added to $dx$ before the store, and the same second pass for $dw$; the backward function returns the one tensor $g_s$ for both $h$ and $a$.

(c) The operator reads $h$, $a$ and the gain and writes the sum, $y$ and 1/rms: $(4RC+C)\times4+4R=805{,}571{,}584$ bytes, 0.806 GB, 240 µs on an H100. The addition followed by the norm operator moves 1,006,898,176 bytes, so the fused operator saves $4RC=201{,}326{,}592$ bytes per pair, the sum read back by the norm, and 4.83 GB in the 24 pairs of one micro-batch's forward pass, 1.44 ms. Against the assumed fused code for the same step in PyTorch, 805,309,440 bytes, it moves only 1/rms more, 262,144 bytes, which its backward pass can use. The byte model gives no forward advantage over that fusion: the operator is worth writing where the model cannot be compiled, or where its backward kernel beats what Inductor generates, which only a measurement on a GPU can show (Module 9).
```check
R_, C_ = 65536, 768
bw_ = Rational(335, 100)*10**12
op_ = (4*R_*C_ + C_)*4 + 4*R_
same(op_, 805571584)
rounds(Float(op_)/10**9, "0.806")
rounds(op_/bw_*10**6, "240")
opaque_ = 3*R_*C_*4 + (2*R_*C_ + C_)*4 + 4*R_
same(opaque_, 1006898176)
same(opaque_ - op_, 4*R_*C_)
same(4*R_*C_, 201326592)
rounds(Float(24*201326592)/10**9, "4.83")
rounds(24*201326592/bw_*10**3, "1.44")
same(op_ - (4*R_*C_ + C_)*4, 262144)
```
:::
::::

## Check yourself {#quiz}

```quiz
? On a GPU, PyTorch 2.16 compiles a training step with gradients and graph breaks enabled that calls Module 5's `RMSNormFunction`, whose forward method launches a `@triton.jit` kernel. What does Dynamo do?
- [ ] It always breaks the graph at `.apply`, because a Triton launch is opaque
- [x] It traces the Function's forward and backward methods, records the launch as a `triton_kernel_wrapper_mutation` node, and can fall back around the Function for a recoverable tracing failure
- [ ] It runs the kernel on fake tensors to find the output's shape
> Dynamo records a launch of a `JITFunction`; some tracing failures allow eager fallback. Other errors can stop compilation. In the interpreter the kernel is an `InterpretedFunction`, for which Dynamo has no rule, and the compile fails with an internal error.

? What does `torch.library.opcheck`'s `test_faketensor` compare?
- [ ] The fake implementation's outputs with the real ones, value by value
- [x] The sizes, strides, dtype, device, storage offset and `requires_grad` of the outputs, computed on real tensors and on fake ones
- [ ] The schema's mutation annotations with the arguments the function writes
> Fake tensors carry no values to compare. Values under compilation are `test_aot_dispatch_dynamic`'s job, and mutations `test_schema`'s.

? The step in this lesson's experiment is compiled with the default `dynamic=None` and called with 37, 64, 100 and 128 rows. How many graphs does Dynamo compile?
- [ ] 1
- [x] 2
- [ ] 4
> The first call compiles for 37 rows exactly; the second fails its guard and recompiles with the rows as a `SymInt`, a graph that serves 100 and 128 as well. `dynamic=False` would compile four, `dynamic=True` one.
```
