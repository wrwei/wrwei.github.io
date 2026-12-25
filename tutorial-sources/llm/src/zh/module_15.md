---
title: 超越文本，也超越 Transformer
part: 5
minutes: 85
needs: 模块 4 和 6；了解对比学习会有帮助（AI 与大语言模型的数学基础，模块 11）
lead: 看看同一套方法如何推广到图像和语音，以及专家和递推。
goals:
  - 解释对比式图文预训练（CLIP），以及视觉-语言模型如何把图像编码器连接到语言模型
  - 计算混合专家层的激活参数及其负载均衡损失
  - 解释状态空间模型如何以卷积的形式训练、以递推的形式生成
---

## 图像与语音 {#modalities}

Transformer 能读入任何向量序列，而不只是词。**视觉 Transformer**（vision transformer，ViT；Dosovitskiy 等，2021）把图像切成正方形的图像块（patch），把每块展平成一个向量，线性映射到模型的宽度，再加上一个位置向量：这些图像块就是词元（token）。语音也是这样处理的。Whisper（Radford 等，2022）把 30 秒的音频变成频谱图（spectrogram），即各个频率的强度随时间的变化，再由一个编码器-解码器 Transformer 写出转写文本。它在 680,000 小时的网络音频上训练，这些音频配有转写文本，其中一部分配的是英文译文。

::: example 把图像块当作词元
一幅 $224\times224$ 像素的图像切成 $16\times16$ 的图像块，得到 $14\times14=196$ 块。每块含 $16\times16\times3=768$ 个数，每个像素的每个颜色通道一个，一个线性映射把它们变成一个词元。于是 Transformer 读入 196 个词元，就像读一段短文一样。
```check
same(224/16, 14)
same(14*14, 196)
same(16*16*3, 768)
```
:::

同样的预训练思路用在图像上，也不需要人工制作的标签。**CLIP**（Radford 等，2021）在 4 亿个来自网络的图像-描述对（image–caption pair）上，联合训练了一个图像编码器和一个文本编码器。在一个由 $n$ 对组成的 batch 中，图像和描述都被嵌入为单位向量，它们的余弦相似度构成一个 $n\times n$ 矩阵，除以一个温度后，就当作 logits。每幅图像必须在 $n$ 个描述中挑出自己的描述，每个描述也必须挑出自己的图像，为此对每一行和每一列各求一次交叉熵：这就是对称的 InfoNCE 损失（AI 与大语言模型的数学基础，模块 11）。CLIP 的温度是学出来的，初始值为 0.07。之后要给一幅图像分类，就为每个类别嵌入一句描述，例如“a photo of a dog”，再挑出最近的那一句。CLIP 最好的模型没有用到 ImageNet 128 万张带标签训练图像中的任何一张，却达到了在这些图像上训练的标准卷积网络 ResNet-50 的准确率，即 76.2%。

::: example 三对上的 CLIP 损失
三幅图像与它们的描述之间的余弦相似度为
$$
S=\begin{pmatrix}0.5&0.1&0.2\\0.1&0.4&0.3\\0.0&0.2&0.6\end{pmatrix},
$$
第 $i$ 行对应图像 $i$，第 $j$ 列对应描述 $j$，真实的配对位于对角线上。在温度 0.1 下，logits 为 $10S$。第二幅图像给自己描述的概率为 $e^4/(e+e^4+e^3)\approx0.705$，是三者中最弱的；各行损失的平均值为 0.145。各列损失的平均值为 0.087，总损失是两者的平均，即 0.116。
```check
S3 = Matrix([[Rational(5, 10), Rational(1, 10), Rational(2, 10)], [Rational(1, 10), Rational(4, 10), Rational(3, 10)], [0, Rational(2, 10), Rational(6, 10)]])
L3 = 10*S3
row_p = [exp(L3[i, i])/sum(exp(L3[i, j]) for j in range(3)) for i in range(3)]
col_p = [exp(L3[i, i])/sum(exp(L3[j, i]) for j in range(3)) for i in range(3)]
rounds(row_p[1], "0.705")
holds(row_p[1] < min(row_p[0], row_p[2]))
rounds(-sum(log(q) for q in row_p)/3, "0.145")
rounds(-sum(log(q) for q in col_p)/3, "0.087")
rounds(-(sum(log(q) for q in row_p) + sum(log(q) for q in col_p))/6, "0.116")
```
:::

