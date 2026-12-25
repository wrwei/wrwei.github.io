---
title: 作为语言模型的 Transformer
part: 2
minutes: 85
needs: 模块 1；小型神经网络（AI 系列模块 2）；了解 softmax 注意力会有帮助（AI 系列模块 6）
lead: 手工运行一个解码器，并算出它的开销。
goals:
  - 跟踪一个词元依次经过嵌入、因果注意力、MLP 和残差流的过程
  - 算出解码器的参数量约为 $12Ld^2$，再加上嵌入
  - 估算训练计算量：每个参数每个词元约 6 次浮点运算
---

## 一次前向传播 {#forward}

**仅解码器 Transformer**（decoder-only transformer）是 GPT 和大多数基础模型采用的结构，它一次算出序列中每个位置上的 $p(x_{t+1}\mid x_{\le t})$。每个词元（token）都要在一个由 $V\times d$ 个数组成的**嵌入**（embedding）矩阵中查出自己的向量（词表含 $V$ 个词元，宽度为 $d$），再加上一个表示其位置的向量。有些模型则改在注意力内部引入位置信息，旋转位置编码（RoPE）就是这样做的（AI 系列模块 6）。随后，这些向量依次经过 $L$ 个相同的**块**（block）。每个位置上都有一个不断累加的向量，称为**残差流**（residual stream）；每个块都从残差流中读取，再把自己的结果加回去：

1. **因果自注意力**（causal self-attention）。每个位置把自己的向量分别乘以三个 $d\times d$ 矩阵，得到查询（query）$q$、键（key）$k$ 和值（value）$v$。位置 $t$ 用 $q_t\cdot k_j/\sqrt d$ 给每个位置 $j$ 打分，把后面位置 $j>t$ 的分数设为 $-\infty$，用 softmax 把分数变成权重，再对各个值加权求和。第四个矩阵把结果映射回来，加到残差流上。
2. **MLP**。一个对每个位置单独作用的两层网络，内部宽度通常是残差流的四倍，它的输出同样加到残差流上。

实际模型中的块会在每一步之前先对残差流做归一化，并把注意力拆成多个头（head）；AI 系列模块 6 逐个部件地搭建了现代的块。最后一个块之后，一次最终的归一化和一个由 $V\times d$ 个数组成的**输出层**（output layer）把每个位置的向量变成词表上的 logits。输出矩阵常与嵌入绑定（模块 3）。位置 $t$ 上 logits 的 softmax 就是模型对第 $t+1$ 个词元的分布。

这些 $-\infty$ 分数就是**因果掩码**（causal mask）。由于 $e^{-\infty}=0$，后面的位置得到的权重为零，位置 $t$ 的预测只用到前 $t$ 个词元。正因如此，一次在整个序列上训练才不算作弊：每个位置预测的都是一个它没有见过的词元。

::: example 三个词元上的因果注意力
三个词元的向量分别为 $x_1=(1,0)$、$x_2=(0,1)$ 和 $x_3=(1,1)$；为了让算术简短，查询、键和值矩阵都取单位矩阵。位置 1 只能看到自己，所以输出就是 $x_1$。位置 2 的分数为 $x_2\cdot x_1/\sqrt2=0$ 和 $x_2\cdot x_2/\sqrt2\approx0.707$，对应的权重为 0.330 和 0.670，输出为 $(0.330,0.670)$。位置 3 的分数为 0.707、0.707 和 1.414，权重为 0.248、0.248 和 0.503，输出为 $(0.752,0.752)$。改变 $x_3$ 只会改变最后一个输出。
```check
X_ = [Matrix([1, 0]), Matrix([0, 1]), Matrix([1, 1])]
def attend(t_):
    sc = [X_[t_].dot(X_[j])/sqrt(2) for j in range(t_ + 1)]
    ws = [exp(c_)/sum(exp(c2) for c2 in sc) for c_ in sc]
    return ws, sum((ws[j]*X_[j] for j in range(t_ + 1)), zeros(2, 1))
ws, out = attend(1)
rounds(1/sqrt(2), "0.707")
rounds(ws[0], "0.330")
rounds(ws[1], "0.670")
rounds(out[1], "0.670")
ws, out = attend(2)
rounds(sqrt(2), "1.414")
rounds(ws[0], "0.248")
rounds(ws[1], "0.248")
rounds(ws[2], "0.503")
rounds(out[0], "0.752")
same(out[0], out[1])
```
:::

