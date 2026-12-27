---
title: 大规模下的优化
part: 4
minutes: 100
needs: 模块 5 和 10；Adam 与 mini-batch（AI 与大语言模型的数学基础，模块 6）
lead: 选择在模型变大时依然有效的学习率、学习率调度、batch 大小和优化器。
goals:
  - 解释预热、余弦衰减和预热-稳定-衰减调度，以及衰减为什么能降低最终损失
  - 根据梯度噪声尺度，估计更大的 batch 如何在步数与词元数之间取舍
  - 解释 μP 如何让在小模型上调好的学习率迁移到大模型上
---

## 学习率调度 {#schedules}

学习率（learning rate）是一次训练中最重要的设置，而且它在训练过程中不断变化。几乎每个大模型都从**预热**（warmup）开始：在最初的几千步内，把学习率从接近零线性地提高。起初，Adam 对每个梯度尺度的估计只建立在很少几步之上，而在刚初始化的网络上，大步长最容易让训练偏离轨道，所以最初的几步要保持很小。预热之后，学习率开始衰减。最常见的选择是**余弦衰减**（cosine decay；Loshchilov 和 Hutter，2017）：在一次共 $S$ 步、其中预热 $W$ 步的训练中，对 $W\le t\le S$，
$$
\begin{aligned}
\eta(t)&=\eta_{\min}+\tfrac12(\eta_{\max}-\eta_{\min})\\
&\quad\times\Bigl(1+\cos\frac{\pi(t-W)}{S-W}\Bigr),
\end{aligned}
$$
它起初下降得慢，中间最快，到最后又变慢。Llama 2 的 70 亿和 130 亿参数模型使用 $3\times10^{-4}$ 的峰值、2,000 个预热步，并以余弦衰减到峰值的 10%。Llama 3 的 4,050 亿参数模型经过 8,000 个预热步后达到峰值 $8\times10^{-5}$，再在 120 万步内衰减到 $8\times10^{-7}$。

::: example 一个余弦调度
Llama 2 7B 以约 400 万个词元（token）为一个 batch，共看了 2 万亿个词元，所以约为 500,000 步。峰值为 $3\times10^{-4}$、下限为 $3\times10^{-5}$ 时，学习率在第 1,000 步（预热进行到一半）为 $1.5\times10^{-4}$。在第 251,000 步，即衰减进行到一半时，余弦为零，学习率是峰值与下限的平均值 $1.65\times10^{-4}$。在最后一步，它是 $3\times10^{-5}$。
```check
same(2*10**12/(4*10**6), 500000)
peak_, floor_, W_, S_ = Rational(3, 10**4), Rational(3, 10**5), 2000, 500000
def cosine_(t_):
    return peak_*t_/W_ if t_ < W_ else floor_ + (peak_ - floor_)*(1 + cos(pi*(t_ - W_)/(S_ - W_)))/2
same(cosine_(1000), Rational(15, 10**5))
same(cosine_(251000), Rational(165, 10**6))
same(cosine_(500000), floor_)
```
:::

为什么要衰减？在极小值附近，梯度仍带有来自 batch 的噪声，所以权重永远停不稳：每一步都让它们落在离谷底稍远的地方，学习率越高，离得越远。在最后降低学习率，能让它们停稳下来；训练最后阶段的损失下降，更多是出于这个原因，而不是因为学到了什么新东西。

::: example 学习率的噪声下限
取一维损失 $\tfrac12h\theta^2$，它的梯度 $h\theta$ 带有方差为 $\sigma^2$ 的独立噪声 $\xi$。一步更新为 $\theta\leftarrow(1-\eta h)\theta-\eta\xi$，所以 $\theta$ 的方差稳定在 $V=(1-\eta h)^2V+\eta^2\sigma^2$ 成立之处，即 $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$，期望损失比最小值高 $\tfrac12hV$。取 $h=\sigma^2=1$，学习率为 0.1 时多出的损失为 0.0263，为 0.01 时为 0.00251：学习率降为十分之一，多出的损失也大约降为十分之一。
```check
eta1, h1, s2_ = symbols("eta1 h1 s2_", positive=True)
V_ = eta1*s2_/(h1*(2 - eta1*h1))
same(simplify((1 - eta1*h1)**2*V_ + eta1**2*s2_ - V_), 0)
rounds(V_.subs({eta1: Rational(1, 10), h1: 1, s2_: 1})/2, "0.0263")
rounds(V_.subs({eta1: Rational(1, 100), h1: 1, s2_: 1})/2, "0.00251")
```
:::