**视觉-语言模型**（vision–language model）用一个小的连接器（connector）把预训练的图像编码器接到预训练的语言模型上。LLaVA（Liu 等，2023）用一个线性层把 CLIP 图像块的向量映射到语言模型的嵌入空间，语言模型把它们当作词元，和文本一起读入。它先在图像及其描述上单独训练这个线性层，再在关于图像的指令上联合训练这个层和语言模型；图像编码器始终保持冻结。

## 混合专家 {#moe}

**混合专家**（mixture of experts，MoE）把每个块的 MLP 换成 $N$ 个 MLP，即专家（expert；本节中 $N$ 表示专家的个数，而不是参数量），再加上一个路由器（router）：一个为每个词元给各个专家打分的线性层。每个词元被送往得分最高的 $k$ 个专家，它们的输出按路由器给出的概率加权求和。参数量随 $N$ 增长，每个词元的计算量却只随 $k$ 增长，所以在每个词元成本相同的情况下，模型知道得更多，不过它的全部权重仍然必须放在内存中。Mixtral 8x7B（Jiang 等，2024）每层有 8 个专家，把每个词元送往其中 2 个：总共约 470 亿个参数，每个词元**激活**（active）的有 130 亿个。

::: example Mixtral 的参数量
Mixtral 有 32 层，宽度为 4,096。每个专家是一个门控 MLP，由三个 $4{,}096\times14{,}336$ 矩阵组成，有 1.76 亿个参数。注意力每层有 4,200 万个参数，因为键和值各有 8 个宽度为 128 的头，使它的键矩阵和值矩阵为 $4{,}096\times1{,}024$；输入嵌入和输出嵌入共有 2.62 亿个参数。以百万计，总数为 $32\times(8\times176.2+41.9)$ 再加 262，即 467 亿。一个词元每层用 2 个专家，以百万计为 $32\times(2\times176.2+41.9)$ 再加 262，即 129 亿。
```check
expert = 3*4096*14336
same(expert, 176160768)
attn = 2*4096*4096 + 2*4096*1024
same(attn, 41943040)
emb = 2*32000*4096
same(emb, 262144000)
rounds(Rational(32*(8*expert + attn) + emb, 10**9), "46.7")
rounds(Rational(32*(2*expert + attn) + emb, 10**9), "12.9")
```
:::

放任不管的路由器往往偏爱少数几个专家，这些专家随即超载，其余专家则什么也学不到。Switch Transformer（Fedus 等，2022）加入了一个**负载均衡损失**（load-balancing loss），
$$
\alpha N\sum_{i=1}^Nf_iP_i,
$$
其中 $f_i$ 是一个 batch 中被送往专家 $i$ 的词元比例，$P_i$ 是路由器给它的平均概率，$\alpha=0.01$。比例 $f_i$ 来自计数，没有梯度，所以这个损失通过 $P_i$ 起作用，对接收词元最多的专家压得最狠。如果 $f_i=P_i$，它等于 $\alpha N\sum_iP_i^2$，至少为 $\alpha$，只有当每个专家都分到 $1/N$ 的词元时才取等号。DeepSeek-V3 主要不靠这样的损失来平衡专家，而是调整一个偏置：在选取得分最高的 $k$ 个专家时，把这个偏置加到每个专家的得分上；它只在每个序列内部保留一个很弱的平衡损失。

::: example 均衡与不均衡
有 8 个专家、$\alpha=0.01$ 时，均匀分配给出 $0.01\times8\times8\times\tfrac18\times\tfrac18=0.01$。如果每个词元都以概率 1 被送往同一个专家，损失为 $0.01\times8=0.08$。如果一半的词元被送往一个专家，$P=0.5$，其余的均匀分给另外七个，损失为 $0.01\times8\times\big(0.25+7\times(0.5/7)^2\big)\approx0.023$。
```check
same(Rational(1, 100)*8*8*Rational(1, 8)*Rational(1, 8), Rational(1, 100))
same(Rational(1, 100)*8*1*1, Rational(8, 100))
rounds(Rational(1, 100)*8*(Rational(1, 4) + 7*(Rational(1, 2)/7)**2), "0.023")
```
:::

## 状态空间模型 {#ssm}

