---
title: "综合项目：一个更快的 124M 模型"
part: 3
minutes: 95
needs: 本系列模块 5 到 10；[预训练实战，模块 3](../pretrain/module_03_ZH.html) 和 [12](../pretrain/module_12_ZH.html)
lead: 用一个开关把本系列的 kernel 放进预训练实战的 124M 模型，从每个算子到三个训练步逐级检验替换前后的结果，并在租用 H100 之前，根据屋顶线模型估算它的得失。
goals:
  - 把每对 kernel 注册为一个 `torch.library.custom_op`，带有 fake 实现、可追踪的反向传播规则，并在自动混合精度会做转换的地方带有自动混合精度规则，全部置于一个保留每个参数名字的 `use_triton` 开关之后，使 `torch.compile` 把模型追踪成一张图，检查点也能加载进任一版本
  - 在 fp32 下自底向上检验替换前后的结果：先是每个算子，对照 PyTorch 和 `torch.library.opcheck`；然后是相同权重下模型的损失和全部 20 个梯度，误差在 1e-5 以内；再是三个 AdamW 步，损失到小数点后四位都相同；并知道哪些检查只有 GPU 能做
  - 在 H100 的屋顶线模型上逐个部分核算 124M 模型的一个训练步：eager 模式 220 ms，编译后 86 ms，使用按原样编写的 kernel 为 98 ms；并解释为什么相对于编译后的 PyTorch，这些 kernel 赢得的主要是损失的内存，从 14.8 GB 降到 0.36 GB，外加编译无法融合的东西，例如注意力内部的 RoPE
---

