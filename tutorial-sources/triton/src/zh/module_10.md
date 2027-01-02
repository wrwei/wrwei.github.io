---
title: PyTorch 中的 kernel
part: 3
minutes: 90
needs: 本系列模块 1、2 和 5；[预训练实战，模块 3](../pretrain/module_03_ZH.html)
lead: 把 Triton kernel 变成 PyTorch 能理解的算子：torch.compile 能不带图中断地捕获它，自动求导能对它求导，fake 实现为追踪描述它，opcheck 能测试它；然后管好跨越边界的东西，从步长和数据类型，到每次调用都可能变的大小，并看看 Inductor 怎样处理你自己写的 kernel。
goals:
  - 用 `torch.library.custom_op`、`register_fake` 和 `register_autograd` 注册一个 kernel，并把它的反向启动作为第二个算子，使 `torch.compile` 在 `fullgraph=True` 下把它捕获进一张没有中断的图，而模块 5 中包住同一次启动的普通 `autograd.Function` 在这里会在 Dynamo 内部失败；并知道在 GPU 上什么时候 `triton_op` 加 `wrap_triton` 是更好的选择，以及那时 Inductor 看到什么
  - 编写在形状、数据类型、步长和设备上都与真实实现一致、使用符号化大小的 fake 实现，并用 `torch.library.opcheck` 测试它；它能抓住声明为 float16 而不是 float32 的 1/rms 缓冲区、步长跟随转置输入的输出，以及 schema 没有声明的修改
  - 估算本例中算子边界的代价：Inductor 看不到内部的算子使它无法把残差加法融合进归一化，124M 模型中跟在加法之后的 24 个归一化每个多搬运 0.202 GB，在 H100 上每个微批量多花 1.44 ms；把带步长的输入变成连续的，会使 bf16 下 RMSNorm 的前向流量接近翻倍，从 0.202 GB 增加到 0.403 GB；本例的四种行数默认需要两张图，`dynamic=False` 时需要四张，`dynamic=True` 时只需一张
---