注意力把每个词元与它之前的每个词元相比较，所以它的代价随序列长度的平方增长，而且生成每个词元都要读取一个随文本增长的缓存。递推（recurrence）则携带一个固定大小的状态。**状态空间模型**（state-space model）使用线性递推，
$$
h_t=Ah_{t-1}+Bx_t,\qquad y_t=Ch_t,
$$
其中状态 $h$ 的大小固定，$A$、$B$ 和 $C$ 是学习得到的矩阵。由于它是线性的，可以展开：$y_t=\sum_{k\ge0}CA^kBx_{t-k}$，即输入与卷积核 $CA^kB$ 的卷积（convolution）。训练时可以把整个序列作为一次卷积一起算出，生成时则运行递推，每个词元的代价恒定。S4（Gu 等，2022）让这种方法在很长的序列上行得通。Mamba（Gu 和 Dao，2023）让 $A$、$B$ 和 $C$ 依赖于当前词元，这样模型就能选择保留什么、遗忘什么。这破坏了固定的卷积核，但递推仍可以用扫描（scan）并行地算出（练习 15.3）。Mamba 的 30 亿参数模型在语言建模上与两倍于它规模的 Transformer 持平，而且 Mamba 生成文本的速度约为同等规模 Transformer 的五倍。

::: example 扫描与卷积
取只有一个数的状态，$A=0.5$，$B=1$，$C=2$，$h_0=0$，输入为 $x=(1,0,3)$。递推给出 $h=(1,0.5,3.25)$ 和 $y=(2,1,6.5)$。卷积核为 $CA^kB=(2,1,0.5)$，做卷积得到 $y_1=2\times1=2$、$y_2=2\times0+1\times1=1$ 和 $y_3=2\times3+1\times0+0.5\times1=6.5$：结果相同。
```check
h_, ys_ = 0, []
for x_in in (1, 0, 3):
    h_ = Rational(1, 2)*h_ + x_in
    ys_.append(2*h_)
same(ys_, [2, 1, Rational(13, 2)])
kernel = [2*Rational(1, 2)**k_ for k_ in range(3)]
same(kernel, [2, 1, Rational(1, 2)])
xs3 = [1, 0, 3]
same([sum(kernel[k_]*xs3[t_ - k_] for k_ in range(t_ + 1)) for t_ in range(3)], ys_)
```
:::

::: compute 为图像和描述配对
生成 20,000 个训练用的“图像”-“描述”对：它们是同一份隐藏内容（8 个数）的两个带噪声的视图，分别由 20 个和 15 个数组成，其中一个经过了非线性映射。用温度为 0.07 的 CLIP 损失，以 256 对为一个 batch，训练两个线性编码器，把两者映射到一个 16 维的共享空间。每隔一段时间，嵌入 500 个留出的配对，统计每幅图像最近的描述恰好是它自己的描述的频率，以及反过来的频率。
```python
import numpy as np

LATENT, D_IMAGE, D_TEXT, EMBED = 8, 20, 15, 16        # shared content, two input sizes, embedding size
rng = np.random.default_rng(0)
M_image, M_text = rng.normal(size=(LATENT, D_IMAGE)), rng.normal(size=(LATENT, D_TEXT))


def pairs(n):
    """n paired 'images' and 'captions': two noisy views of the same hidden content z."""
    z = rng.normal(size=(n, LATENT))
    return np.tanh(z @ M_image) + 0.3 * rng.normal(size=(n, D_IMAGE)), z @ M_text + rng.normal(size=(n, D_TEXT))


X_train, Y_train = pairs(20000)
X_test, Y_test = pairs(500)


def embed(W, X):                                      # a linear encoder, then unit length
    e = X @ W
    norm = np.linalg.norm(e, axis=1, keepdims=True)
    return e / norm, norm


def softmax(a, axis):
    e = np.exp(a - a.max(axis, keepdims=True))
    return e / e.sum(axis, keepdims=True)


def clip_loss_and_grads(Wx, Wy, X, Y, tau=0.07):
    """CLIP's symmetric loss: each image must pick out its caption among the batch, and each caption its image."""
    u, nu = embed(Wx, X)
    v, nv = embed(Wy, Y)
    logits = u @ v.T / tau                            # cosine similarities over the temperature
    rows, cols = softmax(logits, 1), softmax(logits, 0)
    loss = -(np.log(np.diag(rows)).mean() + np.log(np.diag(cols)).mean()) / 2
    n = len(X)
    dlogits = (rows - np.eye(n) + cols - np.eye(n)) / (2 * n)
    du, dv = dlogits @ v / tau, dlogits.T @ u / tau
    du = (du - u * (u * du).sum(1, keepdims=True)) / nu   # back through the normalisation
    dv = (dv - v * (v * dv).sum(1, keepdims=True)) / nv
    return loss, X.T @ du, Y.T @ dv


def retrieval(Wx, Wy):
    """Share of held-out images whose nearest caption, among 500, is their own; and the reverse."""
    similarity = embed(Wx, X_test)[0] @ embed(Wy, Y_test)[0].T
    right = np.arange(len(similarity))
    return (similarity.argmax(1) == right).mean(), (similarity.argmax(0) == right).mean()


W = [rng.normal(0, D_IMAGE ** -0.5, (D_IMAGE, EMBED)), rng.normal(0, D_TEXT ** -0.5, (D_TEXT, EMBED))]
m, v = [np.zeros_like(w) for w in W], [np.zeros_like(w) for w in W]
print("held-out retrieval among 500 pairs; guessing gives 0.002")
print(f"step    0: image to caption {retrieval(*W)[0]:.3f}, caption to image {retrieval(*W)[1]:.3f}")
for step in range(1, 501):
    rows = rng.integers(0, len(X_train), 256)         # a batch of 256 pairs
    loss, *grads = clip_loss_and_grads(W[0], W[1], X_train[rows], Y_train[rows])
    for i, g in enumerate(grads):                     # Adam
        m[i] = 0.9 * m[i] + 0.1 * g
        v[i] = 0.999 * v[i] + 0.001 * g ** 2
        W[i] -= 0.01 * (m[i] / (1 - 0.9 ** step)) / (np.sqrt(v[i] / (1 - 0.999 ** step)) + 1e-8)
    if step in (10, 30, 100, 500):
        to_caption, to_image = retrieval(*W)
        print(f"step {step:4d}: image to caption {to_caption:.3f}, caption to image {to_image:.3f}; batch loss {loss:.3f}")
```
```output
held-out retrieval among 500 pairs; guessing gives 0.002
step    0: image to caption 0.004, caption to image 0.000
step   10: image to caption 0.092, caption to image 0.106; batch loss 3.368
step   30: image to caption 0.380, caption to image 0.358; batch loss 1.863
step  100: image to caption 0.590, caption to image 0.618; batch loss 1.170
step  500: image to caption 0.618, caption to image 0.632; batch loss 1.146
```
:::

