---
title: 数据混合、重复与文档记录
part: 3
minutes: 85
needs: 模块 5 和 8
lead: 决定每个来源拿多少来训练、重复多少次，并记录你做了什么。
goals:
  - 设定混合权重，包括在多种语言之间做温度采样
  - 解释重复数据的代价，以及合成数据带来的好处和风险
  - 列出数据表记录的事实，包括许可
---

## 数据混合 {#mixtures}

预训练语料是多种来源的混合：网页、代码、书籍、科学论文、百科全书、论坛，以及许多语言的文本。**混合权重**（mixture weights）规定每个来源提供训练词元（token）的多大份额。它们不必与各来源的规模相符。小而质量高的来源，例如百科全书，可以被**上采样**（upsample），即被看到的次数多于仅凭其规模应得的次数；而规模巨大、质量低的来源则可以被下采样。

语言让这个问题表现得最为尖锐。按规模比例采样，占文本 1% 的语言只得到 1% 的训练，模型就学得很差。均匀采样给每种语言相同的权重，于是小语言被重复许多次，大语言则没有被充分利用。**温度采样**（temperature sampling）介于两者之间：它采样来源 $i$ 的概率为
$$
p_i=\frac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}},
$$
其中 $q_i$ 是该来源在文本中所占的份额，$\tau$ 是温度。$\tau=1$ 保持自然份额，$\tau$ 越大越接近均匀。多语言模型用过这条规则的不同版本，从 mBERT 的 $1/\tau=0.7$ 到 XLM-R 的 $1/\tau=0.3$；AI 系列模块 8 把指数 $1/\tau$ 写作 $\alpha$。权重也可以学出来。DoReMi（Xie 等，2023）先在默认混合上训练一个小模型，再训练第二个小模型，即代理模型（proxy model），它把权重移向自己的损失比第一个模型高出最多的那些来源。它找到的权重在其整个训练过程中取平均后，再用来训练大模型；大模型达到基线准确率的速度（按步数计）快了 2.6 倍。

::: example 温度为 2 时的两种语言
两种语言分别占文本的 90% 和 10%。在 $\tau=2$ 时，权重为 $\sqrt{0.9}$ 和 $\sqrt{0.1}$，约为 0.949 和 0.316，归一化后为 0.75 和 0.25。较小的语言现在提供四分之一的训练词元，是其自然份额的 2.5 倍。
```check
w1, w2 = sqrt(Rational(9, 10)), sqrt(Rational(1, 10))
rounds(w1, "0.949")
rounds(w2, "0.316")
same(simplify(w1/(w1 + w2)), Rational(3, 4))
same(simplify(w2/(w1 + w2)), Rational(1, 4))
```
:::

::: compute 混合两种方言
在合成语言两种方言的混合上训练模块 5 的单块模型。和模块 7 中一样，方言 B 与 A 有三个词不同。每次训练都是同样的 800 步，B 在训练序列中的份额分别设为 0%、2%、10%、25% 或 50%。在每种方言上测量留出损失，用的是同一批留出句子分别以两种方言写成的文本。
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


DIALECT_B = {"small": "wee", "quiet": "hush", "near": "nigh"}
rng = random.Random(0)


def text(sentences, dialect):
    words = [w for _ in range(sentences) for w in sentence(rng)]
    return [DIALECT_B.get(w, w) for w in words] if dialect == "B" else words


corpus = {"A": text(20000, "A"), "B": text(20000, "B"), "A held out": text(1500, "A")}
corpus["B held out"] = [DIALECT_B.get(w, w) for w in corpus["A held out"]]  # the same sentences, in dialect B
words = sorted(set(corpus["A"]) | set(corpus["B"]))
index = {w: i for i, w in enumerate(words)}
ids = {name: np.array([index[w] for w in ws]) for name, ws in corpus.items()}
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
    x, q, k, v, a, o, x1, z, r = cache
    g[f"{l}W2"], g[f"{l}b2"] = np.einsum("btf,btd->fd", r, dout), dout.sum((0, 1))
    dz = (dout @ p[f"{l}W2"].T) * (z > 0)
    g[f"{l}W1"], g[f"{l}b1"] = np.einsum("btd,btf->df", x1, dz), dz.sum((0, 1))
    dx1 = dout + dz @ p[f"{l}W1"].T
    g[f"{l}Wo"] = np.einsum("btd,bte->de", o, dx1)
    do = dx1 @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)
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
    dl = np.exp(logp)
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return g


def held_out_bits(p, test):                           # positions with at least 8 tokens of context
    n = (len(test) - 1) // T
    X, Y = test[:n * T].reshape(n, T), test[1:n * T + 1].reshape(n, T)
    logp, _ = forward(p, X)
    return -np.take_along_axis(logp, Y[..., None], -1)[:, 8:].mean() / math.log(2)


