---
title: 训练一个微型语言模型
part: 2
minutes: 90
needs: 模块 4；softmax 交叉熵的梯度（[AI 系列模块 2](../ai/module_02_ZH.html)）；梯度与 Adam（[AI 与大语言模型的数学基础，模块 5](../ai-maths/module_05_ZH.html) 和 [6](../ai-maths/module_06_ZH.html)）
lead: 在合成语言上训练一个小模型，看着它的损失逼近熵下限。
goals:
  - 写出训练循环，包括由序列组成的 batch、错开一位的目标和 AdamW
  - 对照熵下限解读损失曲线
  - 用温度从训练好的模型中采样
---

## 以下一个词元为目标 {#targets}

用纯文本做下一词元预训练时，从词元（token）流中抽取连续 $T+1$ 个词元作为一个窗口。其中的**上下文**（context）长度是 $T$。输入是第 1 到第 $T$ 个词元，**目标**（targets）是第 2 到第 $T+1$ 个词元：同一段文本错开一位。一次前向传播就给出全部 $T$ 个位置上的 logits（模块 4），损失则是在所有位置以及一个 batch 的 $B$ 个序列上取平均的交叉熵（cross-entropy）。每个位置都是一个训练样本，所以一个 batch 给出 $B\times T$ 个预测。

