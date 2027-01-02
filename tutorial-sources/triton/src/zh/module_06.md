---
title: 融合交叉熵
part: 2
minutes: 90
needs: 模块 2 和 5；[预训练实战，模块 12](../pretrain/module_12_ZH.html) 会有帮助
lead: 追踪语言模型损失的内存占用。用一个 kernel 扫描每行两遍，计算交叉熵、z-loss 及其梯度。复用 logits 的存储，再将输出层分块，就能避免生成完整的 logits 矩阵。
goals:
  - 统计 eager 损失持有什么、何时达到峰值：预训练实战带 z-loss 的损失从前向传播到反向传播在此配置下每个词元约保留 10V 字节，当 log-sum-exp 的反向传播生成三个 fp32 临时张量时峰值达到 22V，对 124M 模型 65,536 个词元的微批量为 72.5 GB
  - 编写一个 kernel，每个词元一个程序，借助在线 log-sum-exp 和忽略索引计算交叉熵、z-loss 和它们的梯度，并把梯度写在 logits 上；在 fp32 和 fp16 下对照 PyTorch 测试它，并在 float64 下用 gradcheck 测试
  - 把输出层和损失按词元块分块处理，使任何时候都只存在一个词元块的 logits，并权衡这样省下什么、花费什么：对 124M 模型，一次只有 103 MB 的 logits，而不是 6.59 GB；在前向传播中计算梯度时不增加矩阵运算的主要 FLOP 数，重计算 logits 时每步多 9.0%
---