余弦调度有一个缺点：它的形状取决于训练的长度，而这个长度在开始之前就得定下来。提前停止的训练还没有衰减，延长了的训练又衰减得太早。**预热-稳定-衰减**（warmup–stable–decay，WSD）调度由 MiniCPM（Hu 等，2024）命名并推广开来，它在训练的大部分时间里保持峰值，只在最后衰减。Hägele 等（2024）发现，恒定的学习率加上一段短暂的衰减，与同样长度的余弦调度效果相当。还可以从稳定阶段的任何一个检查点分出一段衰减，所以一次训练就能得到训练了几种不同长度的模型：这正是缩放定律研究所需要的（模块 10）。

::: example 一次训练，多种长度
一次 100,000 步的 WSD 训练预热 1,000 步，把峰值保持到第 80,000 步，在最后 20,000 步内衰减。一个训练 50,000 步的模型几乎可以白得：从第 40,000 步的检查点分出来，用 10,000 步衰减即可。这只多花 10,000 步，是单独做一次余弦训练所需的 50,000 步的五分之一。
```check
same(100000 - 80000, 20000)
same(40000 + 10000, 50000)
same(Rational(10000, 50000), Rational(1, 5))
```
:::

## batch 大小 {#batch}

更大的 batch 把更多样本平均进每个梯度，所以每一步的噪声更小，需要的步数更少，但每一步的成本更高。McCandlish 等（2018）用**梯度噪声尺度**（gradient noise scale）来衡量这种权衡，这里采用它的简单形式，即认为各个方向上的曲率都相同：
$$
B_{\text{noise}}=\frac{\operatorname{tr}(\Sigma)}{|G|^2},
$$
其中 $G$ 是真实梯度，$\Sigma$ 是单个样本梯度的协方差。由 $B$ 个样本组成的 batch，梯度噪声的总方差为 $\operatorname{tr}(\Sigma)/B$，当 $B=B_{\text{noise}}$ 时与信号 $|G|^2$ 一样大。于是，要达到给定的损失，一次训练大约需要
$$
S=S_{\min}\Bigl(1+\frac{B_{\text{noise}}}{B}\Bigr)\ \text{步}
$$
以及
$$
D=D_{\min}\Bigl(1+\frac{B}{B_{\text{noise}}}\Bigr)\ \text{个词元},
$$
其中 $S_{\min}$ 是任何 batch 大小所能达到的最少步数，$D_{\min}=S_{\min}B_{\text{noise}}$ 是最少词元数，$B$ 以词元计。（McCandlish 等以样本计数，并把这个量记作 $E$；这里用 $D$，沿用模块 10 中表示词元数的符号。）在远低于 $B_{\text{noise}}$ 时，把 batch 加倍几乎能让步数减半，而几乎不需要额外的数据。在远高于它时，步数几乎不再减少，数据却成比例地增长。在 $B=B_{\text{noise}}$ 处，即**临界 batch 大小**（critical batch size），一次训练所需的步数和词元数都是各自最小值的两倍。

::: example 步数与词元数
某次训练的 $S_{\min}=10{,}000$ 步，$B_{\text{noise}}$ 为一百万个词元。每个 batch 为 25 万、50 万、100 万、200 万和 400 万个词元时，它分别需要 50,000、30,000、20,000、15,000 和 12,500 步，消耗 125 亿、150 亿、200 亿、300 亿和 500 亿个词元。把 batch 从 25 万加倍到 50 万，以多用 20% 的词元为代价，省下 40% 的步数；从 200 万加倍到 400 万，以多用 67% 的词元为代价，省下 17% 的步数。
```check
def steps_(b_):
    return 10000*(1 + Rational(1, 1)/b_)
batches_ = [Rational(1, 4), Rational(1, 2), 1, 2, 4]
same([steps_(b_) for b_ in batches_], [50000, 30000, 20000, 15000, 12500])
same([steps_(b_)*b_*10**6/10**9 for b_ in batches_], [Rational(25, 2), 15, 20, 30, 50])
same(1 - steps_(Rational(1, 2))/steps_(Rational(1, 4)), Rational(2, 5))
same(Rational(15, 1)/Rational(25, 2) - 1, Rational(1, 5))
rounds(1 - steps_(4)/steps_(2), "0.17")
rounds(Rational(50, 30) - 1, "0.67")
```
:::

噪声尺度随损失下降而增大，因为真实梯度在缩小，而单个样本的噪声并不缩小。所以有用的 batch 大小在训练中不断增大，许多训练也会逐步增大 batch。GPT-3 在最初的 40 亿到 120 亿个词元内，把 batch 从 32,000 个词元提高到完整大小，最大的模型为 320 万个词元。Llama 3 405B 起初每个 batch 400 万个词元，在 2.52 亿个词元后加倍到 800 万，在 2.87 万亿个词元后再加倍到 1,600 万，以求前期稳定、后期高效。

