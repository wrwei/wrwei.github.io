---
title: 预训练学到了什么
part: 6
minutes: 90
needs: 模块 5 和 16
lead: 看看下降的损失背后有什么：测量模型从上下文中学到多少，观察一个归纳头的形成，并说清它记住了什么、能回忆起什么。
goals:
  - 把上下文学习测量为损失沿上下文的下降，并由 Kaplan 拟合的曲线算出 Olsson 的分数，最大的模型约为 −0.36 奈特
  - 解释两层的归纳回路，并在模块 5 的模型架构中追踪它，可复制目标上的损失在 150 步内从 2.89 降至 1.24 奈特
  - 区分逐字记忆与事实回忆，在一项传记实验中，问答准确率从 9.7% 提高到 96.6%
---

平均损失平稳下降时，细看可能有几种不同的现象。靠后的词元往往比开头的词元损失更低。模型可能在短短一段训练中学会续写重复序列。即使能背出一个段落，模型也未必能回答有关它的问题。本课逐一考察这三种现象，并用模块 5 的解码器寻找从上下文中复制词元的回路。

## 沿上下文的损失 {#context}

模块 5 对每个窗口中最后八个预测位置上的损失取了平均。把各个位置分开来看，就能观察预测如何变化。记 $L(t)$ 为上下文中第 $t$ 个词元上的损失在许多文档上的平均值。越靠后的目标，可用的前缀越长。在很多数据集上，$L(t)$ 随 $t$ 增大而呈下降趋势，但未必在每个位置都下降。

