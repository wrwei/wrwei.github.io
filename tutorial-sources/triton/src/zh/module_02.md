---
title: 归约：softmax 与归一化
part: 1
minutes: 90
needs: 模块 1；[AI 系统，模块 5](../ai-systems/module_05_ZH.html) 会有帮助
lead: 让每个程序负责一整行，用 `tl.max` 和 `tl.sum` 归约它，写出 Transformer 运行的 softmax、RMSNorm 和 LayerNorm；然后算清楚为何按逻辑读写量估算，融合后只需搬运 PyTorch eager 模式下逐算子实现同一 softmax 所需字节数的约四分之一，并读懂编译器为归约生成的 warp 洗牌。
goals:
  - 编写每个程序一行的数值稳定的 softmax，用各个归约所忽略的值填充被屏蔽的通道（最大值用 −inf，求和用 0），并用运行最大值和经过重新缩放的运行和，分段流式处理比一个块更长的行，例如 124M 模型的 50,304 个 logits
  - 编写 RMSNorm 和 LayerNorm 的前向传播，为反向传播保存 1/rms，或者均值和 1/std，并在 fp32 和 fp16 下、在长度不规整的行上对照 PyTorch 测试全部四个 kernel
  - 逐个算子统计流量：写成五个 eager 算子的 softmax 搬运 $8RC+4R$ 个元素，融合后为 $2RC$ 个，对 124M 模型一个微批量的 logits，在 H100 SXM 上的屋顶线估计分别是 15.7 ms 和 3.9 ms；并读懂编译出的归约：4 个线程束时，14 次 warp 洗牌和 16 字节共享内存
---

模块 1 的 kernel 给每个元素一个自己的通道（lane），没有哪个通道会去看另一个通道。softmax 不能这样工作：每个输出都通过行的最大值和总和依赖于整行。Transformer 中的归一化也是如此，它们通过行的均方，或者均值和方差，依赖于整行。这些运算是**归约**（reduction），Triton 把每个归约变成一次调用，即对程序（program）处理的一个块（block）调用 `tl.max` 或 `tl.sum`。本课让每个程序负责一行。它编写 softmax 并使其数值稳定；用各个归约所忽略的值填充长度不规整的行中被屏蔽的通道；用在线 softmax 分段流式处理一个块装不下的长行，FlashAttention 在模块 7 中会再次用到它；并编写均方根归一化（RMSNorm）和层归一化（LayerNorm），保留模块 5 的反向传播需要的东西。然后，我们比较融合 kernel 和用 eager 模式的 PyTorch 算子写成的同一计算的读写量（每个算子都把结果写到内存，供下一个算子读回），并读懂编译器把 `tl.max` 变成了什么：每个线程内部的一棵树，线程束（warp）内各线程之间的洗牌（shuffle），以及线程束之间的共享内存。与模块 1 一样，kernel 在 Triton 的解释器中运行并对照 PyTorch 检验，编译出的代码则是为本机所没有的 A100、H100 和 B200 构建的。

## 每个程序一行 {#softmax}

softmax 把含 $C$ 个数的行 $x$ 变成概率：
$$
y_j=\frac{e^{x_j-m}}{\sum_k e^{x_k-m}},\qquad m=\max_k x_k .
$$
假设 $C>0$ 且所有 logits 在计算类型中都是有限数。若整行都是负无穷大，相减就没有定义。对有限输入，在精确算术中减去最大值什么也不改变，因为分子和分母都乘上了 $e^{-m}$。在浮点运算中，正是它让 softmax **数值稳定**（numerically stable）：每个指数函数的自变量都不大于 0，所以指数函数不会溢出；最大的一项恰好是 1，所以和至少为 1。不减去最大值时，$x$ 超过约 88.72 时 $e^x$ 就会溢出 float32，超过约 11.09 时溢出 float16，这两个数是最大有限值的对数（[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats)）。PyTorch 的 `torch.exp` 在 float16 下对 11 给出 59,872，对 12 给出无穷大。动手计算用不减去最大值的 softmax 处理约为 100 的 logits，每一行的输出都出现 NaN，即无穷大除以无穷大，而稳定的 kernel 与 PyTorch 的差在 $2\times10^{-7}$ 以内。

kernel 把矩阵的一行交给程序 `row`，并把整行放在一个块中。这里的启动器要求列步长为 1，行数和列数均为正。块的长度必须是 2 的幂，所以 `BLOCK` 取不小于 $C$ 的最小的 2 的幂，并像模块 1 那样，用掩码（mask）关掉越过末尾的通道：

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