到目前为止，本系列的每个 kernel 都是直接从 Python 启动（launch）的。训练代码很少这样运行。预训练实战的综合项目（capstone）用 `torch.compile` 编译它的模型和损失，[它的模块 3](../pretrain/module_03_ZH.html#kernels) 讲解完成这件事的三个阶段：Dynamo 在 Python 字节码运行时读取它，把张量运算记录在一张图中；AOTAutograd 把反向传播和前向传播一起追踪；Inductor 生成融合 kernel，在 GPU 上用 Triton 写成。放进这样一个模型的 kernel 会遇到 Dynamo，而 Dynamo 必须理解它追踪的每一行代码；后续追踪阶段要在不读取张量数据的情况下推断其属性。本课把库中的 RMSNorm 变成 PyTorch 能理解的算子：用 `torch.library.custom_op` 注册，用 fake 实现（fake implementation）为追踪描述它，通过 `register_autograd` 求导，用 `torch.library.opcheck` 测试，并为没有 GPU 的机器提供一个 PyTorch 后备实现。然后处理跨越边界的东西：步长（stride）、数据类型、设备，以及每次调用都可能变的大小。可运行的示例都在本机 CPU 上检验，kernel 在 Triton 的解释器（interpreter）中运行，`torch.compile` 既用它的 `aot_eager` 后端，也用 Inductor 的 C++ 后端。Inductor 在 GPU 上怎样通过 `torch.library.triton_op` 处理 Triton kernel，则以 GPU 代码的形式给出，并从 PyTorch 2.16 的源代码中读出；本系列固定使用 PyTorch 2.16 和 Triton 3.9.0，这两个版本在这里都很要紧。

## `torch.compile` 怎样处理一次启动 {#graph}

Dynamo 符号化地运行一个函数的字节码。它遇到的每个张量运算都成为 FX 图中的一个节点，它所做的每个假设，例如张量的形状或数据类型，都成为一个**守卫**（guard），在此后的每次调用时检查。允许图中断时，遇到不支持的运算可能会结束当前图，用普通的 Python 运行那一段，再在其后开始一张新图：这就是**图中断**（graph break）。它记录的东西都在 **fake 张量**（fake tensor）上运行，即带有形状、数据类型、步长和设备但不带数据的 `FakeTensor`，AOTAutograd 和 Inductor 也是如此。kernel 启动需要数据：它的参数是指向内存的指针。所以一次启动要么是 Dynamo 知道怎样记录的东西，要么位于一个算子内部，这个算子不必运行就能说明自己会返回什么。

Dynamo 怎样处理模块 5 的 `RMSNormFunction`？它并不把 `.apply` 当作黑箱。需要梯度时，PyTorch 2.16 可以把 `autograd.Function` 的前向和反向方法追踪成子图，并把由它们构建的一个新 Function 放进图中（Dynamo 的 `higher_order_ops.py` 中的 `AutogradFunctionApplyVariable`）。在前向方法内部，它先到达启动器（launcher），再到达启动。在 GPU 上，kernel 是一个 `JITFunction`，Dynamo 对它有一条规则（`variables/builder.py`）：启动成为高阶算子 `triton_kernel_wrapper_mutation` 的一个节点，PyTorch 把 kernel 的源代码编译成 Triton IR，找出它向哪些指针参数存储，以便把启动改写成 Inductor 可以重新排序的函数式运算（`triton_kernel_wrap.py` 中的 `identify_accessed_tensors`）。所以在 GPU 上，包住一次启动的普通 Function 可以编译进一张图，前提是 Dynamo 理解启动器的每一行。允许图中断且追踪失败可以恢复时，由于 `AutogradFunctionApplyVariable` 设置了 `_ALLOW_FALLBACK_TO_EAGER`，Dynamo 可以在整个 Function 周围中断图。动手计算用一个替身展示这一点：一个前向方法调用 `torch._dynamo.graph_break()` 的 Function。包住它的那一步变成三张图和一次中断：Function 之前的加法，Function 之后的乘法，以及单独的前向方法自身的代码，Function 在图外运行时，Dynamo 把这段代码当作一个独立的函数来编译；`fullgraph=True` 则拒绝编译。

CPU 解释器的情况有所不同。设置 `TRITON_INTERPRET=1` 时，`@triton.jit` 返回的是 `InterpretedFunction` 而不是 `JITFunction`，Dynamo 对它没有规则。它把 Triton 的解释器当作普通 Python 来追踪，遇到无法追踪的 C++ 函数（它对 `StorageBase.data_ptr` 和 Triton 的 `native_specialize_impl` 发出警告），随后在 `interpreter.py` 中遇到内部错误而停止。动手计算编译一个前置归一化（pre-norm）的步骤，即残差加法 $h\leftarrow h+a$ 之后接模块 5 的 Function，以 `InternalTorchDynamoError` 失败，在 `fullgraph=True` 下以 `Unsupported` 失败；统计图和中断的 `torch._dynamo.explain` 也同样失败。这不是图中断，而是编译失败。把 Function 包在 `torch.compiler.disable` 中，就把它变成一次可以恢复的图中断：加法一张图，一次中断，Function 以 eager 模式运行，但 `fullgraph=True` 仍然拒绝。（动手计算按 `explain` 的中断原因列表统计中断；它的 `graph_break_count` 是图的数目减一，会漏掉后面什么也没有的中断。）

图中断的代价不止一次 Python 调用。图在那里结束，所以它两侧的运算无法融合；AOTAutograd 的反向图在同一处被拆开；要求只有一张图的 `fullgraph=True` 会失败。在 GPU 上，直接调用 kernel 是留在图中的一种受支持的方式，此外 PyTorch 2.16 还有两种包装。[`triton_op` 文档](https://docs.pytorch.org/docs/2.16/library.html#torch.library.triton_op)建议在一般情况下直接调用，以简化代码。如果需要按算子分派，例如配合张量子类或 `TorchDispatchMode` 使用，就用 `torch.library` 包装。正如刚才所见，解释器需要包装。两者的区别在于编译器看到什么：

| | 看得到 kernel | 在这里运行 |
|---|---|---|
| `custom_op` | 否：一个不透明的节点 | 以 eager 模式和编译后都能 |
| `triton_op` + `wrap_triton` | 是 | 只能以 eager 模式 |

`torch.library.custom_op` 把一个 Python 函数注册为算子 `triton_course::rmsnorm_fwd`，Dynamo 把它记录为一个节点，不追踪它的内部实现。下一节构建它。在 `fullgraph=True` 下编译，这一步变成一张没有中断的图，在两种后端下，它的输出和梯度都与 eager 模式在本次测试中完全相等。AOTAutograd 的前向图包含加法和 `rmsnorm_fwd`，反向图包含 `rmsnorm_bwd` 和加法，每个算子都是一个不透明的节点。`TorchDispatchMode`，例如模块 1 的字节计数器，把这个算子看作一个有名字的运算 `rmsnorm_fwd.default`；而对模块 5 的 Function，它只能看到启动器的内存分配，以及在这里解释器对每个张量做的复制，从来看不到 kernel。

`torch.library.triton_op` 建立在 `custom_op` 之上。函数体也用作 fake 实现，因此只能包含 PyTorch 能理解的运算和用 `wrap_triton` 包装的 kernel。编译时，AOTAutograd 可以展开函数体，让 Inductor 逐个处理其中的 kernel 启动。在 PyTorch 2.16 中，`torch.export` 通常保留原来的算子节点。下面是用 `triton_op` 编写的 RMSNorm 前向传播。反向传播使用另一个 `triton_op`，其中有两次包装过的 kernel 启动。与 `custom_op` 一样，二者通过 `register_autograd` 连接。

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

在动手计算中，两个 `triton_op` 都以 eager 模式运行，给出的输出和梯度与自定义算子在本次测试中完全相同；`wrap_triton` 把 `InterpretedFunction` 原样返回。编译时，它们在这里以 `TorchRuntimeError` 失败：函数体在 fake 张量上运行，而解释器无法读取它们的数据。在 GPU 上，Inductor 的输出代码（`TORCH_LOGS=output_code` 会打印它）可能在一个 Inductor 装饰器 `user_autotune` 之下保存 kernel 自己的源代码，启动名称可能是 `rmsnorm_fwd_kernel_0.run`（Inductor 的 `codegen/wrapper.py`）。它周围是 Inductor 自己的 kernel，按它们所带的装饰器命名：逐点（pointwise）kernel 为 `triton_poi_fused_...`；**持久化归约**（persistent reduction）为 `triton_per_fused_...`，它像模块 2 的 kernel 那样把一整行放在一个块中，Inductor 对最内层归约使用的基础阈值是 1,024 个元素（Inductor 的 `choices.py`）；循环遍历整行的归约为 `triton_red_fused_...`。编译器看得到 kernel，不一定就能做融合。用户 kernel 的尾部融合（epilogue fusion）选项在这里默认关闭，只针对满足条件且只有一条 `tl.store` 的 kernel（Inductor 的 `ir.py` 中的 `UserDefinedTritonKernel`）。用 `custom_op` 时，输出代码通过 `torch.ops` 以 `rmsnorm_fwd.default` 调用这个算子，把它当作一个外部 kernel，就像在本机 CPU 上那样。

在本例中，自定义算子阻止了融合。从 PyTorch 代码编译时，这一步的加法和归一化变成一个 kernel：在本机 CPU 上，Inductor 写出单个 C++ kernel，以它融合的运算命名：`add`、`mean`、`mul`、`pow` 和 `rsqrt`。用自定义算子时，它为加法写出 `cpp_fused_add_0`，然后调用算子，算子再把和读回来。

::: example 不透明算子的代价
在预训练实战的 124M 模型中，残差流在自动混合精度（autocast）下保持 float32，所以它的归一化以 float32 运行（[它的模块 3](../pretrain/module_03_ZH.html#kernels)）。取一个微批量（micro-batch），$R=65{,}536$ 个宽为 $C=768$ 的词元（token），共 $RC=50{,}331{,}648$ 个元素。假设两个加数都是 float32，只统计前向传播。一个既做加法又做归一化的 kernel 读取 $h$、$a$ 和增益，写出新的 $h$ 和 $y$：$(4RC+C)\times4=805{,}309{,}440$ 字节，即 0.805 GB，以 H100 的 3.35 TB/s 计需 240 µs。归一化放在算子后面时，加法读两个张量、写一个，$3RC\times4=603{,}979{,}776$ 字节；算子读取和与增益，写出 $y$ 和 1/rms，$(2RC+C)\times4+4R=402{,}918{,}400$ 字节：合计 1.007 GB，需 301 µs，多 25%。差额 $4RC+4R=201{,}588{,}736$ 字节，即 0.202 GB 或 60 µs，是归一化从内存读回的和（融合 kernel 那时还把它放在寄存器（register）中），以及算子写出的 1/rms。模型的 25 个归一化中，有 24 个跟在残差加法之后，例外的是第一个块的第一个归一化，所以一个微批量的前向传播多搬运 4.84 GB，在屋顶线（roofline）上多花 1.44 ms。这一带宽估计假设融合路径省去一次回读和一次辅助量写入。若分支为 bf16，总流量会变。训练时还可能需要为反向传播保存额外的张量。GPU 上究竟能否融合，需要另行验证。练习 10.3 把加法移进算子内部。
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

## 自定义算子 {#custom-op}

`torch.library.custom_op` 把一个带类型提示的 Python 函数变成算子。它的名字形如“namespace::name”；PyTorch 的文档字符串要求用项目的名字作为命名空间，这里是 `triton_course`。类型提示成为算子的 **schema**，即 PyTorch 各个部分都要读取的签名：前向传播的是 `(Tensor x, Tensor weight, float eps) -> (Tensor, Tensor)`。输入可以是张量、数、字符串、数据类型、设备、由张量或数组成的平坦列表，以及这些类型的可选值；算子可以返回一个或多个张量或数。`mutates_args` 列出函数会写入的输入。声明不准确会导致未定义行为。本项目的 RMSNorm 只写新张量，所以 `mutates_args=()`。函数本身就是模块 2 的启动器。注册针对某一设备的实现之前，它就是默认实现。本例假设输入为受支持的浮点类型，增益向量与输入同类型、同设备且每列一个值，行数和列数都大于零，稳定项也大于零。对外部输入要在启动前检查这些条件。fake 实现无法替 eager 调用做检查。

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

算子把 1/rms 作为第二个输出返回。模块 5 的 Function 把它直接保存在 `ctx` 上。这里设置上下文的回调只能看到输入和输出，所以要保存一个中间量而不重新计算，就得把它作为输出返回。它是内部辅助量。用 [`ctx.mark_non_differentiable`](https://docs.pytorch.org/docs/2.16/generated/torch.autograd.function.FunctionCtx.mark_non_differentiable.html) 标明这一点，可防止调用方沿这个输出请求反向公式没有实现的梯度。反向回调仍需接收这个位置的占位梯度。本例支持对归一化输出求一阶导数。

用 `register_fake` 注册的 **fake 实现**，在 fake 张量上根据输入的元数据推导输出的元数据。无论输入是什么布局，启动器返回的 $y$ 都是连续的，因为它在 kernel 运行之前复制不连续的输入；1/rms 每行一个数，类型为 `ACC`，即 float32，对 float64 输入则为 float64。`x.new_empty(x.shape)` 给出一个在 $x$ 的设备上、与 $x$ 数据类型相同的连续张量。大小可以是**符号化的**（symbolic），即代表每次调用都可能变的大小的 `SymInt`（第三节），所以 fake 实现用它们做计算，而从不询问它们的值；`torch._check` 陈述一个对符号化大小也成立的前提条件。输出大小取决于数据的算子，例如 `nonzero`，从 `new_dynamic_size()` 得到一个新符号，这是 `torch.library.get_ctx()` 的一个方法。没有 fake 实现时，编译这个算子可能会失败，报 `TorchRuntimeError`：“There was no fake impl registered”。

`register_autograd(backward, setup_context=...)` 给算子它的梯度。`setup_context(ctx, inputs, output)` 在前向算子之后运行，用 `ctx.save_for_backward` 保存反向传播需要的东西，这里是 $x$、增益和 1/rms；`backward(ctx, dy, drstd)` 为每个输出接收一个梯度，为每个输入返回一个梯度，含义与模块 5 的 `backward` 相同：$dx$、$dw$，以及给 `eps` 的 None。传入梯度的步长没有保证。我们的 kernel 假设梯度连续，因此 `rmsnorm_backward` 会在必要时复制出连续张量。两个回调都必须支持追踪。AOTAutograd 在 fake 张量上分派来追踪反向传播，可能看不到未经包装的 Triton 启动，详见 `wrap_triton` 文档。这里把反向启动写成第二个算子 `triton_course::rmsnorm_bwd`，有它自己的 fake 实现。在 AOTAutograd 的反向图中，它是节点 `rmsnorm_bwd`。

[`torch.library.opcheck(op, args)`](https://docs.pytorch.org/docs/2.16/library.html#torch.library.opcheck) 默认运行四项测试来检查注册。

- `test_schema`：实现遵守 schema 的承诺：它修改的恰好是 schema 所说的东西，并返回新张量，而不是已有的张量或它们的视图；
- `test_autograd_registration`：对需要梯度的输入，自动求导（autograd）公式注册在它该在的地方，即通过 `register_autograd` 注册；
- `test_faketensor`：fake 实现存在且正确：它在真实张量和 fake 张量上分别运行算子，比较输出的大小、步长、数据类型、设备、存储偏移和 `requires_grad`，步长只在长度大于 1 的维度上比较（`fake_utils.py` 中的 `CrossRefFakeMode`）；
- `test_aot_dispatch_dynamic`：算子经 AOTAutograd 以动态形状编译后，给出与 eager 模式相同的输出，有梯度时也给出相同的梯度。

带梯度的算子需要两种测试。opcheck 检查 `torch.library` 的注册方式，gradcheck 则用数值导数检验反向公式。前向算子在需要梯度的 float32 输入、三维的 float16 输入和转置视图上通过全部四项测试，反向算子在 float32 输入上通过，在 float64 下，经过两个算子的 gradcheck 也通过。fake 实现中两个看似合理的错误会被 `test_faketensor` 抓住。让 1/rms 取输入数据类型的 fake 实现，对 float16 输入是错的：“Dtypes torch.float32 and torch.float16 are not equal!”。返回 `torch.empty_like(x)` 的 fake 实现对转置输入是错的，因为 `empty_like` 保留稠密输入的布局，而启动器不保留：“Stride mismatch! Strides are (100, 1) and (1, 37)”。没有 opcheck，第二个错误要么很晚才被发现，要么永远发现不了：用 `aot_eager` 的 `torch.compile` 运行它毫无怨言，而 Inductor 生成的代码会对照 fake 实现检查算子的每个输出，用的是一行 `assert_tensor_metadata(buf1, ...)`，其中写着 fake 实现给出的形状 (37, 100) 和步长 (1, 37)，到运行时真实步长原来是 (100, 1)，它就以 `AssertionError` 停下。一个把 1/rms 写进传给它的缓冲区、却声明 `mutates_args=()` 的函数，通不过 `test_schema`：“Argument rstd is not defined as mutable but was mutated”。用 `mutates_args={"rstd"}` 声明后，它的 schema 把这个参数注明为被写入的，`Tensor(a2!) rstd`，而 `register_autograd` 以 `RuntimeError` 拒绝它：该接口要求算子不修改输入，所以原地 kernel，例如把梯度写在 logits 上的模块 6 的交叉熵，不能成为一个带自己反向传播的算子。

最后一块是 CPU 后备实现。`register_kernel(device_type)` 给某一种设备它自己的实现，优先于默认实现。库中的算子只在开着解释器时（本系列就是这样）才在 CPU 张量上运行 kernel，否则运行 PyTorch 自己的运算，所以同一个模型在既没有 GPU、也不用 Triton 解释器的机器上也能运行：

```python norun
@rmsnorm_fwd_op.register_kernel("cpu")
def _(x, weight, eps):
    if KERNELS_ON_CPU:                                    # True with TRITON_INTERPRET=1
        return rmsnorm_forward(x, weight, eps)
    return rmsnorm_forward_torch(x, weight, eps)          # PyTorch, with the kernel's dtypes and layout
```

后备实现也必须遵守 fake 实现的承诺：`rmsnorm_forward_torch` 像启动器一样，在计算之前把输入变成连续的，使输出具有相同的步长，并把 1/rms 保存为 `ACC` 类型。关掉 kernel 时，这一步的输出和梯度相对 kernel 结果的最大归一化误差（每个张量的最大绝对差除以参考张量的最大绝对值）经舍入为 $2\times10^{-7}$，opcheck 在两个算子上都通过。

::: example fake 实现必须返回什么
形状为 (2, 17, 96) 的 float16 输入有 $2\times17=34$ 行，每行 96 个元素。它的步长是 (1632, 96, 1)，因为沿第一个轴走一步要跳过 $17\times96=1{,}632$ 个元素。启动器返回形状和步长都相同的 float16 的 $y$，以及 float32 的 1/rms，34 个数，136 字节。fake 实现必须恰好返回这些，opcheck 会逐一比较。再取一个 $100\times37$ 的 float32 张量并转置它：得到一个步长为 (1, 37) 的 $37\times100$ 视图，它的行不是连续的。启动器先把它复制成一个连续的 $37\times100$ 张量，所以 $y$ 的步长是 (100, 1)。`torch.empty_like(x)` 会给出 (1, 37)：同样的 3,700 个元素、14,800 字节，换了一种顺序，按行读取 $y$ 的 kernel 会读错。两个步长都与启动器的不同，所以测试报告在第 0 维不匹配。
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

## 步长、设备与变化的大小 {#boundary}

kernel 按作者假定的步长对内存做索引。RMSNorm 的 kernel 在 `row * stride + cols` 处读取第 $i$ 行的第 $j$ 个元素：沿一行步长为 1，行与行之间相隔一个步长。许多到达归一化的张量并非如此。融合投影输出的一个切片 `qkv[:, :96]`，行与行相隔 288 个元素；注意力的各个头经过 `.view(B, T, h, d_h).transpose(1, 2)` 之后（预训练实战的模型就是这样排布它们的），相邻的行之间根本没有统一的步长；模块 5 还遇到过步长为 (0, 0) 的梯度。启动器通过复制来处理所有这些情况：`.contiguous()` 复制切片，`reshape` 复制各个头，都只在必要时才复制。动手计算用一个 `TorchDispatchMode` 统计复制：$64\times96$ 的 float32 切片为 24,576 字节，每个元素一次；头则是全部 12,288 字节。复制把每个元素读一次、写一次，每个元素 $e$ 字节时共 $2RCe$ 字节，与归一化本身的流量相近。增益也是张量：kernel 以单位步长读取它，所以把增益的非连续视图交给 kernel，会一声不响地给出错误结果，在动手计算中误差最大达 8.2；库中的启动器像模块 2 的启动器一样，先复制它。

在 `torch.compile` 下，Inductor 决定它产生的张量的布局，而每个算子上的**布局约束**（layout constraint）说明这个算子接受什么。对自定义算子，PyTorch 2.16 的默认值是 `needs_exact_strides`，动手计算从配置中把它打印了出来：算子收到的步长与它在 eager 模式下会收到的完全相同，所以它自己的复制仍然存在。打上 `needs_contiguous_strides` 标签（`torch.Tag` 之一）后，它收到的是连续的输入，而当 Inductor 自己产生某个输入时，它有机会一开始就把这个输入写成连续的：在动手计算中，对转置的 $x$ 计算的 `x * 2` 到达默认算子时步长为 (1, 37)，到达打了标签的算子时为 (100, 1)，两种情况都只生成一个 kernel，所以算子的 `.contiguous()` 什么也不复制。对 Inductor 看得到的 Triton kernel，即通过 `triton_op` 或在 GPU 上直接启动的 kernel，默认值是 `needs_fixed_stride_order`：步长的顺序与 eager 模式相同，步长本身则不一定相同。

::: example 连续副本的代价
假设对一个微批量做归一化，$R=65{,}536$ 行，每行 $C=768$ 个元素，输入是非连续的 bf16 张量，增益向量连续且为 bf16（124M 模型的归一化以 float32 运行，这会使下面每个以 $RC$ 计的字节数翻倍，但不改变它们的比值）。复制读写 $RC=50{,}331{,}648$ 个 2 字节的元素，$2RC\times2=201{,}326{,}592$ 字节，以 3.35 TB/s 计需 60 µs。归一化自身的前向传播搬运 $2RCe+Ce+4R=201{,}590{,}272$ 字节：读入 $x$ 和增益，写出 $y$ 以及每行一个 float32 的 1/rms。加上复制，算子搬运 402,916,864 字节，0.403 GB 对 0.202 GB，120 µs 对 60 µs：同样的结果，近两倍的流量。像练习 10.2 那样接受行步长，就去掉了切片的复制；给算子打上 `needs_contiguous_strides` 标签，也可能在 Inductor 产生输入时省去复制。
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

数据类型和设备跨越的是同一道边界。算子接受 kernel 所接受的一切，这在模块 2 和 5 中测试过：它们以 `ACC` 计算，在存储时转换成输出类型；bf16 输入在加载后立即加宽，因为解释器对某些 bf16 运算的处理有误（模块 11）；fake 实现说明 1/rms 保持 float32，在 gradcheck 下为 float64。fake 实现用 `new_empty` 在输入所在的设备上创建输出，opcheck 的文档字符串要求在算子支持的每种设备上都运行一遍。

大小变化时，若缓存里没有一张图满足守卫条件，就可能触发**重新编译**（recompilation）。[`torch.compile`](https://docs.pytorch.org/docs/2.16/generated/torch.compile.html) 的 `dynamic` 参数设为 `True` 时，会从一开始尝试用符号化的大小，但某些运算仍可能要求特化。设为 `False` 时按大小特化，默认值 `None` 则会在重新编译时尝试泛化。动手计算在 37、64、100 和 128 行上运行这一步。`dynamic=False` 时它编译四张图；默认时编译两张，第一张恰好针对 37 行，第二张把行数作为 `SymInt`；`dynamic=True` 时编译一张，从一开始就是符号化的。符号化的大小以 `SymInt` 的形式到达 fake 实现，这就是 fake 实现必须用大小做计算、而不能检验它们的值的原因。在编译后的函数第一次运行之前调用 `torch._dynamo.mark_dynamic(x, 0)`，可以让某一个维度从一开始就是符号化的。

编译次数达到 `recompile_limit`（Dynamo 的 `config.py` 中为 8）之后，本例中不满足任何已缓存图守卫条件的新大小以 eager 模式运行，在 `fullgraph=True` 下则抛出 `FailOnRecompileLimitHit`（练习 10.1）。`dynamic=True` 时，Dynamo 还可能把 Python 浮点参数符号化，而从变量或默认参数到达算子 `float` 参数的浮点数必须重新特化，这会让追踪重新开始（日志中报告“Restarting analysis”）；这一步把 `eps` 作为字面量传入。对它通过 `triton_op` 追踪的 kernel，PyTorch 把每个由大小算出的 `tl.constexpr` 参数都特化，例如由 `triton.next_power_of_2` 算出的 `BLOCK`，因为反正 Triton 必须为每个值编译一个新 kernel（`triton_kernel_wrap.py` 中的注释“Specialize tl.constexpr args in user-defined triton kernels”）：若宽度变化导致块大小改变，就可能需要新图。在 `custom_op` 后面，启动器在运行时看到的是真实的大小，而 Triton 自己的缓存也以同样的 constexpr 作为编译好的 kernel 的键。

::: compute 一个算子：编译、测试，以及带步长的输入
第一个代码块是本项目 `kernels.py` 中本课需要的部分：`acc_type` 和 `torch_dtype`；模块 2 中 RMSNorm 的前向 kernel、启动器和参照实现；以及模块 5 中它的反向 kernel、启动器和 `autograd.Function`，与库中一致。本课新增的有：PyTorch 后备实现 `rmsnorm_forward_torch` 和 `rmsnorm_backward_torch`，写成返回与 kernel 相同的数据类型和布局；两个自定义算子，连同它们的 fake 实现、CPU 实现和自动求导注册；用 `wrap_triton` 写成 `triton_op` 的同一对算子；前置归一化步骤（残差加法和 RMSNorm）的三个版本，分别经由算子、经由模块 5 的 Function，以及用 PyTorch 写成；以及一些辅助函数，分别用来运行前向和反向传播、给出异常的名字、捕获 AOTAutograd 的图、列出 Inductor 代码中的 kernel，以及记录 `TorchDispatchMode` 看到的算子和复制的字节数。`triton_op` 自己启动 kernel，所以它们像启动器一样复制带步长的增益。第二个代码块打印：(1) `torch.compile` 怎样处理 Function、不可追踪启动器的替身、`torch.compiler.disable` 后面的 Function 以及自定义算子，两种后端都试，以及 Inductor 在本机 CPU 上写出的代码；(2) 用 opcheck 和 gradcheck 测试的算子约定、opcheck 抓住的三个错误，以及后备实现；(3) 边界上的步长和变化的大小。Inductor 的缓存热了之后，运行约需 15 秒；在一台机器上第一次运行还要再多约 15 秒，几乎全部用于编译；它不打印计时。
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

在这里，模块 5 的 Function 经不住 `torch.compile`：Dynamo 走进 Triton 的解释器，以内部错误失败。不可追踪启动器的替身在这台 CPU 上演示了一种可以恢复的追踪失败：三张图、一次中断，不能用 `fullgraph=True`；而模块 5 的 Function 放在 `torch.compiler.disable` 后面，给出一张图和一次中断。自定义算子在两种后端下都编译成一张没有中断的图，输出和梯度与 eager 模式完全相等，相对于 PyTorch 结果的最大归一化误差经舍入为 $2\times10^{-7}$；两个 `triton_op` 以 eager 模式运行时也是如此。即便在本机 CPU 上，Inductor 的代码也显示了不透明的代价：用 PyTorch 写成的这一步只有一个 C++ kernel，而用算子时是一个加法 kernel 加上一次对算子的调用。opcheck 在尝试过的每种输入上都通过了两个算子，经过它们的 gradcheck 也通过了，三个错误各自被针对它的测试抓住，而 `aot_eager` 一声不吭地带着错误的步长运行，Inductor 则在运行时停下。在边界上，启动器复制了 $64\times96$ 的 float32 切片，24,576 字节，以及转置后的头的全部 3,072 个元素，12,288 字节；拿到带步长增益的 kernel 把它读错了，误差最大达 8.2，而复制它的启动器读得正确；标签让 Inductor 从同一个单独的 kernel 交给算子一个连续的输入；四种行数分别花费四张、两张或一张图。
```check
same(64*96*4, 24576)
same(2*4*16*24, 3072)
same(3072*4, 12288)
same(3*96, 288)
same(4*16*24, 1536)
same(4*24, 96)
```

在 GPU 上，可以直接比较这一步的三个版本。在第一个代码块运行之前设置 `TRITON_INTERPRET=0`，下面的代码就会在 124M 模型的一个微批量上编译每个版本，为它计时，并根据例题中的字节数打印理想化的 H100 带宽时间估计。用 `TRITON_INTERPRET=0 TORCH_LOGS=output_code python step.py` 运行它，就能读到 Inductor 写出的代码。这里没有运行它；模块 9 讲解如何正确地为 kernel 计时。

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

按 PyTorch 2.16 的 Inductor 源代码的写法，在那份输出中应当看到（这里没有运行）：对用 PyTorch 写成的这一步，一个名字以 `triton_per_fused_` 开头的 kernel，即对每行 768 个元素的持久化归约；对自定义算子，一个做加法的逐点 kernel，以及一次通过 `torch.ops` 对算子的调用；对 `triton_op`，同样的加法 kernel，以及 `user_autotune` 之下 kernel 自己的源代码，它的 `def` 被改名为 `rmsnorm_fwd_kernel_0`（`codegen/wrapper.py` 中的 `_rename_kernel_module_globals`），用 `rmsnorm_fwd_kernel_0.run` 启动。kernel 名称和融合选择会变化。先核对实际读写和保存的输出，再判断边界是否真的增加了例题中的 0.202 GB 流量。

## 本站相关内容 {#elsewhere}

[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 讲解 `torch.compile` 的三个阶段、Inductor 在训练步中融合什么，以及报告图中断和重新编译的 `TORCH_LOGS` 设置；[它的模块 12](../pretrain/module_12_ZH.html#recipe) 编译其综合项目运行中的模型和损失，这正是本课的算子必须经受住的场景。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion) 统计融合节省了什么，也就是算子边界可能丢掉的那份节省；[它的模块 6](../ai-systems/module_06_ZH.html#timers) 解释为什么第一次、要编译的那次调用必须排除在任何计时之外。[基础模型与预训练，模块 17](../llm/module_17_ZH.html#norm) 解释 RMSNorm 以及它在前置归一化块中的位置。在本系列中，模块 1 讨论什么时候才值得写 kernel，并先试 `torch.compile`；模块 2 写了前向 kernel，模块 5 写了它的反向 kernel 和本课所取代的 `autograd.Function`；模块 6 的交叉熵原地写出梯度，算子必须在 `mutates_args` 中声明这一点；模块 9 在 GPU 上测量 kernel；模块 11 解释解释器的 bf16 缺陷；模块 12 把库中的算子接入 124M 模型。

## 练习 {#exercises}

:::: exercise 评估中变化的大小 {#ex-10-1} ★
一个评估循环在 batch 上运行下方编译后的 softmax 示例，每个 batch 有 4 个序列，长度有 16 种：64、128、……、1,024，其他一切固定。(a) `dynamic=False`、默认值和 `dynamic=True` 时，Dynamo 各编译多少张图？`dynamic=False` 时，带与不带 `fullgraph=True`，后面的长度会怎样？(b) 训练时，每个微批量有 64 个序列，只有一轮（epoch）中的最后一个微批量有 23 个。默认设置编译多少张图？哪个维度变成符号化的？(c) 为什么你可能会用 `torch._dynamo.mark_dynamic` 指定那个维度，而不是用 `dynamic=True` 编译？
::: solution
(a) `dynamic=False` 时，每种长度都是一张新图，直到 `recompile_limit`，即 8：前八种长度编译，其余八种以 eager 模式运行，不经编译，日志中有一条警告；在 `fullgraph=True` 下则抛出 `FailOnRecompileLimitHit`。默认设置时为两张图：第一张恰好针对长度 64，第二张在 128 时编译，长度是符号化的，它服务其余十四种长度。`dynamic=True` 时为一张。(b) 两张：第一张针对 64 个序列，第二张在 23 时编译，batch 维度是符号化的；长度保持固定。(c) `dynamic=True` 可能把更多维度和 Python 浮点参数符号化，包括那些从不改变的，正如[步长与大小](#boundary)一节所说；所以动手计算把 `eps` 作为字面量传入。`mark_dynamic` 只指定那个会变的维度，它的文档字符串承诺，如果这个维度最后只允许一个值，就会报错。下面的运行用一个 softmax 代替模型，打印这些计数。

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

:::: exercise 不复制的启动器 {#ex-10-2} ★★
像 `qkv[:, :C]` 这样的切片，沿每一行步长为 1，行与行相隔 $3C$ 个元素，kernel 可以按原样读取这种布局。(a) 修改前向 kernel 及其启动器，使它们读取 $x$ 时使用它自己的行步长，并写出连续的 $y$，当 $x$ 可视作最后一个步长为 1 的矩阵时免去复制。fake 实现必须改变吗？(b) 对 bf16 下 124M 模型的微批量，这样每次调用节省多少字节？前向传播此时搬运多少？(c) 为什么这个改动对 `transpose(1, 2)` 之后的头没有帮助？什么办法有帮助？
::: solution
(a) kernel 接受两个行步长 `x_stride` 和 `y_stride`，启动器保留 `x.reshape(-1, C)`，对更宽矩阵的切片来说它是一个视图，只在它的最后一个步长不为 1 时才复制；$y$ 像以前一样分配为连续的。fake 实现不变：它描述的是输出，而输出和原来一样，$y$ 是连续的，本练习限于 fp16、bf16 或 fp32 输入，1/rms 是 float32。下面的运行发现切片没有被复制。(b) 节省的是复制，$2RC\times2=201{,}326{,}592$ 字节，以 3.35 TB/s 计为 60 µs；前向传播只搬运它自己的 201,590,272 字节，即 0.202 GB，是带复制时的一半。(c) `transpose(1, 2)` 之后，同一个头的相邻两行 $(b,h,t)$ 和 $(b,h,t+1)$ 相隔 $d$ 个元素，而相邻两个头的第一行相隔 $d_h$ 个元素，所以没有一个统一的步长能走遍所有行，`reshape` 仍然必须复制：这次运行复制了全部 12,288 字节。接受三个步长、由每行的三个索引算出其地址的 kernel，可以就地读取各个头；把归一化融合进产生或使用它们的 kernel 也可以。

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

:::: exercise 让边界把融合包在里面 {#ex-10-3} ★★★
设计一个算子 `add_rmsnorm(h, a, w, eps) -> (h_new, y, rstd)`，在一个 kernel 中加上残差并做归一化。(a) 它的 fake 实现返回什么？`setup_context` 必须保存什么？(b) 给定新 $h$ 的梯度 $g_h$ 和 $y$ 的梯度 $dy$，推导 $h$、$a$ 和 $w$ 的梯度，并说明反向算子需要哪些 kernel。(c) 对 float32 下 124M 模型的一个微批量，统计前向传播的字节数，与动手计算中的两个版本比较，并按模型的 24 个归一化计算。这个算子值得写吗？
::: solution
(a) 假定输入为 float32，残差相加的两个张量形状一致。返回三个新的连续张量：两次 `h.new_empty(h.shape)`，分别给和与 $y$；以及每行一个 float32 的 1/rms，`h.new_empty(rows, dtype=torch.float32)`，其中 rows 像以前一样由大小算出。`setup_context` 保存和、增益与 1/rms，并将 1/rms 标为不可求导。反向传播既不需要单独的 $h$，也不需要单独的 $a$，因为归一化只看到它们的和 $s=h+a$。

(b) 新的 $h$ 就是 $s$ 本身，$y=\mathrm{RMSNorm}(s)$，所以到达 $s$ 的梯度是 $g_s=g_h+dx$，其中 $dx=r\,(g-\hat s\,\overline{g\odot\hat s})$，$g=dy\odot w$，取自模块 5，在 $s$ 处求值。由于 $s=h+a$，两个输入都得到它：$dh=da=g_s$。增益的梯度不变，$dw=\sum_{\text{行}}dy\odot\hat s$。先处理可能不连续的上游梯度。模块 5 的反向 kernel 需要多一个指针 $g_h$，在存储之前把它加到 $dx$ 上，求 $dw$ 的第二遍保持不变；反向函数为 $h$ 和 $a$ 返回同一个张量 $g_s$。

(c) 这个算子读取 $h$、$a$ 和增益，写出和、$y$ 与 1/rms：$(4RC+C)\times4+4R=805{,}571{,}584$ 字节，即 0.806 GB，在 H100 上需 240 µs。加法之后接归一化算子搬运 1,006,898,176 字节，所以融合的算子每一对节省 $4RC=201{,}326{,}592$ 字节，即归一化读回的和；一个微批量的前向传播中有 24 对，共节省 4.83 GB，1.44 ms。与假设的融合实现相比（805,309,440 字节），它只多搬运 1/rms，262,144 字节，而这是它的反向传播可以利用的。只看这个流量模型，它在前向传播上没有优势：这个算子值得写的场合，是模型无法编译的时候，或者它的反向 kernel 胜过 Inductor 生成的代码的时候，而后者只有在 GPU 上测量才能看出（模块 9）。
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

## 自测 {#quiz}

```quiz
? 在 GPU 上，PyTorch 2.16 在需要梯度并允许图中断时，编译一个调用模块 5 的 `RMSNormFunction` 的步骤，该 Function 的前向方法启动一个 `@triton.jit` kernel。Dynamo 会怎样做？
- [ ] 它总是在 `.apply` 处中断图，因为 Triton 启动是不透明的
- [x] 它追踪 Function 的前向和反向方法，把启动记录为一个 `triton_kernel_wrapper_mutation` 节点；若出现可恢复的追踪失败，可以在整个 Function 周围中断图
- [ ] 它在 fake 张量上运行 kernel，以求出输出的形状
> Dynamo 会记录 `JITFunction` 的启动；有些追踪失败可以回退到 eager 模式，另一些错误则会中止编译。在解释器中，kernel 是 `InterpretedFunction`，Dynamo 对它没有规则，编译以内部错误失败。

? `torch.library.opcheck` 的 `test_faketensor` 比较什么？
- [ ] fake 实现的输出与真实输出，逐个值比较
- [x] 分别在真实张量和 fake 张量上算出的输出的大小、步长、数据类型、设备、存储偏移和 `requires_grad`
- [ ] schema 的修改标注与函数写入的参数
> fake 张量不带可供比较的值。编译下的数值由 `test_aot_dispatch_dynamic` 负责，修改由 `test_schema` 负责。

? 本课实验中的步骤用默认的 `dynamic=None` 编译，并以 37、64、100 和 128 行调用。Dynamo 编译多少张图？
- [ ] 1
- [x] 2
- [ ] 4
> 第一次调用恰好针对 37 行编译；第二次通不过守卫，以行数为 `SymInt` 重新编译，这张图也服务 100 行和 128 行。`dynamic=False` 会编译四张，`dynamic=True` 只编译一张。
```