训练之前，一幅图像在 500 个描述中找到自己描述的频率和随机猜测差不多，即 500 次中有 1 次。30 步之后，它有 38% 的时候能找到，500 步之后为 62%，而描述找到自己图像的比例为 63%，凭借的仅仅是哪些项配成了对这一信息。训练更久也不会再提高：剩下的差距大部分来自两个视图中的噪声，任何编码器都无法去除；还有一小部分来自非线性映射，线性编码器无法把它还原。在 256 对的 batch 上，损失降到约 1.1；分不清这些描述的编码器，损失会是 $\ln256\approx5.5$。

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 11](../ai-maths/module_11_ZH.html#infonce) 推导 InfoNCE 以及[其中温度的作用](../ai-maths/module_11_ZH.html#bound)。[AI 系列模块 8](../ai/module_08_ZH.html#s5) 在真实规模下确定混合专家的大小及其平衡损失。

## 练习 {#exercises}

:::: exercise 激活参数 {#ex-15-1} ★
一个模型有 16 层。每层有一个 2,000 万参数的注意力和 8 个各 5,000 万参数的专家；嵌入有 1 亿个参数。采用 top-2 路由时，它共有多少个参数？每个词元激活多少个参数？
::: solution
以百万计，总数为 $100+16\times(20+8\times50)=6{,}820$，即 68.2 亿。每个词元为 $100+16\times(20+2\times50)=2{,}020$，即 20.2 亿，约占模型的 30%。
```check
same(100 + 16*(20 + 8*50), 6820)
same(100 + 16*(20 + 2*50), 2020)
rounds(Rational(2020, 6820), "0.30")
```
:::
::::

:::: exercise 两对上的损失 {#ex-15-2} ★★
两幅图像和两个描述的 logits 为 $\begin{pmatrix}2&0\\1&1\end{pmatrix}$，已经除过温度，真实的配对位于对角线上。求 CLIP 损失。其中哪一部分最大？为什么？
::: solution
第 1 行给自己描述的概率为 $e^2/(e^2+1)\approx0.881$，损失为 0.127；第 2 行给出 $e/(e+e)=0.5$，损失为 0.693，因为第二幅图像与两个描述同样相似。两列给各自图像的概率分别为 $e^2/(e^2+e)\approx0.731$ 和 $e/(1+e)\approx0.731$，损失各为 0.313。总损失为 $(0.127+0.693+0.313+0.313)/4\approx0.362$。第二幅图像所在的行是最大的部分：目前还没有任何东西把它的描述与另一个区分开。
```check
r1, r2 = exp(2)/(exp(2) + 1), exp(1)/(exp(1) + exp(1))
c1, c2 = exp(2)/(exp(2) + exp(1)), exp(1)/(1 + exp(1))
rounds(-log(r1), "0.127")
same(r2, Rational(1, 2))
rounds(-log(r2), "0.693")
rounds(-log(c1), "0.313")
rounds(-log(c2), "0.313")
rounds(-(log(r1) + log(r2) + log(c1) + log(c2))/4, "0.362")
```
:::
::::

:::: exercise 递推就是卷积 {#ex-15-3} ★★★
用归纳法证明：$h_0=0$ 时，$h_t=Ah_{t-1}+Bx_t$ 给出 $h_t=\sum_{k=0}^{t-1}A^kBx_{t-k}$，所以 $y_t=Ch_t$ 是与卷积核 $CA^kB$ 的卷积。当 $A$ 和 $B$ 像在 Mamba 中那样依赖于输入时，为什么不存在固定的卷积核？证明各步仍然可以按结合律组合，从而可以用并行扫描来计算。
::: solution
$t=1$ 时，$h_1=Bx_1$。若 $h_{t-1}=\sum_{k=0}^{t-2}A^kBx_{t-1-k}$，则 $h_t=A\sum_{k=0}^{t-2}A^kBx_{t-1-k}+Bx_t=\sum_{k=1}^{t-1}A^kBx_{t-k}+A^0Bx_t$，这正是要证的公式。当 $A_t$ 和 $B_t$ 依赖于输入时，$h_t=\sum_kA_tA_{t-1}\cdots A_{t-k+1}B_{t-k}x_{t-k}$：$x_{t-k}$ 上的权重取决于两者之间的输入，所以它不是所有位置共享的同一个卷积核。但每一步都是一个映射 $h\mapsto A_th+B_tx_t$，两个这样的映射复合起来，仍是同样形式的映射：先应用 $(A_1,b_1)$ 再应用 $(A_2,b_2)$，得到 $(A_2A_1,\ A_2b_1+b_2)$。复合满足结合律，所以由 $n$ 步组成的序列可以先两两组合，再把组合的结果两两组合，经过约 $\log_2n$ 轮并行计算完成。
```check
a1, a2, a3, b1_, b2_, b3_, h0 = symbols("a1 a2 a3 b1_ b2_ b3_ h0", commutative=False)   # matrices and vectors
compose = lambda f, g: (g[0]*f[0], g[0]*f[1] + g[1])   # f first, then g
left = compose(compose((a1, b1_), (a2, b2_)), (a3, b3_))
right = compose((a1, b1_), compose((a2, b2_), (a3, b3_)))
same(simplify(left[0] - right[0]), 0)
same(simplify(left[1] - right[1]), 0)
step3 = a3*(a2*(a1*h0 + b1_) + b2_) + b3_
same(simplify(left[0]*h0 + left[1] - step3), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? CLIP 训练它的两个编码器做什么？
- [ ] 为每幅图像生成一段描述
- [x] 在一个 batch 中为每幅图像挑出它自己的描述，并为每个描述挑出它的图像
- [ ] 把图像分到 ImageNet 的类别中
> 损失是在 batch 的相似度矩阵的每一行和每一列上求的交叉熵。

? Mixtral 8x7B 把每个词元送往 8 个专家中的 2 个。为什么它每个词元的成本远低于按参数量估计的成本？
- [x] 每个词元的计算只用到被选中专家的权重
- [ ] 它的专家比普通的 MLP 小
- [ ] 它对大多数词元跳过注意力
> 它的 470 亿个参数中，每个词元激活的约有 130 亿个，不过所有参数都必须保存在内存中。

? 为什么线性状态空间模型可以以卷积的形式训练，却以递推的形式运行？
- [ ] 因为它没有参数
- [x] 展开线性递推就得到与卷积核 $CA^kB$ 的卷积，而生成只需要固定大小的状态
- [ ] 因为它的注意力是因果的
> 同一个计算有两种形式：训练时并行，生成时串行，且每个词元的代价恒定。
```