[Kaplan 等（2020）](https://arxiv.org/abs/2001.08361)在上下文为 1,024 个词元的 Transformer 上测量了 $L(t)$。对固定的模型，它是位置的幂律（power law）：
$$
L(t)\approx a+b\,t^{-c},
$$
其中 $a$、$b$ 和 $c$ 针对每种模型规模分别拟合：以奈特计，从他们所画的最小模型的 $4.0+3.2\,t^{-0.47}$，到最大模型的 $2.3+5.4\,t^{-0.62}$。模型越大，下限 $a$ 越低，下降越陡。LSTM 对靠前词元的预测和 Transformer 一样好，但在前 100 个词元内就趋于平稳，而 Transformer 在整个上下文中都在进步。此外，他们的模型在训练中先学会短程结构，后来才学会更长程的相关性。

[Olsson 等（2022）](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html)用这种下降从整体上衡量不更新权重的[上下文学习](module_02_ZH.html#one-model)（in-context learning）。他们定义的**上下文学习分数**（in-context learning score）为 $L(500)-L(50)$。到第 50 个位置时，模型可能已经推断出语言或文档类型。到第 500 个位置时，可利用的上下文更多。分数越负，这两个位置之间的平均损失降幅越大。由于两个位置的目标词元本身不同，仅凭这个比较还不能分离出增加上下文的因果效应。要检验这一点，可以给同一批目标提供不同长度的前缀，再比较损失。

**少样本提示**（few-shot prompting；模块 13）有意地利用同一种能力：提示词中每个解好的示例都是上下文，模型据此预测答案，无须任何训练。Olsson 等把少样本任务称为上下文学习的微观视角，把沿上下文的损失称为宏观视角，后者无须选定任务就能测量这种能力。

::: example 两个模型沿上下文的损失
按 Kaplan 的曲线，最大的模型有 $L(50)=2.3+5.4\times50^{-0.62}\approx2.78$ 奈特和 $L(500)\approx2.41$，分数为 $-0.36$。最小的模型有 $L(50)\approx4.51$ 和 $L(500)\approx4.17$，分数为 $-0.34$。在第 500 个词元上，两者的损失相差约 1.8 奈特，分数却几乎相同，这与 Olsson 等在他们自己的模型上的发现一致。到第 10 个词元，大模型已经领先约 1.5 奈特，相当于第 500 个词元处差距的 85%。Olsson 等也观察到，大小模型之间的大部分差距在前十个词元内就已形成。

先相减再取近似值。常数项 $a$ 相消，剩下 $b(500^{-c}-50^{-c})$。系数的舍入会对分数产生多大影响？对每个模型，试算 $b\pm0.05$ 和 $c\pm0.005$ 的四种组合。这里每个系数的改变量都是所列数值末位的半个单位。分数变化的绝对值最大约为 0.0092 奈特（最大模型）和 0.0099 奈特（最小模型），均小于 0.01 奈特。这项检验只考察舍入的影响，无法估计拟合的统计不确定性。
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

在小型纯注意力模型中，Olsson 等把相当一部分收益追溯到一个回路。**归纳头**（induction head）帮助模型补全重复的模式。先前见过 A B，后来再次见到 A 时，它就会提高对 B 的预测。例如，见过“station Oak”后，再见到“station”时可能就会预测“Oak”。这种机制对陌生的词元组合也能起作用，但下一站可能另有其名。标准回路用到不同层中的两个注意力头。

- 较早一层中的一个**前一词元头**（previous-token head）。每个位置都关注它前面的那个位置，并把那个词元复制到自己的残差流（residual stream）中，于是 B 所在位置的残差流除了 B 之外，还包含“我前面的词元是 A”。
- 较后一层中的归纳头。在后面的 A 处，它的查询寻找前一个词元是 A 的位置；由第一个头写入的内容构成的键在 B 的位置上匹配；这个头关注那里，并把 B 复制到预测中。

Olsson 等把这种由后一个头的键读取前一个头的输出的方式称为 **K 组合**（K-composition）。

为什么要两层？在这个解码器的第一层，$t$ 处的查询给 $j$ 处的键打分时，只用到 $t$ 和 $j$ 处的词元和位置。键无法编码 $j-1$ 处是什么词元。因此，距离可变时，单个这样的头无法靠比较候选键来可靠地选出“A 之后的位置”（练习 18.3）。这个限制针对一种注意力模式，不能据此排除单层模型的其他预测办法。若每次重复的距离都相同，第一层的头就能只靠位置差来复制。Olsson 等还在 GPT-2 中发现了另一种两层路径的迹象。较早的头复制当前词元上一次出现的位置，较后的头再关注它后面的一个位置。

Olsson 等在训练早期的一小段时间里观察到三种变化。归纳头开始形成，许多模型的上下文学习分数从高于 −0.15 奈特降到约 −0.4 奈特，整体训练损失也有一段时间下降得更快。他们称之为**相变**（phase change）。他们测试的标准单层模型几乎没有出现这样的改善。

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
先训练模块 5 的双块模型，按前缀长度统计留出损失。这里的标签 $t$ 表示可见的输入词元数，因此目标是窗口中的第 $t+1$ 个词元。接着在新数据上从头训练模型。从同一份含 33 个词元的词表中随机抽出 17 个词元，在允许的范围内随机选取起点，使一段长度为 $k$ 的序列紧接着自身重复一次，$k$ 在 3 到 8 之间均匀抽取。把第二个副本中最后 $k-1$ 个目标标为**可复制**。若当前输入位置为 $j$，那么先前的对应位置是 $j-k$，它的后继在 $j-k+1$。没有一个固定的偏移适用于所有序列。

分别训练单块和双块模型 1,000 步，批次大小为 64，学习率为 0.01。每 50 步在 512 个留出序列上评估一次。表中列出可复制目标（copy）和所有目标（all）上的平均损失。在预测可复制目标时，after 表示最后一个块从 $j$ 指向 $j-k+1$ 的注意力权重，before 表示第一个块从 $j-k+1$ 指向 $j-k$ 的注意力权重。最后在可复制目标上评估一条精确的归纳规则。它把权重平均分给当前词元先前出现的每个位置，将后继词元相同的位置的权重相加。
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
    starts = rs.integers(0, len(ids) - T, size)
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
1: 2.925  2: 2.897  3-4: 2.562  5-8: 2.491  9-16: 2.479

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

只看到一个词元时，模块 5 的模型损失为 2.925 比特。看到三四个时降至 2.562，看到 9 至 16 个时为 2.479，与模块 5 一致。前一次改善约 0.36 比特，后一次约 0.08 比特。合成句子相互独立，平均每句 7.875 个词元，所以一旦能看到句子边界，再看到更早的句子也没有多少好处。Kaplan 等的 Transformer 在自然文本上则一直到第 1,024 个位置都还有改善。

两个模型的初始损失都接近均匀猜测的基线 3.497 奈特。在第 200 步，可复制目标上的损失分别降到单块的 2.79 和双块的 2.89。单块的损失随后停留在 2.6 附近。双块的损失在第 350 步降到 1.24，到第 1,000 步降到 0.64。从第 200 步到第 350 步的 150 步中，最后一个块的平均 after 权重从 0.21 升到 0.71，第一个块的平均 before 权重从 0.19 升到 0.60。这些同步变化符合双头回路的解释。要检验因果关系，还得对这些头做干预。双块模型在全部目标上的损失从第 200 步到第 400 步下降了 0.43 奈特，之前 200 步下降了 0.15，之后 600 步下降了 0.12。

::: example 复制的代价
在 8,192 个留出目标中，2,310 个可复制。要算第 200 步其余 5,882 个目标上的损失，用 3.37 × 8,192 减去 2.89 × 2,310，再除以 5,882。结果约为 3.56 奈特，比均匀猜测高 0.06。到第 1,000 步，损失约为 3.68，又升了 0.12。一个词元偶然再次出现而后继不同，照搬以前的后继就可能出错。仅凭汇总损失还无法确定这一机制导致了多少增幅。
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
rounds(Rational(2925 - 2562, 1000), "0.36")
rounds(Rational(2562 - 2479, 1000), "0.08")
np18_ = 2 + Rational(1, 3)/(1 - Rational(1, 3))       # determiner, noun and on average half an adjective
same(np18_ + Rational(1, 4)*(1 + np18_) + 1 + np18_ + 1, Rational(7875, 1000))
same(Rational(352 - 337, 100), Rational(15, 100))
same(Rational(337 - 294, 100), Rational(43, 100))
same(Rational(294 - 282, 100), Rational(12, 100))
rounds(Rational(64, 100) - Rational(156, 1000), "0.48")
```
:::

可复制目标上的最终损失为 0.64 奈特，比精确规则的 0.156 高约 0.48。随机词元可能多次出现且后继各不相同，因此规则本身也有不确定性。模型在预期来源位置上的注意力权重平均为 0.85，但注意力权重并不等于输出概率，值向量、残差流和输出层也会影响损失。仅凭这个玩具实验，无法判断大语言模型的上下文学习有多少依赖于归纳头。

[Chen 等（2023）](https://arxiv.org/abs/2309.07311)研究了掩码语言建模中的另一种突变。BERT 的损失急剧下降时，追踪句法关系的注意力模式也开始出现。抑制这些模式会改变训练过程，效果取决于何时解除抑制。

## 记忆与知识 {#memory}

模型还会保留训练数据的片段，分两种：能逐字复现的段落，以及被用别的措辞问到时能够运用的事实。两者遵循不同的规律。

在这里采用的测试中，若给出指定长度的前缀，贪心解码就能准确复现训练段落的后续内容，我们便称这段续文**可提取**（extractable）。要求续写多长也会影响结果。正如[模块 16](module_16_ZH.html#release) 所述，[Carlini 等（2023）](https://arxiv.org/abs/2212.09251)发现，模型越大、段落的副本越多、前缀越长，提取率通常越高。这个测试衡量的是特定提示词和解码方法能够提取出的内容。

[Pythia 系列](https://arxiv.org/abs/2304.01373)（Biderman 等，2023a）让研究者得以追踪八种规模的模型在训练中的变化，参数量从 7,000 万到 120 亿不等。同一组模型按相同顺序看到相同数据。在 120 亿参数模型的实验中，各训练批次中被记住的序列数与泊松模型拟合得很好。研究者没有发现多少证据表明被记住的序列集中在训练的开头或末尾。这并不能保证顺序永远没有影响，也不能保证把敏感段落放在前面就能避免模型记住它。

小模型能预测大模型会记住哪些序列吗？[Biderman 等（2023b）](https://arxiv.org/abs/2304.11158)把小模型记住的序列标出来，以此预测 120 亿参数模型会记住哪些序列。**精确率**（precision）指被标出的序列中大模型确实记住的比例。**召回率**（recall）指大模型记住的序列中被小模型标出的比例。7,000 万参数模型的精确率很高（0.956），但召回率很低（0.197）。即使是 69 亿参数模型，召回率也只有 0.795。小模型标出的序列有参考价值，但漏掉的也不少。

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

[Kandpal 等（2023）](https://arxiv.org/abs/2211.08411)统计了问题的主要实体与答案共同出现的预训练文档数。在他们的分析中，这样的文档约有 10 篇时，1,760 亿参数的 BLOOM 答对约 25% 的问题，文档约有 10,000 篇时，答对超过 55%。共现只能粗略反映证据的多少。两个名字可能出现在同一篇文档中，但文档并未陈述相关事实。作者还针对部分问题删除了相关文档，重新训练一个较小的模型，发现它在这些问题上的准确率下降。这为训练数据的作用提供了更有力的证据。

[Allen-Zhu 和 Li（2023）](https://arxiv.org/abs/2309.14316)用 10 万人的合成传记预训练模型，每人有六项事实。随后用一半人物的问答做微调，用另一半人物的问答做测试。测试中的人物在预训练时已经出现过。每人只有一篇固定传记时，模型虽能复述传记，但在测试人物的问答上平均准确率只有 9.7%。每人有五篇措辞不同且句子顺序打乱的传记时，准确率达到 96.6%。探针实验提示，多样的表达让事实更容易从姓名的表示中读出来。这项比较同时改变了证据的数量和呈现方式，无法直接预测在真实语料上这样做会取得什么效果。

## 本站相关内容 {#elsewhere}

[模块 5](module_05_ZH.html#training) 在合成语言上比较了单块和双块模型。在“near”短语之后，与主语单复数一致的动词占全部动词概率的平均份额，在单块模型中为 0.700，在双块模型中为 0.996。单凭这一比较，无法判断模型如何识别主语的单复数。[模块 16](module_16_ZH.html#lens) 读取残差流，归纳回路中的各个头正是通过它组合起来的；[其关于叠加的一节](module_16_ZH.html#superposition)解释了为什么头和神经元很少只干净利落地做一件事，[其关于发布的一节](module_16_ZH.html#release)讲解记忆测试。[模块 13](module_13_ZH.html#prompts) 用少样本提示词评估基座模型，[模块 8](module_08_ZH.html#duplicates) 去除记忆赖以滋生的重复，[模块 9](module_09_ZH.html#repetition) 权衡重复数据的代价。[模块 10](module_10_ZH.html#beyond) 要求在把基准上的突然跃升称为涌现之前，先用连续的指标核查它；相变则直接体现在损失本身上。[AI 系列模块 6](../ai/module_06_ZH.html#s4) 把归纳头放在其他种类的注意力头中介绍，[其实验 6](../ai/module_06_ZH.html#lab6) 在 PyTorch 中找到一个归纳头，并依次消融每个头；[AI 系列模块 7](../ai/module_07_ZH.html#s6) 讲解上下文学习和提示。[模块 19](module_19_ZH.html#long-eval) 用按位置的损失检验长上下文。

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
精确的归纳规则这样预测下一个词元：把概率平均分给当前词元较早各次出现之后跟随的词元；在一个词元第一次出现时，它不作预测。把它用于“the cat sat . the cat ran . the cat sat”，每个单词和每个句号各算一个词元。只评估有已知后继的位置。它在哪些词元处作出预测，预测什么，又在哪里出错？它在第 10 个词元处付出多少损失？
::: solution
在前四个词元和“ran”处，它都不作预测，这些都是第一次出现。在第 5 个词元“the”处，它预测“cat”，预测对了。在第 6 个词元“cat”处，它预测“sat”，但接下来是“ran”：一个熟悉的词元以新的方式接续，就会让它失败，就像一个熟悉的名字后面接上了新内容。在第 8 个词元“.”处，它预测“the”；在第 9 个词元“the”处，它预测“cat”，较早的两个“the”后面都跟着“cat”；两次都对。在第 10 个词元“cat”处，较早的两个副本后面分别跟着“sat”和“ran”，所以各得一半；接下来是“sat”，损失为 $\ln2\approx0.693$ 奈特。五次预测中，三次对，一次错，一次各半。只信任这条规则的模型会给“ran”概率 0，这就是为什么真实的模型会把复制与它的其他预测混合起来。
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
在一个使用可学习位置嵌入的注意力层中，位置 $j$ 处的残差流为 $x_j=E_{s_j}+P_j$，即那里的词元 $s_j$ 的嵌入加上位置的嵌入；这个头从查询 $t$ 给键 $j$ 的权重为 $a_{tj}=e^{x_t^\top Wx_j}/Z_t$，其中 $W$ 是一个固定的矩阵，$Z_t$ 是 $j\le t$ 上各分子之和。(a) 证明 $a_{tj}/a_{tj'}$ 只取决于 $t$、$j$ 和 $j'$ 处的词元和位置。(b) 两个序列的唯一区别是位置 $i$ 和 $r$ 处的词元 A 和 C 互换了位置：“A B … C D … A”和“C B … A D … A”，其中 B 在 $i+1$，D 在 $r+1$，查询 A 在 $t$。归纳头在第一个序列中会关注 B，在第二个中会关注 D。证明单个第一层注意力头无法这样改变偏好。(c) 为什么副本之间的距离固定就会改变这一点？
::: solution
(a) $Z_t$ 相消，所以 $a_{tj}/a_{tj'}=e^{x_t^\top W(x_j-x_{j'})}$，而 $x_t$、$x_j$ 和 $x_{j'}$ 各自只取决于 $t$、$j$ 和 $j'$ 处的词元和位置。

(b) 在两个序列中，查询都是 $t$ 处的 A，B 都在 $i+1$，D 都在 $r+1$。互换 $i$ 和 $r$ 处的词元可能改变这两处的键和值，也可能改变归一化因子 $Z_t$，但两个候选位置的权重都除以同一个因子。无论 $W$ 取什么值，单个头都不能在一个序列中更关注 B，在另一个序列中更关注 D。这个限制针对的是注意力模式，不能据此排除其他预测方式。前一词元头可以在第一个序列中把 A 写入 $i+1$ 处的残差流，在第二个序列中写入 $r+1$ 处，后面的头就能据此匹配。

用一组数值来比较“A B X C D X A”和“C B X A D X A”。位置编号为 $j=0,\ldots,6$，取 $P_j=(j/7,1-j/7)^\top$。矩阵 $E$ 的各列依次为 A、B、C、D 和 X 的嵌入。
$$
E=\begin{bmatrix}1&0&1&2&-1\\0&1&1&-1&1\end{bmatrix},
\qquad W=\begin{bmatrix}1&1\\0&1\end{bmatrix}.
$$
互换后，最后一个 A 分给位置 0 的注意力权重从 0.090 升至 0.644。但 B 仍在位置 1，D 仍在位置 4。两个序列中都有 $x_6=(13,1)^\top/7$ 和 $x_1-x_4=(-17,17)^\top/7$。左乘 $W$ 得到 $W(x_1-x_4)=(0,17)^\top/7$。因此
$$
\frac{a_{6,1}}{a_{6,4}}=\exp\bigl(x_6^\top W(x_1-x_4)\bigr)
=e^{17/49}\approx1.41.
$$
这个头两次分给 B 的权重都高于 D，但只有在第一个序列中，B 才紧跟在前一个 A 之后。

(c) 如果同一个词元上一次出现的位置总在当前点之前 $k$ 步，紧随它的词元就总在 $t-k+1$ 处。只要学到合适的位置嵌入和 $W$，注意力头单凭位置信息就能优先关注这个固定距离上的词元。(b) 中两个序列的重复距离不同，无法同时满足同一条固定距离规则。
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

? 距离可变时，为什么单个标准的第一层注意力头无法总是优先关注匹配词元之后的位置？
- [ ] 一层的参数太少，存不下被复制的词元
- [x] 第一层的键只包含它自己的词元和位置，所以说不出它前面是哪个词元
- [ ] softmax 注意力无法把大部分权重放在一个位置上
> 在两层回路中，前一词元头可以提供缺失的信息。若距离固定，只凭位置就可能做到。

? 在 Allen-Zhu 和 Li 的实验中，是什么让关于微调集之外的人的事实变得可以回答？
- [ ] 在更多的问题上微调
- [ ] 在预训练中更多次地看到每篇传记
- [x] 在预训练中为每个人提供几篇措辞不同、句子顺序打乱的传记
> 在这个合成任务中，模型更容易从姓名的表示中读出事实，也更容易回答有关留出人物的问题。
```