## 统计参数量 {#params}

偏置和归一化的增益（gain）数量很少，这里不计。注意力有四个 $d\times d$ 矩阵，共 $4d^2$ 个参数；MLP 有一个 $d\times4d$ 矩阵和一个 $4d\times d$ 矩阵，共 $8d^2$ 个。因此一个块大约有 $12d^2$ 个参数，$L$ 个块堆叠起来大约有 $12Ld^2$ 个。此外还要加上嵌入的 $Vd$ 个；如果输出层不与嵌入绑定，再加 $Vd$ 个；如果位置向量是学习得到的，每个位置还要再加一个向量。现代的块改变更多的是参数的分配，而不是总数：它的门控 MLP 有三个宽约 $\tfrac83d$ 的矩阵，同样是 $8d^2$；分组查询注意力（grouped-query attention）让多个查询头共用一个键头和值头，从而缩小了键矩阵和值矩阵（[AI 系列模块 6](../ai/module_06_ZH.html#s9)）。

::: example GPT-2 small
GPT-2 small 有 $L=12$ 个宽度为 $d=768$ 的块，词表含 50,257 个词元，输出层与嵌入绑定。它的块大约有 $12\times12\times768^2=84{,}934{,}656$ 个参数，即 8,490 万；嵌入有 $50{,}257\times768=38{,}597{,}376$ 个，即 3,860 万：合计 1.235 亿。模型的实际参数量为 124,439,808，多出的部分是 1,024 个学习得到的位置向量的 786,432 个参数，以及偏置和增益的 121,344 个参数。
```check
same(12*12*768**2, 84934656)
same(50257*768, 38597376)
same(12*12*768**2 + 50257*768, 123532032)
same(1024*768, 786432)
same(124439808 - 123532032 - 786432, 121344)
same(12*(3*768 + 768 + 4*768 + 768 + 4*768) + 2*768, 121344)
```
:::

## 统计计算量 {#compute}

在前向传播中，每个参数对每个词元参与一次乘加，即 2 次浮点运算（FLOPs），所以对一个有 $N$ 个参数的模型，每个词元大约要花 $2N$ 次浮点运算。反向传播中每个权重需要两次乘积，一次用于求其输入的梯度，一次用于求它自身的梯度，约为 $4N$。因此，训练时每个词元大约花费 $6N$ 次浮点运算，在 $D$ 个训练词元上则有
$$
C\approx6ND
$$
这就是本系列通篇使用的规则。它没有计入注意力自身的打分和加权求和。若某个位置回看 $t$ 个位置，它在前向传播中要为此花费约 $4Ldt$ 次浮点运算：每个块打分用 $2td$ 次，加权求和也用这么多；在长度为 $T$ 的因果序列上平均，约为每个词元 $2LTd$ 次，这正是 Kaplan 等（2020）采用的数字。对 $T=1{,}024$ 的 GPT-2 small，以百万次计，这一平均值为 18.9，而 $2N\approx248$，即计算量多出约 8%；最后一个位置的这部分开销是平均值的两倍，约多出 15%。

::: example 训练 GPT-2 small
一个 1.24 亿参数的模型在 100 亿个词元上训练，大约需要 $6\times124\times10^6\times10^{10}=7.44\times10^{18}$ 次浮点运算。A100 GPU 在 bf16 下的峰值为 312 TFLOP/s，bf16 是一种 16 位数值格式（[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats)）；一次训练也许能持续达到峰值的 40%，即 $1.248\times10^{14}$ FLOP/s。在一块 GPU 上，这次训练大约需要 59,600 秒，即 16.6 小时。
```check
C = 6*124*10**6*10**10
same(C, Rational(744, 100)*10**18)
rate = Rational(4, 10)*312*10**12
same(rate, Rational(1248, 10)*10**12)
rounds(C/rate/100, "596")
rounds(C/rate/3600, "16.6")
rounds(Rational(2*12*1024*768, 10**6), "18.9")
rounds(Rational(2*12*1024*768, 2*124*10**6), "0.076")
rounds(Rational(4*12*1024*768, 2*124*10**6), "0.152")
```
:::

::: compute 手写一个解码器
用 NumPy 搭一个两块的解码器，权重随机。用两种方法计算它对一个六词元序列的 logits：一种借助因果掩码一次算出所有位置，另一种一次只算一个位置，用显式循环遍历之前的位置。然后改变最后一个词元，看看哪些位置会察觉到。
```python
import math

import numpy as np

rng = np.random.default_rng(0)
V, d, T, L = 12, 8, 6, 2                              # vocabulary, width, sequence length, blocks


def matrix(rows, cols):
    return rng.normal(0, 1 / math.sqrt(rows), (rows, cols))


embed, pos = rng.normal(0, 1, (V, d)), rng.normal(0, 1, (T, d))
blocks = [dict(Wq=matrix(d, d), Wk=matrix(d, d), Wv=matrix(d, d), Wo=matrix(d, d),
               W1=matrix(d, 4 * d), W2=matrix(4 * d, d)) for _ in range(L)]


def norm(x):                                          # layer normalisation, without learned gains
    return (x - x.mean(-1, keepdims=True)) / np.sqrt(x.var(-1, keepdims=True) + 1e-5)


def forward(tokens):
    """Every position at once, with a causal mask."""
    n = len(tokens)
    x = embed[tokens] + pos[:n]
    future = np.triu(np.ones((n, n), dtype=bool), 1)  # True where the key comes after the query
    for b in blocks:
        h = norm(x)
        q, k, v = h @ b["Wq"], h @ b["Wk"], h @ b["Wv"]
        scores = np.where(future, -np.inf, q @ k.T / math.sqrt(d))
        weights = np.exp(scores - scores.max(1, keepdims=True))
        weights /= weights.sum(1, keepdims=True)
        x = x + weights @ v @ b["Wo"]                 # attention, added to the residual stream
        x = x + np.maximum(norm(x) @ b["W1"], 0) @ b["W2"]   # the MLP, added too
    return norm(x) @ embed.T                          # logits, with the output layer tied to the embedding


def forward_slow(tokens):
    """The same model, one position at a time, looking only at earlier positions."""
    n = len(tokens)
    x = [embed[tokens[t]] + pos[t] for t in range(n)]
    for b in blocks:
        h = [norm(xt) for xt in x]
        new = []
        for t in range(n):
            q = h[t] @ b["Wq"]
            scores = [q @ (h[j] @ b["Wk"]) / math.sqrt(d) for j in range(t + 1)]
            e = [math.exp(sc - max(scores)) for sc in scores]
            mixed = sum(e[j] / sum(e) * (h[j] @ b["Wv"]) for j in range(t + 1))
            xt = x[t] + mixed @ b["Wo"]
            new.append(xt + np.maximum(norm(xt) @ b["W1"], 0) @ b["W2"])
        x = new
    return np.array([norm(xt) @ embed.T for xt in x])


tokens = rng.integers(0, V, T)
fast, slow = forward(tokens), forward_slow(tokens)
print(f"masked and looped computations agree to 12 decimal places: {np.allclose(fast, slow, rtol=0, atol=1e-12)}")
changed = tokens.copy()
changed[-1] = (changed[-1] + 1) % V
moved = np.abs(forward(changed) - fast).max(1) > 0
print("positions whose logits change when the last token changes:", (np.flatnonzero(moved) + 1).tolist())
probs = np.exp(fast[-1] - fast[-1].max())
probs /= probs.sum()
print("untrained next-token probabilities at the last position:", " ".join(f"{q:.2f}" for q in probs))
params = sum(w.size for b in blocks for w in b.values())
print(f"parameters: blocks {params:,} = {L} x 12 x {d}^2; embedding {embed.size}; positions {pos.size}")
```
```output
masked and looped computations agree to 12 decimal places: True
positions whose logits change when the last token changes: [6]
untrained next-token probabilities at the last position: 0.03 0.01 0.00 0.03 0.03 0.00 0.01 0.18 0.00 0.02 0.69 0.00
parameters: blocks 1,536 = 2 x 12 x 8^2; embedding 96; positions 48
```
:::

两种计算的结果一致，所以掩码做的正是循环所做的事：位置 $t$ 组合位置 1 到 $t$ 的值，别的一概不用。改变最后一个词元只会改变最后一个位置的 logits，正是这一性质让整个序列能在一遍计算中完成训练。未训练的模型给出的概率是任意的；模块 5 会训练一个这样的模型。参数量与 $12Ld^2$ 吻合，因为这个玩具模型没有偏置和增益。

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s2) 推导了缩放点积注意力，[其中讲注意力头和残差流的一节](../ai/module_06_ZH.html#s4)解释了多头注意力，[另一节](../ai/module_06_ZH.html#s9)搭建了现代的解码器块。[其中讲计数的一节](../ai/module_06_ZH.html#s11)在真实规模下统计参数量和浮点运算次数。[AI 与大语言模型的数学基础，模块 15](../ai-maths/module_15_ZH.html#scale) 解释了分数中的 $\sqrt d$，[模块 20](../ai-maths/module_20_ZH.html#flops) 则解释了浮点运算次数的计算。

## 练习 {#exercises}

:::: exercise 一个块 {#ex-4-1} ★
宽度为 4,096 的一个块中，注意力矩阵有多少个参数？按 $12d^2$ 规则，整个块有多少个参数？
::: solution
$4\times4{,}096^2=67{,}108{,}864$，约 6,710 万；整个块为 $12\times4{,}096^2=201{,}326{,}592$，约 2.01 亿。
```check
same(4*4096**2, 67108864)
same(12*4096**2, 201326592)
```
:::
::::

:::: exercise 一次真实的训练 {#ex-4-2} ★★
Llama 2 7B 约有 70 亿个参数，在 2 万亿个词元上训练。估算它的训练浮点运算次数，以及按 312 TFLOP/s 的 40% 计算所需的 A100 GPU 小时数。Meta 报告的数字是 184,320 GPU 小时。估算有多接近？
::: solution
$6\times7\times10^9\times2\times10^{12}=8.4\times10^{22}$ 次浮点运算。按 $1.248\times10^{14}$ FLOP/s 计算，这相当于 $6.73\times10^8$ GPU 秒，约 187,000 GPU 小时，与报告值相差不到 1.5%。若用精确的参数量 67.4 亿（AI 系列模块 6），估计约为 180,000 GPU 小时，比报告值低 2.4%。按 40% 的利用率套用 $6ND$ 规则，是对真实训练的一个不错的初步估计。
```check
C = 6*7*10**9*2*10**12
same(C, Rational(84, 10)*10**22)
hours = C/(Rational(4, 10)*312*10**12)/3600
rounds(hours/1000, "187")
rounds(hours/184320 - 1, "0.014")
hours_exact = 6*6738415616*2*10**12/(Rational(4, 10)*312*10**12)/3600
rounds(hours_exact/1000, "180")
rounds(1 - hours_exact/184320, "0.024")
```
:::
::::

:::: exercise 为什么掩码就够了 {#ex-4-3} ★★★
证明：在使用因果注意力的解码器中，无论经过多少个块，位置 $t$ 的输出都只依赖位置 1 到 $t$ 上的词元。
::: solution
对块数用归纳法。在第一个块之前，位置 $t$ 的向量只依赖词元 $t$ 及其位置。假设在块 $\ell$ 之后，每个位置 $j$ 的向量都只依赖词元 1 到 $j$。在块 $\ell+1$ 中，归一化和 MLP 分别作用于每个位置，因此保持这一性质。位置 $t$ 上的注意力给后面每个位置的权重都是 $e^{-\infty}=0$，所以它只混合位置 $j\le t$ 上的向量，而这些向量各自只依赖词元 1 到 $j$，因此混合结果只依赖词元 1 到 $t$。残差相加同样保持这一性质。所以在每个块之后，以及在输出层，位置 $t$ 都只依赖词元 1 到 $t$。
```check
same(exp(-oo), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 在解码器中，位置 $t$ 能关注哪些位置？
- [ ] 序列中的所有位置
- [x] 位置 1 到 $t$，包括它自己
- [ ] 只有位置 $t-1$
> 因果掩码把后面位置的分数设为 $-\infty$，所以它们的权重为零。

? 不计偏置和增益，一个宽度为 $d$ 的块大约有多少个参数？
- [ ] $4d^2$
- [x] $12d^2$
- [ ] $d^2$
> 注意力中有 $4d^2$ 个，宽度为残差流四倍的 MLP 中有 $8d^2$ 个。

? 为什么训练时每个参数、每个词元大约要花 6 次浮点运算？
- [x] 前向传播约 2 次，反向传播约 4 次
- [ ] 每个参数用六个字节存储
- [ ] 注意力把每对词元比较六次
> 前向时每个参数做一次乘加，反向时每个权重做两次乘积。
```
