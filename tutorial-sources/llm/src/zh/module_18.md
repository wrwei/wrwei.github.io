---
title: 预训练学到了什么
part: 6
minutes: 90
needs: 模块 5 和 16
lead: 看看下降的损失背后有什么：测量模型从上下文中学到多少，观察一个归纳头的形成，并说清它记住了什么、能回忆起什么。
goals:
  - 把上下文学习测量为损失沿上下文的下降，并由 Kaplan 拟合的曲线算出 Olsson 的分数，最大的模型约为 −0.36 奈特
  - 解释归纳头以及它为什么需要两层，并观察它在模块 5 的模型中形成：该模型在可复制词元上的损失在 150 步内从 2.89 降到 1.24 奈特
  - 说明逐字记忆和事实回忆取决于什么，以及为什么只以一种措辞见过的事实能背出来却检索不到：只答对 9.7% 的问题，换用多种措辞后则为 96.6%
---

预训练（pretraining）的损失曲线平滑地下降，这种平滑让人觉得模型在每件事上都同时进步了一点点。平均值掩盖了三件事。损失取决于词元（token）所在的位置：越靠后的词元，前面的文档内容越多，预测得越好，而好多少，衡量的是模型从上下文（context）中学习的能力。有些能力是突然出现的：无论大小，模型都会在训练早期的一个狭窄窗口中获得一个回路（circuit），即归纳头（induction head），而这个窗口在损失中看得出来。模型记住什么，则取决于它的数据：一段文本或一条事实出现得多频繁、以多少种措辞出现，决定了模型能否背出它、能否回答关于它的问题，还是两者都不能。本课依次讨论这三点，并在模块 5 的模型中展示第二点的发生过程。

## 沿上下文的损失 {#context}

模块 5 对每个上下文最后八个位置上的损失取平均，舍去了前八个位置。把各个位置分开来看，能说明更多问题。记 $L(t)$ 为上下文中第 $t$ 个词元上的平均损失，在许多文档上取平均。靠前的词元几乎没有依据，靠后的词元则有到此为止的整篇文档，所以 $L(t)$ 随 $t$ 增大而下降；它降多少、降多久，说明了模型从上下文中汲取了多少。

Kaplan 等（2020）在上下文为 1,024 个词元的 Transformer 上测量了 $L(t)$。对固定的模型，它是位置的幂律（power law）：
$$
L(t)\approx a+b\,t^{-c},
$$
其中 $a$、$b$ 和 $c$ 针对每种模型规模分别拟合：以奈特计，从他们所画的最小模型的 $4.0+3.2\,t^{-0.47}$，到最大模型的 $2.3+5.4\,t^{-0.62}$。模型越大，下限 $a$ 越低，下降越陡。LSTM 对靠前词元的预测和 Transformer 一样好，但在前 100 个词元内就趋于平稳，而 Transformer 在整个上下文中都在进步。此外，他们的模型在训练中先学会短程结构，后来才学会更长程的相关性。