## 让学习率跨宽度迁移 {#mup}

大模型的最佳学习率不可能靠试几次完整训练来找到，它只能来自小模型。在**标准参数化**（standard parametrisation，SP）下，每个权重矩阵都以方差 $1/\text{扇入}$（fan-in，即一除以它接收的输入个数）初始化，所有矩阵共用一个学习率，这时最佳学习率会随模型变宽而漂移。GPT-3 的学习率就显示了这种漂移：最小的模型宽度为 768，学习率为 $6\times10^{-4}$；最大的模型宽度为 12,288，学习率为 $0.6\times10^{-4}$。宽度增长到十六倍，选定的学习率降为十分之一。

原因在于 Adam 经过归一化的步长。无论梯度的尺度如何，权重更新的每个元素大小都约为 $\eta$，而对于隐藏矩阵，更新与该层的输入方向一致。所以它对每个输出造成的变化，会在全部 $n$ 个输入上同向累加，按 $\eta n$ 增长（练习 11.3）。因此在同样的学习率下，更宽的模型每一步对自身特征的改变更大。**最大更新参数化**（maximal update parametrisation，μP；Yang 和 Hu，2021）随宽度重新缩放每一层，使得在任何宽度下，每一层的特征每一步的变化量都大致相同。对 Adam 而言，它把隐藏矩阵的学习率除以相对于基准宽度的宽度比，并把输出层的贡献同样除以这个比值，输入层和偏置则保持不变。这样，最佳学习率就固定不动了：在窄模型上调好，用在宽模型上。Yang 等（2022）称之为 **μTransfer**。以一个 4,000 万参数的模型调参，μTransfer 胜过了已发表的 67 亿参数的 GPT-3，而调参成本只有一次预训练的 7%。它的理论针对的是宽度；在他们的实验中，对于前置归一化（pre-norm）的 Transformer，这些设置也能跨深度迁移，后来的研究则把 μP 推广到了深度。