def train(share_b, steps=800, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(1), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    s2 = {name: np.zeros_like(w) for name, w in p.items()}
    for step in range(1, steps + 1):
        rows = []
        for from_b in rs.random(32) < share_b:        # each sequence comes from B with probability share_b
            source = ids["B"] if from_b else ids["A"]
            start = rs.integers(0, len(source) - T - 1)
            rows.append(source[start:start + T + 1])
        rows = np.array(rows)
        g = loss_and_grads(p, rows[:, :-1], rows[:, 1:])
        for name in p:
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            s2[name] = beta2 * s2[name] + (1 - beta2) * g[name] ** 2
            step_size = (m[name] / (1 - beta1 ** step)) / (np.sqrt(s2[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (step_size + (decay * p[name] if p[name].ndim == 2 else 0))
    return held_out_bits(p, ids["A held out"]), held_out_bits(p, ids["B held out"])


print("share of B   bits on A   bits on B   (each dialect's floor is 2.4648)")
for share in (0.0, 0.02, 0.1, 0.25, 0.5):
    on_a, on_b = train(share)
    print(f"{share:10.0%} {on_a:11.3f} {on_b:11.3f}")
```
```output
share of B   bits on A   bits on B   (each dialect's floor is 2.4648)
        0%       2.500       5.144
        2%       2.502       3.046
       10%       2.515       2.795
       25%       2.521       2.660
       50%       2.589       2.554
```
:::

只用 A 训练时，模型在 B 上的损失是每词元 5.14 比特，是它在 A 上损失的两倍多，因为每个“wee”“hush”和“nigh”都是它从未见过的词。800 步后在 A 上的 2.500 略低于模块 5 训练 1,000 步后的 2.512，主要是因为留出句子不同：正如模块 5 所说，换一份样本，损失会变动约百分之一比特。训练中有 2% 的 B，就消除了 B 的大部分差距，而 A 几乎没有付出代价。B 再多，对 B 仍有帮助，只是每次帮得更少；而 A 直到最后一步之前都只付出很小的代价。在 10% 时，也就是 B 在一份它占十分之一文本的抓取数据中的份额，B 仍比 A 差 0.28 比特。在 25% 时，也就是 $\tau=2$ 的温度采样给它的份额，差距为 0.14 比特，而 A 比只用 A 训练时差了 0.02 比特。继续增加到 50%，B 又改善了 0.11 比特，A 却付出了 0.07 比特，是前面各步加起来的三倍。在 50% 时，这个混合对两种方言一视同仁，所以两者之间 0.035 比特的差异只是单次运行的噪声：换用其他随机种子，它会向任一方向变动约百分之二比特。

A 付出的代价，来自模型无法区分的东西。所有句子中有一半不含这三个不同的词中的任何一个，所以模型常常分不清自己读的是哪种方言。这时它只能把概率分摊在“small”和“wee”、“quiet”和“hush”、“near”和“nigh”之间；它见过的 B 越多，在 A 的文本中给 B 的形式的概率就越大。混合来源是一种交易，价格取决于这些来源有多容易区分。

::: example 方言为何难以区分
当一个名词短语的每个形容词都是另外两个形容词之一时，它既不含“small”也不含“quiet”。名词短语有 $n$ 个形容词的概率是 $\tfrac23(\tfrac13)^n$，所以这种情况发生的概率是 $\sum_n\tfrac23(\tfrac13)^n(\tfrac12)^n=\tfrac23\big/\big(1-\tfrac16\big)=0.8$。一个句子有两个名词短语，并以 $\tfrac34$ 的概率没有 near 短语，near 短语会带来第三个名词短语以及“near”这个词本身。所以一个句子三个词都不含的概率是 $0.8^2\times\tfrac34=0.48$：大约一半的句子没有任何方言标志。
```check
k_np = symbols("k_np", integer=True, nonnegative=True)
none_np = summation(Rational(2, 3)*(Rational(1, 3))**k_np*(Rational(1, 2))**k_np, (k_np, 0, oo))
same(simplify(none_np), Rational(4, 5))
same(none_np**2*Rational(3, 4), Rational(12, 25))
same(Rational(12, 25), Rational(48, 100))
rounds(Rational(5144, 1000), "5.14")
holds(Rational(5144, 1000) > 2*Rational(2500, 1000))
rounds(Rational(2795 - 2515, 1000), "0.28")
rounds(Rational(2660 - 2521, 1000), "0.14")
rounds(Rational(2521 - 2500, 1000), "0.02")
rounds(Rational(2660 - 2554, 1000), "0.11")
rounds(Rational(2589 - 2521, 1000), "0.07")
holds(2589 - 2521 > 3*(2521 - 2500))
rounds(Rational(2589 - 2554, 1000), "0.035")
```
:::

## 重复与合成数据 {#repetition}

混合权重和训练预算共同决定每个来源被看到多少次，即它的**轮数**（epochs）。大来源被看到不到一次，被上采样的小来源则被看到好几次。随着模型变大，高质量文本不够用了，重复就成了要回答的问题。Muennighoff 等（2023）用重复数据训练了数百个模型，发现在大约四轮以内，重复的词元几乎和新词元一样有价值。超过这个范围，每多重复一次，价值就更低一些：有意义的提升一直持续到大约 16 轮，此后收益迅速下降，到 40 轮时重复几乎毫无价值。他们的实验重复的是整个数据集；实践中把同样的经验法则用到混合中的每个来源上，下面的例子就是这样做的。

获得更多文本的另一种办法是生成文本。模型可以写教科书式的讲解、练习、翻译，或对现有文本的改写；主要用这类数据训练的小模型，例如 Microsoft 的 Phi 系列，在同等规模的模型中表现很好。风险在于，生成的文本会继承生成器的错误和盲点，并使分布变窄。Shumailov 等（2024）表明，当每一代模型都用上一代的输出训练时，原始分布的尾部会一代接一代地消失。Gerstgrasser 等（2024）发现，把生成的数据加到真实数据中，而不是用它取代真实数据，可以避免这种崩溃。生成的数据要与真实数据混合使用，并像其他任何来源一样经过过滤、检查数据污染。

::: example 每个来源的轮数
一次 1 万亿词元的训练，70% 取自网页文本，20% 取自代码，10% 取自书籍。网页来源有 2 万亿个词元，代码有 3,000 亿个，书籍有 500 亿个。这次训练看了网页 $0.7\times10^{12}/(2\times10^{12})=0.35$ 轮，代码 0.67 轮，书籍 2 轮。只有书籍被重复，而两轮完全处在重复代价很小的范围之内。
```check
same(Rational(7, 10)*10**12/(2*10**12), Rational(35, 100))
rounds(Rational(2, 10)*10**12/(300*10**9), "0.67")
same(Rational(1, 10)*10**12/(50*10**9), 2)
```
:::

## 文档记录与许可 {#documentation}

模型的行为来自它的数据，所以不知道模型用什么训练，谁也无法评判这个模型。**数据集的数据表**（Datasheets for datasets；Gebru 等，2021）列出了每个数据集都应回答的问题：为什么创建它，它包含什么，如何收集、由谁收集，如何处理，应该和不应该用于什么，如何分发，以及由谁维护。数据卡（data card；Pushkarna 等，2022）以结构化摘要的形式回答类似的问题。对于预训练语料，最起码的记录是一份**清单**（manifest），列出每个组成部分及其来源、快照或日期、许可（licence）、过滤器和词元数（AI 系列模块 8）。

法律问题尚无定论，而且各国不同。版权法决定用一部作品训练是否需要授权；一些司法辖区对文本与数据挖掘设有例外，其中有些允许权利人选择退出（opt-out）。Creative Commons 等许可为再利用附加了条件。网站所有者在 robots.txt 中声明退出。在欧盟，《人工智能法案》（AI Act）现在要求通用模型的提供者按欧盟委员会提供的模板，公开一份训练所用内容的摘要，并制定遵守版权法的政策，其中包括遵守针对文本与数据挖掘的退出。文本中还含有**个人数据**（personal data），例如姓名、住址和电话号码，它们受数据保护法监管，而且模型可能记住并复述它们（模块 16）。无论在哪个司法辖区，良好的做法都是：记录每个组成部分的来源和许可，尊重退出，尽可能删除个人数据，并保存清单，这样以后发现某个组成部分有问题时，就可以把它删除并重新训练模型。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s4) 为一个真实语料设定数据混合和多语言平衡，[其中关于数据来源的一节](../ai/module_08_ZH.html#s2)介绍了语料清单。本系列的模块 10 探讨给定规模的模型应该看多少数据。

## 练习 {#exercises}

:::: exercise 三种语言 {#ex-9-1} ★
三种语言分别占文本的 70%、20% 和 10%。温度为 2 时，它们的采样权重是多少？温度无限增大时，权重会变成多少？
::: solution
平方根分别为 0.837、0.447 和 0.316，归一化后约为 0.523、0.279 和 0.198。随着 $\tau$ 增大，每个 $q_i^{1/\tau}$ 都趋于 1，所以权重都趋于三分之一。
```check
qs = [Rational(7, 10), Rational(2, 10), Rational(1, 10)]
ws9 = [sqrt(q9)/sum(sqrt(q8) for q8 in qs) for q9 in qs]
rounds(ws9[0], "0.523")
rounds(ws9[1], "0.279")
rounds(ws9[2], "0.198")
T_ = symbols("T_", positive=True)
same(limit(Rational(1, 10)**(1/T_), T_, oo), 1)
```
:::
::::

:::: exercise 轮数过多 {#ex-9-2} ★★
一次 2 万亿词元的训练，60% 取自一个 5 万亿词元的网页来源，30% 取自一个 4,000 亿词元的代码来源，10% 取自一部 50 亿词元的百科全书。它对每个来源各看了多少轮？Muennighoff 等人的发现会对哪个份额发出警告？
::: solution
网页为 $1.2\times10^{12}/(5\times10^{12})=0.24$ 轮，代码为 $6\times10^{11}/(4\times10^{11})=1.5$ 轮，百科全书为 $2\times10^{11}/(5\times10^9)=40$ 轮。40 轮远远超过重复几乎没有代价的四轮左右，所以百科全书 10% 的份额大多换不来什么；份额接近 1% 时，就能把它限制在四轮。
```check
same(Rational(6, 10)*2*10**12/(5*10**12), Rational(24, 100))
same(Rational(3, 10)*2*10**12/(400*10**9), Rational(3, 2))
same(Rational(1, 10)*2*10**12/(5*10**9), 40)
same(4*5*10**9/(2*10**12), Rational(1, 100))
```
:::
::::

:::: exercise 重复还是新增？ {#ex-9-3} ★★★
一个团队可以用一个 1,000 亿词元的高质量来源训练，它每个词元的价值是普通网页文本的 1.5 倍；网页文本则要多少有多少。作为一个简单的模型，假设对一个来源的第 $k$ 遍的价值是全新一遍的 $0.9^{k-1}$。比较高质量来源的四轮与它的一轮加 3,000 亿个网页词元，以及八轮与一轮加 7,000 亿个网页词元。这个模型给出什么结论？什么会改变它的答案？
::: solution
以十亿个网页词元为单位，四轮的价值为 $150\times(1+0.9+0.81+0.729)\approx515.9$，而一轮加网页文本为 $150+300=450$：重复胜出。八轮的价值为 $150\times(1-0.9^8)/(1-0.9)\approx854.3$，而一轮加网页文本为 $150+700=850$：大致持平。这个模型本身给出的答案更明确：第 $k$ 遍每个词元的价值相当于 $1.5\times0.9^{k-1}$ 个网页词元，$k\le4$ 时多于一个全新的网页词元，从第五遍起则少于一个，所以 8,000 亿个词元的最佳用法是四轮加 4,000 亿个网页词元，价值 915.9（以十亿个网页词元计）。答案取决于质量之比和重复贬值的速度，这两者都无法事先知道。两者都要在大规模训练之前，用小规模的代理训练来测量。
```check
rq = Rational(9, 10)
rounds(150*sum(rq**k9 for k9 in range(4)), "515.9")
rounds(150*(1 - rq**8)/(1 - rq), "854.3")
same(150 + 700, 850)
holds(150*sum(rq**k9 for k9 in range(12)) < 150 + 1100)
holds(150*sum(rq**k9 for k9 in range(9)) < 150 + 800)
holds(Rational(3, 2)*rq**3 > 1)
holds(Rational(3, 2)*rq**4 < 1)
rounds(150*sum(rq**k9 for k9 in range(4)) + 400, "915.9")
```
:::
::::

## 自测 {#quiz}

```quiz
? 两种语言分别占文本的 90% 和 10%。$\tau=2$ 时，温度采样给它们什么权重？
- [ ] 0.9 和 0.1
- [x] 0.75 和 0.25
- [ ] 0.5 和 0.5
> $\sqrt{0.9}$ 和 $\sqrt{0.1}$，再归一化。

? 关于重复数据，Muennighoff 等人发现了什么？
- [x] 在大约四轮以内，重复的词元几乎和新词元一样有价值
- [ ] 任何重复都会让模型变差
- [ ] 无论重复多少次都无害
> 超过四轮之后，每次重复的价值都会降低：收益持续到大约 16 轮，之后迅速减少。

? 语料为什么需要一份清单？
- [ ] 为了加快训练
- [x] 让任何人都能说清模型用什么训练，并且能删除有问题的组成部分
- [ ] 因为分词器要读取它
> 它记录每个组成部分的来源、日期、许可、过滤器和词元数。
```