前十一课编写了各个 kernel，并逐一做了测试。本课让其中四个在预训练实战所训练的模型中投入使用：它的 124M 解码器，有 12 层、宽度 768，12 个宽 64 的头，宽 2,048 的 SwiGLU MLP，每个子层之前一个 RMSNorm，RoPE，1,024 的上下文，以及与 50,304 行的嵌入绑定的输出层（[预训练实战，模块 4](../pretrain/module_04_ZH.html#model)）。RMSNorm（模块 2 和 5）、SwiGLU 的激活（模块 1 和 5）、FlashAttention 的前向和反向传播（模块 7 和 8）以及融合线性交叉熵（fused linear cross-entropy；模块 6）在一个开关之后替换掉 PyTorch 中与之对应的实现。一个团队是否采用它们，取决于两个问题。它还是同一个模型吗？本页检验的运行以玩具规模回答这个问题，从每个算子一直到三个训练步，本页还列出了运行当天 GPU 必须补上的检查。它更快吗？我们用屋顶线模型（roofline）估算完整模型在 H100 上的一步。在下文的假设下，这些 kernel 比 eager 模式的 PyTorch 快，且能节省显存，但用时超过理想化的编译基线。实际表现仍需测量。本页最后给出一个针对一块 H100 的基准测试、对预训练实战训练脚本的修改，以及一份运行当天的检查清单。

## 一个开关，四个算子 {#swap}

基线是编译后的代码。预训练实战的配方用 `torch.compile` 编译模型和损失（[模块 12](../pretrain/module_12_ZH.html#recipe)），所以 kernel 必须在不打断编译器的前提下进入模型，然后还必须胜过编译器本来会生成的代码。模块 10 指明了入口：**自定义算子**（custom op）。`torch.library.custom_op` 把一个 Python 函数变成一个算子，PyTorch 像分派自己的算子一样分派它。编译器不看它的内部，而是绕着它追踪，仍在一张图中。三项注册使它完整。`register_fake` 根据输入的形状、dtype 和步长算出输出的形状、dtype 和步长，使 `torch.compile` 能用 **fake 张量**（fake tensor）追踪这个算子而不启动任何东西；fake 张量只携带元数据，不携带数据。`register_autograd` 给出反向传播的公式，它的 `setup_context` 决定前向传播保留什么。前三个算子的反向公式又调用第二个自定义算子，即反向 kernel 的算子，这样编译器也能用 fake 张量追踪反向传播，而不会遇到在一个不含数据的张量上启动 kernel 的情况。对 RMSNorm，按动手计算中的定义：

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

库中的启动器照原样调用；原先由模块 5 用 `torch.autograd.Function` 包装它们，现在改由这些算子包装。均方根的倒数和注意力的对数指数和都是辅助输出，标记为不可求导。SwiGLU 和注意力遵循同样的模式：

| 算子 | 输入 → 输出 | 为反向传播保留 |
|---|---|---|
| `rmsnorm_fwd` | $x$、$w$ → $y$、$1/\mathrm{rms}$ | $x$、$w$、$1/\mathrm{rms}$ |
| `swiglu_fwd` | $a$、$b$ → out | $a$、$b$ |
| `flash_fwd` | $Q$、$K$、$V$ → $O$、$L$ | $Q$、$K$、$V$、$O$、$L$ |
| `linear_cross_entropy` | $x$、$W$、目标 → 损失、CE、$dx$、$dW$ | $dx$、$dW$ |

损失需要做一个选择。模块 6 的原地 kernel 把梯度写在 logits 上。自定义算子可以声明它会修改一个输入，但那样它就不能有自动求导公式：PyTorch 2.16 以“Cannot register autograd formula for non-functional operator”拒绝（`torch/_library/custom_ops.py`），而函数式的版本必须先复制 logits，这又把节省下来的内存还了回去。融合线性交叉熵原本就是函数式的。它接受隐状态、输出矩阵和目标，返回损失、交叉熵，以及它在途中算出的两个梯度，`setup_context` 保留这两个梯度。`setup_context` 还把后三个输出标为不需要梯度，就像库中的 Function 对交叉熵所做的那样：否则，从交叉熵开始的反向传播会不报任何错误地返回零。反向公式只是把两个梯度乘以传入的梯度。库中的自动求导 Function 在传入的梯度为 1 时跳过这次乘法，它通过 `.item()` 得知这一点；而编译器用 fake 张量追踪的反向传播读不到值，所以算子总是做乘法。在自动混合精度下编译时，这里假设 Inductor 把这次乘法折叠进把 $dx$ 和 $dW$ 转换回 fp32 的转换中，这些转换反正都要运行；不编译时，它是对两者的一遍处理，对完整模型每步估计花费 0.11 ms。由于它需要的是隐状态和矩阵而不是 logits，损失移进了模型：`GPT.forward(idx, targets, z_loss)` 像 `lm_loss` 那样返回 `(loss, ce)`，不给目标时返回 logits。

启动器在用目标值作地址偏移前，先检查目标的形状、存储布局、设备与取值范围。目标可以是 int32 或 int64。若全部目标都被忽略，则抛出 `ValueError`。读取设备上的标志和有效目标数会使主机与 GPU 同步。为训练计时时，可在 CPU 组批阶段完成检查，再把核对过的计数传入核函数，也可以把同步开销计入测量结果。

开关就是一个字段。`GPTConfig` 多了 `use_triton`。设置它之后，每个归一化都是一个小的 `RMSNorm` 模块，它把增益保存为 `weight`，即 `nn.RMSNorm` 所用的名字；`Attention` 调用注意力算子来代替 `scaled_dot_product_attention`；`MLP` 调用 SwiGLU 算子；`forward` 调用损失算子。没有增加、删除或重命名任何参数，所以 `load_state_dict` 能在两个版本之间搬运权重。要恢复完整的检查点，配置和优化器状态也必须兼容。应在预定批量大小下测试 PyTorch **回退路径**（fallback path）。这里的输出层无偏置，所有目标都参与计算。

在 PyTorch 把张量交给 kernel 的地方，有两件事需要小心。第一件是 dtype。自动混合精度（autocast）只在一个运算位于它的某个列表上时才转换这个运算的输入，而自定义算子不在任何列表上：在自动混合精度区域内，传进来什么 dtype，它就以什么 dtype 运行。在 CUDA 上，PyTorch 2.16 的自动混合精度把 `linear` 和 `scaled_dot_product_attention` 放在低精度列表上（`autocast_mode.h`），所以 PyTorch 模型的输出层和注意力以 bf16 运行，尽管 RoPE 的 fp32 表已经把查询和键提升为 fp32（[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels)）。同样位于 `torch.library` 中的 [`register_autocast`](https://docs.pytorch.org/docs/2.16/library.html#torch.library.register_autocast) 给注意力算子和损失算子同样的**自动混合精度规则**（autocast rule）：在自动混合精度区域内，它们的浮点输入在算子运行之前转换为 bf16，算子内部则关闭自动混合精度。即使外围区域要求 fp16，这条规则也固定使用 bf16。归一化不需要规则，因为 PyTorch 也以 fp32 运行它们；SwiGLU 的输入来自矩阵乘积，到达时已是 bf16。第二件是布局。库中的注意力 kernel 接受并返回形状为 (B, H, T, D) 的连续张量。值离开它的投影时是一个转置视图，所以模型复制它；输出的梯度到达时是转置的，所以反向算子复制它；值的梯度离开反向 kernel 时是连续的，而投影的反向传播需要转置的布局，所以估计还要再复制一次。每层共计三次**布局复制**（layout copy）。对选定的 PyTorch 融合注意力后端，假定最后一个维度连续，这是 PyTorch 2.16 的 `sdp_utils.cpp` 中的一项检查，转置视图原样就能通过；并假定它的反向传播按每个输入的布局返回对应的梯度（`torch/_meta_registrations.py` 的 meta 函数中的 `empty_like`）；第三节统计这三次复制的代价。有三项设置只在 GPU 上才有意义：交叉熵 kernel 以 32 个线程束运行，这是 Liger 在 Hopper 上的选择（模块 6）；RMSNorm 的反向 kernel 每个多处理器一个程序，与 Liger 的启动方式相同（模块 5）；融合损失像 Liger 在 GPU 上那样（模块 6），用带 `out_dtype=torch.float32` 的 `torch.addmm`，把每个词元块（chunk）对 $dW$ 的贡献（操作数为 bf16）原地加进 fp32 的和中，而普通的加法会为每个词元块生成一个 bf16 和一个 fp32 的 $V\times d$ 临时张量。解释器忽略前两项，而 PyTorch 2.16 只在 CUDA 上实现了第三项。

::: example 开关释放了什么
对 124M 模型的一个微批量（micro-batch），即 $b=64$ 个序列、每个 1,024 个词元（token），共 65,536 个词元，带 z-loss 的 eager 损失在峰值时每个词元持有 $22V$ 字节，即 72.5 GB；与模型一起编译的损失在 CPU 上持有约 $4.5V$，即 14.8 GB（预训练实战，模块 12）。融合线性交叉熵把词元分成每块 $2^{\lceil\log_2\lceil65{,}536/66\rceil\rceil}=1{,}024$ 个的词元块，共 64 块，所以它持有一个词元块的 logits，即 $1{,}024\times50{,}304\times2$ 字节，103.0 MB，旁边是 bf16 的 $dx$，100.7 MB，以及以 fp32 原地累加的 $dW$，154.5 MB：共 0.358 GB；而库中针对混合 dtype 的分支会再加上 0.232 GB 的临时张量。按预训练实战对编译后各块的统计，即每层每词元 27,704 字节，以及权重、梯度、Adam 的矩和自动混合精度的 bf16 副本合计每个参数 18 字节，这一步的峰值用 eager 损失为 96.5 GB，编译后为 38.8 GB，用 kernel 为 24.4 GB。在预训练实战 72 GB 的上限之下，一块 GPU 于是分别能放下 47、121 和 202 个序列，取 2 的幂，微批量分别为 32、64 和 128。一块 GPU 累积配方的 512 个序列的 batch，需要 4 个 128 的微批量，而不是 8 个 64 的。不编译时，算子反向传播中缩放的那一遍以 bf16 读写 $dx$ 和 $dW$，共 356 MB，在 3.35 TB/s 下为 0.11 ms。

对每个候选批量重新计算词元块大小。202 和 203 个序列时每块均为 4,096 个词元，对应的峰值分别是 71.875 和 72.217 GB。以上只估算列出的缓冲区，把 CPU 上的测量结果外推到目标形状和数据类型。实际峰值还取决于张量的存活时间、临时类型转换、工作区、分配器和分布式训练缓冲区。增大批量前应先实测。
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

## 从算子到训练的测试套件 {#suite}

自底向上检验替换前后的结果，这样一旦失败，就能指向某一个部件。先是在模型的形状下把每个算子与 PyTorch 对照，然后是相同权重下的整个模型，然后是编译后的模型，最后是几个训练步。主要测试使用 fp32。归约顺序、舍入和初等函数的实现都可能有差异，所以容差沿用模块 5 的：在每个输出和每个梯度的最大条目的 $10^{-5}$ 以内。本页检验的运行使用同一架构的玩具配置：$L=2$，$d=64$，四个宽 16 的头，$d_{\rm ff}=192$，$V=512$，$T=64$，微批量为 2，因为解释器在 Python 中一个接一个地运行每个程序实例（模块 1）。

首先是算子。RMSNorm、SwiGLU、注意力和损失各自的输出和输入梯度都与 PyTorch 一致，以参考张量最大绝对值为基准，最大相对误差约为 $5\times10^{-7}$。注意力在 $T=100$ 下测试，这样第二个查询块要流过两个 64 个键的块，第二个块有一部分越过了末尾：在线 softmax 会重新缩放，掩码也会起作用；而模型自己的 $T=64$ 只填满一个块。然后 `torch.library.opcheck` 用需要梯度的输入测试每个算子的注册。它有四项测试，按 PyTorch 2.16 的文档字符串所列：`test_schema` 检查算子做的正是它的 schema 所声明的事，这里即不修改任何东西、返回新的张量；`test_autograd_registration` 检查它的自动求导公式是通过 `register_autograd` 注册的；`test_faketensor` 检查 fake 实现（fake implementation）给出的大小、步长、dtype 和设备与真实实现相同；`test_aot_dispatch_dynamic` 检查在 eager 模式与使用动态形状的编译之间，输出和梯度都一致，包括反向传播。四个算子都通过了全部四项测试。SwiGLU 的用例传入转置的输入：如果 fake 实现照搬输入的步长，而真实算子返回的是连续张量，在这样的输入上就通不过 `test_faketensor`；在连续的输入上，同样的错误却能通过全部四项测试。这里的 fake 实现要求 `torch.contiguous_format`。

接下来是模型。两个版本在同一次设定随机种子的运行中构建，Triton 版本加载 PyTorch 版本的 `state_dict`，所以它们持有相同的权重。它们的损失在打印出的每一位上都一致；它们的 20 个梯度（每个参数张量一个，绑定的矩阵只算一次）在每个张量最大条目的 $10^{-6}$ 以内一致，最大误差为 $5.2\times10^{-7}$。然后 `torch._dynamo.explain` 把 Triton 版本连同损失追踪成 1 张图，没有图中断（graph break），其中有 10 个自定义算子：5 个归一化、2 个注意力、2 个激活和损失。用 `aot_eager` 后端和 `fullgraph=True` 编译，使任何中断都会报错，所得梯度依然在容差内与 PyTorch 一致。`aot_eager` 运行 AOTAutograd，即用 fake 张量追踪反向传播的那个阶段，然后执行这张图而不生成代码。Inductor 的代码生成留给 GPU 上的运行：在本机的 CPU 上，编译默认模型的训练步用了 26 到 39 s（预训练实战，模块 3）。

最后是训练。从相同的权重出发，在相同的三个 batch 上，用学习率为 $3\times10^{-3}$ 的 AdamW，以及配方的 z-loss 和梯度裁剪，两个版本在每一步报告的交叉熵到小数点后四位都相同。它们的权重不如梯度那样一致：按各张量最大绝对值归一化，最大误差约为 $8\times10^{-4}$，最大的差异是学习率的 1.1%，出现在第二个块的最后一个投影 `w2` 中（见下面的例题）。差异的大小可能受随机种子影响。一种可能的来源是梯度接近 AdamW 的 $\epsilon$ 的少数几个条目。这就是预训练实战按损失而不是按权重比较 bf16 与 fp32 的原因，也是这个测试套件同样这样做的原因。最后，在 CPU 自动混合精度下做一次前向传播，检查自动混合精度规则：用三步训练后各自的权重计算，两个模型的损失相差不到 0.01。这次运行测试的是转换，而不是 bf16 算术，解释器会把后者算错；kernel 在加载之后把 bf16 加宽到 fp32，模块 11 展示了这些缺陷。

解释器检查不了的，GPU 必须在运行之前和运行的最初几步里检查。bf16 本身：解释器的 bf16 算术是错的，它的存储会截断（模块 11）。TF32：在 H100 上，除非另有指定，`tl.dot` 可能按 TF32 精度计算，转换时可能截断 fp32 操作数，所以在那里对注意力 kernel 做 fp32 测试，可能需要接近 $10^{-3}$ 而不是 $10^{-5}$ 的容差（模块 4）。竞争条件与原子操作：解释器一次运行一个程序（模块 5）；在这个配置下，这些 kernel 都不用原子操作，因为 RMSNorm 的权重梯度分两个阶段归约，而注意力的反向传播不需要原子操作（模块 8）。面对真实内存的掩码：解释器不检查边界，所以前向 kernel 的掩码在编写时就用投毒的缓冲区测试过（模块 1、2、6 和 7），而反向 kernel 的掩码只在不是整数个块的长度上通过比较测试过，这里也是如此。还有速度：第三节预测它，只有 GPU 能测量它。动手计算之后的运行当天检查清单把这些变成具体的步骤。

::: example 为什么权重的偏离比梯度大
[AdamW](https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html) 第一步用裁剪后的梯度 $g$ 计算偏差修正后的矩，得到 $\hat m=g$ 和 $\hat v=g^2$。设初始权重为 $w_0$，本实验的权重衰减系数为 $\lambda=0.1$，完整更新为
$$
\Delta w=-\eta\lambda w_0-\eta\,\frac{g}{\lvert g\rvert+\epsilon}.
$$
两个版本从相同权重出发，比较差值时衰减项相消。当 $\lvert g\rvert\gg\epsilon=10^{-8}$ 时，自适应项约等于 $-\eta$ 乘以 $g$ 的符号。即使相对张量最大条目的误差不到 $10^{-6}$，对很小的梯度也可能有显著影响。一个条目的梯度在一个版本中为 $10^{-8}$，在另一个中为 $1.1\times10^{-8}$（当求和的各项几乎相消时，舍入就可能造成这种差别），自适应项的大小在一个版本中为 $0.5\,\eta$，在另一个中移动 $0.524\,\eta$：相差学习率的 2.4%，在 $\eta=3\times10^{-3}$ 时为 $7.1\times10^{-5}$。动手计算中三步之后的最大差异 $3.4\times10^{-5}$ 是学习率的 1.1%。后续各步的分母是 $g^2$ 的偏差修正移动平均的平方根，再加上 $\epsilon$。这可能减弱上述效应。还要比较损失曲线。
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

**哪些结果应该复现？** 在 Linux arm64 和 Python 3.12 上重新运行时，20 个参数梯度的最大归一化误差为 $6.9\times10^{-7}$，对应的参数与下方记录不同。三步后最大的权重差为 $2.4\times10^{-5}$，相当于学习率的 0.8%。两次运行都通过了同一梯度容差检查，两个版本在三步中打印的交叉熵也都一致。比较末位数字之前，先核对这些检查结果。

## kernel 能带来什么 {#speed}

取配方在它八块 H100 中的一块上的一个训练步：bf16 自动混合精度下的一个微批量，即 64 个序列、每个 1,024 个词元，前向和反向传播，以及优化器步；DDP 的全归约（all-reduce）与之重叠，不计在内。把每个部分放到屋顶线上，取其字节数按 3.35 TB/s 所需的时间与其浮点运算次数（FLOPs）按 989 TFLOP/s 所需的时间中较长的那个，再把各部分相加。这是串行执行模型下的乐观估计（模块 9）。实际 kernel 可能重叠运行、复用缓存、多搬运数据，还会有启动开销，因此这个和不能当作普遍成立的下界。下面估算三个版本。**eager 模式的 PyTorch** 按 PyTorch 的分派逐个运行每个算子。**编译后的 PyTorch** 是 Inductor 的最佳情况：两个矩阵乘积之间的每一串逐元素工作都融合成一个 kernel，只读一次输入、只写一次输出。PyTorch 2.16 有两个相关选项。`online_softmax`，在一遍中求出 softmax 的最大值和和；以及 `mix_order_reduction`，能把对同一个张量沿不同维度的归约，例如归一化在反向传播中按行和按列的求和，融合进一个 kernel（`torch/_inductor/config.py` 和 `scheduler.py`）。**Triton 版本**是带有本课开关的模型，经过编译，使 Inductor 融合各个自定义算子之间的东西。各个部分如下：

- **权重乘积。** 每个参与乘法的权重每词元 6 FLOPs：预训练实战的每词元 854,654,976 FLOPs 减去注意力的 113,246,208，即 741,408,768。三个版本均按峰值吞吐量计入 49.13 ms，假设输出投影分块后效率仍然相同。MFU 按完整的注意力方阵统计，而下面的注意力运算量只计因果掩码内的词元对。
- **注意力。** 模块 8 对一层的统计：前向 405.8 MB、103.2 GFLOP，反向用库中的七个乘积为 1,324.4 MB、361.1 GFLOP。按假设的字节数，两个方向的耗时都由带宽决定，分别为 121.1 µs 和 395.3 µs。若保持流量不变，只把反向传播减到 FlashAttention-2 的五个乘积，12 层的估计仍为 6.20 ms。不同 kernel 的实际流量可能不同。[PyTorch 选择注意力后端](https://docs.pytorch.org/docs/2.16/generated/torch.nn.functional.scaled_dot_product_attention.html)时要考虑设备、软件版本、设置和输入限制。`sdp_utils.cpp` 中的 `check_prefer_cudnn_attention` 即使优先考虑 cuDNN，也不能保证最终运行这个后端。
- **归一化**，共 25 个：每个块两个，输出层之前一个。在 CUDA 上，当输入与增益的 dtype 相同时（这里两者都是 fp32），PyTorch 2.16 的 `F.rms_norm` 调用融合的 `_fused_rms_norm`（`layer_norm.cpp` 中的 `rms_norm_symint`）：前向传播读 $x$，写 $y$ 和 $1/\mathrm{rms}$，每词元 $8d+4$ 字节；反向传播在一个 kernel 中计算 $dx$，在另一个中计算增益的梯度，每个都读 $dy$ 和 $x$（`layer_norm_kernel.cu`），共 $20d+8$。模块 2 和 5 统计的前向六个算子、反向十四个算子，是 CPU 上的分解。编译后，每个归一化与它之前的残差加法、它之后到 bf16 的转换合并在一起；在反向传播中，还合并了对读取其输出的 $k$ 个乘积传回的梯度的求和，以及加到残差流梯度上的加法。Triton 版本保留归一化 kernel，让 Inductor 在它们周围以单独的 kernel 完成这些加法和转换。 为便于估算，25 个归一化沿用同一模式。实际上，第一个归一化之前没有残差加法，最后一个也没有直接绕过它的残差支路。这里忽略小规模辅助归约和工作区的开销。
- **其他逐元素工作。** eager：动手计算在本机 CPU 上对一个块统计的数字，87 个算子，每词元 329,728 字节，即 $429.33d$：RoPE、SwiGLU 的激活、残差加法、自动混合精度在两个方向上的转换、累加残差流梯度的加法，以及三次布局复制。这里借用 CPU 上的计数估算相应的 CUDA 工作量，实际分派可能不同。编译后：SwiGLU 的激活，前向和反向每词元 $16d_{\rm ff}$ 字节（模块 5）；RoPE，每个方向读写 $q$ 和 $k$，$16d$（模块 8）；以及一次在本模型中保留的复制，$4d$：注意力按查询的布局写出输出，而 RoPE 的 `torch.stack` 让查询保持为连续的 (B, H, T, D)（`torch/_meta_registrations.py` 中的 `alloc_with_matching_layout`），输出投影却把它当作 (B, T, d) 来读，这是两个外部 kernel 之间的一次复制，也是 eager 统计中的三次复制之一。Triton：同样这些，加上第一节的三次复制，$12d$。
- **损失。** eager：`lm_loss` 的 22 个算子，每个 logit 76 字节（计数器得到 84.04，但 `nll_loss` 及其反向传播拿到的是全部对数概率，每行只触及一个）。编译后的最佳情况和用 kernel 时：对 bf16 logits 的三遍，每个 logit 6 字节，5.90 ms（模块 6）。 这 5.90 ms 只涵盖计算损失的几遍读写。矩阵乘法单独计费。分块还可能反复读取输出权重、反复更新 fp32 的权重梯度。
- **AdamW 和权重的转换。** 融合 AdamW 每个参数搬运 28 字节（预训练实战，模块 3），自动混合精度把每个权重转换为 bf16、再把它的梯度转换回来，每个权重 12 字节：三个版本都是 1.48 ms。

| 部分（ms） | eager | 编译后 | Triton |
|---|---|---|---|
| 权重乘积 | 49.13 | 49.13 | 49.13 |
| 注意力 | 6.20 | 6.20 | 6.20 |
| 归一化 | 10.52 | 11.60 | 22.12 |
| 其他逐元素工作 | 77.59 | 11.30 | 13.46 |
| 损失 | 74.83 | 5.90 | 5.90 |
| AdamW、转换 | 1.48 | 1.48 | 1.48 |
| 一步 | 219.74 | 85.61 | 98.29 |

（编译后和 Triton 两列把每个归一化与它的加法和转换算在一起；eager 列把这些算在其他逐元素工作中。）按此模型估算，与 eager 模式的 PyTorch 相比，这些 kernel 使一步缩短 55.3%，几乎全部来自损失和逐元素运算链。相对理想化的编译基线，单步耗时增加 14.8%。批量固定时，吞吐量之比等于耗时之比的倒数。原配方单独编译损失，本页的基准测试则把损失与模型一起编译。大部分原因在归一化：22.12 ms 对 11.60 ms。自定义算子是一道**融合墙**（fusion wall）：Inductor 把它当作外部 kernel 运行，既不看它的内部，也不把它与任何东西融合，所以每个归一化之前的残差加法和之后的转换，在编译后的代码中本会折叠进归一化自己的 kernel，现在却变成了各自单独的 kernel，而且归一化以 fp32 写出输出，供转换再读回来。注意力的三次复制再加 2.16 ms。模块 10 统计过其中的一部分，即前向传播中由加法写出、再由归一化读回的和，每个微批量 1.44 ms；加上转换和反向传播，这道墙的代价达到 10.52 ms。模块 10 的 `triton_op` 让 Inductor 能看到算子内部的 kernel，但除非打开一个默认关闭的选项，Inductor 仍不会把任何东西融合进用户 kernel，而且即使打开，也只融合对单次存储的 kernel 的输出所做的运算（模块 10）；`custom_op` 则始终是不透明的。编译后那一列是 Inductor 的最佳情况。如果真实编译出的代码多做几遍处理，差距就会缩小，缩小多少只有下面的基准测试能说明。

怎样才能让这些 kernel 胜出？有三处改动，动手计算逐一统计了。一个把残差加法和归一化合在一起、并以 bf16 写出输出的算子，能省掉 9.07 ms；它无法完全赶上编译后的代码，因为算子收到的、来自读取其输出的各个乘积的梯度已经求过和，而 Inductor 把这次求和折叠进它自己的归一化 kernel（练习 12.2）。通过步长读取 $V$ 和 $dO$、并按 $V$ 的布局写出 $dV$ 的注意力 kernel 能去掉这些复制，省掉 2.16 ms，使一步降到 87.05 ms，比编译后的 PyTorch 多 1.7%：剩下的是练习 12.2 中梯度的求和，1.44 ms。只有第三处要改变外部注意力 kernel 内部的计算：把 RoPE 放进注意力 kernel，即模块 8 的变体（库中没有收入），如果 kernel 还按投影的布局读取 $Q$ 和 $K$ 并写出它们的梯度，就能去掉单独的旋转，省掉 2.88 ms，使一步降到 84.17 ms，比编译后的 PyTorch 少 1.7%。对这个模型、在这个上下文长度下，预期最明显的收益是节省显存：损失的 14.8 GB 降到 0.36 GB，可以容纳两倍的微批量（第一节）。屋顶线上的一步也显示了时间花在哪里：85.61 ms 的一步中有 49.13 ms 是矩阵乘积，kernel 库把它们留给 cuBLAS，Liger Kernel 就是这样做的（模块 6）；注意力占这一步的 7.2%。

解读已发表的结果时，先看各自采用了什么基线。Liger Kernel 的作者在 4 块 A100 80 GB GPU 上用 Alpaca 微调了五个模型，bf16，AdamW，序列长 512 个词元，在 20 步之后测量，并给出 5 次运行的标准误：batch 为 64 的 LLaMA 3-8B 获得了“吞吐量提高 42.8%，同时 GPU 内存使用减少 54.8%”；batch 为 48 的 Qwen2 为 25.5% 和 56.8%，48 的 Gemma 为 11.9% 和 51.8%，128 的 Mistral 为 27% 和 21%，128 的 Phi3 为 17% 和 13%（[Hsu 等，2024](https://arxiv.org/pdf/2410.10989#page=10)）。他们比较的对象是 Hugging Face 的实现；论文只在相关工作中提到 `torch.compile`，没有报告编译后的基线。对注意力，同样的规律在不同上下文长度下都成立。在 8 块 A100 上，FlashAttention-2 的表 1 给出，一个 13 亿参数、GPT-3 结构的模型在上下文为 2,048 时，每块 GPU 的训练速度不用 FlashAttention 为 142 TFLOP/s，用第一版 FlashAttention 为 189，用 FlashAttention-2 为 196；在 8,192 时，三者分别为 72、170 和 220（[Dao，2023](https://arxiv.org/pdf/2307.08691#page=12)）。在 2,048 时，更好的 kernel 只在第一版的速度上加了 3.7%，因为一步中的其余部分占了主导；在 8,192 时加了 29%（练习 12.3 对 124M 模型算出这样一个上下文的情形）。在 fp16 下的 H100 80GB SXM5 上，FlashAttention-3 达到“最高 740 TFLOPs/s，即理论最大值的 75%”，最高可达 Triton 中 FlashAttention-2 速度的 1.5 倍（[Shah 等，2024](https://arxiv.org/pdf/2407.08608#page=9)）。这项 fp16 kernel 的结果不能用来预测 bf16 的训练步耗时。应把实际选中的 PyTorch 后端与模块 8 的分块方案放在一起实测。

::: example 用数字看一步
权重乘积是 $65{,}536\times741{,}408{,}768=4.86\times10^{13}$ FLOPs，在 989 TFLOP/s 下为 49.13 ms；注意力为 $12\times(121.1+395.3)$ µs，即 6.20 ms。每词元，一个有 $k$ 个读取者的归一化，eager 时搬运 $28d+12$ 字节，编译后 $(12d+4)+((2k+14)d+4)$，用 kernel 时 $(24d+4)+((2k+30)d+4)$；对 12 个块中 $k=3$ 和 $k=2$ 的归一化，加上 $k=1$ 的最终归一化，每步分别为 35.3、38.9 和 74.1 GB：10.52、11.60 和 22.12 ms。其他逐元素工作 eager 时每词元 $12\times329{,}728$ 字节，再加最终归一化的转换 $12d$，编译后为 $12\times(16d_{\rm ff}+20d)$，用 kernel 时为 $12\times(16d_{\rm ff}+32d)$：77.59、11.30 和 13.46 ms。损失 eager 时每词元搬运 $76.04\times50{,}304$ 字节，74.83 ms；在 kernel 中为 $6\times50{,}304+16$ 字节，5.90 ms。AdamW 的 $28\times123{,}587{,}328$ 字节和转换的 $12\times123{,}568{,}128$ 字节需要 1.48 ms。三个版本的一步合计 219.74、85.61 和 98.29 ms，而模型自身的 FLOPs，即每词元 854,654,976，需要 56.63 ms，所以屋顶线把模型浮点运算利用率（MFU）的上限分别限定为 25.8%、66.2% 和 57.6%。融合的加法与归一化对每个 $k\ge2$ 的归一化省下 $24d$，对最终归一化省下 $28d$，共 9.07 ms；通过步长读取 $V$ 和 $dO$、写出 $dV$，每词元省下 $12\times12d$，2.16 ms；注意力 kernel 中的 RoPE 省下 $12\times16d$，2.88 ms，剩下 84.17 ms。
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

::: compute 带本系列 kernel 的 124M 模型：证明与核算
第一个代码块包含模型从本项目的 `kernels.py` 中需要的部分，名字照搬：`acc_type`、`dot_type` 和 `torch_dtype`；SwiGLU 的前向和反向 kernel 及启动器（模块 1 和 5）；RMSNorm 的前向 kernel（模块 2），以及反向 kernel 和 `sum_rows_kernel`（模块 5）；交叉熵 kernel 和 `_cross_entropy_rows`，以及融合线性交叉熵的前向函数，它在生成下一个词元块之前释放上一个，并原地累加 $dW$（模块 6）；FlashAttention 的前向和反向 kernel 及启动器（模块 7 和 8）。库中的 `autograd.Function` 没有收入：自定义算子取代了它们。有一处改动，只对 GPU 有效：交叉熵 kernel 以 32 个线程束运行，与 Liger 在 Hopper 上的做法相同。这里新增的有：七个自定义算子及其 fake 实现、自动求导公式和自动混合精度规则；预训练实战核心代码中的模型代码（`GPTConfig`、`RMSNorm`、`make_norm`、`rope_tables`、`rotate`、`Attention`、`MLP`、`Block`、`GPT`、`lm_loss`），加上 `use_triton` 开关和 `forward` 内部的损失；以及模块 1 的 `worst`。单独保存为 `kernels124m.py` 时，这个代码块就是下面的 GPU 脚本所导入的东西；它什么也不打印。第二个代码块打印：(1) 每个算子与 PyTorch 的对照，以及 `torch.library.opcheck`；(2) 相同权重下模型的损失和梯度与 PyTorch 的对照，`torch.compile` 追踪出的图，以及一次编译后的反向传播；(3) 三个训练步，以及 bf16 自动混合精度下的一次前向传播。第三个代码块加入屋顶线模型、模块 7 和 8 的注意力计数器、模块 6 的 `cross_entropy_bytes`，以及模块 1 的 `Traffic` 和 `tensor_bytes`（采用模块 5 改进后的版本，并进一步改为排除指定的算子，并保留每个算子的总量），并打印：(4) eager 模式 PyTorch 的算子和字节数，按 124M 模型的宽度统计；(5) H100 屋顶线上的一步；(6) 损失的内存和这一步的峰值。它不打印计时，运行约需 25 秒，几乎全部花在解释器上。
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

CPU 上的小模型测试支持在 fp32 下做这样的替换。每个算子都与 PyTorch 一致，以参考张量最大绝对值为基准，最大相对误差约为 $5\times10^{-7}$，并通过 `opcheck` 的全部四项测试；模型的损失在打印出的每一位上都一致，20 个梯度在 $10^{-6}$ 以内一致；`torch.compile` 把它连同 10 个算子追踪成一张图，所得梯度在容差范围内；三个训练步给出到小数点后四位都相同的损失，而 AdamW 让权重最多相差学习率的 1.1%。按 124M 模型的宽度统计，eager 模式 PyTorch 的一个块在乘积、注意力和归一化之外运行 87 个算子，它的损失每个 logit 搬运 76 字节。在屋顶线上，这些 kernel 使 eager 的一步缩短 55.3%，使编译后的一步增加 14.8%；损失的估计显存用量从 14.8 GB 降到 0.36 GB。

速度如何，只有 GPU 说了算。下面的基准测试工具在一块 H100 上、以相同的权重，运行三个版本的 124M 模型的前向和反向传播。它先在 bf16 自动混合精度下比较损失和梯度差的范数，再用 `triton.testing.do_bench` 为每个版本计时，运行约三秒，以便耗时较长的步也能重复多次；它像模块 9 建议的那样，报告中位数及其第 20 和第 80 百分位数，并在 `run` 内清空梯度，避免预热或计时期间发生梯度累积；64 个序列时不运行 eager 版本，因为那时单是它的损失就要持有 72.5 GB。它需要把动手计算的第一个代码块保存为 `kernels124m.py`，本页没有运行它。把它在 64 个序列时的中位数与表中各步减去 AdamW 的 1.03 ms 后的数字相比，并相互比较。这里的峰值涵盖 PyTorch 在整个进程内跟踪的显存分配，包括两份权重和基准测试缓冲区。这个测试不含优化器状态。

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

要用这些 kernel 训练，预训练实战的 `train_124m.py` 有五处改动：把 `TRITON_INTERPRET` 设为 0，否则导入 `kernels124m.py` 会为它的 kernel 以及 Inductor 的 kernel 打开 Triton 的解释器；从 `kernels124m.py` 导入 `GPT` 和 `GPTConfig`；根据一个环境变量设置 `use_triton`；去掉单独编译的损失；在编译后的模型内部计算损失，所用的训练步函数是 `capstone.py` 的 `fast_step`，只是把损失的调用移进了自动混合精度区域，使注意力算子和损失算子的自动混合精度规则能看到它。`USE_TRITON=0` 恢复 PyTorch 路径，现在损失与模型一起编译；由于参数保留了名字，任一路径都能从另一路径的检查点恢复。本页没有运行这个补丁；打上补丁后的结果能作为 Python 解析。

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

在运行当天，要把这些 kernel 当作一项需要测试的改动，而不是一个设置：

1. **在运行之前，在一块 GPU 上**运行基准测试工具的第一部分。可用损失差 0.01 和梯度差相对范数 1% 作为初步排查阈值。预训练实战模块 3 测得初始化时 bf16 与 fp32 的梯度相差 0.6%。总体误差较小也可能掩盖单个张量的问题，还应在 GPU 上逐个比较梯度并测试边界形状（模块 11）。
2. **对两条路径都做冒烟测试（smoke test）。** 从同一个随机种子出发，用 `USE_TRITON=1` 运行一次配方的 200 步冒烟测试，用 `USE_TRITON=0` 运行两次。曲线不会逐步吻合，因为 PyTorch 的注意力在 CUDA 上可能是非确定性的，算术也不同；两次 PyTorch 运行之间的差距只能粗略反映波动，不能当作误差上限。若曲线持续偏离，换几个种子复测，并逐层排查。
3. **监视显存。** 把 `memory_gb` 与第一个例题估计的 24 GB 和 39 GB 对照。如果两条路径差异很小或显存不足，先确认实际的损失路径，再检查还在使用的张量、工作区、评估和通信缓冲区。
4. **监视吞吐量。** 把 `tokens_per_s` 和 `mfu` 与 PyTorch 路径的相比。按原样编写时，屋顶线预测这些 kernel 的单步耗时比编译后的 PyTorch 多约 15%；为了内存，或者为了编译写不出来的变体，可以继续开着它们，但要根据基准测试而不是根据预测来决定。
5. **检查图。** 把 `TORCH_LOGS` 设为 `graph_breaks,recompiles`，检查模型内部是否出现意外的图中断，或在形状固定时反复编译。即使小模型能追踪成一张图，DDP 也可能对图分区。
6. **让回退始终只差一个标志。** 如果某项检查在运行中途失败，就停下来，设置 `USE_TRITON=0`，确认当前批量仍能放进显存，从最近一个通过验证的检查点恢复。这个设置关闭的是自定义算子，Inductor 仍可能生成 Triton 代码。
7. **留意主机等待。** 融合损失的启动器用 `int(...)` 读取 CUDA 上的有效目标数，主机需要等待。目标检查也可能引入同步，两者都要实测。本配方的数据管线若已经过验证，而且没有忽略的目标，可以直接把词元数作为有效目标数传入。仍要防止标签越界。

## 本站相关内容 {#elsewhere}

[预训练实战，模块 12](../pretrain/module_12_ZH.html#recipe) 是这些 kernel 加入的配方，包括它的训练脚本、[运行当天的检查](../pretrain/module_12_ZH.html#runday)，以及对 eager 损失 $22V$ 的统计；[它的模块 3](../pretrain/module_03_ZH.html#kernels) 打开自动混合精度、融合注意力和 `torch.compile`，[为 MFU 统计 FLOPs](../pretrain/module_03_ZH.html#measure)，并统计[一个块保留什么](../pretrain/module_03_ZH.html#memory)；[它的模块 4](../pretrain/module_04_ZH.html#model) 配置 124M 模型。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion) 论证融合的道理，并跟踪 [FlashAttention](../ai-systems/module_05_ZH.html#flash) 在硬件上的表现，[它的模块 6](../ai-systems/module_06_ZH.html#timers) 为 GPU 代码计时，并[由一步的时间计算 MFU](../ai-systems/module_06_ZH.html#mfu)。[AI 与大语言模型的数学基础，模块 20](../ai-maths/module_20_ZH.html#roofline) 解释屋顶线模型，[基础模型与预训练，模块 17](../llm/module_17_ZH.html#mlp-attention) 解释这些 kernel 所实现的 SwiGLU MLP 和注意力。在本系列中，模块 5 把 kernel 包装在 `torch.autograd.Function` 中并证明了它们的梯度；模块 6 编写了融合交叉熵及其分块处理的版本；模块 7 和 8 编写了 FlashAttention，模块 8 还把 RoPE 放进了它的内部；模块 9 解释 `do_bench`，以及 kernel 能多接近屋顶线；模块 10 把 kernel 注册为自定义算子；模块 11 解释解释器的 bf16 缺陷，以及如何在 GPU 上测试低精度。

## 练习 {#exercises}

:::: exercise 更大的词表 {#ex-12-1} ★
给 124M 模型换上 Llama 3 的分词器，$V=128{,}256$，仍然绑定，并保持 $b=64$ 个序列、每个 1,024 个词元。(a) 它有多少个参数？一个微批量的 logits 在 bf16 下占多少？(b) 损失在峰值时持有多少：eager 时、编译后（按每词元 $4.5V$ 字节）以及作为融合线性交叉熵、用 Liger 的词元块大小时？(c) 按预训练实战的每层每词元 27,704 字节和每个参数 18 字节，用编译后的损失和用融合损失时，这一步的峰值各是多少？在 72 GB 之下，各自最大的微批量（取 2 的幂）是多少？(d) 融合 kernel 在 H100 上的屋顶线时间是多少？
::: solution
(a) 嵌入增加 $(128{,}256-50{,}304)\times768=59{,}867{,}136$ 个权重，参数达到 183,454,464 个。logits 占 $2\times65{,}536\times128{,}256$ 字节，即 16.8 GB。

(b) eager，每词元 $22V$ 字节：184.9 GB。编译后，$4.5V$：37.8 GB。融合：$\lceil128{,}256/768\rceil=167$，$\lceil65{,}536/167\rceil=393$，所以词元块为 512 个词元，其 logits 占 131.3 MB，旁边是 bf16 的 $dx$，100.7 MB，以及 fp32 的 $dW$，394.0 MB：共 0.626 GB。输出矩阵的梯度现在是最大的一项。

(c) 状态为 $18\times183{,}454{,}464$ 字节，即 3.30 GB，各块保留 21.79 GB。用编译后的损失，峰值为 62.9 GB，在 72 GB 之下一块 GPU 能放下 73 个序列，所以 $b=64$，余量很小；用融合损失，峰值为 25.7 GB，能放下 198 个序列，所以 $b=128$。 改变批量时要重新计算词元块大小。198 和 199 个序列时每块均为 2,048 个词元，峰值分别是 71.937 和 72.279 GB。

(d) 它以 bf16 读两遍 logits、写一遍梯度，共 50.4 GB，15.05 ms，是 50,304 行模型的 5.90 ms 的 2.55 倍。模型的 FLOPs 也增加了，达到每词元 $6\times183{,}435{,}264+113{,}246{,}208=1{,}213{,}857{,}792$，每个微批量需要 80.44 ms 的张量核心时间，其中输出层每词元的 $6\times128{,}256\times768$ 占 48.7%。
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

:::: exercise 加法与归一化合一的算子 {#ex-12-2} ★★
模块 10 的练习 10.3 设计了一个先加上残差再做归一化的算子，并发现它在 fp32 下的前向传播并不比 Inductor 自己的融合更好。在自动混合精度下的完整训练步中统计它；第三节把这些 kernel 多出的大部分时间归咎于归一化前后的加法和转换。(a) 它的前向算子应当接受什么、返回什么，又应当为反向传播保留什么？它的反向算子接受什么、返回什么？(b) 对一个被 $k$ 个乘积读取的归一化，统计它前向和反向每词元的字节数，并与编译后的区域 $(12d+4)+((2k+14)d+4)$ 以及现有的 kernel $(24d+4)+((2k+30)d+4)$ 比较。为什么当 $k\ge2$ 时它赶不上编译后的区域？(c) 它让 124M 模型每步省下多少？还剩多大差距？
::: solution
(a) 前向：接受残差流 $x$（fp32）、分支的输出（bf16）和增益，返回 fp32 的新残差流 $x'=x+\text{分支}$、bf16 的归一化输出 $y$ 以及 $1/\mathrm{rms}$，保留 $x'$、增益和 $1/\mathrm{rms}$。反向：接受 $y$ 的梯度、从残差流更下游到达 $x'$ 的梯度、$x'$、增益和 $1/\mathrm{rms}$，返回 $x$ 的梯度（fp32）、分支的梯度（同样的值，bf16）和增益的梯度。两个 fake 实现都返回这些 dtype 的连续张量。

(b) 前向：读 $x$（$4d$）和分支（$2d$），写 $x'$（$4d$）、$y$（$2d$）和 $1/\mathrm{rms}$（4）：$12d+4$，与编译后的区域相同，而现在是 $24d+4$。反向：自动求导交给算子的是 $y$ 的一个梯度，所以当 $k\ge2$ 个乘积读取 $y$ 时，它们的 $k$ 个梯度要先由一个读 $2kd$、写 $2d$ 的 kernel 求和，而 Inductor 自己的归一化 kernel 直接读取这 $k$ 个梯度。然后算子读这个和（$2d$）、残差流的梯度（$4d$）、$x'$（$4d$）和 $1/\mathrm{rms}$（4），写两个梯度（$4d$ 和 $2d$）：$(2k+2)d+16d+4=(2k+18)d+4$，而编译后为 $(2k+14)d+4$，现在为 $(2k+30)d+4$。$k=1$ 时不需要求和，反向传播自己读那一个梯度：$16d+4$，与编译后相同。

(c) 块内 24 个归一化每个省下 $24d$，最终归一化省下 $28d$：每词元 $604d=463{,}872$ 字节，每个微批量 30.4 GB，在 H100 上为 9.07 ms。梯度的求和使每个 $k\ge2$ 的归一化多出 $4d$，每个块 $8d$，每步 4.83 GB、1.44 ms，这就是这个算子与编译后代码之间剩下的差距。共用一个输出 $y$ 时，这里的反向算子收到的是梯度之和。若要分别拿到这 $k$ 个梯度，可以改变算子的边界。Inductor 则有可能直接看到整个区域。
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

:::: exercise 8,192 的上下文 {#ex-12-3} ★★★
以 $T=8{,}192$ 的上下文训练 124M 模型，微批量为 8 个序列，同样是 65,536 个词元。(a) 按模块 8 的统计方法，一层注意力前向和反向的浮点运算次数和字节数各是多少（反向传播分别用库中的七个乘积和 FlashAttention-2 的五个）？各自受什么限制？(b) 12 层每步在每个方向上各需多少时间？在其他部分不变时，注意力现在占编译后一步的多大比例？(c) 两个额外的乘积每步代价多少？kernel 内部的 RoPE 省下多少？(d) 这次运行应当把 PyTorch 的注意力换成库中的吗？用于 MFU 的浮点运算计数变成多少？
::: solution
(a) 每层，$B=8$，$H=12$，$D=64$：每个头的因果对数为 $8{,}192\times8{,}193/2$，所以前向传播做 $4\times96\times33{,}558{,}528\times64$ FLOPs，即 824.7 G，在 989 TFLOP/s 下为 833.9 µs；它搬运的字节与 $T=1{,}024$ 时相同，为 405.8 MB，121.1 µs：受限于计算，算术时间是字节时间的七倍左右。反向传播搬运 1,324.4 MB，395.3 µs，用七个乘积做 2,886.6 GFLOP，2,918.7 µs，用五个乘积做 2,061.8 GFLOP，2,084.8 µs：同样受限于计算。

(b) 前向 10.01 ms；反向用七个乘积为 35.02 ms，用五个为 25.02 ms。按五个乘积的基线估算，两者合起来需 35.02 ms，与库中单是反向传播一样长；在 $85.61-6.20+35.02=114.43$ ms 的编译后一步中，这占 30.6%，而在 1,024 时为 7.2%。

(c) 库中拆分的反向传播在它的 $dQ$ kernel 中重新计算 $S$ 和 $dP$：每步比 FlashAttention-2 的五个乘积多 10.01 ms，占基线单步耗时的 8.7%。kernel 内部的 RoPE 仍然省下 2.88 ms，因为它的那几遍取决于词元数，而不是上下文长度。所以即使融合了 RoPE，替换每步也要多花约 7 ms，这还没算上未经调优的分块。

(d) 对普通因果注意力，在基准测试显示有收益之前，保留五个乘积的基线方案。H100 上 FlashAttention-3 的 fp16 加速比不能直接外推到这里的 bf16。如果选用的后端不能高效处理模块 8 的文档掩码或注意力内部的 RoPE，可以考虑专用 kernel。一种减少重复计算的办法是合并反向 kernel，只计算一次 $S$ 和 $dP$，用原子操作累加 $dQ$（模块 8）。用于 MFU 的浮点运算计数增加到每词元 $741{,}408{,}768+12\times12\times768\times8{,}192=1{,}647{,}378{,}432$，所以 MFU 相同时，一步要花 1.93 倍的时间。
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

## 自测 {#quiz}

```quiz
? 为什么每个 kernel 以 `torch.library.custom_op` 的形式进入模型，并把它的反向 kernel 作为第二个算子，而不是放在 `torch.autograd.Function` 中？
- [ ] 在 GPU 上，自定义算子比 Function 运行得快
- [x] `torch.compile` 绕着自定义算子追踪，仍在一张图中；每个算子都有 fake 实现时，它也能追踪反向传播，而不会在不含数据的张量上启动 kernel
- [ ] `torch.autograd.Function` 不能为反向传播保存张量
> 检验方法是 `torch._dynamo.explain`：一张图，没有中断，10 个算子都在图中；`opcheck` 的四项测试也都通过。

? 按本课的屋顶线模型估算，使用本系列 RMSNorm kernel 的模型每个归一化搬运的字节比编译后的 PyTorch 多。为什么？
- [ ] kernel 把输入读了两遍
- [x] Inductor 无法跨越自定义算子做融合，所以它之前的残差加法和之后的转换变成了单独的 kernel
- [ ] kernel 为反向传播保留了更多东西
> 每词元前向 $24d+4$ 字节，而编译后为 $12d+4$。一个把加法也接过来、并以 bf16 写出的算子能挽回其中大部分。

? 按本页的显存估计，对上下文为 1,024 的 124M 模型，融合线性交叉熵相对于与模型一起编译的损失赢得了什么？
- [ ] 约一半的训练步时间
- [ ] 什么也没有
- [x] 内存：每个微批量中损失的 14.8 GB 降到 0.36 GB，足以容纳 128 的微批量，而对 logits 的遍数大致相同，都是三遍
> 在屋顶线上，两者的损失都需要 5.90 ms；无论哪种方式，乘积都是同样的三个。
```