使用自然对数时，损失对某个位置的 logits 的梯度等于该位置的预测概率向量在目标词元处减去 1，再整体除以批次中的预测总数（推导见 [AI 系列模块 2](../ai/module_02_ZH.html#s3)）。若损失以比特计，梯度还需乘以 $1/\ln 2$。这里用奈特训练，报告结果时再换算成比特。反向传播把梯度依次传回输出层、MLP、注意力和嵌入。下面的代码用有限差分（finite differences）抽查部分梯度分量。

::: example 五个目标
取 $T=5$，文本“the cat sees a dog .”给出的输入是“the cat sees a dog”，目标是“cat sees a dog .”。如果模型给这五个目标的概率分别是 0.1、0.3、0.5、0.5 和 0.9，它们的损失就是 3.32、1.74、1、1 和 0.15 比特，序列的损失是它们的平均值，即每词元 1.44 比特。
```check
probs_ = [Rational(1, 10), Rational(3, 10), Rational(1, 2), Rational(1, 2), Rational(9, 10)]
losses_ = [-log(pk, 2) for pk in probs_]
rounds(losses_[0], "3.32")
rounds(losses_[1], "1.74")
rounds(losses_[4], "0.15")
rounds(sum(losses_)/5, "1.44")
```
:::

## AdamW {#adamw}

[**AdamW**](https://arxiv.org/abs/1711.05101) 把权重衰减（weight decay）与 [Adam](https://arxiv.org/abs/1412.6980) 的自适应梯度更新分开处理。对梯度为 $g$ 的参数 $\theta$，它维护梯度及其平方的移动平均，并修正初值为零带来的偏差（AI 与大语言模型的数学基础，模块 6）：
$$
\begin{aligned}
m&\leftarrow\beta_1m+(1-\beta_1)g,\\
v&\leftarrow\beta_2v+(1-\beta_2)g^2,\\
\hat m&=\frac{m}{1-\beta_1^t},\qquad\hat v=\frac{v}{1-\beta_2^t},\\
\theta&\leftarrow\theta-\eta\Big(\frac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big),
\end{aligned}
$$
其中 $t$ 为步数，$\eta$ 为学习率（learning rate），$\lambda$ 为衰减系数。预训练通常取 $\beta_1=0.9$、$\beta_2=0.95$ 和 $\lambda=0.1$，并且只对权重矩阵施加衰减（AI 系列模块 8）。除以梯度的移动均方根可以降低更新对梯度尺度的敏感性。若梯度频繁变号，不同训练步的梯度可能在分子里相互抵消。梯度很小时，$\epsilon$ 也会限制更新幅度。

::: example AdamW 的一步
手算时忽略 $\epsilon$。权重 $\theta=1$ 在第一步的梯度为 0.5，取 $\eta=0.01$、$\beta_1=0.9$、$\beta_2=0.95$ 和 $\lambda=0.1$。于是 $m=0.05$，$v=0.0125$，所以 $\hat m=0.05/0.1=0.5$，$\hat v=0.0125/0.05=0.25$，$\hat m/\sqrt{\hat v}=1$。权重变为 $1-0.01\times(1+0.1\times1)=0.989$。在这一近似下，梯度非零时第一步的比值为 $\pm1$。本例中，梯度项使权重减小 0.01，衰减项又使它减小 0.001。
```check
eta_, b1_, b2_, lam_ = Rational(1, 100), Rational(9, 10), Rational(95, 100), Rational(1, 10)
g1 = Rational(1, 2)
m1, v1 = (1 - b1_)*g1, (1 - b2_)*g1**2
same(m1, Rational(5, 100))
same(v1, Rational(125, 10000))
mh, vh = m1/(1 - b1_), v1/(1 - b2_)
same(mh, Rational(1, 2))
same(vh, Rational(1, 4))
same(mh/sqrt(vh), 1)
same(1 - eta_*(mh/sqrt(vh) + lam_*1), Rational(989, 1000))
```
:::

## 采样 {#sampling}

要生成文本，就给模型一段上下文，取它在最后一个位置上的分布，从中抽取一个词元，接到末尾，然后重复。**温度**（temperature）$\tau$ 取正值。计算 softmax 之前，先将 logits 除以温度：$p_i\propto e^{z_i/\tau}$。温度低于 1 时，分布变得更尖锐，向最可能的词元集中；高于 1 时，分布变得更平坦，不太可能的词元有了更多机会。

::: example 两个温度
当 $\tau=1$ 时，logits $(2,1,0)$ 给出的概率为 $(0.665,0.245,0.090)$。当 $\tau=2$ 时，logits 变为 $(1,0.5,0)$，概率变为 $(0.506,0.307,0.186)$：最不可能的词元现在被选中的概率约为原来的两倍。
```check
def soft(zs):
    ex = [exp(z_) for z_ in zs]
    return [e_/sum(ex) for e_ in ex]
one, two = soft([2, 1, 0]), soft([1, Rational(1, 2), 0])
rounds(one[0], "0.665")
rounds(one[1], "0.245")
rounds(one[2], "0.090")
rounds(two[0], "0.506")
rounds(two[1], "0.307")
rounds(two[2], "0.186")
rounds(two[2]/one[2], "2.07")
```
:::

## 对照熵下限训练 {#training}

为了便于跟踪梯度计算，我们把模块 4 的解码器简化了一下。去掉归一化，把 MLP 隐藏层的宽度从残差流宽度的四倍减到两倍，并给输出层单独设置权重矩阵和偏置。

在每个位置，模型都给词表中的每个词元打分。可以先用一个小型 NumPy 示例练习[在每个位置选取目标词元的概率](../math/numpy_batches_ZH.html#targets)，再[手算核对输出矩阵梯度中的一个元素](../math/numpy_batches_ZH.html#einsum)。这里的 `loss_and_grads` 用相同的索引方法选取对数概率来计算损失，求梯度时再用 `np.exp(logp)` 还原概率。

::: compute 对照熵下限训练
在合成语言（synthetic language）上训练两个解码器，分别含一个块和两个块。模型宽度都是 32，上下文长度都是 16。每个块含一个注意力头和一个 MLP。先抽查手写梯度。在每个留出（held-out）窗口中，只评估最后 8 个预测，目标词元左边可见的上下文长度为 9 到 16。预测动词时，若能看到上一个句号，就计算所有动词的总概率中有多少分给了单复数正确的动词。比较紧跟主语名词和隔着“near”短语的两种情况。最后，用两个温度从较大的模型中采样。
```python
import math
import random

import numpy as np

NOUNS = [("cat", "cats"), ("dog", "dogs"), ("bird", "birds"), ("fox", "foxes"),
         ("hen", "hens"), ("bee", "bees"), ("frog", "frogs"), ("mouse", "mice")]
ADJECTIVES = ["small", "red", "big", "quiet"]
VERBS = [("sees", "see"), ("chases", "chase"), ("likes", "like"), ("follows", "follow")]
DETERMINERS = (("the", "a"), ("the", "some"))         # singular, plural
P_ADJ, P_NEAR = 1 / 3, 1 / 4                          # another adjective; a "near" phrase


def noun_phrase(rng, out):
    plural = rng.random() < 0.5
    out.append(rng.choice(DETERMINERS[plural]))
    while rng.random() < P_ADJ:
        out.append(rng.choice(ADJECTIVES))
    out.append(rng.choice(NOUNS)[plural])
    return plural


def sentence(rng):
    out = []
    plural = noun_phrase(rng, out)                    # the subject
    if rng.random() < P_NEAR:
        out.append("near")
        noun_phrase(rng, out)
    out.append(rng.choice(VERBS)[plural])             # agrees with the subject
    noun_phrase(rng, out)                             # the object
    return out + ["."]


rng = random.Random(0)
train = [w for _ in range(20000) for w in sentence(rng)]
test = [w for _ in range(2000) for w in sentence(rng)]
words = sorted(set(train))
index = {w: i for i, w in enumerate(words)}
train_ids, test_ids = np.array([index[w] for w in train]), np.array([index[w] for w in test])
V, T, d, f = len(words), 16, 32, 64                   # vocabulary, context, width, MLP width
ENTROPY = 2.4648                                      # bits per token, from Module 1


def init(layers, seed=0):
    gen = np.random.default_rng(seed)
    p = dict(E=gen.normal(0, 0.1, (V, d)), P=gen.normal(0, 0.1, (T, d)),
             U=gen.normal(0, 1 / math.sqrt(d), (d, V)), c=np.zeros(V))
    for l in range(layers):
        for name, (rows, cols) in dict(Wq=(d, d), Wk=(d, d), Wv=(d, d), Wo=(d, d), W1=(d, f), W2=(f, d)).items():
            p[f"{l}{name}"] = gen.normal(0, 1 / math.sqrt(rows), (rows, cols))
        p[f"{l}b1"], p[f"{l}b2"] = np.zeros(f), np.zeros(d)
    return p


def block(p, l, x):
    """One block: causal attention, then an MLP, each added to the residual stream."""
    n = x.shape[1]
    q, k, v = x @ p[f"{l}Wq"], x @ p[f"{l}Wk"], x @ p[f"{l}Wv"]
    s = np.where(np.triu(np.ones((n, n), dtype=bool), 1), -np.inf, q @ k.transpose(0, 2, 1) / math.sqrt(d))
    a = np.exp(s - s.max(-1, keepdims=True))
    a /= a.sum(-1, keepdims=True)
    o = a @ v
    x1 = x + o @ p[f"{l}Wo"]
    z = x1 @ p[f"{l}W1"] + p[f"{l}b1"]
    r = np.maximum(z, 0)
    return x1 + r @ p[f"{l}W2"] + p[f"{l}b2"], (x, q, k, v, a, o, x1, z, r)


def block_backward(p, l, cache, dout, g):
    """Gradients of one block's weights, given the gradient at its output; returns the gradient at its input."""
    x, q, k, v, a, o, x1, z, r = cache
    g[f"{l}W2"], g[f"{l}b2"] = np.einsum("btf,btd->fd", r, dout), dout.sum((0, 1))
    dz = (dout @ p[f"{l}W2"].T) * (z > 0)
    g[f"{l}W1"], g[f"{l}b1"] = np.einsum("btd,btf->df", x1, dz), dz.sum((0, 1))
    dx1 = dout + dz @ p[f"{l}W1"].T
    g[f"{l}Wo"] = np.einsum("btd,bte->de", o, dx1)
    do = dx1 @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)   # back through the softmax
    dq, dk = ds @ k, ds.transpose(0, 2, 1) @ q
    for name, grad in (("Wq", dq), ("Wk", dk), ("Wv", dv)):
        g[f"{l}{name}"] = np.einsum("btd,bte->de", x, grad)
    return dx1 + dq @ p[f"{l}Wq"].T + dk @ p[f"{l}Wk"].T + dv @ p[f"{l}Wv"].T


def forward(p, X):
    x = p["E"][X] + p["P"][:X.shape[1]]
    caches = []
    for l in range(sum(name.endswith("Wq") for name in p)):
        x, cache = block(p, l, x)
        caches.append(cache)
    logits = x @ p["U"] + p["c"]
    logp = logits - logits.max(-1, keepdims=True)
    return logp - np.log(np.exp(logp).sum(-1, keepdims=True)), (X, x, caches)


def loss_and_grads(p, X, Y):
    logp, (X, x, caches) = forward(p, X)
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    dl = np.exp(logp)                                 # softmax minus one-hot, averaged
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = np.zeros_like(p["P"]), np.zeros_like(p["E"])
    g["P"][:X.shape[1]] = dx.sum(0)
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T, size)         # last valid start is len(ids) - T - 1
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


rs = np.random.default_rng(1)
p, (X, Y) = init(2), batch(train_ids, 4, rs)          # check the gradients by finite differences
_, g = loss_and_grads(p, X, Y)
worst = 0.0
for name in p:
    for _ in range(3):
        at = (X[0, 0],) if name == "E" else ()
        at += tuple(rs.integers(0, n) for n in p[name].shape[len(at):])
        old = p[name][at]
        p[name][at] = old + 1e-4
        up = loss_and_grads(p, X, Y)[0]
        p[name][at] = old - 1e-4
        down = loss_and_grads(p, X, Y)[0]
        p[name][at] = old
        numeric = (up - down) / 2e-4
        worst = max(worst, abs(numeric - g[name][at]) / (abs(numeric) + abs(g[name][at]) + 1e-12))
print(f"gradients agree with finite differences: {worst < 1e-5}")

n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # 9 to 16 tokens before the target
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def agreement(p):
    """Correct-number shares and per-verb costs, conditioning on the next token being a verb."""
    logp, _ = forward(p, HX)
    share = {False: [], True: []}
    for b in range(n_held):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size == 0 or not any(HY[b, t] in group for group in verbs):
                continue
            probs = np.exp(logp[b, t])
            right = probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum()
            share[index["near"] in HX[b, stops[-1]:t + 1]].append(right)
    near = np.asarray(share[True])
    return np.mean(share[False]), near


def train_model(layers, steps=1000, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [held_out_bits(p)]
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve


print(f"held-out bits per token after 0, 100, 300 and 1000 steps (floor {ENTROPY}):")
for layers, label in ((1, "one block "), (2, "two blocks")):
    p, curve = train_model(layers)
    near_free, near = agreement(p)
    print(f"{label}: " + "  ".join(f"{c:.3f}" for c in curve)
          + f"; share on the right verb number {near_free:.3f} after the subject, {near.mean():.3f} after a near phrase")
    costs = -np.log2(near)
    print(f"  after near: {len(near)} verbs; correct majority {np.mean(near > 0.5):.3f}; "
          f"{costs.mean():.4f} bits per verb, {costs.sum() / HY[:, 8:].size:.5f} per scored token")

rs = np.random.default_rng(2)


def sample(p, temperature, length=24):
    out = [index["."]]
    for _ in range(length):
        logp, _ = forward(p, np.array([out[-T:]]))
        z = logp[0, -1] / temperature
        q = np.exp(z - z.max())
        out.append(rs.choice(V, p=q / q.sum()))
    return " ".join(words[i] for i in out[1:])


for temperature in (1.0, 3.0):
    print(f"two blocks, temperature {temperature}: {sample(p, temperature)}")
```
```output
gradients agree with finite differences: True
held-out bits per token after 0, 100, 300 and 1000 steps (floor 2.4648):
one block : 5.041  2.850  2.576  2.500; share on the right verb number 0.989 after the subject, 0.700 after a near phrase
  after near: 253 verbs; correct majority 0.814; 0.5804 bits per verb, 0.01871 per scored token
two blocks: 5.070  2.790  2.536  2.479; share on the right verb number 0.996 after the subject, 0.996 after a near phrase
  after near: 253 verbs; correct majority 1.000; 0.0051 bits per verb, 0.00017 per scored token
two blocks, temperature 1.0: some cat near a hen likes a bee . the frogs chase some hens . the small mice like a cat . the quiet
two blocks, temperature 3.0: dogs sees red like a big bird . some red hens fox like some red fox . some quiet foxes near dogs like bee
```
:::

两个模型的初始损失都接近从 33 个词中均匀猜测的代价（$\log_2 33\approx5.04$ 比特）。300 步后，两者的损失均低于模块 1 中的 n 元模型得分，不过两课计分的位置有所不同。1,000 步后，单块和双块模型分别为每词元 2.500 和 2.479 比特，比熵率高 0.035 和 0.014 比特。每个得分是 7,848 个留出位置上的平均值。熵率是在完整上下文下的长期参照值。有限样本、上下文截断和训练中的随机性都会影响这里的得分。

在符合条件、位于“near”短语之后的 253 个动词处，单块模型平均把动词概率的 0.700 分给单复数正确的一组。若改看这组概率占比超过一半的次数，比例是 81.4%。这两个指标衡量的内容不同。双块模型的平均占比是 0.996，而且每次都超过一半。

动词紧跟主语名词时，当前输入就包含主语的单复数信息。若中间隔着一个“near”短语，相关的名词位于“near”之前。第一层的键只取决于词元本身和位置，第二层则可以关注已经包含前文信息的表示。这可能解释两个模型的表现差异。实验测量的是行为，无法据此确定具体的计算机制，也不能证明单个块学不会主谓一致。

两次采样中都有错误。温度为 1 时，“some cat”违反了限定词的使用规则。温度为 3 时，“dogs sees”既缺少限定词，又违反主谓一致规则。两段短样本能展示可能的错误，却不足以估计错误频率。

::: example 计算主谓一致错误的代价
假设每逢“near”短语之后，模型都把动词概率平均分给单数和复数，那么每个这样的动词仅在单复数上就要多花 $\log_2(1/0.5)=1$ 比特。平均每四句有一句含这种短语，每句平均 7.875 个词元，折合每词元 $\tfrac14\times1/7.875\approx0.032$ 比特。

对实际模型，设 $s$ 是某处动词概率中单复数正确的部分所占的比例。对每个这样的动词分别算出 $-\log_2 s$，再求平均。单块模型在这一项上平均每个此类动词花费 0.5804 比特，即每个计分词元 $253\times0.5804/7848\approx0.01871$ 比特。若先取平均占比再取对数，就会低估极小占比带来的额外损失。双块模型在这一项上每个计分词元只花费 0.00017 比特。
```check
same(((15707 - 1)//16)*(16 - 8), 7848)
same(log(1/Rational(1, 2), 2), 1)
rounds(Rational(1, 4)/Rational(63, 8), "0.032")
rounds(Rational(2500, 1000) - Rational(24648, 10000), "0.035")
rounds(253 * Rational(5804, 10000) / 7848, "0.01871")
rounds(Rational(2479, 1000) - Rational(24648, 10000), "0.014")
rounds(log(33, 2), "5.04")
```
:::

## 本站相关内容 {#elsewhere}

[AI 系列模块 6](../ai/module_06_ZH.html#s12) 用 PyTorch 训练了一个微型 GPT，[AI 系列模块 8](../ai/module_08_ZH.html#s6) 为真实的预训练设定 AdamW、学习率调度和 batch。[AI 与大语言模型的数学基础，模块 6](../ai-maths/module_06_ZH.html#adam) 推导了 Adam 的矩估计与偏差修正，[模块 4](../ai-maths/module_04_ZH.html#sampling) 讲解带温度的采样。[AI 系列模块 7](../ai/module_07_ZH.html#s7) 比较了各种解码方法。[预训练实战，模块 1](../pretrain/module_01_ZH.html#tensors) 把本课的解码器移植到 PyTorch，并与 NumPy 参考实现对照检查。要精确复现结果，还需要保证采样窗口一致。这里 [`integers`](https://numpy.org/doc/stable/reference/random/generated/numpy.random.Generator.integers.html) 不包含上界，因此把上界设为 `len(ids) - T` 才能取到最后一个有效起点。预训练实战一课还介绍了[带参数组的 AdamW 和写成步数函数的学习率调度](../pretrain/module_01_ZH.html#optimiser)。

## 练习 {#exercises}

:::: exercise 输入与目标 {#ex-5-1} ★
从“some”开始，把词元流“some dogs see the cat .”切出一个 $T=4$ 个词元的序列。输入和目标分别是什么？一个由 32 个 16 词元序列组成的 batch 给出多少个预测？
::: solution
输入是“some dogs see the”，目标是“dogs see the cat”。一个由 32 个 16 词元序列组成的 batch 给出 $32\times16=512$ 个预测。
```check
stream = "some dogs see the cat .".split()
same(stream[0:4], ["some", "dogs", "see", "the"])
same(stream[1:5], ["dogs", "see", "the", "cat"])
same(32*16, 512)
```
:::
::::

:::: exercise 第二步 {#ex-5-2} ★★
接着上面 AdamW 的例子往下算。第二步的梯度为 0.3。求 $m$、$v$、$\hat m$、$\hat v$ 和新的权重。
::: solution
$m=0.9\times0.05+0.1\times0.3=0.075$，$v=0.95\times0.0125+0.05\times0.09=0.016375$。偏差修正分别除以 $1-0.9^2=0.19$ 和 $1-0.95^2=0.0975$，得到 $\hat m\approx0.3947$ 和 $\hat v\approx0.1679$，所以 $\hat m/\sqrt{\hat v}\approx0.963$。权重变为 $0.989-0.01\times(0.963+0.1\times0.989)\approx0.9784$。既然两次梯度不同，步长中来自梯度的部分（0.00963）就略小于学习率。
```check
g2 = Rational(3, 10)
m2, v2 = b1_*m1 + (1 - b1_)*g2, b2_*v1 + (1 - b2_)*g2**2
same(m2, Rational(75, 1000))
same(v2, Rational(16375, 1000000))
mh2, vh2 = m2/(1 - b1_**2), v2/(1 - b2_**2)
rounds(mh2, "0.3947")
rounds(vh2, "0.1679")
rounds(mh2/sqrt(vh2), "0.963")
rounds(Rational(989, 1000) - eta_*(mh2/sqrt(vh2) + lam_*Rational(989, 1000)), "0.9784")
rounds(eta_*mh2/sqrt(vh2), "0.00963")
```
:::
::::

:::: exercise 最低的温度 {#ex-5-3} ★★★
假设只有一个词元的 logit 最大。证明当温度 $\tau$ 趋近于 0 时，采样结果以趋近于 1 的概率与贪心解码（greedy decoding）相同，即选中这个词元。若有两个词元的 logit 并列最大，结果会怎样？
::: solution
设 $z^*$ 为最大的 logit，则 $p_i=e^{(z_i-z^*)/\tau}\big/\sum_je^{(z_j-z^*)/\tau}$。对 $z_i<z^*$ 的词元，当 $\tau\to0$ 时，分子 $e^{(z_i-z^*)/\tau}$ 趋于 0，而每个 $z_j=z^*$ 的词元都为分母贡献 1。所以全部概率都归于 logit 最大的词元：如果这样的词元只有一个，采样总是选中它，这就是贪心解码。如果有两个并列的词元，每个的概率都趋于 $\tfrac12$，所以极限是在两者之间公平地二选一。
```check
tau = symbols("tau", positive=True)
same(limit(exp(-1/tau), tau, 0, "+"), 0)
same(limit(exp(Rational(-1, 2)/tau)/(1 + exp(Rational(-1, 2)/tau)), tau, 0, "+"), 0)
same(limit(1/(2 + exp(-1/tau)), tau, 0, "+"), Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个训练序列的输入是“the cat sees”，它的目标是什么？
- [ ] “the cat sees”
- [x] “cat sees”，后面再接“sees”之后的那个词元
- [ ] 只有“sees”之后的那个词元
> 目标是把输入错开一位，所以每个位置都预测它的下一个词元。

? 忽略权重衰减时，若 $|g|\gg\epsilon$，为什么 Adam 第一次更新的幅度接近学习率？
- [ ] 训练前梯度已被归一化
- [x] 经过偏差修正，第一步时 $\hat m/\sqrt{\hat v}=g/|g|=\pm1$
- [ ] 权重衰减抵消了梯度
> 两个矩都只来自目前见过的唯一一个梯度。

? 高于 1 的温度有什么作用？
- [x] 使分布变平坦，不太可能的词元被选中得更频繁
- [ ] 使采样变成贪心的
- [ ] 去掉概率低于某个阈值的词元
> 把 logits 除以 $\tau>1$ 会缩小它们之间的差距。
```