::: compute 一个能迁移的学习率
用 Adam 训练一个小型 MLP，把 32 维的输入分为 10 类，标签由一个固定的随机网络给出。它有两个隐藏层，宽度为 32、128 或 512。在每种宽度下，分别在标准参数化和 μP 下把学习率从 $2^{-14}$ 扫描到 $2^{-3}$；这里的 μP 把隐藏矩阵的学习率和输出层都除以宽度比 $n/32$，与 mup 库对 Adam 的做法相同（这个库还会放大输出层的初始权重；像这里这样让它们从较小的值开始，在 μP 中也是允许的）。宽度为 32 时，两者完全相同。矩阵用 32 位浮点数，这让运行时间减半。
```python
import os

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: one thread is about as fast here
import numpy as np

D_IN, CLASSES, BASE = 32, 10, 32                      # input size, classes, base width
data_rng = np.random.default_rng(0)
W_teacher = data_rng.normal(0, D_IN ** -0.5, (D_IN, 64)), data_rng.normal(0, 0.375, (64, CLASSES))


def teacher(x):                                       # a fixed random network labels the inputs
    return np.argmax(np.tanh(x @ W_teacher[0]) @ W_teacher[1], axis=1)


X_train = data_rng.normal(size=(20000, D_IN)).astype(np.float32)
X_test = data_rng.normal(size=(4000, D_IN)).astype(np.float32)
Y_train, Y_test = teacher(X_train), teacher(X_test)


def forward(p, x, mult):
    h1 = np.maximum(x @ p["W1"] + p["b1"], 0)
    h2 = np.maximum(h1 @ p["W2"] + p["b2"], 0)
    z = mult * (h2 @ p["W3"]) + p["b3"]
    logp = z - z.max(1, keepdims=True)
    return h1, h2, logp - np.log(np.exp(logp).sum(1, keepdims=True))


def gradients(p, x, y, mult):
    h1, h2, logp = forward(p, x, mult)
    dz = np.exp(logp)
    dz[np.arange(len(y)), y] -= 1
    dz /= len(y)
    dh2 = mult * dz @ p["W3"].T * (h2 > 0)
    dh1 = dh2 @ p["W2"].T * (h1 > 0)
    return {"W1": x.T @ dh1, "b1": dh1.sum(0), "W2": h1.T @ dh2, "b2": dh2.sum(0),
            "W3": mult * h2.T @ dz, "b3": dz.sum(0)}


def train(width, lr, mup, steps=300, batch=128):
    """Adam on a two-hidden-layer MLP; returns the held-out loss. muP scales the hidden matrix's
    learning rate and the output by BASE / width; at the base width the two parametrisations agree."""
    r = np.random.default_rng(1)
    p = {"W1": r.normal(0, D_IN ** -0.5, (D_IN, width)), "b1": np.zeros(width),
         "W2": r.normal(0, width ** -0.5, (width, width)), "b2": np.zeros(width),
         "W3": r.normal(0, width ** -0.5, (width, CLASSES)), "b3": np.zeros(CLASSES)}
    p = {k: w.astype(np.float32) for k, w in p.items()}
    mult = BASE / width if mup else 1.0               # muP divides the output layer by the width ratio
    rate = {k: lr * (BASE / width if mup and k == "W2" else 1.0) for k in p}
    m = {k: np.zeros_like(w) for k, w in p.items()}
    v = {k: np.zeros_like(w) for k, w in p.items()}
    for t in range(1, steps + 1):
        rows = r.integers(0, len(X_train), batch)
        g = gradients(p, X_train[rows], Y_train[rows], mult)
        for k in p:
            m[k] = 0.9 * m[k] + 0.1 * g[k]
            v[k] = 0.95 * v[k] + 0.05 * g[k] ** 2
            p[k] -= rate[k] * (m[k] / (1 - 0.9 ** t)) / (np.sqrt(v[k] / (1 - 0.95 ** t)) + 1e-8)
    with np.errstate(all="ignore"):
        loss = -forward(p, X_test, mult)[2][np.arange(len(Y_test)), Y_test].mean()
    return loss if np.isfinite(loss) else np.inf


exponents = range(-14, -2)                            # learning rates 2^-14 to 2^-3
print("held-out loss after 300 steps; learning rates 2^-14 to 2^-3")
for mup in (False, True):
    for width in (32, 128, 512):
        losses = [train(width, 2.0 ** k, mup) for k in exponents]
        best = int(np.argmin(losses))
        row = " ".join(f"{x:5.2f}" if x < 10 else "  inf" for x in losses)
        print(f"{'muP' if mup else 'SP '} width {width:3d}: {row} | best 2^{exponents[best]}, {losses[best]:.3f};"
              f" at 2^-8 {losses[exponents.index(-8)]:.3f}")
```
```output
held-out loss after 300 steps; learning rates 2^-14 to 2^-3
SP  width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.76  0.87  1.42 | best 2^-8, 0.608; at 2^-8 0.608
SP  width 128:  1.96  1.61  1.10  0.76  0.64  0.62  0.65  0.72  0.80  0.88  1.06  2.24 | best 2^-9, 0.617; at 2^-8 0.654
SP  width 512:  0.93  0.69  0.61  0.60  0.62  0.65  0.71  0.75  0.81  1.02  1.90  2.25 | best 2^-11, 0.604; at 2^-8 0.712
muP width  32:  2.32  2.19  2.00  1.61  1.03  0.70  0.61  0.63  0.68  0.76  0.87  1.42 | best 2^-8, 0.608; at 2^-8 0.608
muP width 128:  2.23  2.16  1.98  1.49  0.83  0.60  0.58  0.60  0.69  0.76  0.86  1.00 | best 2^-8, 0.577; at 2^-8 0.577
muP width 512:  2.24  2.18  2.01  1.50  0.77  0.57  0.56  0.60  0.66  0.75  0.78  0.91 | best 2^-8, 0.557; at 2^-8 0.557
```
:::

在标准参数化下，最佳学习率随模型变宽而下降：宽度 32 时为 $2^{-8}$，128 时为 $2^{-9}$，512 时为 $2^{-11}$。从宽度 32 照搬过来的 $2^{-8}$，让最宽的模型停在 0.712，比最窄的模型还差。在 μP 下，最佳学习率在每种宽度下都保持在 $2^{-8}$，而且在这个学习率下，模型越宽越好，分别为 0.608、0.577 和 0.557：这就是微缩版的 μTransfer。换用其他随机种子时，μP 的最优点有时会移动网格上的一格，即 2 倍，而 SP 在宽度 512 时的最优点始终低八倍。SP 的最优点附近很平坦：在宽度 512 时，从 $2^{-12}$ 到 $2^{-10}$ 的任何值都与最佳结果相差不到 0.02，所以漂移在损失爆炸的地方表现得最清楚：在 $2^{-4}$ 时，SP 的最宽模型已经达到 1.90，而 μP 的最宽模型为 0.78。

## 超越 Adam {#optimisers}

Adam 为每个参数保存两个移动平均（模块 5），占混合精度训练每个参数 16 字节中的 8 字节（模块 12），而且它对权重矩阵的每个元素单独缩放。为取代它而提出的各种优化器，有的保存更少的状态，有的利用权重的矩阵结构，有的两者兼有。

