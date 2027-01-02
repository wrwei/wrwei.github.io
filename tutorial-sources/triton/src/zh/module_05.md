---
title: 反向传播与自动求导
part: 2
minutes: 90
needs: 模块 1 和 2；[预训练实战，模块 3](../pretrain/module_03_ZH.html) 会有帮助
lead: 把 Triton kernel 接入 PyTorch 的自动求导。决定前向传播保留什么，推导并编写 RMSNorm 和 SwiGLU 的反向传播，用原子操作或分两个阶段对权重的梯度按行求和，并用 gradcheck 检验各个梯度。
goals:
  - 把一个前向 kernel 和一个反向 kernel 包装在 `torch.autograd.Function` 中：用 `ctx.save_for_backward` 保存张量，每个输入返回一个梯度（其余返回 None），根据 `ctx.needs_input_grad` 跳过冻结增益的梯度，并把传入的梯度变成连续的；然后在 float64 下用 `gradcheck` 测试它，并知道它运行了什么、默认参数为什么不适合 float32
  - 推导 RMSNorm 的反向传播，即 $dx=r\,(g-\hat x\,\overline{g\odot\hat x})$，其中 $g=dy\odot w$，以及按行求和的 $dw=\sum dy\odot\hat x$，再推导 SwiGLU 的反向传播，并只保留它们需要的东西：在 float32 下，除输入外，RMSNorm 每行多保留 4 字节，而写成 eager 算子的 RMSNorm 在宽度 768 时每行保留 3,076 字节，因此对 124M 模型一个微批量的 25 个 RMSNorm，是 6.55 MB 而不是 5.04 GB
  - 用 `tl.atomic_add`，或者用部分和加第二遍，对权重的梯度按行求和；解释为什么原子操作可能让 GPU 多次运行的结果在末几位上出现差异，而解释器总是按程序顺序相加；并给出差异的界：对 float32 下的 132 个部分和，至多为它们绝对值之和的 $2\gamma_{131}=1.56\times10^{-5}$
---

第 1 部分的 kernel 计算的是前向传播。训练还需要它们的梯度，而 PyTorch 的自动求导（autograd）只对它记录下来的运算求导。Triton kernel 不在其中：自动求导看到的只是一个被某次启动写入的张量，没有任何关于如何写入的记录；即使输入需要梯度，模块 2 的 RMSNorm kernel 返回的结果也是 `requires_grad` 为假。这里用一对 kernel 支持一阶求导：一个前向 kernel 和一个反向 kernel，由一个 `torch.autograd.Function` 连接起来，它告诉自动求导前向传播保留什么，以及怎样把输出的梯度变成输入的梯度。本课为 RMSNorm（它的前向 kernel 由模块 2 编写）和模块 1 中 SwiGLU 的激活编写这样的 kernel 对。它手工推导两个反向传播，并决定前向传播应当保留什么，融合 kernel 节省的内存很大一部分就在这里。然后，它遇到本系列中第一个需要各程序合并结果的计算：增益的梯度，即对 batch 中每一行的求和。原子加法和两阶段归约给出的答案在舍入误差之内相同，但对给定的 GPU 二进制和启动配置，只有后者固定了加法顺序；解释器无法显示这一差别，因为它一次只运行一个程序。用两种方式检验梯度：`torch.autograd.gradcheck` 在 float64 下把反向 kernel 与有限差分比较，float32 和 float16 下的运行则与 PyTorch 自己的自动求导比较。

## 接入自动求导的 kernel {#function}