这种下降就是[模块 2](module_02_ZH.html#one-model) 中的上下文学习（in-context learning）在损失上的体现：模型读过的文档内容越多，对这篇文档的预测就越好，而权重没有任何改变。Olsson 等（2022）把它归结为一个数，即**上下文学习分数**（in-context learning score）：上下文中第 500 个词元上的平均损失减去第 50 个词元上的平均损失。到第 50 个词元时，文档的语言和类型已经清楚了；第 500 个词元则接近 512 词元窗口的末尾。分数越负，模型从上下文中获益越多。在他们的模型中（上下文为 8,192 个词元），这个分数在训练早期的一个狭窄窗口之前一直高于 −0.15 奈特，此后则约为 −0.4 奈特，凡是多于一层的模型都是如此，从只含注意力的小模型到一个 130 亿参数的模型。下一节讨论的就是这个窗口。

**少样本提示**（few-shot prompting；模块 13）有意地利用同一种能力：提示词中每个解好的示例都是上下文，模型据此预测答案，无须任何训练。Olsson 等把少样本任务称为上下文学习的微观视角，把沿上下文的损失称为宏观视角，后者无须选定任务就能测量这种能力。

::: example 两个模型沿上下文的损失
按 Kaplan 的曲线，最大的模型有 $L(50)=2.3+5.4\times50^{-0.62}\approx2.78$ 奈特和 $L(500)\approx2.41$，分数为 $-0.36$。最小的模型有 $L(50)\approx4.51$ 和 $L(500)\approx4.17$，分数为 $-0.34$。在第 500 个词元上，两者的损失相差约 1.8 奈特，分数却几乎相同，这与 Olsson 等在他们自己的模型上的发现一致。大模型的优势早早就确立了：在第 10 个词元上，差距已经约为 1.5 奈特，是第 500 个词元上差距的 85%。Olsson 等在他们的模型中也看到了同样的情况：大模型与小模型之间的差别，大部分在前十个词元内就已形成。Kaplan 等给出的每个拟合都只有两位有效数字，所以这些损失精确到约 0.05 奈特，它们的差精确到约 0.1，而不依赖于 $a$ 的分数精确到约 0.01。
```check
Lbig_ = lambda t_: Rational(23, 10) + Rational(54, 10)*Integer(t_)**Rational(-62, 100)
Lsmall_ = lambda t_: 4 + Rational(32, 10)*Integer(t_)**Rational(-47, 100)
rounds(Lbig_(50), "2.78")
rounds(Lbig_(500), "2.41")
rounds(Lbig_(500) - Lbig_(50), "-0.36")
rounds(Lsmall_(50), "4.51")
rounds(Lsmall_(500), "4.17")
rounds(Lsmall_(500) - Lsmall_(50), "-0.34")
rounds(Lsmall_(500) - Lbig_(500), "1.8")
rounds(Lsmall_(10) - Lbig_(10), "1.5")
rounds((Lsmall_(10) - Lbig_(10))/(Lsmall_(500) - Lbig_(500)), "0.85")
score_ = lambda b_, c_: b_*(Integer(500)**(-c_) - Integer(50)**(-c_))     # b and c as printed, to two figures
for b0_, c0_ in ((Rational(54, 10), Rational(62, 100)), (Rational(32, 10), Rational(47, 100))):
    holds(all(abs(N(score_(b0_ + db_, c0_ + dc_) - score_(b0_, c0_))) < Rational(1, 100)
              for db_ in (Rational(-5, 100), Rational(5, 100)) for dc_ in (Rational(-5, 1000), Rational(5, 1000))))
```
:::

下一节的动手计算在模块 5 的模型上、在合成语言上测量同样的下降。

## 归纳头 {#induction}

Olsson 等把这种上下文学习的大部分（至少在小模型中）归因于一个回路。**归纳头**补全重复的模式：在上下文中较早见过词元 A B 之后，在后面的 A 处，它预测 B。在《哈利·波特》的第一段上，有归纳头的模型会在后面出现的“Mrs”之后预测“Dursley”，因为之前“Mrs”后面跟的是“Dursley”。无论 A 和 B 是什么，这条规则都成立，所以它能续写训练中从未见过的序列。它需要不同层中的两个注意力头（attention head）。

- 较早一层中的一个**前一词元头**（previous-token head）。每个位置都关注它前面的那个位置，并把那个词元复制到自己的残差流（residual stream）中，于是 B 所在位置的残差流除了 B 之外，还包含“我前面的词元是 A”。
- 较后一层中的归纳头。在后面的 A 处，它的查询寻找前一个词元是 A 的位置；由第一个头写入的内容构成的键在 B 的位置上匹配；这个头关注那里，并把 B 复制到预测中。

Olsson 等把这种由后一个头的键读取前一个头的输出的方式称为 **K 组合**（K-composition）。

一层做不到这一点。一个头在查询位置 $t$ 和键位置 $j$ 之间的分数只取决于 $t$ 处和 $j$ 处的残差流，而在第一层中，$j$ 处的残差流只包含 $j$ 处的词元和位置 $j$。第一层的头可以寻找某个词元，比如 A 较早的副本，也可以寻找某个位置，比如往前第三个，但不能寻找“A 后面的词元”，因为这是关于位置 $j-1$ 的事实（练习 18.3）。可学习的位置嵌入确实提供了一条捷径：如果重复总是出现在往前同样远的地方，第一层的头只凭位置就能关注那个偏移处并复制，根本不需要归纳头。GPT-2 像模块 5 的模型一样，把可学习的位置嵌入加到残差流上；Olsson 等在 GPT-2 中看到了第二条两层路径的证据：较早的头关注当前词元的上一个副本，并复制它的位置，较后的头则关注再往后一个的位置。

归纳头是突然出现的。在训练进行到几十亿个词元时的一个狭窄窗口中，Olsson 等看到三件事同时发生：归纳头形成，上下文学习分数从高于 −0.15 降到约 −0.4 奈特，训练损失出现一个凸起（bump），即一段下降更陡的区间，这也是损失曲线上唯一不满足凸性的地方。他们称之为**相变**（phase change）。对他们的大模型来说，相变大约出现在训练进程的 1% 到 2% 处。单层模型没有形成归纳头，没有出现凸起，从上下文中也获益甚少。

时间上的巧合不能证明因果，所以他们改动了模型。使用**涂抹键**（smeared keys），即每个键都按一个学到的权重与前一个位置的键相混合，单层就能表达归纳头；这时单层模型获得了上下文学习能力，更深的模型则更早到达相变。在只含注意力的小模型中消融归纳头，会去掉它们大部分的上下文学习能力。在一个 130 亿参数的模型中，复制随机序列的头也会做同一件事的更模糊的版本：一个头关注同一句话在前面以另一种语言写出时的下一个词，这有助于翻译它；另一个头补全抽象的模式。作者们认为，关于归纳头承担了大部分上下文学习的证据，对只含注意力的小模型来说是强的、因果性的，对大模型来说则是中等的、相关性的；对每个大模型的训练，他们只跟踪了 14 或 15 个快照。

::: example 头的匹配必须多尖锐
设第一个头把每个位置的前一个词元写入它的残差流，而归纳头给前一个词元与其查询相匹配的那一个键打分 $m$，给其余的键打分 0。于是在 $n$ 个位置中，匹配的位置得到的权重为
$$
w=\frac{e^m}{e^m+n-1}.
$$
取 $n=10$，分数为 2 时权重为 0.45，分数为 4 时为 0.86。对分数求解得 $m=\ln\big(w(n-1)/(1-w)\big)$：要得到 0.85 的权重，在 10 个位置中需要 3.93，在 100 个位置中需要 6.33。上下文越长，匹配就必须越尖锐。
```check
w_ = lambda s_, n_: exp(s_)/(exp(s_) + n_ - 1)
rounds(w_(2, 10), "0.45")
rounds(w_(4, 10), "0.86")
sfor_ = lambda wt_, n_: log(wt_*(n_ - 1)/(1 - wt_))
rounds(sfor_(Rational(85, 100), 10), "3.93")
rounds(sfor_(Rational(85, 100), 100), "6.33")
same(simplify(w_(sfor_(Rational(85, 100), 10), 10)), Rational(85, 100))
```
:::

::: compute 归纳头的形成
首先，完全按模块 5 的做法训练模块 5 的双块模型，并按每次预测所拥有的上下文词元数给它的留出损失打分。然后在别的数据上从头训练同一个模型：序列由同样 33 个词元的词表中的 17 个随机词元组成，每个序列中有一段 $k$ 个词元（$k$ 从 3 到 8）紧接着自身重复一次，起点任意。如果一个目标位于第二个副本中、在其第一个词元之后，它就是可复制的，因为往前 $k$ 个位置处的当前词元后面跟着的那个词元能预测它。由于 $k$ 是变化的，任何固定的偏移都找不到来源。分别训练单块和双块模型 1,000 步，batch 大小为 64，学习率为 0.01，而不是模块 5 的 32 和 0.003，这让变化提前到来：用模块 5 的设置，在我们的运行中它也会出现，但要到第 1,000 步左右或更晚。每 50 步给 512 个留出序列打分：可复制目标上的损失（copy）和所有目标上的损失（all）；在可复制目标处，最后一个块的注意力落在较早那次出现之后的词元上的份额（after）；以及在那个词元处，第一个块的注意力落在它前面那个词元上的份额（before），这正是最后一个块的键所读取的内容。最后，给一条精确的归纳规则打分，它把概率平均分给当前词元较早各次出现之后跟随的词元。训练循环是模块 5 的，只改为把 batch 和评估作为参数传入。
```python
import math
import os
import random

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: one thread is about as fast here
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


def train_model(layers, draw, steps, lr, evaluate=None, beta1=0.9, beta2=0.95, decay=0.1):
    """Module 5's training run, on batches from draw(rs); evaluate(p) at the start and every 50 steps."""
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [evaluate(p)] if evaluate else []
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *draw(rs)[:2])
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if evaluate and step % 50 == 0:
            curve.append(evaluate(p))
    return p, curve


# Loss along the context: Module 5's two-block model, held-out text scored at each position
n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
model, _ = train_model(2, lambda rs: batch(train_ids, 32, rs), 1000, 3e-3)
logp, _ = forward(model, HX)
bits = -np.take_along_axis(logp, HY[..., None], -1)[..., 0].mean(0) / math.log(2)
print("Module 5's two-block model, held-out bits per token by the tokens of context it has:")
print("  ".join(f"{label}: {bits[a:b].mean():.3f}" for label, a, b in
                (("1", 0, 1), ("2", 1, 2), ("3-4", 2, 4), ("5-8", 4, 8), ("9-16", 8, 16))))


# Induction: random tokens in which a stretch repeats, at an offset that varies
def repeats(rs, size):
    """Sequences of T + 1 random tokens in which a stretch of k tokens, 3 <= k <= 8, recurs right after itself."""
    S = rs.integers(0, V, (size, T + 1))
    offset, copyable = rs.integers(3, 9, size), np.zeros((size, T), dtype=bool)
    for b, k in enumerate(offset):
        start = rs.integers(0, T + 2 - 2 * k)
        S[b, start + k:start + 2 * k] = S[b, start:start + k]
        copyable[b, start + k:start + 2 * k - 1] = True      # targets that copying from k back predicts
    return S[:, :-1], S[:, 1:], copyable, offset


RX, RY, copyable, offset = repeats(np.random.default_rng(3), 512)     # held-out sequences
rows, cols = np.nonzero(copyable)


def copy_scores(p):
    """Loss in nats on the copyable targets and on all targets; attention of the first and the last block."""
    logp, (_, _, caches) = forward(p, RX)
    nll = -np.take_along_axis(logp, RY[..., None], -1)[..., 0]
    first, last = caches[0][4], caches[-1][4]         # attention maps of the first and the last block
    source = cols - offset[rows] + 1                  # the token after the earlier occurrence
    previous = first[rows, source, source - 1].mean()    # its attention on the token before it
    after = last[rows, cols, source].mean()           # the copyable target's attention on it
    return nll[copyable].mean(), nll.mean(), previous, after


runs = {layers: train_model(layers, lambda rs: repeats(rs, 64), 1000, 1e-2, copy_scores)[1] for layers in (1, 2)}
print(f"\n{copyable.sum():,} of the {copyable.size:,} held-out targets can be copied; losses in nats (chance {math.log(V):.3f})")
print("       one block          two blocks")
print(" step  copy  after    copy   all  before  after")
for i, (one, two) in enumerate(zip(runs[1], runs[2])):
    print(f"{50 * i:5d}  {one[0]:4.2f}  {one[3]:4.2f}    {two[0]:4.2f}  {two[1]:4.2f}   {two[2]:4.2f}   {two[3]:4.2f}")

losses = []                                           # the exact rule: share among the tokens that followed
for b, t in zip(rows, cols):                          # earlier occurrences of the current token
    followers = RX[b, 1:t + 1][RX[b, :t] == RX[b, t]]
    losses.append(-math.log(np.mean(followers == RY[b, t])))
print(f"an exact induction rule scores {np.mean(losses):.3f} nats on the copyable targets")
```
```output
Module 5's two-block model, held-out bits per token by the tokens of context it has:
1: 2.930  2: 2.896  3-4: 2.561  5-8: 2.494  9-16: 2.479

2,310 of the 8,192 held-out targets can be copied; losses in nats (chance 3.497)
       one block          two blocks
 step  copy  after    copy   all  before  after
    0  3.51  0.09    3.52  3.52   0.19   0.09
   50  3.43  0.09    3.44  3.49   0.19   0.09
  100  3.18  0.17    3.34  3.47   0.17   0.13
  150  2.89  0.20    3.10  3.42   0.18   0.17
  200  2.79  0.21    2.89  3.37   0.19   0.21
  250  2.77  0.21    2.50  3.29   0.31   0.34
  300  2.72  0.21    1.83  3.14   0.46   0.56
  350  2.69  0.21    1.24  2.99   0.60   0.71
  400  2.66  0.22    1.18  2.94   0.68   0.71
  450  2.61  0.22    0.83  2.90   0.80   0.77
  500  2.65  0.22    0.81  2.88   0.87   0.79
  550  2.61  0.22    0.81  2.85   0.87   0.80
  600  2.53  0.24    0.70  2.84   0.90   0.81
  650  2.65  0.22    0.75  2.84   0.92   0.80
  700  2.61  0.22    0.73  2.83   0.92   0.83
  750  2.57  0.23    0.66  2.81   0.95   0.83
  800  2.59  0.23    0.71  2.82   0.94   0.83
  850  2.57  0.23    0.71  2.82   0.94   0.83
  900  2.56  0.23    0.67  2.81   0.95   0.83
  950  2.53  0.23    0.64  2.81   0.96   0.85
 1000  2.64  0.23    0.64  2.82   0.95   0.85
an exact induction rule scores 0.156 nats on the copyable targets
```
:::

模块 5 的模型以缩微的形式展示了沿上下文的下降。只凭一个词元的上下文预测时，它的得分是 2.930 比特，有三或四个词元时为 2.561，有九个或更多时为 2.479，也就是模块 5 报告的数字。到有三或四个词元的上下文时，它获益 0.37 比特，此后只再获益 0.08 比特：句子是独立抽取的，平均长 7.875 个词元，所以当前句子开头之前的内容都没有帮助，上下文很快就没有更多可教的了。自然文本则一直奖励上下文；Kaplan 的 Transformer 在全部 1,024 个词元的上下文中都在进步。

在重复序列上，两个模型在前 200 步学得差不多。它们在可复制目标上的损失从 3.5 奈特（约等于在 33 个词元中随机猜测的 3.497）降到单块的 2.79 和双块的 2.89。这大约就是一层所能学到的：已经出现在上下文中的词元很可能再次出现，以及复制的来源大致在多远之前。单块模型把 0.21 的注意力放在要复制的词元上，它的损失稳定在 2.6 附近。双块模型的损失则继续下降：从第 200 步的 2.89 降到第 350 步的 1.24，到第 1,000 步降到 0.64。在这 150 步中，它最后一个块对较早那次出现之后的词元的注意力从 0.21 升到 0.71，它第一个块在那个词元处对前一个词元的注意力从 0.19 升到 0.60，并继续升向 0.95：一个归纳头，连同它的键所读取的那个前一词元头，正在一同形成。所有目标上的损失也显示出这一变化：它在第 200 步到第 400 步之间下降了 0.43 奈特，而之前 200 步只下降了 0.15，之后 600 步只下降了 0.12，这是 Olsson 等所见凸起的一个小型版本。换用其他随机种子，这次下降会来得稍早或稍晚；每次双块训练都出现了它，没有一次单块训练出现。

::: example 复制的代价
在 8,192 个留出目标中，有 2,310 个是可复制的，所以其余 5,882 个目标上的损失可以从表中推出。第 200 步时，它是 3.37 × 8,192 减去 2.89 × 2,310，再分摊到 5,882 个目标上：约 3.56 奈特。第 1,000 步时约为 3.68。两者都高于随机猜测的 3.497。预期上下文中的词元会再次出现，到第 200 步时要在其余目标上付出 0.06 奈特；预期它们会像之前那样接续下去，到第 1,000 步时还要再付出约 0.12 奈特，凡是词元偶然重复出现或后面跟着新内容的地方都是如此：也就是 Olsson 等发现在相变之后预测得更差的那种“Mrs Potter”。
```check
same(8192 - 2310, 5882)
same(350 - 200, 150)
other200_ = (Rational(337, 100)*8192 - Rational(289, 100)*2310)/5882
other1000_ = (Rational(282, 100)*8192 - Rational(64, 100)*2310)/5882
rounds(other200_, "3.56")
rounds(other1000_, "3.68")
rounds(log(33), "3.497")
rounds(other200_ - log(33), "0.06")
rounds(other1000_ - other200_, "0.12")
rounds(Rational(2930 - 2561, 1000), "0.37")
rounds(Rational(2561 - 2479, 1000), "0.08")
np18_ = 2 + Rational(1, 3)/(1 - Rational(1, 3))       # determiner, noun and on average half an adjective
same(np18_ + Rational(1, 4)*(1 + np18_) + 1 + np18_ + 1, Rational(7875, 1000))
same(Rational(352 - 337, 100), Rational(15, 100))
same(Rational(337 - 294, 100), Rational(43, 100))
same(Rational(294 - 282, 100), Rational(12, 100))
rounds(Rational(64, 100) - Rational(156, 1000), "0.48")
```
:::

复制损失最终为 0.64 奈特，比精确规则的 0.156 高 0.48。随机词元会偶然重复出现，所以较早的出现有时是有歧义的，精确规则也要为此付出代价；其余的差距属于模型自己，它在正确词元上的注意力为 0.85，还不够尖锐。这个玩具实验展示了两个头一起形成，以及损失随着它们的形成而下降。它无法表明，在文本上训练、上下文长达数千个词元的模型，其上下文学习是由归纳头承担的：那是 Olsson 等的论断，依据的是他们的证据。

突然的下降并非归纳头所独有。Chen 等（2023）发现，在他们的三个随机种子中，BERT 的掩码语言模型损失都在大约第 20,000 步到第 30,000 步之间陡降，与此同时，追踪句法关系的注意力头逐渐形成，模型的语法判断随即改善。在最初几千步中抑制这些头，能让之后的训练更有效，但这一优势在更长的训练中逐渐消失；始终抑制它们，则使语法能力无法出现。

## 记忆与知识 {#memory}

模型还会保留训练数据的片段，分两种：能逐字复现的段落，以及被用别的措辞问到时能够运用的事实。两者遵循不同的规律。

如果用训练数据中某个字符串前面的若干个词元作为提示词，贪心解码（greedy decoding）能复现这个字符串，就说它在这个长度的提示词下是**可提取的**（extractable）。[模块 16](module_16_ZH.html#release) 给出了 Carlini 等（2023）用这种测试发现的趋势：模型越大、段落重复得越多、提示词越长，可提取的内容就越多，各自都呈对数线性增长；从 60 亿参数的 GPT-J 中，至少可以提取出它的训练集 Pile 的 1%。

Pythia 套件（Biderman 等，2023a）就是为了在训练过程中观察这类现象而构建的：八种模型规模，从 7,000 万到 120 亿参数，每种都在 Pile 上训练一次、在去重后的 Pile 上训练一次，各约 3,000 亿个词元，同一组中的每个模型都以相同的顺序看到相同的数据，每个模型保存 154 个检查点。用 32 个词元的提示词和 32 个词元的续写来测试，训练好的 120 亿参数模型所记住（memorise）的序列均匀地分布在数据中：它们在每个 batch 中的数目符合泊松过程（Poisson process），所以训练早期看到的文本被记住的程度，与后期看到的文本相比不多也不少。把敏感段落放在最前面，并不能防止它被记住；作者们建议这样做，只是为了让这种记忆在早期的检查点中就显现出来。

小规模的训练也无法说明大规模的训练会记住哪些序列。Biderman 等（2023b）用每个较小的 Pythia 模型预测 120 亿参数模型会记住哪些序列。这种预测的**精确率**（precision）是它标出的序列中大模型确实记住的比例，**召回率**（recall）是大模型记住的序列中被它标出的比例。精确率很高，7,000 万参数模型为 0.956，但召回率很低，为 0.197：小模型记住的，大模型几乎总是也记住了，但大模型记住的要多得多。69 亿参数模型的召回率也只有 0.795，而 120 亿参数模型自己在看过其 1.46 亿个训练序列中的 2,300 万个之后的检查点，召回率为 0.500。小规模或早期的训练能说明什么会被记住，却不能说明什么不会被记住。

::: example 预测漏掉了什么
假设 120 亿参数模型记住了所测试序列中的 10,000 条。召回率为 0.197、精确率为 0.956 时，7,000 万参数模型约标出 2,061 条序列，其中 1,970 条在这 10,000 条之内；其余 8,030 条没有被标出。69 亿参数模型的召回率为 0.795、精确率为 0.884，它约标出 8,993 条，仍漏掉 2,050 条。
```check
caught70_ = 10000*Rational(197, 1000)
same(caught70_, 1970)
rounds(caught70_/Rational(956, 1000), "2061")
same(10000 - caught70_, 8030)
caught69_ = 10000*Rational(795, 1000)
rounds(caught69_/Rational(884, 1000), "8993")
same(10000 - caught69_, 2050)
```
:::

事实服从频率。Kandpal 等（2023）对 TriviaQA 和 Natural Questions 中的每个问题，统计了问题的主要实体与答案同时出现的预训练文档数。准确率随这个数稳步上升：1,760 亿参数的 BLOOM 在有约 10 篇这样的文档的问题中答对了 25%，在有 10,000 篇的问题中答对了 55% 以上。在 C4 上重新训练一个 48 亿参数的模型，去掉某些 TriviaQA 问题的相关文档，它在这些问题上的准确率就会下降：原来相关文档少的问题下降很少，原来多的则下降很多，作者们把这解读为一种因果联系。规模有帮助，但很慢：在相关文档少于 100 篇的问题上，BLOOM 的准确率随其规模的对数增长，照这样达到人类的准确率，需要大许多个数量级的模型。Pythia 的检查点显示出这种依赖是在训练中出现的：从 143,000 步中的第 65,000 步起，主要在 28 亿参数及以上的模型中，这类问题上的准确率开始跟随其中的词在到那时为止所见数据中出现的频率变化（Biderman 等，2023a）。

存储了一条事实，不等于能检索到它。Allen-Zhu 和 Li（2023）在 100,000 个人的合成传记上预训练了一个 GPT-2 大小、1.24 亿参数的模型，每人六条事实，然后微调它回答关于其中一半人的问题，再问它关于另一半人的问题。每人一篇传记、句子总是按同样的顺序排列时，模型记住了这些传记，预测每条事实第一个词元的准确率超过 99%，但对微调集之外的人，只答对了 9.7% 的问题。每人五篇措辞各异、句子顺序打乱的传记时，它答对了 96.6%。探针（probe）揭示了原因：措辞多样时，事实与人名存储在一起，问题能够触及它们；只有一种措辞时，每条事实都与传记中它前面的词绑在一起，虽然存储了下来，却在问题触及不到的地方，无论之后怎样微调模型都是如此。在预训练中混入问答对也有效，而且只对部分人改变措辞，也对其余的人有帮助。对真实语料来说，这说明应当在预训练数据中改写（rephrasing）重要但罕见的事实，因为到微调时已经太晚了。

## 本站相关内容 {#elsewhere}

[模块 5](module_05_ZH.html#training) 在合成语言上比较了单块和双块模型，其中第二个块负责找到动词必须与之一致的主语。[模块 16](module_16_ZH.html#lens) 读取残差流，归纳回路中的各个头正是通过它组合起来的；[其关于叠加的一节](module_16_ZH.html#superposition)解释了为什么头和神经元很少只干净利落地做一件事，[其关于发布的一节](module_16_ZH.html#release)讲解记忆测试。[模块 13](module_13_ZH.html#prompts) 用少样本提示词评估基座模型，[模块 8](module_08_ZH.html#duplicates) 去除记忆赖以滋生的重复，[模块 9](module_09_ZH.html#repetition) 权衡重复数据的代价。[模块 10](module_10_ZH.html#beyond) 要求在把基准上的突然跃升称为涌现之前，先用连续的指标核查它；相变则直接体现在损失本身上。[AI 系列模块 6](../ai/module_06_ZH.html#s4) 把归纳头放在其他种类的注意力头中介绍，[其实验 6](../ai/module_06_ZH.html#lab6) 在 PyTorch 中找到一个归纳头，并依次消融每个头；[AI 系列模块 7](../ai/module_07_ZH.html#s6) 讲解上下文学习和提示。[模块 19](module_19_ZH.html#long-eval) 用按位置的损失检验长上下文。

## 练习 {#exercises}

:::: exercise 由拟合曲线算分数 {#ex-18-1} ★
Kaplan 为一个中等规模模型拟合的曲线是 $L(t)=2.9+4.5\,t^{-0.56}$ 奈特。计算它的上下文学习分数。它在第 500 个词元上的损失比最大模型的 2.41 奈特高多少？两者中哪一个从上下文中学到的更多？
::: solution
$L(50)=2.9+4.5\times50^{-0.56}\approx3.40$，$L(500)\approx3.04$，所以分数为 $-0.36$，在拟合的精度之内与最大模型相同，尽管它在第 500 个词元上的损失高约 0.6 奈特。按这个分数，两者从上下文中学到的一样多：它衡量的是上下文帮了多少忙，而不是预测有多好。
```check
Lmid_ = lambda t_: Rational(29, 10) + Rational(45, 10)*Integer(t_)**Rational(-56, 100)
rounds(Lmid_(50), "3.40")
rounds(Lmid_(500), "3.04")
rounds(Lmid_(500) - Lmid_(50), "-0.36")
rounds(Lbig_(500) - Lbig_(50), "-0.36")
rounds(Lmid_(500) - Lbig_(500), "0.6")
```
:::
::::

:::: exercise 归纳头预测什么 {#ex-18-2} ★★
精确的归纳规则这样预测下一个词元：把概率平均分给当前词元较早各次出现之后跟随的词元；在一个词元第一次出现时，它不作预测。把它用于“the cat sat . the cat ran . the cat sat”，每个词一个词元。它在哪些词元处作出预测，预测什么，又在哪里出错？它在第 10 个词元处付出多少损失？
::: solution
在前四个词元和“ran”处，它都不作预测，这些都是第一次出现。在第 5 个词元“the”处，它预测“cat”，预测对了。在第 6 个词元“cat”处，它预测“sat”，但接下来是“ran”：一个熟悉的词元以新的方式接续，就会让它失败，正如“Mrs Potter”那样。在第 8 个词元“.”处，它预测“the”；在第 9 个词元“the”处，它预测“cat”，较早的两个“the”后面都跟着“cat”；两次都对。在第 10 个词元“cat”处，较早的两个副本后面分别跟着“sat”和“ran”，所以各得一半；接下来是“sat”，损失为 $\ln2\approx0.693$ 奈特。五次预测中，三次对，一次错，一次各半。只信任这条规则的模型会给“ran”概率 0，这就是为什么真实的模型会把复制与它的其他预测混合起来。
```check
seq_ = "the cat sat . the cat ran . the cat sat".split()
rule_ = lambda t_: [seq_[j + 1] for j in range(t_) if seq_[j] == seq_[t_]]
preds_ = {t_: rule_(t_) for t_ in range(len(seq_) - 1) if rule_(t_)}
same(sorted(preds_), [4, 5, 7, 8, 9])
holds([seq_[t_] for t_ in sorted(preds_)] == ["the", "cat", ".", "the", "cat"])
holds(preds_[4] == ["cat"] and seq_[5] == "cat")
holds(preds_[5] == ["sat"] and seq_[6] == "ran")
holds(preds_[7] == ["the"] and seq_[8] == "the")
holds(preds_[8] == ["cat", "cat"] and seq_[9] == "cat")
holds(preds_[9] == ["sat", "ran"] and seq_[10] == "sat")
rounds(-log(Rational(preds_[9].count(seq_[10]), len(preds_[9]))), "0.693")
```
:::
::::

:::: exercise 一层找不到匹配之后的词元 {#ex-18-3} ★★★
在一个使用可学习位置嵌入的注意力层中，位置 $j$ 处的残差流为 $x_j=E_{s_j}+P_j$，即那里的词元 $s_j$ 的嵌入加上位置的嵌入；这个头从查询 $t$ 给键 $j$ 的权重为 $a_{tj}=e^{x_t^\top Wx_j}/Z_t$，其中 $W$ 是一个固定的矩阵，$Z_t$ 是 $j\le t$ 上各分子之和。(a) 证明 $a_{tj}/a_{tj'}$ 只取决于 $t$、$j$ 和 $j'$ 处的词元和位置。(b) 两个序列的唯一区别是位置 $i$ 和 $r$ 处的词元 A 和 C 互换了位置：“A B … C D … A”和“C B … A D … A”，其中 B 在 $i+1$，D 在 $r+1$，查询 A 在 $t$。归纳头在第一个序列中会关注 B，在第二个中会关注 D。证明一层做不到。(c) 为什么副本之间的距离固定就会改变这一点？
::: solution
(a) $Z_t$ 相消，所以 $a_{tj}/a_{tj'}=e^{x_t^\top W(x_j-x_{j'})}$，而 $x_t$、$x_j$ 和 $x_{j'}$ 各自只取决于 $t$、$j$ 和 $j'$ 处的词元和位置。

(b) 在两个序列中，查询都是 $t$ 处的 A，B 都在 $i+1$，D 都在 $r+1$，所以 B 和 D 上的权重之比在两个序列中是同一个数。互换只改变了 $i$ 和 $r$ 处的键，并通过它们改变 $Z_t$，而 $Z_t$ 对每个权重的缩放都相同。如果这个头在第一个序列中给 B 的权重是 D 的十倍，那么在第二个序列中也是如此，而那里 D 才是答案：无论 $W$ 是什么，它都不能在一个序列中主要关注 B，在另一个中主要关注 D。第二层消除了这个障碍：前一词元头在第一个序列中把 A 写入 $i+1$ 处的残差流，在第二个序列中写入 $r+1$ 处，后面的头的键就能据此匹配。

(c) 如果每次重复都在往前 $k$ 处，答案就总在 $t-k+1$，$W$ 只凭位置项就能让 $x_t^\top Wx_j$ 在 $j=t-k+1$ 处很大，无须知道 $j$ 之前的词元。而且两个序列也不可能都在这同一个距离上含有重复，因为 B 和 D 与查询的距离不同。在下面的检验中，取二维嵌入、七个位置和一个 $W$，互换让被互换的两个键的权重变化很大，但这个头在两个序列中给 B 的权重都是 D 的 1.41 倍：在第一个序列中是对的，在第二个中是错的。
```check
E18_ = {"A": Matrix([1, 0]), "B": Matrix([0, 1]), "C": Matrix([1, 1]), "D": Matrix([2, -1]), "X": Matrix([-1, 1])}
P18_ = [Matrix([Rational(j, 7), 1 - Rational(j, 7)]) for j in range(7)]
W18_ = Matrix([[1, 1], [0, 1]])


def weights_(tokens):
    xs = [E18_[tok] + P18_[j] for j, tok in enumerate(tokens)]
    scores = [exp((xs[-1].T*W18_*xj)[0, 0]) for xj in xs]
    return [sc/sum(scores) for sc in scores]


first_ = weights_(["A", "B", "X", "C", "D", "X", "A"])
second_ = weights_(["C", "B", "X", "A", "D", "X", "A"])
same(first_[1]/first_[4], second_[1]/second_[4])
rounds(first_[1]/first_[4], "1.41")
holds(abs(N(first_[0] - second_[0])) > Rational(1, 2))
holds(abs(N(first_[3] - second_[3])) > Rational(1, 2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 一个模型的上下文学习分数为 −0.4 奈特。这说明了什么？
- [ ] 它的损失比没有归纳头的模型低 0.4 奈特
- [x] 它在上下文第 500 个词元上的平均损失比第 50 个词元上的低 0.4 奈特
- [ ] 它能答对 40% 的少样本问题
> 这个分数比较的是同一个模型的两个位置：它说明上下文帮了多少忙，而不是模型有多好。

? 当到较早副本的距离会变化时，为什么一个注意力层无法实现归纳头？
- [ ] 一层的参数太少，存不下被复制的词元
- [x] 第一层的键只包含它自己的词元和位置，所以说不出它前面是哪个词元
- [ ] softmax 注意力无法把大部分权重放在一个位置上
> 必须先由较早的头把前一个词元写入每个位置的残差流；如果距离固定，只凭位置就够了。

? 在 Allen-Zhu 和 Li 的实验中，是什么让关于微调集之外的人的事实变得可以回答？
- [ ] 在更多的问题上微调
- [ ] 在预训练中更多次地看到每篇传记
- [x] 在预训练中为每个人提供几篇措辞不同、句子顺序打乱的传记
> 只有一种措辞时，每条事实虽被存储，却与传记中它前面的词绑在一起；措辞多样时，事实与人名存储在一起，问题能够触及它们。
```