**Adafactor**（Shazeer 和 Stern，2018）对二阶矩做因子分解。对于 $n\times m$ 的权重矩阵，它保存梯度平方的行和 $r_i$ 与列和 $c_j$ 的移动平均，共 $n+m$ 个数而不是 $nm$ 个，并把第 $(i,j)$ 个元素的二阶矩估计为 $r_ic_j/\sum_kr_k$：这是在广义 KL 散度下最接近完整矩阵的秩一矩阵。Shazeer 和 Stern 还去掉了一阶矩，并通过裁剪每次更新的均方根、让 $\beta_2$ 在训练中逐渐增大，在没有一阶矩的情况下保持训练稳定。T5 是用 Adafactor 训练的（Raffel 等，2020）。PaLM 使用的 Adafactor 不做因子分解，动量为 0.9（Chowdhery 等，2022），这实际上就是 Adam，只是每个矩阵的学习率按其权重的均方根缩放。

**Lion**（Chen 等，2023）是通过对程序的自动搜索找到的，它只保存一个动量 $m$，而且除了权重衰减之外，它的更新在每个元素上的大小都相同：
$$
\begin{aligned}
\theta&\leftarrow\theta-\eta\big(\mathrm{sign}(\beta_1m+(1-\beta_1)g)+\lambda\theta\big),\\
m&\leftarrow\beta_2m+(1-\beta_2)g,
\end{aligned}
$$
默认 $\beta_1=0.9$、$\beta_2=0.99$，作者的语言模型用 0.95 和 0.98。取符号后，每个元素都是 $\pm1$，所以每个元素都移动整整一个学习率；而 Adam 的比值 $\hat m/\sqrt{\hat v}$ 通常远小于 1，因为带噪声的梯度的平均值小于它的均方根：Liu 等（2025）估计 AdamW 更新的均方根约为学习率的 0.2 到 0.4 倍。Chen 等建议使用比 AdamW 小 3 到 10 倍的学习率和大 3 到 10 倍的权重衰减，这样乘积 $\eta\lambda$，即衰减的强度，大致保持不变。Lion 的优势随 batch 大小增大，在他们最大的语言建模语料上，它的困惑度与 Adafactor 基线持平。

**Shampoo**（Gupta 等，2018）从两侧对每个权重矩阵做预条件。对于梯度为 $G$ 的 $n\times m$ 矩阵 $W$，它累加 $L\leftarrow L+GG^\top$ 和 $R\leftarrow R+G^\top G$，并按下式更新：
$$
W\leftarrow W-\eta\,L^{-1/4}GR^{-1/4}.
$$
这需要 $n^2+m^2$ 个数的状态，而针对全部 $nm$ 个元素的完整预条件子（preconditioner）需要 $n^2m^2$ 个；但逆四次方根需要 $n^3+m^3$ 量级的运算，所以实用的版本每隔几步才重新计算一次。**SOAP**（Vyas 等，2024）证明，一个把幂次 $-1/4$ 换成 $-1/2$ 的理想化 Shampoo，相当于在 $L$ 和 $R$ 的特征基中运行 Adafactor；SOAP 改为在这个基中运行 AdamW，在他们的训练中每 10 步重新计算一次这个基。在每个 batch 200 万个词元时，它的 3.6 亿和 6.6 亿参数模型达到 AdamW 的最终损失所需的步数至少减少 40%，时间减少 35%。

**Muon** 先取动量，再对它做正交化（orthogonalisation）。对于块内部梯度为 $G$ 的权重矩阵 $W$，
$$
\begin{aligned}
M&\leftarrow\mu M+G,\\
W&\leftarrow W-\eta\,\mathrm{NS}(M),
\end{aligned}
$$
其中 $\mu=0.95$。如果 $M=U\Sigma V^\top$ 是奇异值分解，那么 $\mathrm{NS}(M)$ 近似于 $UV^\top$：奇异向量不变，每个奇异值都设为 1，这样少数几个主导方向就无法独占这一步。它只需要矩阵乘法：做五步**牛顿-舒尔茨迭代**（Newton–Schulz iteration）$X\leftarrow aX+b(XX^\top)X+c(XX^\top)^2X$，从 $X=M/\|M\|_F$ 开始，其中 $\|M\|_F$ 是各元素平方和的平方根，$a=3.4445$，$b=-4.7750$，$c=2.0315$。嵌入、输出层和归一化增益仍使用 AdamW。

