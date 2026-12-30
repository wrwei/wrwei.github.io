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

某种语言占语料词元的 1% 时，按比例采样会让它平均占训练词元的 1%。若为每种语言分配相同权重，语料稀缺的语言就可能反复用到同一批数据。**温度采样**（temperature sampling）可以在两者之间调节。训练序列等长时，以如下概率选取来源 $i$：
$$
p_i=\frac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}},
$$
其中 $q_i$ 是该来源在可用词元中所占的比例，$\tau>0$ 是温度。$\tau=1$ 时恢复原始比例。$\tau$ 越大，各个份额为正的来源的采样概率就越接近均匀分布。[mBERT](https://github.com/google-research/bert/blob/master/multilingual.md) 使用 $1/\tau=0.7$，[XLM-R](https://arxiv.org/abs/1911.02116) 使用 $1/\tau=0.3$。AI 系列模块 8 把指数 $1/\tau$ 记为 $\alpha$。

权重也可以通过学习得到。[DoReMi（Xie 等，2023）](https://arxiv.org/abs/2305.10429) 先用默认配比训练一个小型参考模型，再训练一个小型代理模型。若代理模型在某个领域的损失高于参考模型，就倾向于提高该领域的权重。最后对训练过程中的权重取时间平均，用于大模型训练时的采样。在 The Pile 上，他们的 80 亿参数模型只用基线约 $1/2.6\approx38\%$ 的训练步数，就达到了基线的平均少样本准确率。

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

训练时，每个窗口的 16 次预测都参与计算。评估时，`held_out_bits` 先选出目标词元的对数概率，再用 `[:, 8:]` 做切片。这会缩短哪个轴？每个窗口还剩几次预测？试试 [NumPy 批量计算实验的最后一道自测题](../math/numpy_batches_ZH.html#summary)。

::: compute 混合两种方言
用模块 5 的单块模型，在每种设置下训练 800 步。与模块 7 相同，方言 B 与 A 只有三个词不同。每个训练窗口含 16 个输入词元。先以 0%、2%、10%、25% 或 50% 的概率选取 B，否则选 A，再从该来源的有效起点中均匀抽样。实际比例会随抽样波动。测试时用两种方言分别写出同一批留出句子，只对每个窗口的最后八个预测计分。参照值 2.4648 比特是单独一种方言的熵率，有限样本和有限上下文下的损失未必等于它。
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


def held_out_bits(p, test):                           # the last eight predictions have 9 to 16 context tokens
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
            start = rs.integers(0, len(source) - T)
            rows.append(source[start:start + T + 1])
        rows = np.array(rows)
        g = loss_and_grads(p, rows[:, :-1], rows[:, 1:])
        for name in p:
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            s2[name] = beta2 * s2[name] + (1 - beta2) * g[name] ** 2
            step_size = (m[name] / (1 - beta1 ** step)) / (np.sqrt(s2[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (step_size + (decay * p[name] if p[name].ndim == 2 else 0))
    return held_out_bits(p, ids["A held out"]), held_out_bits(p, ids["B held out"])


print("share of B   bits on A   bits on B   (each dialect's entropy rate is 2.4648)")
for share in (0.0, 0.02, 0.1, 0.25, 0.5):
    on_a, on_b = train(share)
    print(f"{share:10.0%} {on_a:11.3f} {on_b:11.3f}")
```
```output
share of B   bits on A   bits on B   (each dialect's entropy rate is 2.4648)
        0%       2.502       5.217
        2%       2.508       3.043
       10%       2.514       2.795
       25%       2.520       2.660
       50%       2.583       2.561
```
:::

只用 A 训练时，模型在 B 上的损失是每词元 5.22 比特，是 A 上损失的两倍多。共享词表包含“wee”“hush”和“nigh”，但 A 中没有任何位置以它们为预测目标。只需以 2% 的概率采样 B，B 的损失就降到 3.043，而 A 的损失只上升 0.006。假设 B 在抓取数据中占 10%，按这个比例采样时，B 的损失仍比 A 高 0.28 比特。将采样概率提高到 25%，即 $\tau=2$ 对应的比例，差距缩小到 0.14 比特，A 的损失比只用 A 训练时高约 0.02 比特。

从 25% 提高到 50%，B 的损失又降低约 0.10 比特，A 的损失却增加约 0.06 比特，超过此前累计增幅的三倍。此时 B 的损失比 A 低 0.022 比特。采样概率相等并不保证单次训练的损失相同。对这样小的差距下结论前，应改变初始权重、采样种子和留出句子，重复实验。

混合训练的一种潜在代价来自上下文的歧义。单看一句话，近一半的句子没有方言标志。训练窗口虽可跨越多个句子，但若当前可见的前文中没有任何方言线索，模型就得在“small”和“wee”、“quiet”和“hush”或“near”和“nigh”之间分配概率。可以在上下文中加入方言标签，检验这种解释。

::: example 方言为何难以区分
当一个名词短语的每个形容词都是另外两个形容词之一时，它既不含“small”也不含“quiet”。名词短语有 $n$ 个形容词的概率是 $\tfrac23(\tfrac13)^n$，所以这种情况发生的概率是 $\sum_n\tfrac23(\tfrac13)^n(\tfrac12)^n=\tfrac23\big/\big(1-\tfrac16\big)=0.8$。一个句子有两个名词短语，并以 $\tfrac34$ 的概率没有 near 短语，near 短语会带来第三个名词短语以及“near”这个词本身。所以一个句子三个词都不含的概率是 $0.8^2\times\tfrac34=0.48$：大约一半的句子没有任何方言标志。
```check
k_np = symbols("k_np", integer=True, nonnegative=True)
none_np = summation(Rational(2, 3)*(Rational(1, 3))**k_np*(Rational(1, 2))**k_np, (k_np, 0, oo))
same(simplify(none_np), Rational(4, 5))
same(none_np**2*Rational(3, 4), Rational(12, 25))
same(Rational(12, 25), Rational(48, 100))
rounds(Rational(5217, 1000), "5.22")
holds(Rational(5217, 1000) > 2*Rational(2502, 1000))
rounds(Rational(2795 - 2514, 1000), "0.28")
rounds(Rational(2660 - 2520, 1000), "0.14")
rounds(Rational(2520 - 2502, 1000), "0.02")
rounds(Rational(2660 - 2561, 1000), "0.10")
rounds(Rational(2583 - 2520, 1000), "0.06")
holds(2583 - 2520 > 3*(2520 - 2502))
rounds(Rational(2583 - 2561, 1000), "0.022")
```
:::

## 重复与合成数据 {#repetition}

某个来源预计提供的训练词元数除以该来源的可用词元数，得到等效**训练轮数**（epochs）。有放回采样时，即使等效轮数为一，也可能重复抽到一些段落而漏掉另一些。[Muennighoff 等（2023）](https://arxiv.org/abs/2305.16264) 发现，在约四轮以内，重复使用数据通常与使用新数据的收益相近。继续重复时，边际收益逐步下降，在他们的实验中，到 40 轮时再训练一轮的收益已经很小。他们重复的是整个数据集。这条经验是否适用于混合语料中的某个来源，还需要验证。

模型可以生成练习、讲解和译文，也可能重复错误或遗漏罕见情形。[Shumailov 等（2024）](https://www.nature.com/articles/s41586-024-07566-y) 发现，反复使用上一代模型生成的数据训练下一代时，原始分布中的尾部样本会逐渐消失。[Gerstgrasser 等（2024）](https://arxiv.org/abs/2404.01413) 在实验中保留原始数据，并逐代累积合成样本，避免了模型崩溃。这不保证任意配比都有效。应记录来源、核验生成内容并筛查与评测数据的重叠。

::: example 每个来源的轮数
一次 1 万亿词元的训练，70% 取自网页文本，20% 取自代码，10% 取自书籍。网页来源有 2 万亿个词元，代码有 3,000 亿个，书籍有 500 亿个。这次训练看了网页 $0.7\times10^{12}/(2\times10^{12})=0.35$ 轮，代码 0.67 轮，书籍 2 轮。只有书籍的分配量超过了可用总量，因此只有书籍一定需要重复使用。
```check
same(Rational(7, 10)*10**12/(2*10**12), Rational(35, 100))
rounds(Rational(2, 10)*10**12/(300*10**9), "0.67")
same(Rational(1, 10)*10**12/(50*10**9), 2)
```
:::

## 文档记录与许可 {#documentation}

训练数据记录有助于解释模型的行为。**数据集的数据表**（Datasheets for datasets；Gebru 等，2021）列出了每个数据集都应回答的问题：为什么创建它，它包含什么，如何收集、由谁收集，如何处理，应该和不应该用于什么，如何分发，以及由谁维护。数据卡（data card；Pushkarna 等，2022）以结构化摘要的形式回答类似的问题。对于预训练语料，最起码的记录是一份**清单**（manifest），列出每个组成部分及其来源、快照或日期、许可（licence）、过滤器和词元数（AI 系列模块 8）。

分别记录许可条款、适用的法律例外、采集限制和权利保留声明。各司法辖区的要求有所不同。[爬虫排除协议](https://www.rfc-editor.org/rfc/rfc9309.html) 向爬虫传递抓取规则。允许抓取本身不意味着允许用于训练或再分发。

例如，[欧盟《人工智能法案》第 53 条第 1 款（c）和（d）项](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-53) 要求适用该条的通用人工智能模型提供者制定遵守欧盟版权法的政策，包括识别并遵守与文本和数据挖掘有关的权利保留声明，并按照[欧盟人工智能办公室的模板](https://digital-strategy.ec.europa.eu/en/library/explanatory-notice-and-template-public-summary-training-content-general-purpose-ai-models) 公开足够详细的训练内容摘要。[第 111 条第 3 款](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-111) 规定，对 2025 年 8 月 2 日之前投放市场的模型，提供者须在 2027 年 8 月 2 日前履行相应义务。

还应检查模型可能记住的**个人数据**，如姓名、地址和电话号码（模块 16）。尽量减少采集，遵守适用限制，确保每个组成部分的版本可追溯。从今后的训练中移除某一来源，并不会消除它对现有模型权重的影响。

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
网页为 $1.2\times10^{12}/(5\times10^{12})=0.24$ 轮，代码为 $6\times10^{11}/(4\times10^{11})=1.5$ 轮，百科全书为 $2\times10^{11}/(5\times10^9)=40$ 轮。百科全书的 40 轮值得关注。可将其份额降至 1%，即四轮，并在留出数据上比较两种配比的得失。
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
> 在这组实验中，继续重复的边际收益逐渐下降。具体效果取决于语料和模型。

? 语料为什么需要一份清单？
- [ ] 为了加快训练
- [x] 让任何人都能说清模型用什么训练，并且能删除有问题的组成部分
- [ ] 因为分词器要读取它
> 它记录每个组成部分的来源、日期、许可、过滤器和词元数。
```