语言模型以一次矩阵乘积和一个损失结束。输出层把每个词元（token）的隐状态（$H$ 个数）变成 $V$ 个分数，即 **logits**，词表中每个条目一个；交叉熵把每个词元的 logits 变成一个数。算术量不大，内存却不小。本系列的 124M 模型的一个微批量（micro-batch）有 65,536 个词元，每个词元 $V=50{,}304$ 个 logits，共 33.0 亿个值；[预训练实战，模块 12](../pretrain/module_12_ZH.html#recipe) 估算出，它的损失以 eager 方式连同 z-loss 一起计算时，峰值时每个词元持有 $22V$ 字节：72.5 GB，使训练步要向一块 80 GB H100 申请 96.5 GB，超过它的容量。那一页的解决办法是编译损失。本课改为编写 kernel。它先逐个张量、逐个运算统计 eager 损失持有什么，并把统计结果与预训练实战的数字对上。然后它编写一个 kernel，用模块 2 的在线 log-sum-exp，在一次启动中扫描每个有效词元的 logits 两遍，计算损失、z-loss 和它们的梯度，并把梯度写在 logits 上，这样当传入梯度为 1 时，反向传播就无须再分配与 logits 等大的缓冲区。最后，它像 Liger Kernel 的融合线性交叉熵（fused linear cross-entropy）那样，把输出层和损失一起分块处理，使完整的 logits 从不存在，并统计这样做的代价。

## 损失持有什么 {#logits}

输出层为一个 batch 的 $N$ 个词元计算 $xW^{\top}$，其中 $x$ 是它们的 $N\times H$ 隐状态，$W$ 是 $V\times H$ 的输出矩阵，于是得到一个 $N\times V$ 的 logits 矩阵。124M 模型的词表是 GPT-2 的 50,257 个词元，填充到 $V=50{,}304=786\times64$ 行。Llama 3 8B 的论文给出它的词表为 128,000 个词元，宽度为 $H=4{,}096$（Dubey 等，2024，表 3）；在本课所依据的提交中，Liger Kernel 的基准测试配置 `LLAMA_3_8B` 给输出层 128,256 行。124M 模型的一个微批量，即 $b=64$ 个序列、每个 $T=1{,}024$ 个词元，有 $N=65{,}536$ 行 logits，在 bf16 下为 6.59 GB（模块 2 统计过对它们做 softmax 要搬运什么）。对数概率也有同样多的条目，而逐行统计量每个词元只需一个值。

下面是预训练实战的损失，与其核心代码中的定义相同，动手计算运行的也是它：

```python norun
def lm_loss(logits, targets, z_loss=0.0):
    logits = logits.float()
    ce = F.cross_entropy(logits.flatten(0, 1), targets.flatten())
    if not z_loss:
        return ce, ce
    return ce + z_loss * torch.logsumexp(logits, dim=-1).pow(2).mean(), ce
```

**z-loss** 为每个词元加上 $\lambda\ell_t^2$，其中 $\ell_t=\log\sum_je^{x_{tj}}$ 是这个词元的 **log-sum-exp**，即 softmax 归一化项 $Z$ 的对数；它把 $\log Z$ 拉向 0，PaLM 用的是 $\lambda=10^{-4}$（[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes)；[预训练实战，模块 4](../pretrain/module_04_ZH.html#run) 设置了它）。跟着张量走一遍。在自动混合精度（autocast）下，模型交出的是 bf16 的 logits，每个条目 2 字节，调用方仍持有它们。`logits.float()` 生成一份 fp32 副本，每个条目 4 字节。`F.cross_entropy` 运行两个算子，`_log_softmax` 和 `nll_loss_forward`；自动求导为反向传播保留对数概率，即第一个算子的输出。`torch.logsumexp` 保留它的输入（fp32 副本）和它的输出。所以从前向传播结束到反向传播开始，损失为每个词元的每个词表条目持有 $2+4+4=10$ 字节，即每个词元 $10V$ 字节。库中的 `saved_bytes` 统计自动求导保存的张量，并排除调用方自己的张量，它得到的是 $8V$。下文损失公式中的 $x_{tj}$ 表示 logit，与矩阵乘法中表示隐状态的 $x$ 区分开来。用 $V$ 的倍数表示的内存量只计主要项，略去标量及每行的汇总值。

峰值出现在更晚的时候。在这次 CPU eager 跟踪中，反向传播从 z-loss 的分支开始；log-sum-exp 的反向传播把它的梯度 $g\,e^{x-\ell}$ 作为三个算子 `sub`、`exp` 和 `mul` 来计算，每个算子都生成一个新的、每个词元 $V$ 个条目的 fp32 张量，而其他张量仍然存活。到最后一个算子时，损失每个词元持有 $10V+12V=22V$ 字节。随后临时张量和 fp32 副本被释放，交叉熵自己的反向传播只升到 $18V$。不用 z-loss 时，前向传播之后留下 $6V$（fp32 副本立即被释放，因为没有什么保存它），峰值为 $14V$。

动手计算把模块 1 的 `Traffic` 扩展成 `Held`。这是一个 `TorchDispatchMode`，统计分派的算子所返回的存储，跳过能识别出的共享存储，并用 `weakref.finalize` 在 Python 中跟踪其生命周期。算子内部工作区和分配器的取整、缓存、碎片都不在计数内。带 z-loss 的 CPU eager 实验中，`Held` 测得前向传播结束后为 $10.00V$，在 `mul` 处达到峰值，计每个词元 $22V$ 加 8 字节，整体另加 16 字节。主要项包括调用方的 bf16 logits、其 fp32 副本和对数概率（$10V$），以及三个 fp32 临时张量（$12V$）。预训练实战模块 12 还用了编译后损失在 CPU 上约为 $4.5V$ 的观测值。GPU 上的运算顺序、融合情况和张量生命周期都可能改变，需要另行测量。

::: example 一个微批量的损失持有什么
按每个词元 $22V$ 字节计，124M 模型的损失每个词元持有 $22\times50{,}304=1{,}106{,}688$ 字节，即 1.11 MB，对一个微批量的 65,536 个词元是 72.5 GB，与预训练实战的发现一致。编译后，模型的十二个块为反向传播每个词元保留 $12\times27{,}704=332{,}448$ 字节（预训练实战，模块 12），所以单是 eager 损失持有的就是所有块合起来的 3.3 倍。它保存的张量只有 $8V$，即 26.4 GB：只统计这些的计划会漏掉峰值中的 46.2 GB，统计了两遍传播之间持有的 $10V$（33.0 GB）的计划也会漏掉 39.6 GB。对 Llama 3 8B，每个词元 $22\times128{,}256=2{,}821{,}632$ 字节，即 2.82 MB：一个 8,192 个词元的序列就让损失持有 23.1 GB，占一块 80 GB H100 的 29%，而 bf16 的 logits 只有 2.10 GB。不用 z-loss 时峰值为 $14V$，对 124M 模型的微批量同样是 46.2 GB。Liger Kernel 的作者给出了他们自己的例子：对词表为 256k 的 Gemma，一个 8 个序列、每个 4,096 个词元的 batch 会产生“一个精度为 bfloat16 的 16.8 GB logit 张量”（Hsu 等，2024），即 $8\times4{,}096\times256{,}000\times2$ 字节。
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

## 一个 kernel 算出损失、z-loss 和梯度 {#kernel}

设目标未被忽略的词元共有 $n$ 个，且 $n>0$。在这些词元上，损失为
$$
L=\frac1n\sum_t\bigl(\ell_t-x_{t,y_t}+\lambda\ell_t^2\bigr),
$$
其中 $y_t$ 是词元 $t$ 的目标。$\ell_t$ 对 logit $x_{tj}$ 的导数是 softmax 概率 $p_{tj}=e^{x_{tj}-\ell_t}$，所以
$$
\frac{\partial L}{\partial x_{tj}}=\frac{p_{tj}(1+2\lambda\ell_t)-[j=y_t]}{n},
$$
其中 $[j=y_t]$ 在目标处为 1，在其他地方为 0。知道 $\ell_t$、目标和归一化系数后，计算每个梯度分量只需读对应的 logit。如果独占一块用完即可丢弃的 logits 缓冲区，就可以覆盖它。[Liger Kernel](https://github.com/linkedin/Liger-Kernel/blob/main/src/liger_kernel/ops/cross_entropy.py) 采用了这个策略。本系列的 kernel 依照提交 b8acbbe 中的 `liger_cross_entropy_kernel`，去掉了它的标签平滑、类别权重、软上限（soft-capping）和准确率输出；动手计算运行的正是这段代码：

**启动前**要确认 logits 各行互不重叠、列步长为 1，有效行的分数均为有限值。目标向量须连续存储且与 logits 位于同一设备。示例采用 int64 以便与 PyTorch 参考实现兼容。核函数读取 `logits_ptr + y` 时没有掩码保护，因此每个目标都必须等于忽略索引或位于 $[0,V)$ 内。

启动器在用目标值作地址偏移前，先检查目标的形状、存储布局、设备与取值范围。目标可以是 int32 或 int64。若全部目标都被忽略，则抛出 `ValueError`。读取设备上的标志和有效目标数会使主机与 GPU 同步。为训练计时时，可在 CPU 组批阶段完成检查，再把核对过的计数传入核函数，也可以把同步开销计入测量结果。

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

每个程序负责一个词元的一行。它先读取目标。如果目标是**忽略索引**（ignore index），即按 PyTorch 的惯例用于填充和被屏蔽位置的 −100，程序就写出一行零和一个为 0 的损失，从不读取 logits。否则，它先于一切读取目标的 logit $x_{y}$：第二遍会覆盖它。这里依赖第一遍的跨线程束归约来同步，使第二遍覆盖该位置之前能完成目标值的读取。若改变布局或移动读取位置，应在 GPU 上重新检查同步。解释器不能检验线程束间的竞态。第一遍是模块 2 的在线 softmax：运行最大值 $m$ 和 $e^{x-m}$ 的运行和 $d$，每当 $m$ 增大时重新缩放，这样只读一遍行就得到 $\ell=m+\log d$。第二遍再次读取这一行，在 `ACC`（fp32，gradcheck 下为 fp64）中计算梯度的每个条目，并以 logits 自身的 dtype 把它存储在 logit 上。逐词元的损失 $\ell-x_y$ 和 $\ell$ 写入两个采用累加精度的缓冲区，启动器 `cross_entropy_forward` 用同样的精度求出交叉熵和 z-loss 的总和。程序编号在乘以行步长之前被加宽为 int64：在 124M 模型的整个微批量上，偏移达到 $3.3\times10^9$，超过 int32 的 $2^{31}-1$，正如模块 2 所发现的。一个块至多容纳 32,768 个 logits，这是 Liger 的上限；模块 2 发现，65,536 个通道的整行会溢出（spill）。124M 模型的行每遍需要两个块。z-loss 与 Liger 一样，对未被忽略的词元取平均；预训练实战的 `lm_loss` 对所有词元取平均，在没有词元被忽略时两者相同。

`CrossEntropyFunction` 把覆盖后的缓冲区保存为 $\partial L/\partial x$，并将单独输出的交叉熵标记为仅供记录。若传入的标量梯度为 1，反向传播可以直接返回已保存的缓冲区，否则需要另分配缓冲区做乘法。`.item()` 判断可能触发 GPU 同步。这里两个包装器都只用于一阶求导。

**一般的自动求导场景请显式传入 `inplace=False`。** 实验刻意演示了会破坏原数据的存储复用。此处直接写指针，PyTorch 的[原地修改跟踪机制](https://github.com/pytorch/pytorch/blob/main/torch/autograd/function.py) 无法察觉。包装器既未用 `mark_dirty` 声明修改，也没有返回被改动的输入。即使在评估时也会覆盖缓冲区。叶张量、视图、保存的张量或记录预测结果的代码都可能把梯度误当成 logits 而不报错。请使用独占的工作副本，或采用下文的分块版本。

这样的 kernel 应当怎样测试？与模块 1 一样，对照由同样输入算出的 float64 参照。kernel 在 fp32 下计算，在这些样本上，它的损失和梯度与参照一致到约为最大值的 $10^{-7}$；在 fp16 下，梯度只在存储时舍入一次，因此容差取最大绝对值的 $2^{-11}$ 再加上 fp32 运算的误差余量。这个相对容差不是次正规数范围内的误差界（练习 6.2）。忽略索引需要一个错误的 kernel 会失败的测试：动手计算用 NaN 填充被忽略的行，以便发现这些行是否污染了损失，并检查它们的梯度行回来时恰好为 0。掩码需要在末尾之后放毒值，与模块 1 一样：最后一行 logits 后面跟着金丝雀值（canary），第二遍中缺失的掩码会覆盖它们。梯度作为一个整体，则在 float64 下、带着 z-loss 和一个被忽略的词元接受 `torch.autograd.gradcheck` 的检验，它把梯度与 kernel 自己的损失的有限差分比较。

::: example 手算一行
取一个词元，其 logits 为 $x=(1,0,0,-1)$，目标 $y=1$（从 0 数起的第二个条目），$\lambda=10^{-4}$，块大小为 2。第一个块之后，$m=1$，$d=1+e^{-1}\approx1.367879$。第二个块的最大值为 0，没有提高 $m$，因此无须重新缩放先前的和。

$$
\begin{aligned}
d &= 1+2e^{-1}+e^{-2}\approx1.871094,\\
\ell &=1+\ln d\approx1.626523.
\end{aligned}
$$

将概率 $p=e^{x-\ell}$ 写成列向量。

$$
p\approx\begin{bmatrix}
0.534447\\0.196612\\0.196612\\0.072329
\end{bmatrix}.
$$

交叉熵为 $\ell-x_y\approx1.626523$ 奈特。z-loss 再加上 $\lambda\ell^2\approx2.6456\times10^{-4}$。将每个概率乘以 $1+2\lambda\ell\approx1.000325$，再把目标对应的分量减去 1，得到梯度。

$$
\nabla_x L\approx\begin{bmatrix}
0.534621\\-0.803324\\0.196676\\0.072353
\end{bmatrix}.
$$

不用 z-loss 时，给每个 logit 加上同一个常数会保持所有概率不变，因此梯度各分量之和为零。加入 z-loss 后，梯度各分量之和为 $2\lambda\ell\approx3.253\times10^{-4}$，这就是所有 logits 同时平移时惩罚项对平移量的导数。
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

这些是解释器测试（动手计算第 1、2 部分）。第 1 部分用 float64 汇总各行结果，以便单独考察 kernel 的误差。启动器通常用 fp32 汇总。在块大小为 1,024、每行 5,000 个 logits 的行上，以及在 Liger 的 32,768 大小的块、124M 模型每行 50,304 个 logits 的行上，交叉熵、z-loss 项和 log-sum-exp 与 float64 一致到 $6\times10^{-8}$ 以内，梯度在 fp32 下一致到 $10^{-7}$ 以内，在 fp16 下一致到 $4.0\times10^{-4}$ 以内，在 $2^{-11}+10^{-6}=4.89\times10^{-4}$ 的容差之内。被忽略的行的梯度恰好为 0，金丝雀值完好无损，gradcheck 也通过了。第 1 部分还展示了不加 z-loss 时，模型非常有把握的预测如何暴露精度问题。当目标的 logit 比其他 logit 大出很多时，$d$ 是 1 加上一个小到 fp32 无法加到 1 上的和，所以 $\ell$ 舍入为 $x_y$：kernel 报告的损失恰好为 0，目标处的梯度也恰好为 0，而对于比另一个 logit 大 30 的边距，理论值保留两位有效数字分别为 $9.4\times10^{-14}$ 和 $-9.4\times10^{-14}$。所引用提交中的 Liger kernel 另外维护一个不含目标项的运行和，以恢复这两个值（练习 6.3）。

离线编译能告诉我们什么？下面统计静态 PTX 指令数，不是所有循环迭代和分支的动态执行总数。以 bf16 logits、Liger 的 32,768 大小的块和它的 32 个线程束为 `sm_90` 编译，一个程序有 1,024 个线程，每个线程持有一个块中的 32 个 logits。每个线程每个块读取的 64 字节，在每一遍中是四次 16 字节的加载 `ld.global.v4`；存储在第二遍中是另外四次，在把被忽略的行清零的循环中也是四次。每个线程有 65 条 `ex2.approx.f32`，每遍 32 条用于 logits，一条用于重新缩放因子，因为 Triton 把 fp32 的 `tl.exp` 算成 $2^{x\log_2e}$（模块 2）；还有 20 条 `shfl.sync`，用于第一遍的两次归约，它们在 128 字节的共享内存中跨 32 个线程束汇合。源代码中遍历一行各块的三个循环，在编译出的代码中仍是循环，因为行的长度是运行时参数。编译结果显示每线程使用 63 个寄存器，栈大小为零，而在 32 个线程束时它必须放得下：[65,536 个寄存器](https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html)由 1,024 个线程分享，每个至多 64 个。用 8 个线程束时，同一个块分布在 256 个线程上，每个线程 128 个 logits，编译器使用 170 个寄存器；Liger 在其启动器中的注释说，它在 Hopper 上选择 32 个线程束，是根据对整个前向和反向传播的测量，而在 Blackwell 上对 16 位 logits 选择 8 个线程束。模块 3 解释寄存器怎样决定一个多处理器同时运行多少个程序。

::: widget name=occupancy
在 A 部分，把 GPU 切换为 H100 SXM，输入编译出的交叉熵 kernel：每个线程 63 个寄存器，128 字节共享内存，num_warps 为 32。每个 SM 能放下一个程序，受限于寄存器：64 个线程束中的 32 个，占用率 50%，整块 GPU 最多同时驻留 132 个程序。试试 65 个寄存器：程序根本放不下了，这就是为什么在这个宽度下编译器必须保持在 64 个或以下。再试试 8 个线程束、170 个寄存器和 32 字节共享内存，即 8 个线程束的编译结果：每个 SM 仍是一个程序，占用率现在是 12.5%。哪种配置能驻留更多线程束？实际同时进行的加载次数还取决于指令调度。
:::

::: example H100 运行什么
32 个线程束时，$32\times32=1{,}024$ 个线程分享一个 32,768 个 logits 的块，每个线程 32 个；在 bf16 下这是 64 字节，每遍四次 16 字节的加载，共 8 次。各循环体中指数指令的静态计数为每线程 $32+1+32=65$ 条。线程束的寄存器以 256 个为单位分配，所以 63 个寄存器给出 $32\times63=2{,}016$ 个，每个线程束向上取整到 2,048 个，32 个线程束占用 $2{,}048\times32=65{,}536$ 个，即整个寄存器文件：每个 SM 一个程序，64 个线程束中的 32 个，50%。用 65 个寄存器时，一个线程束需要 2,304 个，32 个线程束需要 73,728 个，超过 SM 所有的。8 个线程束时，每个线程持有 128 个 logits，归约每个线程束需要 4 字节共享内存，共 32 字节，170 个寄存器给出每个线程束 5,632 个：每个有 16,384 个寄存器的子分区放 2 个线程束，每个 SM 8 个，一个程序，12.5%。一行 50,304 个 logits 每遍需要两个块，第二个块有 $65{,}536-50{,}304=15{,}232$ 个通道被屏蔽，占两个块全部通道的 23.2%。被屏蔽的通道不请求 logit 数据，但指令仍会执行，实际流量还取决于访存事务的粒度。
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

像模块 1 和 2 一样，按带宽估算时间。假设没有词元被忽略、传入梯度为 1，且原地复用存储。kernel 读两遍 logits，写一遍梯度，共 $3NV$ 个元素，外加每个词元 16 字节用于目标、损失和 log-sum-exp：对 bf16 下 124M 模型的微批量为 19.78 GB，在 H100 的屋顶线上为 5.90 ms，与模块 2 的循环版 softmax 处理同样 logits 的用时相同。这只统计主要 kernel，略去了单独读取目标 logit、启动器中的归约与同步以及校验和复制。eager 模式的 PyTorch 为同样的工作，在每个词元 $V$ 个条目的张量上运行十个算子：前向传播三个，以及动手计算列出的反向传播的七个，每个算子都从内存读取输入并写出结果：按模块 1 的统计方法，前向每个词元 $18V$ 字节，反向 $58V$ 字节，这已经扣除了 `nll_loss_forward` 只在每个目标处读取、`nll_loss_backward` 根本不读取的对数概率。合计每个词元 $76V$，对这个微批量为 250.6 GB 和 74.8 ms，是 kernel 估算字节数的 12.7 倍。这个比值不是实测加速比。
```check
NV_ = 65536*50304
same(18 + 58, 76)
rounds(Float(76*NV_)/10**9, "250.6")
rounds(76*NV_/(Rational(335, 100)*10**12)*1000, "74.8")
rounds(Rational(76*NV_, 3*NV_*2 + 65536*16), "12.7")
```

Liger 的作者在一块 A100 80 GB 上，将他们的交叉熵与基线对比，“在词表大小为 163840 时”测得约 3 倍的速度和五分之一的内存（[Hsu 等，2024](https://arxiv.org/pdf/2410.10989#page=9)；Liger v0.2.1，10 次运行的中位数）。模块 9 在 GPU 上测量 kernel。

## 避免生成完整的 logits 矩阵 {#chunked}

原地 kernel 仍然需要 logits 存在：在损失读取它们之前，输出层要把全部 $NV$ 个写出来，对 124M 模型的微批量是 6.59 GB。把输出层融合进损失，连这一点也免掉了。把 $N$ 个词元分成每块 $c$ 个的词元块（chunk）。对每个词元块，计算它的 logits $x_cW^{\top}$，让 kernel 把它们变成自己的梯度 $G_c=\partial L/\partial(x_cW^{\top})$，并立即用 $G_c$ 计算输出层的两个梯度：
$$
\begin{aligned}
dx_c&=G_cW,\\
dW&\mathrel{+}=G_c^{\top}x_c .
\end{aligned}
$$
然后释放这个词元块。任何时候都只存在一个词元块的 logits，反向传播除了把保存的 $dx$ 和 $dW$ 乘以传入的梯度（或者在它为 1 时原样返回）之外，没有别的事可做。这就是 Liger Kernel 的**[融合线性交叉熵](https://github.com/linkedin/Liger-Kernel/blob/main/src/liger_kernel/ops/fused_linear_cross_entropy.py)**（它的源代码把这个想法归功于 GitHub 用户 mgmalek 的 `efficient_cross_entropy` 仓库），本系列的版本依照 Liger 在提交 b8acbbe 中版本的前向函数，矩阵乘积用 PyTorch 的（在 NVIDIA GPU 上通常使用 cuBLAS 或 cuBLASLt），与 Liger 相同。它的循环如下：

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

kernel 用 $n$ 归一化，即整个 batch 中（而不是词元块中）未被忽略的词元数，所以各词元块的梯度加起来就是整个 batch 的梯度。词元块大小遵循 Liger 的规则，它让一个词元块的 $c\times V$ 个 logits 大约与 $N\times H$ 的隐状态一样大：
$$
c=\min\bigl(2^{\lceil\log_2\lceil N/\lceil V/H\rceil\rceil\rceil},\,N\bigr).
$$
对 124M 模型的微批量，$\lceil50{,}304/768\rceil=66$，$\lceil65{,}536/66\rceil=993$，所以词元块为 1,024 个词元，共 64 个。Liger 还确保在生成下一个词元块之前释放上一个（它的注释写道：“no transposed/scaled gradient or CE argument tuple may keep the previous chunk alive”）。在 Python 中，生成一个词元块的 logits 的那一行运行时，名字 `logits` 仍然持有上一个词元块，所以如果每步末尾没有 `del logits`，就会有两个词元块同时存活。循环还原地累加 $dW$，而不是每个词元块加上一个 $V\times H$ 的临时张量：dtype 一致时用 `addmm_`；在 CUDA GPU 上把 bf16 乘积累加到 fp32 的和中时，像 Liger 一样用带 `out_dtype=torch.float32` 的 `torch.addmm`，前提是后端支持这种用法。CPU 的 16 位回退路径会生成临时乘积，先舍入到输入类型，再转换为 fp32 做加法。默认情况下，Liger 以权重自身的 dtype 累加，传入 `accum_dtype=torch.float32` 时以 fp32 累加。动手计算在 512 个词元、$H=256$、$V=4{,}096$、fp32 下测量分块处理的版本：它在输入之外恰好持有 $cV+NH+VH+cH$ 个 fp32 值，即一个词元块的 logits、$dx$、$dW$ 和一个词元块的 $G_cW$，外加每个词元 8 字节，而 `F.linear` 之后接 eager 损失是每个词元 $20V$ 字节。

代价是什么？若损失按词元平均且两个输入都需要梯度，矩阵运算的主要 FLOP 数不变。分块后矩阵变小，吞吐量仍可能改变。输出层的前向和反向传播是三个矩阵乘积，即 logits、$dx$ 和 $dW$，各需 $2NHV$ 次浮点运算（FLOPs）；融合版本做的是同样三个，只是全在前向传播中。变化的是另外三件事。梯度的工作在前向传播中完成，无论之后是否有反向传播，因此在无需求导的评估场景中，专门的评估路径可以省去这些运算。$dx$ 和 $dW$ 在前向传播时就已算出：fp32 的 $dW$ 对 124M 模型是 154.5 MB，对 Llama 3 8B 是 2.10 GB，这些内存反向传播反正也要分配，只是现在持有得更久。而且梯度在反向传播看到它传入的梯度之前就已确定，所以逐词元的传入梯度（按词元返回的损失，即 `reduction="none"`，收到的就是这种梯度）事后无法再折算进去，因为 $dW$ 已经对词元求过和了。对这种情况，Liger 保存 $x$ 和 $W$，并在反向传播中重计算分块的 logits，多一个乘积，每个词元 $2HV$ 次浮点运算：输出层的算术多三分之一。重算可以避免在两遍传播之间保留完整梯度，但需要保留 $x$、$W$、目标和损失配置，还要多做一些逐元素运算。

::: example 两个模型的输出层
对 124M 模型的微批量，1,024 个词元的词元块持有 $1{,}024\times50{,}304\times2$ 字节，即 103.0 MB，每个词元 1,572 字节，而原地 kernel 需要的 logits 是 6.59 GB，每个词元 100,608 字节，eager 损失则是 72.5 GB。bf16 的 $dx$ 为 100.7 MB，fp32 的 $dW$ 为 154.5 MB，所以融合后这三块缓冲区共占 0.358 GB，而原地 kernel 为 6.85 GB，因为它的反向传播在仍持有 logits 的梯度时分配同样的 $dx$ 和 $dW$。三个乘积需要 $6NHV=15.19$ TFLOP，在 989 TFLOP/s 下为 15.36 ms，所以与它们相比，损失 kernel 的 5.90 ms 不可忽略。重计算 logits 每个词元要多 $2HV=77{,}266{,}944$ 次浮点运算，是预训练实战统计的模型每个词元 854,654,976 次的 9.0%。对 8,192 个词元的 Llama 3 8B，$\lceil128{,}256/4{,}096\rceil=32$，256 个词元的词元块持有 65.7 MB，每个词元 8,016 字节，而 logits 是 2.10 GB。这里 fp32 的 $dW$ 与全部 logits 一样大，即 $4\times128{,}256\times4{,}096=2{,}101{,}346{,}304$ 字节，因为 $8{,}192\times2=4{,}096\times4$：融合让这三块缓冲区的估算总量从原地 kernel 的 4.27 GB 降到 2.23 GB，只降为 1/1.9，而不是几百分之一。重计算每个词元要多 1,050,673,152 次浮点运算，是其 32 个块和输出层按每个权重 6 次浮点运算计算的 45.0 GFLOP 的 2.3%。

以上小计略去了逐行缓冲区、临时张量、类型转换和工作区。下文 CUDA 分支用 fp32 累加 $dW$，但返回值会转回权重的类型。若权重为 bf16，即使已释放最后一块 logits，转换期间两份权重梯度与 $dx$ 也可能同时存在。对 Llama，单这三个张量就占 $6VH+2NH$ 字节，即 3.22 GB。原地版本的估算也假设权重梯度为 fp32，实际的 bf16 矩阵乘法未必返回这种类型。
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

Liger 的论文报告了这些 kernel 合起来的效果。用 Liger 的 kernel 替换 Hugging Face 的实现，在 4 块 A100 80 GB GPU 上以 bf16 微调 LLaMA 3-8B，batch 大小为 64，序列长度为 512，吞吐量提高了 42.8%，GPU 内存使用量减少了 54.8%，在 20 个训练步之后测得（[Hsu 等，2024](https://arxiv.org/pdf/2410.10989#page=10)）。论文没有把损失在这两个数字中所占的份额分离出来；第一节的统计说明了它为什么可能很大，因为在 Llama 3 的词表下，带 z-loss 的 eager 损失每个词元持有 2.82 MB。

::: compute 融合交叉熵：测试、计数与编译
第一个代码块是本项目 `kernels.py` 中属于本课的部分，名字照搬：辅助函数中的 `acc_type`、`torch_dtype` 和 `saved_bytes`，以及第 6 课的那一节，即 `cross_entropy_kernel` 及其启动器、自动求导 Function 和 PyTorch 参照实现，融合线性交叉熵，以及字节计数 `cross_entropy_bytes`。来自模块 1 的有 `Traffic`（连同 `tensor_bytes`）和 `worst`。这里新增的有 `Held`，统计张量持有的字节数；以及预训练实战的 `lm_loss`。Triton 的解释器把每次启动的参数留在一个引用环中（`GridExecutor._init_args_hst` 内部的一个递归辅助函数持有它们的存储），Python 只在其循环垃圾回收器运行时才释放它们，所以 `Held` 在统计一次新的分配之前先运行回收器；否则，一个已经没有任何东西在用的词元块 logits 也会被算作存活。这个代码块打印：(1) 在 fp32 和 fp16 下 kernel 与 PyTorch 的对照，包括忽略索引、金丝雀值和一个很有把握的词元，以及带传入梯度的自动求导 Function；(2) float64 下的 gradcheck；(3) 融合线性交叉熵与 `F.linear` 加参照损失的对照，分别用 Liger 的词元块大小和一个选定的大小。第二个代码块打印：(4) 逐个算子的持有字节数，以及 eager 损失的流量，分别针对 eager 损失、原地 kernel 和融合线性版本；(5) 以公式表示的同样的计数，针对 124M 模型和 Llama 3 8B，并附 H100 上的浮点运算次数和屋顶线时间。第三个代码块加入模块 1 的编译辅助函数，打印 (6) 以 32 和 8 个线程束为 `sm_90` 编译的 kernel。它不打印计时，运行约需 12 秒：约 6 秒用于解释器和 gradcheck，另有两次编译。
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

在解释器的随机样例中，按上述尺度衡量，梯度误差在 fp32 下约为 $10^{-7}$，在 fp16 下至多为 0.0004。金丝雀值不变，被忽略行的梯度为零，gradcheck 通过。高置信度词元的例子则暴露出相对精度问题。融合线性版本在两种分块大小下的误差都低于 $10^{-6}$。这些结论针对所选样本。CPU 存储量的主要项为：eager 损失在两遍传播之间为 $10V$，峰值为 $22V$，原地复用时为 $2V$。fp32 分块实验的峰值包括一块 logits、$dx$、$dW$、一个词元块的 $G_cW$ 和两个逐行缓冲区。离线编译的 32 线程束版本报告栈大小为零。

下面的基准测试工具测量本页检验的运行测不了的东西：在 GPU 上，对 124M 模型的微批量，eager 损失、用 `torch.compile` 编译的损失、原地 kernel 和融合线性版本的时间和峰值内存。它需要第一个代码块中的定义、一块 GPU，并要在运行之前设置 `TRITON_INTERPRET=0`。库以 Triton 默认的 4 个线程束启动 kernel；要与 Liger 的 32 个比较，在 `_cross_entropy_rows` 的启动中加上 `num_warps=32`。本页没有运行它；模块 9 讲解计时。请在支持 CUDA 的新进程中仅加载第一块的定义，在测试 1 前停下。显存有限时先减小 N。与 22V 模型不同，eager 的 lambda 没有在调用方保留 bf16 logits 的引用。峰值包含存活的输入和基准测试所分配的张量。提取标量、读取 GPU 上的目标计数都可能让主机等待。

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

## 本站相关内容 {#elsewhere}

[预训练实战，模块 12](../pretrain/module_12_ZH.html#recipe) 发现了带 z-loss 的 eager 损失持有的 $22V$，并估算出编译损失后 $b=64$ 有望放进一块 H100；[它的模块 9](../pretrain/module_09_ZH.html#memory-layout) 围绕它规划内存，[它的模块 3](../pretrain/module_03_ZH.html#memory) 发现在激活检查点（activation checkpointing）留下的东西中，对数概率占了大头，[它的模块 4](../pretrain/module_04_ZH.html#run) 设置 z-loss 并监视 $\log Z$。[基础模型与预训练，模块 12](../llm/module_12_ZH.html#spikes) 解释 z-loss 为什么存在，[AI 系列模块 8](../ai/module_08_ZH.html#s8) 统计训练步内存中的 logits。[AI 系统，模块 5](../ai-systems/module_05_ZH.html#fusion) 论证融合的道理，[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#mixed) 解释下溢和损失缩放，练习 6.2 需要它们。在本系列中，模块 2 编写了 kernel 第一遍所复用的在线 softmax；模块 3 阅读寄存器和溢出；模块 5 把 kernel 包装在 `torch.autograd.Function` 中并用 gradcheck 测试；模块 9 在 GPU 上测量 kernel；模块 10 注册 kernel，使 `torch.compile` 能追踪穿过它；模块 11 解释解释器的 bf16 缺陷；模块 12 把这个损失放进 124M 模型。

## 练习 {#exercises}

:::: exercise 更大词表的损失 {#ex-6-1} ★
Liger 为 Qwen 2.5 7B 设的基准测试配置有 $H=3{,}584$ 和 $V=152{,}064$。对一个 16,384 个词元、bf16 logits 的微批量：(a) logits 有多大？带 z-loss 的 eager 损失在峰值时持有多少？(b) Liger 的规则给出多大的词元块、多少个词元块？一个词元块的 logits 有多大？(c) $dx$ 用 bf16、$dW$ 用 fp32 时，用原地 kernel 和用融合线性版本，三块主要缓冲区合计各占多少内存？(d) 重计算 logits 每个词元要多多少次浮点运算？
::: solution
(a) $16{,}384\times152{,}064\times2=4{,}982{,}833{,}152$ 字节，即 4.98 GB；按每个词元 $22V$ 计，为 54.8 GB。

(b) $\lceil152{,}064/3{,}584\rceil=43$，$\lceil16{,}384/43\rceil=382$，所以词元块为 $2^9=512$ 个词元，共 32 个。一个词元块的 logits 占 $512\times152{,}064\times2$ 字节，即 155.7 MB。

(c) $dx$ 为 $16{,}384\times3{,}584\times2$ 字节，即 117.4 MB；$dW$ 为 $152{,}064\times3{,}584\times4$ 字节，即 2.18 GB。原地 kernel 的反向传播同时持有 logits（现在是它们的梯度）和这两者：7.28 GB。融合线性版本同时持有一个词元块和这两者：2.45 GB。在分块版本中，fp32 的 $dW$ 是最大的一项；以 bf16 累加（Liger 对 bf16 模型的默认做法）会把它减半，代价是以 bf16 把 32 个词元块的贡献相加。

(d) 每个词元 $2HV=2\times3{,}584\times152{,}064=1{,}089{,}994{,}752$ 次浮点运算，是输出层 $6HV$ 的三分之一。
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

:::: exercise 损失缩放救不了的梯度 {#ex-6-2} ★★
一个团队在自动混合精度下以 fp16 训练，所以 logits 是 fp16，并使用 PyTorch 的 `GradScaler`，其默认初始缩放因子为 $2^{16}=65{,}536$；他们为一个 $n=65{,}536$ 个词元的微批量换上原地 kernel，$\lambda=10^{-4}$。(a) 给出 kernel 存储的最大梯度条目的界，并与 fp16 的最小正规数 $2^{-14}$ 比较。(b) fp16 把小于 $2^{-25}$（其最小次正规数的一半）的值舍入为零。概率 $p_{tj}$ 低于多少时，非目标处的梯度条目会丢失？在初始化时，$\ell_t\approx\ln V$，$p_{tj}\approx1/V$，$V=50{,}304$，还剩下什么？(c) 缩放器把损失乘以 $2^{16}$，反向传播试图把保存的梯度乘以 $2^{16}$。为什么这在这里没有帮助，而对自动求导的 eager 损失却有帮助？(d) 提出两种修正方法，并给保留 fp16 存储的那一种定价。
::: solution
(a) 一般的界为 $|\partial L/\partial x_{tj}|\le(1+2\lambda|\ell_t|)/n$。取 $\ell_t=\ln50{,}304\approx10.83$ 时，系数为 1.0022。写回前，各分量的绝对值至多为 $1.529\times10^{-5}$，低于 $2^{-14}=6.10\times10^{-5}$。写回的值为零或次正规数，都是 $2^{-24}$ 的整数倍。目标梯度接近 $-1/n=-2^{-16}$，与零相隔约 $2^{-16}/2^{-24}=256$ 个间距。

(b) 采用最近偶数舍入且支持渐进下溢时，若 $p_{tj}|1+2\lambda\ell_t|/n\le2^{-25}$，非目标分量就会丢失。这里 $\ell_t$ 为正，概率阈值是 $2^{-25}\times65{,}536/(1+2\lambda\ell_t)\approx1.95\times10^{-3}$。假设初始化时分布接近均匀，$p_{tj}\approx1.99\times10^{-5}$，只有目标处的梯度保留下来。

(c) kernel 在反向传播前就把未缩放的梯度存为 fp16，之后再缩放也无法恢复已舍入为零的分量。包装器用 fp32 做乘法以避开另一个陷阱。若直接用 `dloss.to(grad.dtype)` 把 $2^{16}$ 转为 fp16，会超过最大有限值 65,504，结果为无穷大。零乘无穷大会得到 NaN。eager 损失则先用 fp32 计算 $2^{16}(p_{tj}(1+2\lambda\ell_t)-[j=y_t])/n$，然后才转换类型。取 $2^{16}=n$ 时，非目标分量接近 $2\times10^{-5}$，可用 fp16 次正规数近似表示。

(d) 若硬件支持，可将 logits 和梯度都存为 bf16，其最小正规数约为 $1.18\times10^{-38}$。另一种办法是以 fp16 保存 $p_{tj}(1+2\lambda\ell_t)-[j=y_t]$，先不除以 $n$。在反向融合 kernel 中，用 fp32 求传入梯度与 $n$ 的比值，再以 fp32 相乘，最后转换类型。读写 $NV$ 个 fp16 元素共需 13.19 GB，按 H100 SXM 的理想带宽计为 3.94 ms。相对于传入梯度为 1 时直接返回缓冲区，这多了一遍读写。传入梯度不为 1 时，原包装器本来就要做缩放。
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

:::: exercise 模型很有把握的词元 {#ex-6-3} ★★★
一个词元的目标 logit 比其余 $V-1$ 个 logit 各大出一个边距 $\Delta$，那些 logit 彼此相等，并且没有 z-loss。记 $S=(V-1)e^{-\Delta}$。(a) 用 $S$ 表示 $p_y$、$1-p_y$ 和损失。(b) 最终最大值就是目标的 logit。考虑把精确的 $d=1+S$ 一次舍入到 fp32，精确损失为 $\ell-x_y=\log d$。$S$ 低于多少时 $d$ 恰好舍入为 1？对 $V=2$ 和 $V=50{,}304$，边距大于多少时 kernel 会报告恰好为 0 的损失和目标梯度？(c) 提交 b8acbbe 中的 Liger kernel 还维护 $d_{\neq y}=\sum_{j\ne y}e^{x_j-m}$。证明损失为 $\operatorname{softplus}(\log d_{\neq y}+m-x_y)$，其中 $\operatorname{softplus}(r)=\log(1+e^r)$，并且 $p_y-1=-d_{\neq y}/d$；对动手计算中的那个词元，即 $V=2$、$\Delta=30$，算出两者。(d) 这个差别对训练重要吗？
::: solution
(a) $p_y=e^{x_y}/(e^{x_y}+(V-1)e^{x_y-\Delta})=1/(1+S)$，所以 $1-p_y=S/(1+S)$，损失为 $-\log p_y=\log(1+S)$。

(b) fp32 在小数点后有 23 位，所以与 1 相邻的数是 $1-2^{-24}$ 和 $1+2^{-23}$，当 $S\le2^{-24}$ 时 $1+S$ 舍入为 1（$S=2^{-24}$ 恰在正中，舍入到偶数邻居 1）；对 $V>2$，分块归约可能更早丢失这些小项。即使求和时保留了它们，把对数加到较大的目标 logit 上也可能将其舍去。这时 $\ell=x_y$ 精确成立，损失为 0，$p_y=e^{0}=1$，所以目标的梯度为 0。单次舍入模型中的条件是 $\Delta\ge\ln(V-1)+24\ln2$：$V=2$ 时为 16.64，即 Liger 源代码注释中的“margin > ~16.6 in fp32”；$V=50{,}304$ 时为 27.46。

(c) 取 $m=x_y$，有 $d=e^{x_y-m}+d_{\neq y}$，所以 $\ell-x_y=m+\log d-x_y=\log(1+d_{\neq y}e^{m-x_y})=\operatorname{softplus}(\log d_{\neq y}+m-x_y)$。而 $p_y-1=e^{x_y-m}/d-1=-d_{\neq y}/d$。两者都不涉及几乎相等的数相减，前提是 softplus 像 Liger 的 `target_nll` 那样按 $\max(r,0)+\operatorname{log1p}(e^{-|r|})$ 计算，而不是按 $\log(1+e^r)$，后者又会把 $1+e^r$ 舍入为 1。在 $\Delta=30$、$V=2$ 时，$d_{\neq y}=e^{-30}=9.36\times10^{-14}$，是一个 fp32 正规数，所以损失为 $\operatorname{log1p}(9.36\times10^{-14})=9.36\times10^{-14}$，$p_y-1=-9.36\times10^{-14}$，而 kernel 给出的是 0 和 0。

(d) 在这里考虑的单次舍入情形下，丢失的损失对这个词元低于 $2^{-24}\approx5.96\times10^{-8}$ 奈特，丢失的梯度低于 $2^{-24}/n$，而模型没有把握的词元的条目是 $1/n$ 量级。但用相对容差比较逐词元损失的测试会在这样的词元上失败，任何由逐词元损失或由 $1-p_y$ 构造的量，例如词元的惊奇度（surprise），在那里会丢掉每一位有效数字。Liger 的修改代价是第一遍多一个求和。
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

## 自测 {#quiz}

```quiz
? 前向传播之后，预训练实战带 z-loss 的 eager 损失每个词元持有 $10V$ 字节。为什么它需要 $22V$？
- [ ] 自动求导把每个算子的梯度一直保存到反向传播结束
- [x] log-sum-exp 的反向传播生成三个每个词元 $V$ 个条目的 fp32 临时张量，即 `sub`、`exp` 和 `mul` 的结果，它们同时存活
- [ ] 反向传播把 bf16 的 logits 再一次转换为 fp32
> 保存的张量算 $8V$，调用方的 bf16 logits 算 $2V$；峰值在反向传播开始时再加上 $12V$ 的临时张量。要统计存活的东西，而不只是保存的东西。

? kernel 在第二遍中用梯度覆盖 logits。对有效目标，这个实现在第一遍之前做什么？
- [x] 读取目标的 logit，损失需要它，而第二遍会覆盖它
- [ ] 把它的行复制到共享内存
- [ ] 把它那一行 logits 清零
> 单个词元的交叉熵项是 $\ell-x_y$。目标为忽略索引的行被清零而不被读取，也只有这些行如此。

? 对按词元平均的损失，与 `F.linear` 之后接 `F.cross_entropy` 相比，Liger 的融合线性交叉熵在输出层做多少算术？
- [x] 每块做同样三种矩阵乘法，全在前向传播中
- [ ] 多一个乘积，用于在反向传播中重计算每个词元块的 logits
- [ ] 少三分之一，因为完整的 logits 从不写到内存
> 无论哪种方式，logits、$dx$ 和 $dW$ 各需 $2NHV$ 次浮点运算。Liger 只对按词元返回的损失重计算词元块的 logits，因为这种损失的逐词元传入梯度必须在 $dW$ 对词元求和之前折算进去。
```