Jordan 等（2024）在一篇博客文章中提出了 Muon，它在小模型上取得了很好的结果。Liu 等（2025）把它扩展到更大的规模：他们加入了权重衰减，并把每个 $n\times m$ 矩阵的更新乘以 $0.2\sqrt{\max(n,m)}$，使满秩更新的均方根变为 0.2，落在 AdamW 的范围之内，这样 AdamW 的学习率和权重衰减就可以直接沿用。在他们的计算最优训练中，非嵌入参数从 3.99 亿到 15 亿个，Muon 只用约 52% 的训练浮点运算就达到了 AdamW 的水平。Kimi K2（Kimi Team，2025）是一个有 1.04 万亿个参数、其中 320 亿个为激活参数的混合专家模型，它用 **MuonClip** 在 15.5 万亿个词元上训练：MuonClip 就是 Muon 加上一条规则，在任何一步之后，只要某个注意力头最大的注意力 logit 超过 100，就重新缩放这个头的查询和键权重。在他们的实验中，注意力 logits 在 Muon 下比在 AdamW 下更常爆炸；K2 的训练没有出现损失尖峰。

::: example 一个矩阵，四种优化器
一个 4,096 × 4,096 的矩阵有 16,777,216 个元素。以 fp32 存储时，AdamW 为它保存的两个矩占 134 MB，Lion 或 Muon 的单个动量占 67.1 MB。不带动量的 Adafactor 保存 4,096 个行和与 4,096 个列和，共 32.8 kB，比 AdamW 少 4,096 倍。仅 Shampoo 的 $L$ 和 $R$ 所含的数就与 AdamW 的两个矩一样多。按模块 12 的统计，对使用它们的矩阵，用一个状态代替两个，会把每个参数的 16 字节降到 12 字节，而做因子分解、不带动量的 Adafactor 则降到略多于 8 字节。

现在对 $M=\begin{pmatrix}2&1\\-1&-2\end{pmatrix}$ 做正交化：$M^\top M$ 的特征值为 9 和 1，所以 $M$ 的奇异值为 3 和 1，且 $UV^\top=\begin{pmatrix}1&0\\0&-1\end{pmatrix}$。除以 $\|M\|_F=\sqrt{10}$ 后，奇异值变为 0.949 和 0.316。由于当 $X=U\Sigma V^\top$ 时有 $XX^\top X=U\Sigma^3V^\top$，一步牛顿-舒尔茨迭代保持奇异向量不变，并把每个奇异值 $\sigma$ 映射为 $a\sigma+b\sigma^3+c\sigma^5$：0.949 变为 0.752，0.316 变为 0.945。现在最大的奇异值是最小的 1.26 倍，而不是 3 倍。这组系数以精度换取速度：它们把 1 映射为 0.701，五步之后两个值为 0.753 和 1.134，接近 1 但并不等于 1。对于满秩的 4,096 × 4,096 矩阵，$UV^\top$ 的均方根为 $1/64\approx0.0156$，Liu 等的因子 $0.2\times64=12.8$ 把它提高到 0.2。
```check
same(4 + 4, 8)
n11_ = 4096
same(n11_**2, 16777216)
rounds(2*n11_**2*4/Rational(10**6), "134")
rounds(n11_**2*4/Rational(10**6), "67.1")
rounds(2*n11_*4/Rational(10**3), "32.8")
same(2*n11_**2/(2*n11_), 4096)
same(n11_**2 + n11_**2, 2*n11_**2)
same(2 + 2 + 4 + 4 + 4 - 4, 12)
holds(2 + 2 + 4 + Rational(2*n11_*4, n11_**2) > 8)
holds(2 + 2 + 4 + Rational(2*n11_*4, n11_**2) < Rational(801, 100))
a11, b11, c11 = Rational(34445, 10000), Rational(-4775, 1000), Rational(20315, 10000)
def ns_(q_):                                # one Newton-Schulz step on a singular value
    return a11*q_ + b11*q_**3 + c11*q_**5
M11 = Matrix([[2, 1], [-1, -2]])
same(sorted((M11.T*M11).eigenvals()), [1, 9])
u1_, v1_ = Matrix([1, -1])/sqrt(2), Matrix([1, 1])/sqrt(2)
u2_, v2_ = Matrix([1, 1])/sqrt(2), Matrix([1, -1])/sqrt(2)
same(3*u1_*v1_.T + u2_*v2_.T, M11)
same(u1_*v1_.T + u2_*v2_.T, Matrix([[1, 0], [0, -1]]))
same(sqrt(sum(e_**2 for e_ in M11)), sqrt(10))
X11 = M11/sqrt(10)
sig_ = [3/sqrt(10), 1/sqrt(10)]
same(X11*X11.T*X11, sig_[0]**3*u1_*v1_.T + sig_[1]**3*u2_*v2_.T)
same(a11*X11 + b11*X11*X11.T*X11 + c11*(X11*X11.T)**2*X11, ns_(sig_[0])*u1_*v1_.T + ns_(sig_[1])*u2_*v2_.T)
rounds(sig_[0], "0.949")
rounds(sig_[1], "0.316")
rounds(ns_(sig_[0]), "0.752")
rounds(ns_(sig_[1]), "0.945")
same(sig_[0]/sig_[1], 3)
rounds(ns_(sig_[1])/ns_(sig_[0]), "1.26")
same(ns_(1), Rational(701, 1000))
for _ in range(5):
    sig_ = [ns_(q_) for q_ in sig_]
rounds(sig_[0], "0.753")
rounds(sig_[1], "1.134")
same(sqrt(Rational(n11_, n11_**2)), Rational(1, 64))
rounds(Rational(1, 64), "0.0156")
same(Rational(2, 10)*64, Rational(128, 10))
same(Rational(128, 10)*Rational(1, 64), Rational(2, 10))
same(Rational(6, 10)/Rational(1, 10), 6)
```
:::