`tl.max(x, axis=0)` 和 `tl.sum(x, axis=0)` 把块归约成一个数，这个数随后在 `x - ...` 和 `num / ...` 中广播回整个块。两者都用 Triton 本身写成，建立在带组合函数（`tl.maximum` 或 `+`）的 `tl.reduce` 之上，它们在一个值得了解的细节上有所不同：`tl.max` 在归约之前把 16 位浮点数加宽为 float32，而 `tl.sum` 对浮点输入按原类型求和，除非给出 `dtype=`（见 [Triton 3.9.0 的 `standard.py`](https://github.com/triton-lang/triton/blob/v3.9.0/python/triton/language/standard.py)）。kernel 在加载行时就把它转换为 float32，这也合乎 `tl.exp` 的要求：它只接受 float32 和 float64。Triton 还有 `tl.softmax(x, dim=0)`，它的轴默认为 0，而不是最后一个轴；`torch.softmax` 没有默认值，必须给出 `dim`。

`tl.load` 用 `other=` 为被屏蔽的通道指定填充值。若省略它，[这些通道的返回值未定义](https://triton-lang.org/main/python-api/generated/triton.language.load.html)。应选用归约的单位元，求最大值用 −inf，求和用 0。对于 softmax，−inf 不影响最大值，在指数和中又只贡献 $e^{-\infty}=0$。若填 0，每个填充位置都会给指数和增加一项正数。只有当最大值相对于填充数量足够大时，这种影响才可能很小。动手计算显式分配了填充区，在输入端放入 NaN，在输出端放入哨兵值（−7），借此发现影响归约结果的多余读取和改变填充内容的写入。

::: example 被屏蔽的通道加进了什么
取 logits $(-1,-3,-2,-5,-4)$：$C=5$，所以 `BLOCK` 为 8，有三个通道被屏蔽。用 −inf 填充时，被屏蔽的通道消失，kernel 返回 PyTorch 的概率 $(0.6364, 0.0861, 0.2341, 0.0117, 0.0317)$。用 0 填充时，它们先把最大值从 −1 提高到 0，在精确算术中仅改变平移量不会影响概率；然后每个通道给和加上 $e^{0}=1$：和变成 $0.5781+3=3.5781$，而不是 $0.5781$。每个概率都按同一比例缩小，它们的和为 0.1616，正如动手计算所打印的。对正的 logits $(1,3,2,5,4)$，同样的错误给 1.5713 的和加上 $3e^{-5}=0.0202$，每个输出都小 1.27%：错了，但近得足以混过宽松的测试。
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

过大的块会给寄存器带来压力。124M 模型的词表有 $V=50{,}304$ 个条目，一行 bf16 logits 用一个块装下需要 65,536 个通道。为 H100 编译、使用 32 个线程束时，1,024 个线程共享多处理器的 65,536 个寄存器，因而每个线程至多用 64 个，编译结果显示每个线程的栈大小为 184 字节，提示可能存在寄存器溢出（spill，见模块 3）。比一个合适的块更长的行，改为分段流式处理。三遍就够了：一遍求最大值，一遍求和，一遍写出。[Milakov 和 Gimelshein（2018）](https://arxiv.org/pdf/1805.02867)称之为安全 softmax（safe softmax），每个元素访问内存 4 次；他们还证明了最大值和总和可以在一遍中求出，把访问次数降到 3 次。在已经看过的元素上维护一个运行最大值 $m$ 和一个运行和 $d=\sum e^{x_j-m}$。一个块 $B$ 到来时，它最大的元素可能提高最大值，于是按旧最大值计算的旧和要重新缩放到新最大值：
$$
\begin{aligned}
m'&=\max\big(m,\ \max_{j\in B}x_j\big),\\
d'&=d\,e^{m-m'}+\sum_{j\in B}e^{x_j-m'} .
\end{aligned}
$$
最后一个块之后，$m$ 就是行的最大值，$d$ 就是 softmax 的分母，第二遍写出 $e^{x_j-m}/d$。这就是**在线 softmax**（online softmax）。它在 `softmax_looped_kernel` 中的第一遍如下：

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

重新缩放因子 $e^{m-m'}$ 不超过 1，所以缩放不会让旧和变大。在 Tesla V100 上，以 float32、每批 4,000 行，在每行 4,000 个条目时，论文中两遍完成的在线 softmax 达到安全 softmax 约 1.3 倍的速度，接近二者内存访问次数之比 4/3（Milakov 和 Gimelshein，2018）。kernel 把 $m$ 和 $d$ 保存为标量，每个块都立即归约。逐通道的运行值会把归约推迟到最后，但一个在每个块中都被屏蔽的通道会始终保持 $m=-\infty$，并计算 $e^{-\infty-(-\infty)}$，结果是 NaN。Triton 的 LayerNorm 教程确实保留逐通道的部分和 `_mean += a`，在循环结束后才归约一次：对单纯的求和，这是安全的。模块 7 把同样的重新缩放用于输出累加器，使 FlashAttention 从不写出分数矩阵（[AI 系列模块 6](../ai/module_06_ZH.html#s10) 证明了精确算术下的等价性；[AI 系统，模块 5](../ai-systems/module_05_ZH.html#flash) 计算它节省了什么），模块 6 则用这个运行的数对计算交叉熵的 log-sum-exp。

在这个规模下，还有一个重要细节。四个主要 kernel 在将行索引乘以步长之前，先把它转换为 int64。124M 模型有 65,536 行、每行 50,304 个 logits，偏移达到 $3.3\times10^9$，超过有符号 int32 的上限 $2^{31}-1\approx2.1\times10^9$。即使指针本身是 64 位，偏移计算溢出也可能导致非法读写。用于小规模诊断的辅助 kernel 假设偏移能用 int32 表示。若扩大示例规模，也要先扩宽偏移计算的类型。

::: example 一行的两个块
以大小为 2 的块流式处理行 $(1,3,2,5)$。第一个块之后，$m=3$，$d=e^{1-3}+e^{3-3}\approx1.1353$。新的最大值为 5，因此把旧和乘以 $e^{3-5}\approx0.1353$，得到约 0.1537。再加上第二个块的 $e^{2-5}+e^{5-5}$。各项先保留精度，最后才舍入，得到 $d=e^{-4}+e^{-2}+e^{-3}+1\approx1.2034$，这与对整行计算 $\sum_j e^{x_j-5}$ 的表达式完全相同。第二遍写出的结果约为 $(0.0152, 0.1125, 0.0414, 0.8310)$。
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

### 如果直接沿用旧和会怎样？ {#online-lab}

::: widget name=online-softmax
先让最后一个分数保持为 5，选择**直接沿用旧和**。分子以 5 为基准，但分母中第一块的贡献仍以 3 为基准。预测输出之和会往哪个方向变化。接着把最后一个分数降到 3，解释为什么这时看不出错误。最后将所有分数同时加上 1,000。哪些数值应当保持不变？
:::

[模块 7](module_07_ZH.html) 将在更新分母和加权值向量时用到同样的修正。

## RMSNorm 和 LayerNorm {#norms}

[基础模型与预训练，模块 17](../llm/module_17_ZH.html#norm) 中的归一化是归约加上随后的逐元素工作。**RMSNorm** 把一行乘以加了稳定项的均方根倒数，再乘以可学习的增益 $w$；**LayerNorm** 先减去行的均值 $\mu$，乘以加了稳定项的标准差倒数和增益，再加上可学习的偏置 $b$：
$$
\begin{aligned}
\text{RMSNorm: }&y=x\,r\,w,\ \ r=\big(\overline{x^2}+\epsilon\big)^{-1/2},\\
\text{LayerNorm: }&y=(x-\mu)\,r\,w+b,\\
&r=\big(\sigma^2+\epsilon\big)^{-1/2},
\end{aligned}
$$
其中 $\overline{x^2}$ 是平方的均值，$\sigma^2$ 是按全部 $C$ 个元素计算的总体方差。取 $\epsilon>0$。增益和偏置向量都应长为 $C$，且与输入位于同一设备。这里的封装函数假设长度正确，按单位步长加载。每个 kernel 都让每个程序负责一行，用 `other=0.0`（求和所忽略的值）加载它，并在 float32 下计算：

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

`ACC` 是 kernel 计算所用的类型：float32，或者在模块 5 用 `gradcheck` 测试 kernel 时为 float64。值得注意的是 `tl.store(rstd_ptr + row, rstd)` 这一行：kernel 为反向传播保留 $r$，本课的 fp16 和 fp32 实验中每行一个 float32 数。对 $x$ 的梯度需要归一化后的行 $\hat x=x\,r$；$x$ 本来就作为这一层的输入保留着，于是 $r$ 以每行 4 字节的代价重建 $\hat x$，而不必保存行的第二份副本。LayerNorm 的 kernel 仿照 Triton 的教程 05，把整行放在一个块中，保留 $\mu$ 和 $r$：每行两个数。PyTorch 自己的 `native_layer_norm`，即 `F.layer_norm` 背后的单个算子，在输出之外也返回同样这一对数，正如动手计算所打印的。模块 5 编写使用它们的反向传播。

在 LayerNorm 中，掩码还需要多想一步。被屏蔽的通道加载 0，这对均值是正确的；但减去均值之后，它保存的是 $-\mu$，它的平方会给平方和加上 $\mu^2$。kernel 在求平方之前把这些通道清零，与教程 05 的做法相同：

```python norun
    mean = tl.sum(x, axis=0) / n_cols
    xc = tl.where(mask, x - mean, 0.0)    # masked lanes would otherwise add mean^2 to the variance
    rstd = 1 / tl.sqrt(tl.sum(xc * xc, axis=0) / n_cols + eps)
```

没有 `tl.where` 时，$\text{BLOCK}-C$ 个被屏蔽的通道各加上 $\mu^2$，所以方差会大出 $(\text{BLOCK}-C)\,\mu^2/C$。行宽为 2 的幂的测试看不到这一点，因为没有通道被屏蔽。124M 模型的宽度 $d=768$ 不是 2 的幂：它的行放在大小为 1,024 的块中，有 256 个通道被屏蔽，方差会大出 $\mu^2/3$，动手计算在均值接近 1、宽为 768 的行上测得的正是这个超出量。先减去均值再求平方，而不是一遍算出 $\overline{x^2}-\mu^2$，还能保护方差免受相消（cancellation）之害（练习 2.3）；行保存在寄存器中，第二次归约不增加任何内存流量。

::: example 长度不规整的一行
取[基础模型与预训练，模块 17](../llm/module_17_ZH.html#norm) 中的向量 $(1,3,-1,5)$，在末尾添上一个 2。这一行的均值为 2，均方为 $40/5=8$，因此忽略很小的稳定项后，RMSNorm 保存 $r=1/\sqrt8\approx0.3536$。中心化后，它是 $(-1,1,-3,3,0)$，方差为 $20/5=4$，所以 LayerNorm 保存 $\mu=2$ 和 $r=0.5000$（$10^{-5}$ 的 $\epsilon$ 让 $r$ 移动 $6\times10^{-7}$）。有五个条目时，`BLOCK` 为 8，有三个通道被屏蔽。如果减去均值后不把它们清零，每个通道都加上 $(0-2)^2=4$，方差变成 $(20+12)/5=6.4$，$r$ 降到 0.3953，施加增益和偏置之前，各个非零中心化分量的归一化结果在绝对值上都比正确值小约 21%。RMSNorm 不需要这样小心：它被屏蔽的通道加载 0，而 $0^2$ 什么也不加。原来的四个条目恰好填满大小为 4 的块，在那里这个错误是看不见的。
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

## 字节和指令 {#bytes}

eager 模式的 PyTorch 一次运行一个算子，每个算子返回一个完整的张量：每个中间结果都写到内存，再由下一个算子读回。用 eager 算子写成的 softmax，即 Triton 教程 02 所统计的分解方式，需要五个算子：行最大值、减法、指数、行求和以及除法。对 $R\times C$ 的矩阵，它们读取 $5RC+2R$ 个元素，写出 $3RC+2R$ 个：
$$
\text{eager: }8RC+4R,\qquad\text{融合: }2RC .
$$
融合 kernel 对每个元素读一次、写一次。循环版读两次，总读写量为 $3RC$ 个元素。动手计算在 PyTorch 分派器处统计张量输入和输出。缓存复用和额外传输都能改变实际 HBM 流量。一个算子也可能在内部遍历多次，例如 `torch.softmax`（这里为 `aten._softmax`）。本课参照 [Triton 教程 02](https://triton-lang.org/main/getting-started/tutorials/02-fused-softmax.html) 与五个算子的分解版本比较，其中只求最大值，不额外写出每行的索引。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion) 讨论了融合的原理。模块 10 考察 `torch.compile` 为这样的运算链生成什么。

在本课使用的 PyTorch 2.16 CPU 版本中，`F.rms_norm` 对样例分派了六个运算，按上述方法共计 $7RC+6R+C$ 个元素。融合 kernel 计为 $2RC+C$ 个元素外加每行 4 字节。这里假设各行复用增益向量时能命中缓存，因此增益向量只计一次。使用 float32 时，估算流量降至原来的约 1/3.5。在本例中 `F.layer_norm` 只分派了一个算子。设备、版本和数据类型都可能改变分派路径。在 [Liger Kernel 的 A100 实验](https://arxiv.org/pdf/2410.10989#page=9)中，隐藏维度为 16,384 时，RMSNorm 的耗时约为其基线的七分之一。论文还报告 LayerNorm 耗时下降约 30%。两者的基线不同，不能单凭对比就分离出融合本身的影响。

::: example 一个微批量的 logits
[预训练实战](../pretrain/module_03_ZH.html#memory)为 124M 模型做计划时，微批量（micro-batch）为 $b=64$ 个序列，每个序列 $T=1{,}024$ 个词元（token）：$R=65{,}536$ 行，每行 $V=50{,}304$ 个 bf16 logits，共 6.59 GB。五个 eager 算子搬运 $(8RV+4R)\times2$ 字节，即 52.7 GB，若这些读写全都经过 HBM，按 H100 SXM 的 3.35 TB/s 估计为 15.7 ms。把每行放在一个块中的 kernel 搬运 $4RV$ 字节，即 13.2 GB，需 3.94 ms，只有前者的四分之一；循环版 kernel 每行读两次，搬运 19.8 GB，需 5.90 ms，仍只有 eager 的 1/2.67。再单独估计指数运算的开销。$RV=3.30\times10^9$ 次指数运算在特殊函数单元上运行，[Shah 等（2024）](https://arxiv.org/pdf/2407.08608#page=5)给出的速率是每个多处理器每个时钟周期 16 次，在 132 个多处理器、1,830 MHz 下为 3.9 TFLOP/s，共需 0.85 ms；循环版 kernel 两遍都要计算指数，暂不计缩放，估计时间加倍至 1.7 ms，仍远低于它的 5.90 ms。对同样这些词元的 float32 激活值做 RMSNorm（$d=768$，201 MB），作为六个 eager 算子搬运 1.41 GB，融合后搬运 0.403 GB：421 µs 对 120 µs。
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

编译器把 `tl.max` 和 `tl.sum` 变成了什么？以 float16、`BLOCK` 1,024、4 个线程束为 H100 编译，并像以这样的尺寸启动时那样，把 `n_cols` 和各个步长标记为 16 的倍数（模块 1），softmax 的代码短到可以通读；模块 3 会逐一讲解产生它的各个阶段。128 个线程各保存 8 个元素。每个线程用一次以掩码为谓词的 128 位加载读入它的 8 个元素，目标寄存器预置为 `0xfc00fc00`：两个 float16 的 −inf，这就是机器语言中的 `other=`。随后每次归约分三级进行，按 `ReduceOpToLLVM.cpp` 的安排：

1. **线程内**：7 条 `max.f32` 以树的形式合并它的 8 个值；
2. **线程束内**：5 条 `shfl.sync.bfly` 指令，即偏移为 16、8、4、2 和 1 的蝶形洗牌，每条之后跟一条 `max.f32`；通道 $i$ 与通道 $i$ XOR 偏移交换值，所以五步之后线程束的每个通道都持有线程束的最大值；
3. **线程束之间**：每个线程束把结果写到共享内存，一个 `bar.sync` 屏障等待所有线程束写完，然后每个线程读回 4 个线程束的值中的一个，再用两次洗牌（偏移 2 和 1）合并。总共 14 条 `max.f32`：先 7 条，再 5 条，最后 2 条。

接下来是指数：每个元素乘以 `0f3FB8AA3B`，即舍入到 float32 的 $\log_2e\approx1.4426950$，再交给 `ex2.approx.f32`，因为 $e^x=2^{x\log_2e}$。本例中，Triton 的 NVIDIA 后端这样实现 float32 的 `tl.exp`（float64 则调用库函数）；教程 02 提醒说，Triton 的指数“快速但近似”。解释器用 NumPy 的 `exp` 计算，所以 GPU 上的结果可能不同。应在硬件上复核容差。第二个屏障在求和重用共享内存之前保护它，求和以 `add.f32` 走同样的三级。最后是八条 `div.full.f32`（在 Triton 中，`/` 对 float32 就是这个意思；`tl.fdiv` 加上 `ieee_rounding=True` 才要求正确舍入的除法）、转换为 float16，以及一次以掩码为谓词的 128 位存储。在 `ptxas` 由此生成的机器码中，指数运算变成多功能单元上的 `MUFU.EX2` 指令，八次除以同一个和的除法共用一次倒数运算 `MUFU.RCP`。

`num_warps` 决定工作在这几级之间怎样分配。为 H100 编译、使用 $w$ 个线程束时，每个线程保存 $1{,}024/(32w)$ 个元素，每次归约需要 $\log_2 32+\log_2 w$ 次洗牌，$w>1$ 时每个线程束需要 4 字节共享内存。一个线程束时不需要共享内存，也不需要屏障，但它的线程各保存 32 个元素，需要 50 个寄存器；16 个线程束时，每个线程保存 2 个元素，用 15 个寄存器，洗牌 18 次。A100（`sm_80`）和 H100 的 4 线程束版本中，PTX 操作码计数相同。B200（`sm_100`）则不然：Triton 的后端把 float32 最大值的洗牌换成 `redux.sync.max.f32`，每级一条指令，而求和仍然用洗牌。哪个 `num_warps` 最快，取决于还有什么限制多处理器，模块 3 从寄存器和共享内存推算这一点，模块 9 则测量它；教程 02 用的是 8。

::: example 数一数洗牌
4 个线程束时，一次归约需要 $5+2=7$ 次洗牌，softmax 的两次归约需要 14 次，外加 16 字节共享内存和三个屏障。16 个线程束时是 $2\times(5+4)=18$ 次洗牌和 64 字节；1 个线程束时是 $2\times5=10$ 次洗牌，没有共享内存，也没有屏障。在 B200 上、4 个线程束时，最大值用 2 条 `redux.sync` 代替 7 次洗牌，只剩下求和的 7 次。在每种情况下，每个线程都计算 $1{,}024/(32w)$ 次指数：4 个线程束时 8 次，1 个线程束时 32 次。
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

::: compute 四个 kernel 的七项检查
第一个代码块是本项目 `kernels.py` 中本课需要的部分：为指定 GPU 编译并读取结果的辅助函数、屋顶线模型（roofline），以及本课的 kernel，连同它们的启动器、PyTorch 参照实现和字节计数，与库中一致。本课这份副本中新增的有：`cuobjdump`，为 `compiled_facts` 和 `sass_opcodes` 运行 Triton 的 wheel 包中的反汇编器；`sass_opcodes`，统计 `ptxas` 生成的机器指令；`softmax_demo_kernel`，一个带开关的 softmax，可以切换被屏蔽通道的填充值以及是否减去最大值；`row_variance_kernel`，计算 LayerNorm 的方差，可选择是否把被屏蔽的通道清零；以及 `softmax_eager`，五个算子的 softmax。来自模块 1 的有：误差度量 `worst`，以及 `tensor_bytes` 和 `Traffic`，后者是一个 `TorchDispatchMode`（PyTorch 的 `FlopCounterMode` 背后的钩子），记录 PyTorch 分派的每个算子及其读写的字节数。第二个代码块加入 `padded_rows`，即用于矩阵各行的模块 1 的投毒填充（poisoned padding），并打印：(1) 每个 kernel 在 float32 和 float16 下与 PyTorch 的对照，包括循环版 softmax 在 50,304 宽的行上的结果；(2) 用毒值检验掩码；(3) 例题各行上的填充值和方差；(4) 做与不做减法时的大 logits。第三个代码块打印：(5) eager 模式 PyTorch 的算子和字节数，(6) H100 上 124M 模型一个微批量的屋顶线时间，以及 (7) 为 A100、H100 和 B200 编译、1 到 16 个线程束的 softmax。解释器中的张量都保持很小；整个运行约需 15 秒，其中约一半用于编译，不打印计时。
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

对这些样本，单块 kernel 的 fp32 最大归一化误差为 $10^{-7}$ 量级，循环版 softmax 为 $10^{-6}$ 量级。fp16 测试以参照输出的最大绝对值为尺度，容差取 $2^{-10}$，约为 fp16 正规数单次舍入误差上限的两倍。结果全部通过。输入填充没有让输出出现 NaN，输出哨兵值也保持不变。在五个 logits 的例子中，错误地用零填充使输出之和变为 0.1616。在 768 列的例子中，省略 `tl.where` 使方差增加 $\mu^2/3$。对 50,304 列的行，单块版本编译结果中的每线程栈大小为 184 字节，循环版为零。输出中将其标为“spilled”。栈大小可以提示寄存器压力，不能直接当作传输的字节数。

解释器只检查选定的样例。另起一个 GPU 进程，在导入前设置 `TRITON_INTERPRET=0`，只运行第一个代码块中的定义。计时之前先在 GPU 上验证结果。下面的代码按无法避免的流量（$2RC$ 个元素）折算带宽，比较三种 softmax，正如教程 02 报告结果的方式。本页没有运行它，模块 9 讲解如何正确地为 kernel 计时。

```python norun
x = torch.randn(4096, 50304, device="cuda", dtype=torch.bfloat16)   # 4,096 rows of logits
for name, fn in (("eager, five operators", softmax_eager), ("torch.softmax", lambda x: torch.softmax(x, -1)),
                 ("Triton, looped", lambda x: softmax_looped(x, 4096))):
    ms = triton.testing.do_bench(lambda: fn(x))
    print(f"{name:22s} {ms:.3f} ms, {2 * x.numel() * x.element_size() / ms / 1e6:.0f} GB/s of useful traffic")
```

## 本站相关内容 {#elsewhere}

[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion) 解释了为什么融合对受限于内存带宽的工作有利，并[计算 FlashAttention 节省了什么](../ai-systems/module_05_ZH.html#flash)；[它的模块 4](../ai-systems/module_04_ZH.html#execution) 跟随线程束走过一个多处理器。[AI 系列模块 6](../ai/module_06_ZH.html#s10) 证明在线 softmax 是精确的。[基础模型与预训练，模块 17](../llm/module_17_ZH.html#norm) 解释为什么 Transformer 在每个子层之前用 RMSNorm 做归一化，[预训练实战，模块 3](../pretrain/module_03_ZH.html#kernels) 在训练步中打开融合 kernel。[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 给出溢出阈值背后 float16 和 bf16 的范围，[它的模块 20](../ai-maths/module_20_ZH.html#roofline) 给出这些时间背后的屋顶线模型。在本系列中，模块 1 介绍了网格、掩码和解释器；模块 3 阅读编译器的各个阶段、向量加载和溢出；模块 5 用保存的 $r$ 和 $\mu$ 编写归一化的反向传播；模块 6 把在线 log-sum-exp 变成融合交叉熵；模块 7 把重新缩放带入 FlashAttention。

## 练习 {#exercises}

:::: exercise 填充值 {#ex-2-1} ★
(a) 一个 kernel 用带掩码的加载读取每一行并归约。对行最小值、平方和、乘积，以及像 softmax 中那样计算的 log-sum-exp，`other=` 各应取什么？(b) softmax kernel 在大小为 4 的块中拿到行 $(2,0,1)$，`other=0.0`。它返回什么？输出之和是多少？
::: solution
(a) 各个归约所忽略的值：最小值取 $+\infty$，平方和取 0，乘积取 1，log-sum-exp 取 $-\infty$，因为它先求最大值再对指数求和，与 softmax 完全一样。

(b) 最大值仍是 2，因为被屏蔽通道的 0 更小；但被屏蔽的通道给和加上 $e^{0-2}=0.1353$，和从 1.5032 增大到 1.6386。kernel 返回 $(0.6103, 0.0826, 0.2245)$，而不是 $(0.6652, 0.0900, 0.2447)$，输出之和为 0.9174。只检查输出为正、且与输入顺序一致的测试会通过。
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

:::: exercise 两个程序分担一行 {#ex-2-2} ★★
logits $(2,5,1,7,3,6)$ 分给两个程序，每个程序像循环版 kernel 的第一遍那样，为自己的一半返回运行的数对 $(m,d)$。(a) 算出这两个数对。(b) 写出得到整行数对的合并公式，应用它，并与直接求和对照。(c) 模块 6 的交叉熵需要这一行的 log-sum-exp，即 $\ln\sum_je^{x_j}$，它是多少？(d) 为什么部分数对可以按任意顺序合并？把合并作为一次 `tl.reduce` 来运行需要什么？
::: solution
(a) 前一半有 $m_1=5$，$d_1=e^{-3}+1+e^{-4}\approx1.0681$；后一半有 $m_2=7$，$d_2=1+e^{-4}+e^{-1}\approx1.3862$。

(b) 把两个和都重新缩放到较大的最大值，然后相加：$m=\max(m_1,m_2)=7$，$d=d_1e^{m_1-m}+d_2e^{m_2-m}\approx1.5307$，正是全部六个 logits 上的 $\sum_je^{x_j-7}$。循环版 kernel 的更新就是这个合并，其中第二部分是一个块。

(c) $\ln\sum_je^{x_j}=m+\ln d\approx7.4258$。

(d) 合并的对象是互不重叠的位置组，数值相同的元素也要分别计入。在精确算术下，最大值与平移后的指数和只取决于这些位置，所以合并满足结合律和交换律。浮点运算的次序会影响舍入。在同一个程序中，`tl.reduce` 可以用 `@triton.jit` 组合函数归约元组。有效通道从 $(x_j,1)$ 开始，被屏蔽的通道从 $(-\infty,0)$ 开始。要显式处理空组，避免计算 $e^{-\infty-(-\infty)}$。两个独立程序需要先把各自的数对交给共同的归约步骤，例如第二个 kernel。得到归一化因子后，还要计算并写出各个概率。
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

:::: exercise 一遍求方差？ {#ex-2-3} ★★★
对一个块装不下的长行，循环版 LayerNorm 像 Triton 的教程 05 那样把每行读三遍：一遍求均值，一遍求中心化后的值的方差，一遍做归一化。一位同事提议只读一遍行就得到两个统计量：对 $x$ 和 $x^2$ 求和，取 $\sigma^2=\overline{x^2}-\mu^2$。(a) 对宽 768、均值 1,000、标准差 1 的 float32 行，$\overline{x^2}$ 附近的 float32 数彼此相距多远？这对 1 的方差意味着什么？在这样的行上运行两个公式，再在标准差为 0.1 的行上运行。(b) 一行的两个块分别有 $n_a$ 和 $n_b$ 个元素，均值为 $\mu_a$、$\mu_b$，离差平方和为 $M_a$、$M_b$。证明整行有 $M=M_a+M_b+\delta^2n_an_b/(n_a+n_b)$，其中 $\delta=\mu_b-\mu_a$，并在块 $(1,3,-1)$ 和 $(5,2)$ 上检验它。(c) 对长度为 $C$ 的行，每种方案每行搬运多少个元素？你会用哪一种？
::: solution
(a) $\overline{x^2}$ 约为 $10^6+1$，位于 $2^{19}$ 和 $2^{20}$ 之间，那里的 float32 数彼此相距 $2^{19-23}=0.0625$。对 $\overline{x^2}$ 和 $\mu^2$ 各舍入一次，每次就可能已经损失多达 0.03125，占真实方差 1 的百分之几，这还没算上把 768 个百万量级的项相加带来的任何误差。二者之差把两项共有的部分全部相消，只留下它们的误差。下方实验将 float32 计算结果与原始 float64 样本的方差比较，误差包含输入转换的影响。结果显示标准差为 1 时，一遍法的方差最多错 28%。标准差为 0.1 时，总体方差 0.01 低于数的间距，64 行中有 37 行得到零或负值，此时 $1/\sqrt{\sigma^2+\epsilon}$ 可能严重失准或没有定义。像本课的 kernel 那样先减去均值，误差保持在 $10^{-4}$ 以内。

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

(b) 记 $n=n_a+n_b$，整行的均值为 $\mu=(n_a\mu_a+n_b\mu_b)/n$，所以 $\mu_a-\mu=-n_b\delta/n$，$\mu_b-\mu=n_a\delta/n$。在块 $a$ 上，$\sum(x-\mu)^2=\sum\big((x-\mu_a)+(\mu_a-\mu)\big)^2=M_a+n_a(\mu_a-\mu)^2$，因为交叉项之和为零；块 $b$ 同理。相加得 $M=M_a+M_b+(n_an_b^2+n_bn_a^2)\delta^2/n^2=M_a+M_b+\delta^2n_an_b/n$。对 $(1,3,-1)$，$n_a=3$，$\mu_a=1$，$M_a=0+4+4=8$；对 $(5,2)$，$n_b=2$，$\mu_b=3.5$，$M_b=4.5$；$\delta=2.5$，$M=8+4.5+6.25\times6/5=20$：这正是 $(1,3,-1,5,2)$ 的离差平方和，本课的例题求出它的方差为 $20/5=4$。最终相加的各项均非负，避免了两个很大的二阶量相减。

(c) 只计输入和输出元素时，三次读取加一次写入，每行搬运 $4C$ 个元素。像 (b) 那样合并各块的 $(n,\mu,M)$，只需一次读取就得到统计量，就像在线 softmax 一样：两次读取加一次写入，共 $3C$，而且没有相消。一遍公式也只搬运 $3C$，但当均值远大于标准差时，它可能损失精度。长行用合并的方法；只要行能放进一个块，就用单个块，搬运 $2C$，124M 模型宽 768 的行就是这样。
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

## 自测 {#quiz}

```quiz
? 一个 kernel 用掩码加载长度不规整的一行，并把它交给 `tl.max`。`other=` 应当取什么？
- [ ] 0
- [x] −inf
- [ ] 什么也不用：被屏蔽的通道不参与归约
> 被屏蔽的通道带着它们持有的任何值参与归约，没有 `other=` 时这个值是未定义的。−inf 永远不会在最大值中胜出；只要行中的条目全为负，0 就会胜出。

? 对于在线 softmax，当一个块把最大值从 $m$ 提高到 $m'$ 时，为什么运行和要乘以 $e^{m-m'}$？
- [ ] 为了防止和溢出，代价是一点小误差
- [x] 旧的项是按 $e^{x-m}$ 算的，而和必须像新项一样按 $e^{x-m'}$ 计入它们
- [ ] 为了让较早的块比较晚的块权重更小
> 在精确算术下，每个块之后，在已看过的元素上都有 $d=\sum e^{x_j-m}$。

? 编译出的 softmax 在 `ex2.approx.f32` 之前把每个元素乘以 `0f3FB8AA3B`。为什么？
- [ ] 为了把 float16 转换为 float32
- [x] GPU 计算的是 $2^x$，而 $e^x=2^{x\log_2e}$；这个常数是 float32 下的 $\log_2e$
- [ ] 为了缩放 logits，以求数值稳定
> 在这个 NVIDIA 编译版本中，float32 的 `tl.exp` 先做上述换算，再通过特殊函数单元计算以 2 为底的指数。
```
