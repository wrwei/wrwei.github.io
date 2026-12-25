---
title: 基础模型的内部与发布
part: 5
minutes: 90
needs: 模块 5、9 和 13
lead: 观察训练好的模型内部，再决定发布之前要测量和公开什么。
goals:
  - 对模块 5 的模型使用 logit lens 和线性探针
  - 解释叠加（Elhage 等，2022），以及稀疏自编码器为什么能找到比维数更多的特征（Cunningham 等，2023）
  - 列出模型卡记录的内容：数据、评估、局限、记忆和能耗
---

## 读取残差流 {#lens}

解码器的每个块都把自己的输出加到残差流（residual stream）上，而输出层只读取残差流的最后一个版本（模块 4）。**logit lens**（nostalgebraist，2020）把最终的归一化和输出层用在每个块之后的残差流上，看看模型如果在那里停下会预测什么。模型中间的残差流并不是为输出层写的，所以 logit lens 可能误导人；tuned lens（Belrose 等，2023）则改为给每个块学习一个仿射映射，在输出层之前施加。

**探针**（probe）问的是：能否从残差流中读出某种属性。在许多位置上收集残差流，给每个位置标上这个属性，再在其中一部分上训练一个线性分类器（Alain 和 Bengio，2016）。如果在其余部分上准确率高，就说明这个属性存在，而且可以线性地读出，但并不说明模型用到了它。而且，足够强大的探针可以自己学会这个任务，Hewitt 和 Liang（2019）用只有探针才能学会的控制任务（control task）来检验这一点。要表明模型用到了某样东西，就改变它，观察输出。**激活修补**（activation patching）在只有一处细节不同的两个输入上运行模型，把一次运行中的某个激活复制到另一次运行中：如果输出随之切换，这个激活就携带了那处细节。Meng 等（2022）用它的一个变体，把事实回忆定位到中间层的 MLP 上，这个变体不用第二个输入，而是用噪声破坏主语；他们随后通过改变这些权重来编辑单条事实。

::: example 读取中间的残差流
一个宽度为 2 的模型，在第一个块之后，某个位置上的残差流为 $(2,1)$。它的输出层给“cat”“cats”和“sees”的列分别为 $(1,0)$、$(0,1)$ 和 $(-1,1)$。logit lens 算出 logits $(2,1,-1)$ 和分布 $(0.705,0.259,0.035)$：才到一半，模型就已经倾向于“cat”了。
```check
r_ = Matrix([2, 1])
U_ = Matrix([[1, 0, -1], [0, 1, 1]])
lg = (r_.T*U_).T
same(lg, Matrix([2, 1, -1]))
pr = [exp(lg[i])/sum(exp(lg[j]) for j in range(3)) for i in range(3)]
rounds(pr[0], "0.705")
rounds(pr[1], "0.259")
rounds(pr[2], "0.035")
```
:::

## 叠加 {#superposition}

人们也许希望每个神经元代表输入的一个特征（feature）。往往并非如此：一个神经元会对几种互不相关的东西作出反应。Elhage 等（2022）用**叠加**（superposition）来解释这一现象：如果特征是稀疏的，即很少同时出现，模型就能以彼此不正交的方向，存储比它的维数更多的特征。两个成一定角度的特征会相互干扰：读取其中一个时，会捎带上另一个的一部分。但如果通常至多只有一个出现，就没有什么可以干扰，一个偏置加一个 ReLU 就能截掉漏过来的小读数。他们的玩具模型把特征压过少数几个维度再重建出来；随着特征变得更稀疏，它存储的特征更多，并排成规则的形状：两个正交方向、方向相反的向量对、五边形。

如果模型的特征是一些方向，而且数量可能比维数还多，那么逐个读取神经元是找不到它们的。**稀疏自编码器**（sparse autoencoder）则把它们学出来：它把一个激活映射成远多于其维数的一组数，其中大部分为零，再映射回去，而这些数中的每一个都是一个候选特征。Cunningham 等（2023）发现，用这种方法从语言模型的激活中学到的特征，比模型的神经元更容易解释。

::: example 两个维度中的五个特征
把五个特征存为彼此相隔 72° 的单位向量，每个特征都按 $\max(0,\,w_j\cdot h+b)$ 读回，其中 $b=-\cos72°\approx-0.309$。只有特征 1 出现且取值为 1 时，它读出 $1-0.309=0.691$，它的两个相邻特征读出 $\cos72°-0.309=0$，另外两个读出 $\cos144°-0.309<0$，被截为 0。特征 1 和 3 同时出现时，位于两者之间的特征 2 读出 $2\cos72°-0.309\approx0.309$，而特征 1 和 3 自己读出 $1+\cos144°-0.309<0$，被截为 0：这些错误只在两个特征同时出现时才会发生。
```check
c72, c144 = cos(2*pi/5), cos(4*pi/5)
rounds(c72, "0.309")
rounds(1 - c72, "0.691")
same(simplify(c72 - (sqrt(5) - 1)/4), 0)
same(simplify(c144 + (sqrt(5) + 1)/4), 0)
holds(c144 - c72 < 0)
rounds(2*c72 - c72, "0.309")
holds(1 + c144 - c72 < 0)
```
:::