这些优化器能带来多少收益？Wen 等（2025）对 AdamW 和每种替代方案分别调参，模型从 1 亿到 12 亿个参数，训练词元数为 Chinchilla 最优词元数的 1 到 8 倍。他们这样给优化器打分：从拟合 AdamW 各次训练所得的曲线上，读出 AdamW 要达到该优化器的最终损失所需的词元数，再除以该优化器实际所用的词元数。仅仅调整 GPT-3 的 AdamW 方案中的学习率，就让一个 1 亿参数的模型获得了最高两倍的加速，所以许多报告中的两倍收益反映的是基线太弱。与调好的 AdamW 相比，没有哪个优化器的加速比超过 1.4。对每个元素单独缩放的优化器（Lion 也在其中）平均加速比不到 1.2，Lion 的最佳权重衰减约为 0.6，是 AdamW 的 0.1 的六倍。基于矩阵的优化器（matrix-based optimiser）表现最好，Muon 和 SOAP 都在其中：在最小的 1 亿参数模型上，加速比为 1.3 到 1.4，但在 12 亿参数时只有约 1.1。在 Chinchilla 词元数的 1 到 4 倍时，Muon 领先；到 8 倍时，它落后于 SOAP。这远远达不到 Liu 等在规模相近的计算最优训练中为 Muon 报告的两倍收益。排名还可能在学习率最后的衰减阶段反转，所以只有训练结束时的比较才算数。在更大的规模上，证据更少。Liu 等把用 Muon 训练的 160 亿参数混合专家模型 Moonlight，与一个用 AdamW 训练的孪生模型在 1.2 万亿个词元处作了比较，结果大多对 Muon 有利，但比较时学习率还没有衰减；K2 则没有这样的孪生模型。调好的 AdamW 仍然是一个很强的默认选择。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s6) 为一个真实的预训练计划设定优化器、学习率调度和 batch 大小，[它的第 5 节](../ai/module_08_ZH.html#s5)用 μP 迁移学习率。[AI 与大语言模型的数学基础，模块 6](../ai-maths/module_06_ZH.html#adam) 推导 Adam，[模块 5](../ai-maths/module_05_ZH.html#curvature) 说明曲率如何限制稳定的步长。[线性代数，模块 11](../linear-algebra/module_11_ZH.html#svd) 介绍 Muon 的更新背后的奇异值分解。[预训练实战，模块 4](../pretrain/module_04_ZH.html#mup) 在一个 PyTorch 模型中加入 μP，用坐标检查验证它，并在两个宽度上扫描学习率，μP 下两条曲线的每字节比特数相差不超过 0.017；随后用[预热-稳定-衰减调度](../pretrain/module_04_ZH.html#run)、梯度裁剪和 z-loss 训练。[该系列的模块 5](../pretrain/module_05_ZH.html#consistency) 由 micro-batch、梯度累积和 rank 组成全局 batch，并说明 batch 不得不改变时学习率该怎样调整。

## 练习 {#exercises}

:::: exercise 余弦上的一点 {#ex-11-1} ★
一次 100,000 步的训练预热 2,000 步，然后沿余弦从峰值 $6\times10^{-4}$ 降到下限 $6\times10^{-5}$。第 51,000 步和第 75,500 步的学习率各是多少？
::: solution
在第 51,000 步，衰减进行到一半，$(51{,}000-2{,}000)/98{,}000=\tfrac12$，所以余弦为 0，$\eta=6\times10^{-5}+\tfrac12\times5.4\times10^{-4}=3.3\times10^{-4}$。在第 75,500 步，衰减进行到四分之三，$\cos(3\pi/4)\approx-0.707$，所以 $\eta=6\times10^{-5}+2.7\times10^{-4}\times(1-0.707)\approx1.39\times10^{-4}$。
```check
pk, fl = Rational(6, 10**4), Rational(6, 10**5)
def lr_(t_):
    return fl + (pk - fl)*(1 + cos(pi*Rational(t_ - 2000, 98000)))/2
same(Rational(51000 - 2000, 98000), Rational(1, 2))
same(lr_(51000), Rational(33, 10**5))
same(Rational(75500 - 2000, 98000), Rational(3, 4))
rounds(lr_(75500)*10**4, "1.39")
```
:::
::::

:::: exercise 用更大的 batch 换时间 {#ex-11-2} ★★
某个模型的临界 batch 大小为 200 万个词元。每个 batch 50 万个词元时，一次训练在 100,000 步内达到目标损失。每个 batch 100 万个和 400 万个词元时，各需要多少步？每次训练各消耗多少个词元？
::: solution
由 $S=S_{\min}(1+B_{\text{noise}}/B)$ 得 $S_{\min}=100{,}000/(1+4)=20{,}000$。每个 batch 100 万个词元时，$S=20{,}000\times3=60{,}000$ 步，消耗 600 亿个词元。400 万个词元时，$S=20{,}000\times1.5=30{,}000$ 步，消耗 1,200 亿个词元。第一次训练用了 500 亿个。把 batch 加倍，以多用 20% 的词元为代价，省下 40% 的步数；增大到八倍，省下 70% 的步数，却要花 2.4 倍的词元。
```check
Smin_ = Rational(100000, 1 + 4)
same(Smin_, 20000)
same(Smin_*(1 + 2), 60000)
same(Smin_*(1 + Rational(1, 2)), 30000)
same([Rational(1, 2)*100000, 1*60000, 4*30000], [50000, 60000, 120000])
same(1 - Rational(60000, 100000), Rational(2, 5))
same(Rational(60, 50) - 1, Rational(1, 5))
same(1 - Rational(30000, 100000), Rational(7, 10))
same(Rational(120, 50), Rational(12, 5))
```
:::
::::

:::: exercise 隐藏层的学习率为何要缩小 {#ex-11-3} ★★★
一个隐藏层由输入 $x$ 计算 $y=Wx$，$x$ 有 $n$ 个元素，每个大小约为 1。它的梯度是外积 $\delta x^\top$，而 Adam 的更新各元素大小约为 $\eta$，符号与梯度相反。证明这次更新使每个 $y_j$ 改变约 $\eta n$，并由此推出：要让这一变化保持不变，学习率必须怎样随宽度缩放。如果宽度 32 时 $2^{-8}$ 最好，μP 给宽度 512 的模型的隐藏矩阵什么学习率？
::: solution
更新的第 $(j,i)$ 个元素为 $\Delta W_{ji}\approx-\eta\,\mathrm{sign}(\delta_j)\,\mathrm{sign}(x_i)$，所以在同一个输入上
$$
\begin{aligned}
\Delta y_j&=\sum_{i=1}^n\Delta W_{ji}x_i\\
&\approx-\eta\,\mathrm{sign}(\delta_j)\sum_{i=1}^n|x_i|,
\end{aligned}
$$
这是 $n$ 个同号项之和，大小约为 $\eta n$。如果符号是随机的，结果只有约 $\eta\sqrt n$；正是更新与其输入方向一致，才让它达到 $n$。要在宽度增长时让 $\Delta y_j$ 保持 1 的量级，隐藏矩阵需要 $\eta\propto1/n$。宽度增至十六倍时，μP 把隐藏层的学习率除以 16：$2^{-8}\times32/512=2^{-12}$，而输入层保持 $2^{-8}$。
```check
same(Rational(1, 2**8)*Rational(32, 512), Rational(1, 2**12))
same(Rational(512, 32), 16)
xs_ = [1]*512
same(sum(Rational(1, 2**8)*abs(x_) for x_ in xs_), 2)
same(sum(Rational(1, 2**8)*abs(x_) for x_ in xs_[:32]), Rational(1, 8))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么在训练末尾衰减学习率能降低损失？
- [x] 梯度噪声让权重在极小值附近不停抖动，而抖动的代价随学习率增大
- [ ] 模型只有在学习率小时才学习新的事实
- [ ] 到训练后期，Adam 的矩估计变得不可靠
> 在带噪声的二次函数中，多出的损失与学习率大致成正比。

? 一次训练使用的 batch 远大于它的梯度噪声尺度。把 batch 加倍会怎样？
- [ ] 步数减半
- [x] 步数几乎不减少，而消耗的词元数几乎翻倍
- [ ] 步数和词元数都不变
> 高于噪声尺度时，梯度已经几乎是精确的，所以更大的 batch 大多是在浪费数据。

? 模型变宽时，μP 让什么保持稳定？
- [ ] 训练步数
- [x] 最佳学习率，方法是让每一层每步的变化在任何宽度下都大致相同
- [ ] batch 大小
> 在 μP 下，在窄模型上调好的学习率可以迁移到宽模型上。
```