这里为 `torch.autograd.Function` 定义两个静态方法。`forward(ctx, *inputs)` 计算输出（这里通过启动 kernel），并把反向传播将需要的东西留在 `ctx` 上。`backward(ctx, *grad_outputs)` 接收损失对每个输出的梯度，返回对每个输入的梯度。这就是**向量-雅可比积**（vector–Jacobian product）：传入的梯度（一个行向量）乘以输出对输入的雅可比矩阵，计算时从不构造出雅可比矩阵本身，反向模式自动微分对每个运算都是这样做的（[AI 系列模块 2](../ai/module_02_ZH.html#s4)）。Function 通过 `.apply` 调用，开启梯度跟踪且有输入需要梯度时，自动求导就把它记录在计算图中。本项目的 RMSNorm 如下：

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

使用 [PyTorch 的 Function 接口](https://github.com/pytorch/pytorch/blob/main/torch/autograd/function.py) 时有四点值得注意。下面用 PyTorch 2.16 逐一实验。

- **每个输入对应一个返回值。** 对非张量输入必须返回 `None`，对已冻结的张量也可返回 `None`。`eps` 和 `dw_mode` 分别是浮点数和字符串，所以最后两个位置都填 `None`。只返回两个值，自动求导会报告梯度数量不符。给 `eps` 返回张量，则会报告非张量输入不应有梯度。
- **用 `save_for_backward` 保存张量，其他值放在 `ctx` 上。** 至多调用一次，只传张量或 `None`，反向传播时从 `ctx.saved_tensors` 读回。实验中，两次传播之间用 PyTorch 原地修改输入会触发版本错误。直接保存为 `ctx.x` 会绕过检查，$dx$ 的最大绝对误差达到参考梯度最大绝对值的 81%，却没有报错。请勿改动保存的数据。使用下文字节计数器这类保存张量钩子时会跳过[版本检查](https://github.com/pytorch/pytorch/blob/main/torch/csrc/autograd/saved_variable.cpp)，而直接通过指针写入也未必会更新张量的版本号。
- **`ctx.needs_input_grad`** 是一个布尔值元组，每个输入一个。当增益被冻结时（例如只训练部分权重的微调），它的梯度就是白费的工作：一次对 batch 中每一行的求和。反向 kernel 有一个 `COMPUTE_DW` 开关，当 `needs_input_grad[1]` 为假时，Function 传入 `dw_mode=None`，Liger Kernel（Hsu 等，2024）的 RMSNorm 在提交 b8acbbe 的源代码中也是这样做的。为 H100 编译时，不做这次求和的 kernel 在下文块宽为 1,024 的配置下，每线程占用的寄存器从 56 个减至 40 个，每个程序的共享内存从 4,096 字节减至 16 字节。
- **连续性。** 传入梯度的步长可能与输出不同。例如，`y.sum().backward()` 传回的是一个广播成 `y` 的形状的单个 1，即一个步长为 (0, 0) 的张量。反向 kernel 把 `dy` 当作彼此相隔 `stride` 个元素的行来读，所以拿到这个张量时，它会读到远远越过只有一个元素的存储之外的地方，而解释器没有边界检查来抓住这一点（模块 1）。`rmsnorm_backward` 对 `dy` 调用 `.contiguous()`，对增益也这样做，因为 kernel 同样以单位步长读取增益；它只在必要时才复制。Liger 把两个方法都包在一个 `ensure_contiguous` 装饰器中，对每个张量参数做同样的事。

保存输入可以只延长它的生命周期，无须复制。保存中间结果则可能让一块新分配的内存一直占用到反向传播。除了增益，RMSNorm 还需要 $\hat x=x\,r$ 和 $r=1/\mathrm{rms}$。可以保存 $\hat x$ 和 $r$，也可以只保存 $x$，再做一次归约重算 $r$。这里保存 $x$ 和模块 2 前向 kernel 已经写出的 $r$。PyTorch 的融合算子 `aten._fused_rms_norm` 也返回均方根的倒数。具体执行路径取决于后端和输入。下面实测的 CPU 配置走的是 eager 分解路径，除了输入和每行的统计量，还保存了 $\hat x$。对 SwiGLU，只保留 $a$ 和 $b$，并重算 $\sigma(a)$。[Hsu 等人](https://arxiv.org/pdf/2410.10989#page=9) 在自己的基准测试中报告，序列长度为 16,384 时速度与基线相近，峰值内存约为基线的 1/1.6。

::: example RMSNorm 保留什么
对 64 行、每行 768 个 float32 数，Function 在输入之外只保留 256 字节，即每行一个 $r$。在这个 CPU 版本上，`F.rms_norm` 作为六个 eager 算子保留 196,864 字节：$\hat x$，即 $64\times768\times4=196{,}608$ 字节，加上同样的 256 字节的 $r$。按每行算是 $4C+4=3{,}076$ 字节对 4 字节，是后者的 769 倍。预训练实战的 124M 模型有 25 个 RMSNorm，12 个块中每块两个，输出层之前一个，即使在自动混合精度（autocast）下，它们也以 float32 运行（[预训练实战，模块 3](../pretrain/module_03_ZH.html#memory)）。对 65,536 个词元（token）的一个微批量，按这个 CPU 版本上观察到的 `nn.RMSNorm` 的 eager 实现计算，会保留 $25\times65{,}536\times3{,}076$ 字节，即 5.04 GB，而 Function 保留 $25\times65{,}536\times4$ 字节，即 6.55 MB。SwiGLU 的激活无论哪种写法都要保留 $a$ 和 $b$，但 `F.silu(a) * b` 还保留 $\mathrm{silu}(a)$：在 $d_{\rm ff}=2{,}048$、bf16 下，这是 12 层中每层每个词元 4,096 字节，每个微批量 3.22 GB，融合 kernel 则改为重计算它。这里统计的是不做激活检查点重算时额外保存的中间结果，并非总内存或峰值内存。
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

## 推导反向传播 {#derive}

取含 $C$ 个数的一行，与模块 2 一样，$r=(\overline{x^2}+\epsilon)^{-1/2}$，$\hat x=x\,r$，$y=\hat x\odot w$，并设 $dy$ 为损失对 $y$ 的梯度。输出只通过 $\hat x$ 依赖于 $x$，所以对 $\hat x$ 的梯度是 $g=dy\odot w$。每个 $\hat x_k=x_k\,r$ 以两种方式依赖于 $x_j$：当 $k=j$ 时直接依赖，以及通过 $r$ 依赖，而 $\partial r/\partial x_j=-r^3x_j/C$：
$$
\frac{\partial\hat x_k}{\partial x_j}=r\,\delta_{jk}-\frac{r^3x_jx_k}{C}.
$$
乘以 $g_k$ 并对 $k$ 求和，就得到反向传播；增益的梯度与任何逐元素缩放的梯度是同一个乘积，再对用过这个增益的每一行求和：
$$
\begin{aligned}
dx&=r\,\big(g-\hat x\;\overline{g\odot\hat x}\,\big),\\
dw&=\textstyle\sum_{\text{行}}dy\odot\hat x,
\end{aligned}
$$
其中横线表示对行中 $C$ 个条目取平均。这是 Liger 论文的式 (2)，Triton 的教程 05 对 LayerNorm 给出同样的公式，只是为均值多了一项（练习 5.2）。其中有两种形状的计算。$dx$ 每行需要一次归约 $\sum_j g_j\hat x_j$，然后是逐元素的工作：这是模块 2 的模式，每个程序一行。$dw$ 是对所有行的求和，而这些行位于不同的程序中；下一节讲的就是这个求和。被减去的那一项有它的含义。当稳定项为零、输入行非零且 $c>0$ 时，RMSNorm 对 $x$ 和 $cx$ 给出相同的输出，所以让 $x$ 沿自身方向移动什么也不改变；$\epsilon=0$ 时，梯度在 $x$ 方向上没有分量：$x\cdot dx=0$（练习 5.1）。kernel 在一遍中同时计算两者，每个程序负责一串连续的行：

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

在行统计量和权重有限时，这里只需使用带掩码的加载：它们加载 $x=0$ 和 $dy=0$，所以那里的 $\hat x$、$g$ 及其乘积都是 0，不给行的和添加任何东西。每个程序为它的所有行只加载一次 $w$，并把它那一份 $dw$ 保存在寄存器中，类型为 `ACC`：训练时为 float32，`gradcheck` 测试同一份代码时为 float64。$dx$ 在存储时舍入到输入的类型，只舍入一次。与模块 2 的行 kernel 和 Liger 的 kernel 一样，程序编号被加宽为 int64，使 `row * stride` 不会发生 32 位整数溢出。

SwiGLU 的激活 $\mathrm{out}=\mathrm{silu}(a)\odot b$（其中 $\mathrm{silu}(a)=a\,\sigma(a)$）是逐元素的，所以它的反向传播也是逐元素的。由 $\sigma'=\sigma(1-\sigma)$，乘积法则给出 $\mathrm{silu}'(a)=\sigma(a)+a\,\sigma(a)(1-\sigma(a))$；记传入的梯度为 $d_{\rm out}$，则：
$$
\begin{aligned}
db&=d_{\rm out}\odot\mathrm{silu}(a),\\
da&=d_{\rm out}\odot b\odot\sigma(a)\big(1+a(1-\sigma(a))\big).
\end{aligned}
$$
Liger 的式 (9) 把 SiLU 的导数写成 $\sigma+\mathrm{silu}\,(1-\sigma)$，这是同一个东西；基础模型与预训练，模块 17 的 NumPy 模型在它的[门控 MLP](../llm/module_17_ZH.html#mlp-attention) 中使用的正是这个导数。`swiglu_bwd_kernel` 读取 $a$、$b$ 和 $d_{\rm out}$，重新计算 $\sigma(a)$，并在一遍中写出两个梯度。

::: example 手算一行
取 $x=(1,3,-1,5)$，即[基础模型与预训练，模块 17](../llm/module_17_ZH.html#norm) 中的向量，以及 $w=(2,1,1,1)$、$dy=(1,-2,0,1)$ 和 $\epsilon=0$。均方为 9，所以 $r=1/3$，$\hat x=(1/3,1,-1/3,5/3)$。于是 $g=(2,-2,0,1)$，$g\odot\hat x=(2/3,-2,0,5/3)$，其均值为 $1/12$，而
$$
\begin{aligned}
dx&=\tfrac13\big(g-\hat x/12\big)\\
&=\big(\tfrac{71}{108},-\tfrac{25}{36},\tfrac1{108},\tfrac{31}{108}\big),
\end{aligned}
$$
即 $(0.6574,-0.6944,0.0093,0.2870)$，这一行贡献的 $dw$ 份额为 $dy\odot\hat x=(0.3333,-2,0,1.6667)$。动手计算中的 kernel 返回的正是这些值，精确到小数点后四位。检验：$x\cdot dx=(71-225-1+155)/108=0$。去掉均值项（这是常见的失误），就得到 $dx=r\,g=(0.6667,-0.6667,0,0.3333)$，第一个条目只错 1.4%，但 $x\cdot dx=1/3$。对 SwiGLU，在 $a=2$ 处，$\sigma(2)=0.8808$，$\mathrm{silu}(2)=1.7616$，$\mathrm{silu}'(2)=0.8808\times(1+2\times0.1192)=1.0908$，所以取 $b=3$、$d_{\rm out}=1$ 时，$da=3.2724$，$db=1.7616$；在 $a=0$ 处，$\mathrm{silu}'(0)=1/2$，所以 $da=1.5$，$db=0$。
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

怎样知道一个反向 kernel 是对的？`torch.autograd.gradcheck` 把它与有限差分比较。在 PyTorch 2.16 的 [`gradcheck.py`](https://github.com/pytorch/pytorch/blob/main/torch/autograd/gradcheck.py) 中，它用两种方法构建雅可比矩阵。**数值**雅可比矩阵逐列构建：依次把每个输入元素扰动 $\pm h$（默认 $h=10^{-6}$），每个输出的**中心差分**（central difference）
$$
\frac{f(x+h)-f(x-h)}{2h}
$$
给出一列，每个输入元素需要两次前向传播。**解析**雅可比矩阵由反向传播逐行构建，每个输出元素调用一次，输出梯度是独热（one-hot）的。它要构建两次，两次结果必须完全一致，除非给出了 `nondet_tol`，否则 gradcheck 会报告“backward is not reentrant”，即反向传播不可重入。然后用 `torch.allclose` 比较两个雅可比矩阵：对解析值 $a$ 和数值 $n$，每个条目都必须满足 $|a-n|\le10^{-5}+10^{-3}|n|$。之后还有两次反向调用，一次用全零的输出梯度，它必须给出全零的梯度；另一次用未定义的输出梯度。对带增益的 $3\times20$ 输入上的 RMSNorm，有 80 个输入元素和 60 个输出，这就是 $1+160+1=162$ 次前向传播（最后一次是为使用未定义梯度的那次调用做的），以及 $120+2=122$ 次反向传播，动手计算统计了这些次数。这项检查能立刻抓住看似合理的错误导数：一个把 $\mathrm{silu}'(a)$ 当作 $\sigma(a)$、忘了乘积法则的 SwiGLU 反向传播，会以“Jacobian mismatch for output 0 with respect to input 0”停下。设置 `fast_mode=True` 时，gradcheck 对每对实数输入、输出张量只比较相应雅可比矩阵的一个随机投影 $v^\top Ju$，而不是整个矩阵，模块 8 对注意力需要这样做：即使是一个很小的分组查询注意力，也有 1,536 个输入元素，完整检查仅计算差分就要运行 3,072 次前向传播。

默认容差是为 float64 设计的。将 `ACC` 设为 float64，检验的是相同源码在另一种精度下的结果。我们还把 float32 和 float16 梯度与 PyTorch 自动求导在相同舍入输入上用 float32 算出的梯度比较。误差指标是最大绝对误差除以参考梯度的最大绝对值，阈值分别取 $10^{-5}$ 和 $2^{-10}$。后者是 1 附近 float16 的间距，并不保证每个元素只差一个间距。最终类型转换前，float32 运算本身也会舍入。

::: example 为什么用 float64 做 gradcheck
3 附近的输入位于 2 和 4 之间，那里的 float32 数相距 $2^{-22}=2.38\times10^{-7}$。$x\pm10^{-6}$ 各自最多被舍入这个间距的一半，所以实际采用的步长（名义上为 $2\times10^{-6}$）偏差的保守上界是 $2.38\times10^{-7}$，即它的 11.9%，这还没算上两个输出也要舍入。gradcheck 允许 0.1% 加上 $10^{-5}$。在 float64 下，那里的数相距 $2^{-51}=4.44\times10^{-16}$，步长的偏差至多是它自身的 $2.2\times10^{-10}$。中心差分本身忽略的部分，即 $h^2|f'''|/6=1.7\times10^{-13}|f'''|$，其中三阶导数取区间内某一点的值。这个导数不大时，截断误差也很小。动手计算在两组 SwiGLU 样本上分别测量总误差：float32 下的中心差分偏差最多达最大导数的十分之一，20 个条目中有 18 个通不过 gradcheck 的检验；在 float64 下偏差为 $2\times10^{-10}$，没有一个通不过。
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

## 按行求和：原子操作还是两个阶段 {#reduce}

增益的梯度是对 batch 中每一行的求和，124M 模型的一个微批量有 65,536 行，而这些行分散在许多程序中，没有哪个程序能看到另一个程序的寄存器。合并它们的份额有两种方法。**原子操作**：[`tl.atomic_add(pointer, val, mask)`](https://triton-lang.org/main/python-api/generated/triton.language.atomic_add.html) 读取每个被寻址的元素，加上值，再把和写回，这作为一个不可分割的步骤完成，所以其他程序的更新不可能插在中间；它返回旧值。它默认的内存语义是 `"acq_rel"`，默认作用域是整个 GPU（v3.9.0 中 `triton/language/core.py` 里它的文档字符串）。`ATOMIC=True` 时，每个程序把它的部分行加进同一行清零的 float32 数中。**两个阶段**：每个程序把它的部分行写到一个 `programs` × $C$ 的 float32 缓冲区的第 `pid` 行，再由第二个 kernel `sum_rows_kernel` 逐列把各行相加，就像教程 05 的 `_layer_norm_bwd_dwdb`。对于像 124M 模型那样宽的行，Liger 在反向传播中按流式多处理器的个数确定网格大小，给每个程序至多 $\lceil R/\text{SM 数}\rceil$ 个连续的行，最后用 PyTorch 的 `_dW.sum(dim=0)` 收尾。它的论文对三种求和方法做了基准测试：PyTorch 中的普通聚合、取自 FlashAttention 的 Triton LayerNorm 的两阶段聚合，以及教程 05 中基于原子操作的聚合。后两种“性能好得多”，Liger 采用了两阶段的那种（Hsu 等，2024，脚注 8）。[教程 05 本身](https://triton-lang.org/main/getting-started/tutorials/05-layer-norm.html)用一把锁守护它的 64 到 256 个部分缓冲区中的每一个，即在 `tl.atomic_cas` 上自旋，这样一次只有一个程序把它的行加进缓冲区，然后在第二个 kernel 中对各缓冲区求和。

多个程序更新同一地址时会发生**争用**（contention）。更新必须按某个顺序生效。每个程序先在本地合并若干行，就能减少更新次数。两阶段版本则需要单独的缓冲区。取 $d=768$、bf16、块宽 1,024、4 个线程束，并满足下文的对齐假设时，`sm_90` PTX 的线程代码中有两条 `atom.global.gpu.acq_rel.add.v4.f32` 指令。每条处理四个 float32 元素，[逐元素保证原子性](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html#parallel-synchronization-and-communication-instructions-atom)，整个 128 位向量并不作为一个整体原子更新。`sm_80` 版本则有八条标量 `.add.f32` 指令。这是静态计数，掩码会屏蔽超出行尾的更新。两个原子版本每个程序都预留 4,096 字节共享内存，每线程分别使用 56 和 48 个寄存器。`sm_90` 上两阶段版本的第一个 kernel 也使用 56 个寄存器和 4,096 字节共享内存。若不使用返回值且内存语义为 relaxed 或 release，[NVIDIA 后端](https://github.com/triton-lang/triton/blob/main/third_party/nvidia/lib/TritonNVIDIAGPUToLLVM/LoadStoreOpToLLVM.cpp) 还可用 `red` 代替 `atom`。

::: example 一个微批量中的争用
124M 模型的一个微批量有 $R=65{,}536$ 行，每行 $C=768$。用原子操作、每行一个程序时，要做 $65{,}536\times768=50{,}331{,}648$ 次原子加法，$dw$ 的每个地址上 65,536 次。按 H100 SXM 的 132 个 SM 确定网格大小时，每个程序最多取 $\lceil65{,}536/132\rceil=497$ 行，需要 $\lceil65{,}536/497\rceil=132$ 个程序：每个地址 132 次加法而不是 65,536 次，共 101,376 次，约为原来的 1/496.5。两阶段版本写出 $132\times768\times4=405{,}504$ 字节的部分和再读回，共 811,008 字节，是 float32 下反向传播 605 MB 的 0.13%（动手计算）；按同样方式统计，101,376 次原子加法读写的也是这 811,008 字节。在 A100 的 108 个多处理器上，每个程序最多取 607 行。这里 H100 和 A100 的最后一个程序分别处理 429 和 587 行。网格大小并不保证每个 SM 恰好调度到一个程序，逻辑字节数也不是实测的 HBM 流量。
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

原子操作还带来第二个代价：各次运行的结果可能不同。每次加法都不可分割，所以不会丢失任何一次，但各程序的加法到达一个地址的顺序，取决于每个程序何时运行、何时完成，而这由硬件在每次启动时重新决定。浮点加法不满足结合律（[AI 系统，模块 2](../ai-systems/module_02_ZH.html#ai)），所以和的末几位可能变化。解释器把这一点完全掩盖了。它按网格顺序一次运行一个程序（`interpreter.py` 在网格的三个轴上循环），所以它的原子操作总是按程序顺序相加：动手计算中原子版本的两次运行逐位一致，并且等于把部分行按程序顺序逐一相加的结果。两阶段版本按代码固定的顺序相加，所以输入、二进制、设备和启动配置固定时，预期可以逐位复现，但不一定是解释器的那些位：GPU 上的 `tl.sum` 遵循编译器的归约树，而不是 NumPy 的，编译出的代码还会融合乘加。PyTorch 的 `use_deterministic_algorithms` 的文档把 CUDA 上的 `scatter_add_` 和 `nn.Embedding` 的反向传播列为“通常不确定的”运算，`gradcheck` 的 `nondet_tol` 也正是为这类反向传播而设的；[预训练实战，模块 1](../pretrain/module_01_ZH.html#determinism) 讲了可复现性的价值。PyTorch 的确定性开关无法保证自定义 Triton 原子归约的确定性。

为了单独考察顺序的影响，动手计算取 kernel 自己为 264 行生成的 132 个部分行，在 float32 下逐一相加，就像按那个顺序到达的原子操作那样：按程序顺序、按逆序，以及按 1,000 种随机顺序。结果最多能相差多远？假设部分和固定，$(n-1)u<1$，没有溢出，输入和结果都不含次正规数（全局内存上的 float32 原子加法可能将其清零）。每次加法都把结果舍入到最近的 float32，误差至多为结果的 $u=2^{-24}$（[AI 与大语言模型的数学基础，模块 7](../ai-maths/module_07_ZH.html#precision)），而无论按什么顺序，一项至多经过 $n-1$ 次加法，所以
$$
\begin{aligned}
|\hat s-s|&\le\gamma_{n-1}\sum_i|p_i|,\\
\gamma_m&=\frac{mu}{1-mu},
\end{aligned}
$$
因为 $(1+u)^m-1\le e^{mu}-1\le mu/(1-mu)$。任意两种顺序之差至多是它的两倍。这个界是相对于各项绝对值之和而言的，而不是相对于和本身，因为在各项几乎相消的地方，和很小，舍入误差可能主导末几位。

::: example 在 float32 下顺序很重要
float32 有 24 位有效位，所以从 $2^{24}=16{,}777{,}216$ 到 $2^{25}$，相邻的数相距 2。$(2^{24}+1)+1$ 在第一次加法时把 $16{,}777{,}217$ 舍入到有效数最低位为 0 的相邻值 $16{,}777{,}216$，第二次加法时又是如此，而 $2^{24}+(1+1)=16{,}777{,}218$ 是精确的：同样三个数，两个和。对动手计算中的 132 个部分和，$\gamma_{131}=131u/(1-131u)=7.81\times10^{-6}$，所以两种顺序至多相差一列的 $\sum_i|p_i|$ 的 $1.56\times10^{-5}$；动手计算观察到的至多为 $6.2\times10^{-7}$，小 25 倍，因为各次舍入会部分抵消。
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

::: compute 两个反向传播：测试、求和与编译
第一个代码块是本项目 `kernels.py` 中本课需要的部分：`acc_type`、屋顶线模型和 `saved_bytes`；模块 1 中 SwiGLU 的前向 kernel 和模块 2 中 RMSNorm 的前向 kernel；以及库中本课的部分，包括反向 kernel、启动器、Function 和字节计数；`rmsnorm_bwd_kernel` 带有 `COMPUTE_DW` 开关，`rmsnorm_backward` 接受 `dw_mode=None`，`RMSNormFunction.backward` 会查看 `ctx.needs_input_grad`。来自模块 1 的有误差度量 `worst`，以及 `Traffic` 和它所用的 `tensor_bytes`：这个计数器统计每个 eager 算子读写的字节数，它不计视图，并且按存储的大小统计广播视图（自动求导对均值的梯度就会生成这种视图）：这两点在反向传播中都很重要。新增的有 `counted`，统计一个 Function 的前向和反向传播次数；以及 `ordered_sum`，按给定顺序逐一相加 float32 行。第二个代码块打印：(1) `autograd.Function` 的约定，并故意违反它；(2) 在 float32 和 float16 下与 PyTorch 自动求导对照的梯度，以及例题中的那一行；(3) float64 下的 gradcheck，包括它的次数统计、它拒绝的一个错误导数，以及 float32 为什么通不过。第三个代码块加入库中的 `compile_for` 和 `compiled_facts`（模块 1），并打印：(4) $dw$ 的两种归约，以及求和的顺序；(5) 与 eager 模式的 PyTorch 对照的保留字节数和搬运字节数，以及 H100 上 124M 模型一个微批量的屋顶线时间；(6) 编译出的反向 kernel。解释器中的张量都保持很小；运行约需 25 秒，其中三分之一用于编译，不打印计时。

请使用同一设备上非空且数值有限的浮点输入。SwiGLU 的两个输入要连续，形状和类型相同。RMSNorm 的一维增益向量长度应等于列数。除非每一行的范数都非零，否则稳定项应取正值。SwiGLU 补齐后的扁平索引和部分和缓冲区索引都应在有符号 32 位整数范围内。启动器未检查所有这些条件。离线编译假设指针按 16 字节对齐，带偏移量的视图未必满足。输出中的溢出字段取自栈大小（AMD 上为暂存空间大小），并非寄存器溢出引起的读写次数。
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

各组样本梯度均通过与 PyTorch 的对照，按上述指标衡量，float32 下误差为 $10^{-7}$ 量级，float16 下至多为 0.0004，测试覆盖了长度不规整的行、每个程序三行以及三维输入。gradcheck 在 float64 下对两种归约、冻结增益的情形和 SwiGLU 都通过；它拒绝了忘记乘积法则的版本，并且在 float32 下判正确的 SwiGLU 不通过，正如步长的算术所预言的。$dw$ 的两种归约在 768 列中的 671 列的最后几位上不同，至多相差一列的 $\sum_i|p_i|$ 的 $3.4\times10^{-7}$，在界之内；同样的部分和按 1,000 种顺序相加，每列给出 10 到 328 个不同的 float32 结果。解释器按程序顺序相加。GPU 上不同列的相加顺序也可能不同，算出的部分和本身也可能有差异。这 1,000 种排列既没有穷尽所有可能结果，也没有实测 GPU 上的波动。

这里估算的是逻辑流量和理想带宽下的时间，假设所有程序合计读取一次增益且无布局复制。写成 eager 算子的 RMSNorm 反向传播在这里的 CPU 配置下运行 14 个算子，搬运 $21RC+12R+2C$ 个元素，对 124M 模型的一个微批量是 4.23 GB，是 kernel 的 0.605 GB 的七倍：按 H100 的带宽是 1,263 µs 对 181 µs，加上前向传播则是 1,684 µs 对 301 µs。对 SwiGLU 的激活，eager 的 `F.silu(a) * b` 前向搬运 $5n$ 个元素，反向搬运 $9n$ 个，kernel 则为 $3n$ 和 $5n$：3.76 GB 对 2.15 GB，1,122 µs 对 641 µs；写成三个算子时，激活搬运 $26n$ 个。编译之后，反向 kernel 中的原子操作在 H100 上是向量原子操作；在宽度 4,096、8 个线程束时，原子版 kernel 报告每线程使用 104 个寄存器、栈大小为零；SwiGLU 的反向 kernel 每个元素计算一次指数，每个线程 8 条 `ex2.approx`，用 32 个寄存器。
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

解释器检验样本梯度。要考察可重复性并为归约计时，需要 GPU。在支持 CUDA 的新进程中选定设备 0，在导入前设置 `TRITON_INTERPRET=0`，只运行第一个定义代码块和下面的可选代码。CPU 测试请另行运行。本页未运行这段示例。即使原子版本运行二十次都得到相同结果，也不能保证确定性。两组测试都调用了包含输出分配等工作的启动器，并用同一个 H100 两阶段版本的理想带宽耗时作参照。基准测试方法见模块 9。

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

## 本站相关内容 {#elsewhere}

[AI 系列模块 2](../ai/module_02_ZH.html#s4) 解释反向模式自动微分，Function 提供的正是它所用的向量-雅可比积；[预训练实战，模块 1](../pretrain/module_01_ZH.html#tensors) 解释 `loss.backward()` 在训练循环中做什么。[基础模型与预训练，模块 5](../llm/module_05_ZH.html#training) 用有限差分检查手写的梯度，[它的模块 17](../llm/module_17_ZH.html#norm) 解释 RMSNorm 和 [SwiGLU](../llm/module_17_ZH.html#mlp-attention)，并用 NumPy 计算两者的反向传播。[预训练实战，模块 3](../pretrain/module_03_ZH.html#memory) 用保存张量钩子统计一个块为反向传播保留的每个张量，[AI 系统，模块 8](../ai-systems/module_08_ZH.html#memory) 根据一个块保存的激活值规划集群的内存。[AI 系统，模块 2](../ai-systems/module_02_ZH.html#ai) 说明为什么求和的顺序会改变结果，以及原子操作对它有什么影响；[预训练实战，模块 1](../pretrain/module_01_ZH.html#determinism) 说明逐位可复现的价值，以及线程怎样破坏它；[AI 与大语言模型的数学基础，模块 7](../ai-maths/module_07_ZH.html#precision) 说明舍入怎样运作。在本系列中，模块 1 编写了 SwiGLU 的前向 kernel，模块 2 编写了 RMSNorm 的前向 kernel；模块 3 阅读寄存器和共享内存；模块 6 可以在前向传播时算出并缓存交叉熵的梯度；模块 8 编写 FlashAttention 的反向传播，其中分组查询注意力不需要原子操作；模块 10 把这样的 Function 注册为 `torch.compile` 能够追踪的自定义算子（custom op）；模块 12 把它们放进 124M 模型。

## 练习 {#exercises}

:::: exercise RMSNorm 忽略的方向 {#ex-5-1} ★
(a) 证明 RMSNorm 的输入梯度满足 $x\cdot dx=\epsilon\,r^2\sum_jg_j\hat x_j$，因而 $\epsilon=0$ 时它与 $x$ 正交，并说明为什么必然如此。(b) 对例题中的那一行，即 $x=(1,3,-1,5)$、$w=(2,1,1,1)$、$dy=(1,-2,0,1)$，取 $\epsilon=10^{-5}$，计算 $x\cdot dx$。(c) 一位同事的 kernel 丢掉了均值项，返回 $dx=r\,g$。本课的哪些测试能抓住它？对例题中的那一行、取 $\epsilon=0$ 时，$x\cdot dx$ 是多少？
::: solution
(a) 记 $m=\overline{g\odot\hat x}=\tfrac1C\sum_jg_j\hat x_j$，并利用 $r\,x_j=\hat x_j$。于是 $x\cdot dx=\sum_jr\,x_jg_j-m\sum_jr\,x_j\hat x_j=Cm-m\sum_j\hat x_j^2$。由于 $\sum_j\hat x_j^2=C\,r^2\,\overline{x^2}=C\,r^2(r^{-2}-\epsilon)=C(1-\epsilon r^2)$，它等于 $Cm\,\epsilon r^2=\epsilon r^2\sum_jg_j\hat x_j$。$\epsilon=0$ 时，对任意 $c>0$，RMSNorm 对 $cx$ 给出与 $x$ 相同的输出，所以 $x$ 沿自身方向移动时损失不变，在这个方向上的导数 $x\cdot dx$ 为 0。取正的 $\epsilon$ 会打破这种不变性，行均方较小时尤其明显。

(b) 均方为 9，所以 $r^2=1/(9+10^{-5})$。$\sum_jg_j\hat x_j=r\sum_jg_jx_j=r\,(2-6+0+5)=r$，所以 $x\cdot dx=\epsilon r^3=10^{-5}\times(9.00001)^{-3/2}=3.70\times10^{-7}$。

(c) gradcheck 立即失败，因为解析雅可比矩阵缺了第二项；与 PyTorch 自动求导的比较也会失败。取 $\epsilon=0$ 时，错误的梯度有 $x\cdot dx=r\sum_jg_jx_j=1/3$，而不是 0：这是一个不需要任何参照的一行测试。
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

:::: exercise LayerNorm 的反向传播 {#ex-5-2} ★★
模块 2 的 LayerNorm 计算 $y=\hat x\odot w+b$，其中 $\hat x=(x-\mu)\,r$，$r=(\sigma^2+\epsilon)^{-1/2}$，$\mu$ 和 $\sigma^2$ 是行的均值和方差。(a) 推导 $dx$、$dw$ 和 $db$，并与 Triton 的教程 05 比较。(b) 对行 $x=(1,3,-1,5)$，取 $w=(2,1,1,1)$、$dy=(1,-2,0,1)$ 和 $\epsilon=0$，计算 $dx$，并解释为什么它的各条目之和为零。(c) 前向传播必须保留什么？反向 kernel 有什么变化，包括被屏蔽的通道？
::: solution
(a) 现在 $\hat x_k=(x_k-\mu)\,r$，其中 $\partial\mu/\partial x_j=1/C$，$\partial r/\partial x_j=-r^3(x_j-\mu)/C$，所以 $\partial\hat x_k/\partial x_j=r(\delta_{jk}-1/C)-r\,\hat x_j\hat x_k/C$。与前面一样取 $g=dy\odot w$：
$$
dx=r\,\big(g-\bar g-\hat x\;\overline{g\odot\hat x}\,\big),
$$
按行求和，$dw=\sum dy\odot\hat x$，$db=\sum dy$。教程 05 把两个均值命名为 $c_1=\overline{\hat x\odot g}$ 和 $c_2=\bar g$，并计算 `dx = (wdy - (xhat * c1 + c2)) * rstd`：同一个公式。

(b) $\mu=2$，$x-\mu=(-1,1,-3,3)$，$\sigma^2=5$，$r=1/\sqrt5$，$\hat x=(-1,1,-3,3)/\sqrt5$。由 $g=(2,-2,0,1)$ 可得 $\bar g=1/4$，且

$$
\overline{g\odot\hat x}=\frac{-2-2+0+3}{4\sqrt5}=-\frac1{4\sqrt5}.
$$

将这两个平均值代入反向传播公式。

$$
\begin{aligned}
dx&=\frac{g-\tfrac14+(x-\mu)/20}{\sqrt5}\\
  &=\frac{(1.7,-2.2,-0.4,0.9)}{\sqrt5}\\
  &\approx(0.7603,-0.9839,-0.1789,0.4025).
\end{aligned}
$$

给 $x$ 的每个条目加上同一个常数，LayerNorm 的输出不变，所以沿 $(1,1,\dots,1)$ 的导数，即 $dx$ 各条目之和，为零。与 RMSNorm 一样，$\epsilon=0$ 时 $(x-\mu)\cdot dx=0$。

(c) 为避免重算，除输入外再保存 $\mu$ 和 $r$，用 float32 时每行 8 字节，模块 2 的前向 kernel 已经写出它们。kernel 每行需要两次归约，即 $\sum_jg_j$ 和 $\sum_jg_j\hat x_j$，还需要两个按行求和的权重梯度，所以每个程序要有两行部分和，或者两行原子操作。现在被屏蔽的通道很重要：$x$ 在那里加载 0，所以 $\hat x=-\mu r$ 可能非零。如果 $g$ 在这些通道上为 0，它就什么也不加；但教程 05 加载 $w$ 时没有给 `other=`，得到的是未定义的值，所以它用 `tl.where` 在被屏蔽的通道上把 $\hat x$ 和 $w\odot dy$ 都清零。RMSNorm 的 $\hat x$ 在那里自然就是 0。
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

:::: exercise 让归约顺序不依赖 SM 数 {#ex-5-3} ★★★
Liger 的 RMSNorm 反向传播为每个多处理器启动一个程序，并用 `_dW.sum(dim=0)` 对部分行求和。(a) 对 124M 模型的一个微批量，即 65,536 行、每行 768 个数，每个程序在 A100（108 个多处理器）和 H100（132 个）上各取多少行？为什么每块 GPU 都可能逐位复现自己的 $dw$，两块 GPU 的结果却可能有差别？(b) 设计一个两阶段方案，使相加的顺序不依赖于多处理器的数目，并统计在 float32 下每组 512 行和每组 64 行时它的额外流量。你会选哪一种？(c) 在动手计算中，模拟的不同相加顺序之间至多相差 $\sum_i|p_i|$ 的 $10^7$ 分之几，这个比例很小。为什么一个团队仍可能愿意为确定性付出代价？
::: solution
(a) 在 A100 上每个程序最多 $\lceil65{,}536/108\rceil=607$ 行，最后一个程序处理 587 行。H100 上最多 497 行，最后一个程序处理 429 行。若二进制和第二阶段的归约树固定，每块 GPU 都可以复现自己的求和结果。两块 GPU 的分组不同，舍入结果也可能不同。前面针对 132 个部分和的界以部分和相同为前提，不能直接用于这两个网格之间的比较。

(b) 把分组绑定到数据上，而不是绑定到 GPU 上：每个程序取固定的行数，因而部分行的数目也固定，再由一个其顺序完全由代码固定的第二阶段把它们相加，例如 `BLOCK_R=1` 的 `sum_rows_kernel`，它把每列的部分和严格地一个接一个相加（一次 16 行时，它最后的 `tl.sum` 遵循编译器构建的任何树）。每组 512 行给出 128 个部分行：写出再读回 $128\times768\times4=393{,}216$ 字节，共 786,432 字节，是反向传播 605 MB 的 0.13%。每组 64 行给出 1,024 个部分行和 6,291,456 字节，即 1.0%。128 个程序在这里的 H100 上至少会让 4 个 SM 闲置。在 A100 上，至少 20 个程序需要与别的程序共用 SM，可能并发执行。我会优先测试每组 64 行的方案，看看更高的并行度是否值得。它的第二阶段更长，每列 1,024 项，所以它的界是 $\gamma_{1023}$ 而不是 $\gamma_{127}$；这个界只涵盖第二阶段。仅固定顺序无法保证跨编译器、跨设备逐位一致。

(c) 逐位复现便于调试，也方便比较断点续训与连续训练。小差别会在训练中传递。预训练实战模块 1 中，单线程和双线程训练 30 步后的损失分别为 7.38393 和 7.38499。这里的界是 $\sum_i|p_i|$ 的 $1.56\times10^{-5}$ 倍，系数约为 bf16 正规数相对间距下界 $2^{-8}$ 的 1/250。但各项相消时，两者使用的尺度不同。即使很小的扰动也可能跨过舍入边界。可复现并不意味着更准确。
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

## 自测 {#quiz}

```quiz
? `forward(ctx, x, weight, eps, dw_mode)` 返回 `y`，其中 `eps` 是浮点数，`dw_mode` 是字符串。`backward(ctx, dy)` 必须返回什么？
- [ ] `dx` 和 `dw`
- [x] `dx`、`dw`、None、None
- [ ] `dx`、`dw` 和保存的 1/rms
> `forward` 的每个输入一个梯度，按顺序排列，不是张量的输入对应 None。只返回两个值会引发“returned an incorrect number of gradients (expected 4, got 2)”。

? 在解释器中，原子版 RMSNorm 反向传播的两次运行给出完全相同的位。这对 H100 说明了什么？
- [ ] 原子版本在 GPU 上也是确定的
- [x] 什么也说明不了：解释器按网格顺序一次运行一个程序，所以它的原子操作总是按程序顺序相加
- [ ] 对这些值，float32 加法满足结合律
> 在 GPU 上，各程序的加法到达的顺序可能随运行而变；同样 132 个部分和按 1,000 种顺序相加，在一列中给出多达 328 个不同的 float32 结果。

? gradcheck 为什么在 float64 下运行？
- [ ] 反向 kernel 只能在 float64 下计算
- [x] 在 float32 下，它步长为 $10^{-6}$ 的中心差分可能有很大舍入误差
- [ ] PyTorch 的自动求导无法构建 float32 的雅可比矩阵
> 在 3 附近，float32 数相距 $2.4\times10^{-7}$，仅输入舍入带来的间距偏差上界就约为 12%。默认容差是 0.1% 的相对误差加 0.00001 的绝对误差。
```