::: compute 观察内部，以及叠加的玩具模型
训练模块 5 的双块模型。用输出层解码嵌入之后以及每个块之后的残差流，并给留出文本打分。然后取 3,000 个 near 短语最后一个词处的残差流，用探针读取句子主语的单复数，在 2,000 个短语上训练，在 1,000 个短语上测试。最后训练叠加的玩具模型：五个重要性依次递减的特征经过两个维度，特征分别一直出现、在 10% 的时间出现和在 5% 的时间出现。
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
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


def train_model(layers, steps=1000, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    """Module 5's training run: AdamW, decay on the matrices only."""
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        for name in p:
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
    return p


model = train_model(2)
STAGES = ["the embedding", "block 1", "block 2"]


def streams(p, X):
    """The residual stream after the embedding and after each block."""
    x = p["E"][X] + p["P"][:X.shape[1]]
    out = [x]
    for l in range(2):
        x, _ = block(p, l, x)
        out.append(x)
    return out


# The logit lens: decode each stage of the stream with the output layer, and score the held-out text
n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
for stage, x in zip(STAGES, streams(model, HX)):
    logits = x @ model["U"] + model["c"]
    logp = logits - logits.max(-1, keepdims=True)
    logp -= np.log(np.exp(logp).sum(-1, keepdims=True))
    print(f"logit lens after {stage:13s}: {-np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2):.3f} bits per token")

# A linear probe: at the last word of a near phrase, is the subject's number readable from the stream?
prng = random.Random(11)
features, labels = [[], [], []], []
while len(labels) < 3000:
    s = sentence(prng)
    at = next(i for i, w in enumerate(s) if any(w in pair for pair in VERBS))
    ids = [index[w] for w in ["."] + s[:at]]
    if "near" in s and len(ids) <= T:
        for stage, x in enumerate(streams(model, np.array([ids]))):
            features[stage].append(x[0, -1])
        labels.append(int(s[at] in [plural for _, plural in VERBS]))
labels = np.array(labels)


def probe_accuracy(F, y, n_train=2000, steps=2000, lr=0.1, l2=1e-3):
    """Logistic regression on the first n_train examples; accuracy on the rest."""
    F = (F - F[:n_train].mean(0)) / (F[:n_train].std(0) + 1e-8)
    w, b0 = np.zeros(F.shape[1]), 0.0
    for _ in range(steps):
        q = 1 / (1 + np.exp(-(F[:n_train] @ w + b0)))
        w -= lr * (F[:n_train].T @ (q - y[:n_train]) / n_train + l2 * w)
        b0 -= lr * (q - y[:n_train]).mean()
    return ((F[n_train:] @ w + b0 > 0) == y[n_train:]).mean()


for stage, F in zip(STAGES, features):
    print(f"probe for the subject's number after {stage:13s}: {probe_accuracy(np.array(F), labels):.3f} on 1,000 held-out phrases")

# The toy model of superposition (Elhage and others, 2022): five features through two dimensions
importance = 0.8 ** np.arange(5)


def superposition(p_active, steps=10000, batch_size=1024, lr=0.01, seed=0):
    """Train x' = ReLU(W^T W x + b), W of shape 2 x 5, on features active with probability p_active."""
    rs = np.random.default_rng(seed)
    params = [rs.normal(0, 0.1, (2, 5)), np.zeros(5)]
    m, v = [np.zeros_like(q) for q in params], [np.zeros_like(q) for q in params]
    for step in range(1, steps + 1):
        W, b = params
        x = rs.uniform(0, 1, (batch_size, 5)) * (rs.uniform(size=(batch_size, 5)) < p_active)
        h = x @ W.T                                   # two hidden numbers per example
        pre = h @ W + b
        d_pre = 2 * importance * (np.maximum(pre, 0) - x) * (pre > 0) / batch_size
        grads = [h.T @ d_pre + W @ d_pre.T @ x, d_pre.sum(0)]   # W appears twice: in h and in the readout
        for i, g in enumerate(grads):
            m[i] = 0.9 * m[i] + 0.1 * g
            v[i] = 0.999 * v[i] + 0.001 * g ** 2
            params[i] -= lr * (m[i] / (1 - 0.9 ** step)) / (np.sqrt(v[i] / (1 - 0.999 ** step)) + 1e-8)
    return params


print("features active    lengths of the five columns of W   stored   angles between stored directions")
for p_active in (1.0, 0.1, 0.05):
    W, b = superposition(p_active)
    lengths = np.linalg.norm(W, axis=0)
    angles = np.sort(np.degrees(np.arctan2(W[1], W[0]))[lengths > 0.5] % 360)
    gaps = np.diff(np.append(angles, angles[0] + 360))
    print(f"{p_active:9.0%} of the time   " + " ".join(f"{n:.2f}" for n in lengths)
          + f"   {(lengths > 0.5).sum():6d}   " + " ".join(f"{g:.0f}" for g in gaps))
```
```output
logit lens after the embedding: 4.718 bits per token
logit lens after block 1      : 3.712 bits per token
logit lens after block 2      : 2.479 bits per token
probe for the subject's number after the embedding: 0.508 on 1,000 held-out phrases
probe for the subject's number after block 1      : 0.524 on 1,000 held-out phrases
probe for the subject's number after block 2      : 1.000 on 1,000 held-out phrases
features active    lengths of the five columns of W   stored   angles between stored directions
     100% of the time   1.00 1.00 0.00 0.01 0.02        2   90 270
      10% of the time   1.02 1.00 0.04 1.01 1.01        4   90 90 90 90
       5% of the time   1.14 1.13 1.13 1.13 1.10        5   75 72 67 72 73
```
:::

logit lens 展示了预测的形成过程。在嵌入之后直接解码，残差流的得分是每个词元（token）4.72 比特，比模块 1 的一元模型还差，因为输出层从未被训练过在那里读取它。第一个块之后得分为 3.71，第二个块之后为 2.479，也就是模型自己的输出。探针展示了主语的单复数传到了哪里。在 near 短语的最后一个词处，也就是预测动词的位置，嵌入之后读不出单复数（0.508），第一个块之后也读不出（0.524），但第二个块之后可以，而且完全准确。只有注意力能在位置之间搬运信息，所以一定是第二个块的注意力把它带到了那里，至少是以线性探针能读出的形式；这与模块 5 的解释一致：第一个块标出主语，第二个块把它取过来。0.508 还可以充当基线，因为那个词自己的嵌入说明不了主语的任何情况。

玩具模型的形状随稀疏程度而变。每个特征都一直出现时，它把最重要的两个特征存成直角，丢掉另外三个，改为输出它们的平均值。特征在 10% 的时间出现时，能容纳四个特征，排成两对方向相反的向量，但不是最重要的四个：这次运行漏掉的是第三个，这种排列的损失比漏掉第五个更高，而训练并不总能跳出这种排列。特征在 5% 的时间出现时，五个全部容纳得下，排成一个相隔约 72° 的五边形。换用其他随机种子，10% 的设置会存储三个、四个或五个特征，而最稀疏的设置有时停在四个。

## 发布 {#release}

在模型发布之前，开发者会测量它可能在哪些方面出错，并公开他们的发现。有三件事尤其值得注意。

**记忆**（memorisation）。语言模型能逐字复现训练数据的某些部分。Carlini 等（2021）从 GPT-2 中提取出数百条逐字照搬的序列，其中包括姓名、电话号码和电子邮件地址。Carlini 等（2023）发现，记忆随模型规模、一段文本被重复的次数以及提示词的长度呈对数线性增长。去重（模块 8）能减少记忆；测试时，用已知训练文本的开头去提示模型，统计逐字照搬的续写有多少。

**偏见**（bias）。在网络上训练的模型会继承网络中的种种关联。BBQ（Parrish 等，2022）这样的基准衡量模型的回答有多常依赖社会刻板印象。

**文档记录**。一份**模型卡**（model card；Mitchell 等，2019）是随模型一起发布的简短文档。它说明模型适用于什么、不适用于什么，如何训练、用什么数据训练，如何评估、在哪些群体上评估，已知的局限，以及其他伦理方面的考虑。对基础模型来说，模型卡汇集了本系列其余各课的内容：数据的数据表和许可（模块 9），连同设置和区间一起报告的评估（模块 13），记忆和安全测试，以及训练的计算量、能耗和排放（模块 12），Meta 的模型卡就报告了这些。欧盟的《人工智能法案》为通用模型的提供者增加了法律义务（模块 9）。

## 本站相关内容 {#elsewhere}

[AI 系列模块 7](../ai/module_07_ZH.html#s10) 讲解幻觉和校准，[其第 11 节](../ai/module_07_ZH.html#s11)讲解谄媚和提示词注入。[AI 系列模块 9](../ai/module_09_ZH.html#s10) 讲解发布之前的安全训练。

## 练习 {#exercises}

:::: exercise 探针的准确率 {#ex-16-1} ★
一个探针把 200 个留出短语标为单数或复数。在 100 个真正的复数短语中，它把 88 个标为复数；在 100 个真正的单数短语中，它把 92 个标为单数。它的准确率是多少？它对“复数”的精确率和召回率各是多少？给出准确率的 95% 区间。
::: solution
它在 200 个短语中标对了 $88+92=180$ 个，即 90%。它把 $88+8=96$ 个短语标为复数，其中 88 个确实是复数，精确率为 0.917；它找出了 100 个复数短语中的 88 个，召回率为 0.88。标准误为 $\sqrt{0.9\times0.1/200}\approx0.0212$，所以区间约为 $\pm4.2$ 个百分点，即 85.8% 到 94.2%（模块 13）。
```check
same(Rational(88 + 92, 200), Rational(9, 10))
rounds(Rational(88, 88 + 8), "0.917")
rounds(Rational(88, 100), "0.88")
rounds(Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "4.2")
rounds(90 - Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "85.8")
rounds(90 + Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "94.2")
```
:::
::::

:::: exercise 成角度时的干扰 {#ex-16-2} ★★
两个特征存为夹角为 $\theta$ 的单位向量 $w_1$ 和 $w_2$，每个都按 $\max(0,\,w_j\cdot h+b)$ 读回。只有特征 1 出现，取值为 1，所以 $h=w_1$。加偏置之前，特征 2 读出多少？什么样的偏置能让它归零？这时特征 1 读出多少？分别就 $\theta=60°$ 和 $\theta=90°$ 作答。
::: solution
特征 2 读出 $w_2\cdot w_1=\cos\theta$：60° 时为 0.5，90° 时为 0。偏置 $-\cos\theta$ 能让它归零，特征 1 则剩下 $1-\cos\theta$：60° 时为 0.5，只有其值的一半；90° 时为 1，此时根本不需要偏置。方向越接近，干扰越大，消除干扰所损失的信号也越多。
```check
same(cos(pi/3), Rational(1, 2))
same(cos(pi/2), 0)
same(1 - cos(pi/3), Rational(1, 2))
same(1 - cos(pi/2), 1)
```
:::
::::

:::: exercise 稀疏为何能腾出空间 {#ex-16-3} ★★★
五个特征各自以概率 $p$ 独立出现，存储在两个维度中。只有两个或更多特征同时出现时才会产生干扰。分别求 $p=1$、0.1 和 0.05 时发生这种情况的概率。然后，已知 $d$ 维空间中两个随机单位向量的余弦均值为 0、标准差为 $1/\sqrt d$，解释为什么远多于 $d$ 个的特征可以共享 $d$ 个维度而几乎不相互干扰。
::: solution
至多一个特征出现的概率为 $(1-p)^5+5p(1-p)^4$，所以两个或更多特征同时出现的概率在 $p=1$ 时为 1，在 $p=0.1$ 时为 $1-(0.9^5+5\times0.1\times0.9^4)\approx0.081$，在 $p=0.05$ 时约为 0.023。特征越稀疏，干扰真正造成损失的时刻就越少，模型也就负担得起存储更多的特征。在高维空间中还有余地：随机方向近乎正交，余弦约为 $1/\sqrt d$，$d=4{,}096$ 时为 0.016，而两两余弦都低于某个小界限的方向，其数目随 $d$ 指数增长。宽度为 4,096 的模型可以容纳远多于 4,096 个这样的特征，每个特征只向其他特征泄漏一点点。
```check
two_plus = lambda q: 1 - ((1 - q)**5 + 5*q*(1 - q)**4)
same(two_plus(1), 1)
rounds(two_plus(Rational(1, 10)), "0.081")
rounds(two_plus(Rational(5, 100)), "0.023")
rounds(1/sqrt(4096), "0.016")
```
:::
::::

## 自测 {#quiz}

```quiz
? logit lens 做什么？
- [x] 把输出层用在某个中间块之后的残差流上
- [ ] 在每一层的激活上训练一个新模型
- [ ] 去掉一个块，测量损失的变化
> 它展示模型如果在那个块停下会预测什么，是一种粗略但廉价的观察方式。

? 探针从某一层以 100% 的准确率读出某个属性。这说明了什么？
- [ ] 模型在那一层用到了这个属性
- [x] 这个属性在那里可以线性地读出，但不能说明模型用到了它
- [ ] 那一层不计算任何别的东西
> “用到了它”是一个因果论断，要通过改变激活来检验，激活修补就是这样做的。

? 为什么模型能存储比它的维数更多的特征？
- [ ] 因为 ReLU 使维数翻倍
- [x] 因为稀疏的特征很少同时出现，所以它们之间的干扰很少造成影响
- [ ] 因为每个特征都存储在一个神经元中
> 在玩具模型中，一旦每个特征只在 5% 的时间出现，五个特征就都能放进两个维度。
```
