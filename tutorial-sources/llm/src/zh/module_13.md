---
title: 评估基座模型
part: 5
minutes: 80
needs: 模块 1 和 5；标准误与配对比较（[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html)）
lead: 衡量基座模型能做什么，以及你对这个数字能有多大把握。
goals:
  - 按对数似然给多项选择题打分，做或不做长度归一化
  - 为基准得分给出置信区间：1,000 道题上得 70%，95% 区间为 ±2.8 个百分点
  - 在同一批题目上比较两个模型，并识别得分误导人的其他方式
---

## 留出损失与少样本提示词 {#prompts}

衡量基座模型（base model）的第一个指标是它在留出文本上的损失；分词器（tokenizer）不同时，以每字节比特数计（模块 1）。这个损失随规模平稳下降（模块 10），大多数能力也随之提高，但它说明不了模型能完成哪些任务。为此，要用**基准**（benchmark）来测试模型：基准是一组答案已知的题目。例如，MMLU（Hendrycks 等，2021）包含 57 个科目的四选一题目，从初等数学到法律。

基座模型没有受过遵循指令的训练，所以要通过续写来测试它。**少样本**（few-shot）提示词（prompt）先给出几个已解答的示例，再给出题目，然后让模型接着写下去；零样本（zero-shot）提示词只给出题目。答案简短的题目，可以先生成文本再检查来打分：GSM8K 是一套小学数学应用题，它检查的就是每个回答最后给出的那个数。多项选择题通常不必生成任何东西就能打分，办法是看模型认为哪个答案最可能。

一些细小的选择就会改变得分：提示词的格式，示例的数量和选取，以及答案的打分方式。许多论文所用的评估框架的开发者（Biderman 等，2024）和 [OLMES 标准](https://arxiv.org/abs/2406.08446)的制定者（Gu 等，2024）都发现，这类选择会让结果相差好几个百分点，足以改变模型的排名。得分旁边如果没有写明确切的设置，就没有多大意义。

## 给答案打分 {#scoring}

要给一道多项选择题打分，就把每个答案接在提示词后面，像模块 1 那样把它各个词元（token）的对数概率加起来，得到这个答案的对数似然（log-likelihood）。模型选中的是对数似然最大的答案。这种做法偏向短答案，因为每个词元都要花掉一些对数概率，一个长的正确答案可能输给一个短的错误答案。**长度归一化**（length normalisation）把每个答案的对数似然除以它的词元数，或者除以它的字符数，后者不依赖于分词器。另一种补救办法是把每个答案的概率除以它在一个中性提示词（例如“Answer:”）之后的概率，用这个中性提示词代替题目，这样，本来就很可能出现的答案便占不到便宜（Holtzman 等，2021）。按上述任何一种规则给答案本身的文本打分，都适合小模型。对较大的模型，还可以把标为 A 到 D 的选项给它看，让它回答字母；对于每个模型在每项任务上的表现，OLMES 取两种格式中较高的得分，并不逐题择优。

::: example 三种打分方式
一道题有两个答案。“cat”是一个词元，对数概率为 $-2.0$；“the small cat”是三个词元，对数概率之和为 $-4.5$。按总对数概率，模型选“cat”，因为 $-2.0>-4.5$。按每词元平均，它选“the small cat”，$-1.5$ 对 $-2.0$。按每字符平均（空格也计入），它同样选“the small cat”：$-4.5/13\approx-0.35$ 对 $-2.0/3\approx-0.67$。
```check
same(Rational(-45, 10)/3, Rational(-3, 2))
holds(Rational(-2, 1) > Rational(-45, 10))
holds(Rational(-45, 10)/3 > Rational(-2, 1)/1)
same(len("the small cat"), 13)
rounds(Rational(-45, 10)/13, "-0.35")
rounds(Rational(-2, 1)/3, "-0.67")
```
:::

## 有多大把握 {#sure}

在一套固定的基准题上，给定答卷的得分是确定的。要把结果推广到更大的题目总体，先假设每道题都从这个总体中独立抽取。若模型答对随机抽取的一道题的概率为 $p$，它在 $n$ 道题上的准确率的**标准误**（standard error）为
$$
\mathrm{SE}=\sqrt{\frac{p(1-p)}{n}},
$$
用观测得分代替 $p$ 就能估计标准误。用估计值计算得分加减 $1.96\,\mathrm{SE}$，得到近似的 95% 置信区间。在 0% 或 100% 附近，这个简单的区间会失效，到 100% 时它的宽度缩为零。动手计算中用到的 **Wilson 区间**则不会这样：它保留所有这样的准确率 $p$，其自身的区间 $p\pm1.96\sqrt{p(1-p)/n}$ 包含观测到的得分。在 $n$ 道题上一题不错时，它从 $1/(1+1.96^2/n)$ 延伸到 1。

::: example 得分的区间
某个模型在 1,000 道题上得 70%。它的标准误为 $\sqrt{0.7\times0.3/1000}\approx0.0145$，所以 95% 区间为 $\pm1.96\times0.0145\approx\pm2.8$ 个百分点，即 67.2% 到 72.8%。在 100 道题上，同样的得分是 $\pm9.0$ 个百分点。600 道题全对时，简单区间的宽度为零，Wilson 区间则是从 $1/(1+1.96^2/600)\approx99.4\%$ 到 100%。
```check
se_ = sqrt(Rational(7, 10)*Rational(3, 10)/1000)
rounds(se_, "0.0145")
rounds(Rational(196, 100)*se_*100, "2.8")
rounds(70 - Rational(196, 100)*se_*100, "67.2")
rounds(Rational(196, 100)*sqrt(Rational(21, 100)/100)*100, "9.0")
rounds(100/(1 + Rational(196, 100)**2/600), "99.4")
```
:::

在同一批题目上，逐题用第一个模型的正误指标减去第二个模型的正误指标。只有第一个模型答对的 $a$ 道题差值为 1，只有第二个模型答对的 $b$ 道题差值为 $-1$，其余都为 0，即使两者给出的错误答案不同。差值的均值为 $(a-b)/n$，平方的均值为 $(a+b)/n$。用平方的均值减去均值的平方，再除以 $n$，就能估计均值的方差。开方得到标准误的估计值 $\sqrt{a+b-(a-b)^2/n}\,/\,n$。当两个模型的正误指标正相关时，配对比同样大小的独立样本更精确。检验两者的准确率是否相等，尤其是一对一错的题很少时，可用 McNemar 精确检验（[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#paired)）。

::: example 配对证据
两个模型回答 1,000 道题：第一个答对 720 道，第二个答对 700 道。它们在 100 道题上有分歧：只有第一个答对的有 60 道，只有第二个答对的有 40 道。如果当作两个独立的样本，2 个百分点之差的标准误为 $\sqrt{(0.72\times0.28+0.7\times0.3)/1000}\approx0.0203$，其 95% 区间为 $\pm4.0$ 个百分点，包含零。按配对计算，标准误为 $\sqrt{100-20^2/1000}/1000\approx0.0100$，区间为 $\pm2.0$ 个百分点，从 0.04 到 3.96：刚好高于零。配对让不确定性减半。

结论对方法很敏感。若两者准确率相等，在已知有 100 道题一对一错的条件下，第一个模型胜出的题数服从成功概率为一半的二项分布。胜出不超过 40 道或至少 60 道的双侧精确概率约为 0.0569，略高于 0.05。正态近似区间和精确检验给出的判断恰好落在阈值两侧。
```check
se_unpaired = sqrt((Rational(72, 100)*Rational(28, 100) + Rational(7, 10)*Rational(3, 10))/1000)
rounds(se_unpaired, "0.0203")
rounds(Rational(196, 100)*se_unpaired*100, "4.0")
se_paired = sqrt(60 + 40 - Rational(20**2, 1000))/1000
rounds(se_paired, "0.0100")
rounds((Rational(20, 1000) - Rational(196, 100)*se_paired)*100, "0.04")
rounds((Rational(20, 1000) + Rational(196, 100)*se_paired)*100, "3.96")
rounds(2*sum(binomial(100, k) for k in range(41))/2**100, "0.0569")
```
:::

测试题可能出现在训练数据中（模块 8），参考答案也可能有错。[Gema 等（2024）](https://arxiv.org/abs/2406.04127)检查了 MMLU 中的一批病毒学题目，发现其中有 57% 存在错误。这个比例仅针对受检的那批题。四选一时，均匀随机猜测的平均得分为 25%。在许多提示词或多次运行中只报告最好的结果，会抬高得分。围绕同一篇文章出的几道题还可能彼此相关。[Miller（2024）](https://arxiv.org/abs/2411.00640)说明了如何把这些题分组来估计标准误。

::: compute 用两种方式给测试打分
训练模块 5 的单块模型和双块模型。用合成语言出一套 600 道题的测试：给定动词之前的词，四个结尾中哪一个正确？正确的结尾是句子本身的动词和宾语；另外三个用单复数错误的动词，再接一个新的宾语，宾语的长度由文法决定。按总对数概率和按每词元平均分别给每个结尾打分，并给每个准确率一个 95% 区间。然后在同一批题目上比较两种打分方式，以及两个模型。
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
    starts = rs.integers(0, len(ids) - T, size)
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


models = {"one block": train_model(1), "two blocks": train_model(2)}

# The test: after the words before the verb, which of four endings is right? The right one keeps the
# sentence's verb and object; the three others take a verb of the wrong number and a new object.
qrng = random.Random(7)
questions = []
while len(questions) < 600:
    s = sentence(qrng)
    at = next(i for i, w in enumerate(s) if any(w in pair for pair in VERBS))
    plural = s[at] in [pl for _, pl in VERBS]
    options = [s[at:]]
    for _ in range(3):
        wrong = [qrng.choice(VERBS)[not plural]]
        noun_phrase(qrng, wrong)
        options.append(wrong + ["."])
    if 1 + at + max(map(len, options)) <= T:             # everything fits in the context window
        questions.append((s[:at], options))


def option_scores(p, context, option):
    """The option's total log-probability after the context, and its number of tokens."""
    ids = [index[w] for w in ["."] + context + option]
    logp, _ = forward(p, np.array([ids]))
    return sum(logp[0, t - 1, ids[t]] for t in range(len(ids) - len(option), len(ids))), len(option)


def wilson(k, n, z=1.96):                             # a 95% interval for a proportion k/n
    centre = (k / n + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half


n, near = len(questions), np.array(["near" in c for c, _ in questions])
right = {}
for name, p in models.items():
    scores = [[option_scores(p, c, o) for o in opts] for c, opts in questions]
    right[name, "sum"] = np.array([np.argmax([t for t, _ in sc]) == 0 for sc in scores])
    right[name, "per token"] = np.array([np.argmax([t / k for t, k in sc]) == 0 for sc in scores])
    if name == "two blocks":
        example = next(i for i in range(n) if right[name, "per token"][i] and not right[name, "sum"][i])
        example_scores = scores[example]
print(f"{n} questions with 4 endings each; {near.sum()} have a near phrase before the verb")
print("model       scoring     accuracy   95% interval   after a near phrase")
for (name, how), r in right.items():
    low, high = wilson(r.sum(), n)
    print(f"{name:11s} {how:9s}   {r.mean():8.3f}   {low:.3f}-{high:.3f}   {r[near].mean():.3f}")


def paired(a, b):
    """Difference in accuracy of a over b on the same questions, with a 95% interval."""
    only_a, only_b = int((a & ~b).sum()), int((b & ~a).sum())
    diff = (only_a - only_b) / n
    se = math.sqrt(only_a + only_b - (only_a - only_b) ** 2 / n) / n
    return only_a, only_b, diff, diff - 1.96 * se, diff + 1.96 * se


for a, b in ((("two blocks", "per token"), ("two blocks", "sum")), (("two blocks", "per token"), ("one block", "per token"))):
    only_a, only_b, diff, low, high = paired(right[a], right[b])
    print(f"{' '.join(a)} against {' '.join(b)}:")
    print(f"  right only by the first {only_a}, only by the second {only_b}")
    print(f"  difference {diff:.3f}, 95% interval {low:.3f} to {high:.3f}")
context, options = questions[example]
print("a question the two scorings answer differently, after:", " ".join(context))
for option, (total, k) in zip(options, example_scores):
    print(f"  {' '.join(option):32s} total {total:6.2f} nats, per token {total / k:6.2f}")
```
```output
600 questions with 4 endings each; 142 have a near phrase before the verb
model       scoring     accuracy   95% interval   after a near phrase
one block   sum            0.850   0.819-0.876   0.521
one block   per token      0.918   0.894-0.938   0.655
two blocks  sum            0.938   0.916-0.955   0.937
two blocks  per token      1.000   0.994-1.000   1.000
two blocks per token against two blocks sum:
  right only by the first 37, only by the second 0
  difference 0.062, 95% interval 0.042 to 0.081
two blocks per token against one block per token:
  right only by the first 49, only by the second 0
  difference 0.082, 95% interval 0.060 to 0.104
a question the two scorings answer differently, after: the bee
  follows the red red dog .        total -10.47 nats, per token  -1.74
  follow a bee .                   total  -9.72 nats, per token  -2.43
  like some red dogs .             total -12.41 nats, per token  -2.48
  like a quiet small frog .        total -15.30 nats, per token  -2.55
```
:::

每个错误结尾的动词单复数都不对，所以单凭主谓一致就能选对每道题。这里的得分还取决于宾语。按每词元平均打分，双块模型 600 道题全对，按总对数概率打分则错了 37 道。打印的例子中，较短的结尾“follow a bee .”虽然动词有误，总分却更高。归一化后，更长且符合语法的选项占了上风。

在 142 道带 near 短语的题目中，按每词元平均打分，单块模型答对 93 道（65.5%），高于随机猜测的 25%。这里答错的 49 道题正好解释了整个测试中两者相差的 8.2 个百分点。双块模型的 Wilson 区间为 0.994 到 1。即使这次全对，在同一生成器给出的新题上，错误率仍可能在 0.6% 左右。

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 18](../ai-maths/module_18_ZH.html#standard-error) 推导标准误和[配对比较](../ai-maths/module_18_ZH.html#paired)。[AI 系列模块 7](../ai/module_07_ZH.html#s12) 说明如何评估关于模型的一项声明，[AI 系列模块 9](../ai/module_09_ZH.html#s12) 评估经过后训练的模型。

## 练习 {#exercises}

:::: exercise 一个区间 {#ex-13-1} ★
某个模型在一个由 400 道四选一题目组成的基准上得 55%。给出它准确率的 95% 区间。它明显好于随机猜测吗？
::: solution
$\mathrm{SE}=\sqrt{0.55\times0.45/400}\approx0.0249$，所以区间为 $\pm1.96\times0.0249\approx\pm4.9$ 个百分点，即 50.1% 到 59.9%。在四个选项中随机猜测得 25%，远低于这个区间，所以这个模型明显好于随机猜测，只是它的确切准确率上下各有约五个百分点的不确定性。
```check
se1 = sqrt(Rational(55, 100)*Rational(45, 100)/400)
rounds(se1, "0.0249")
rounds(Rational(196, 100)*se1*100, "4.9")
rounds(55 - Rational(196, 100)*se1*100, "50.1")
rounds(55 + Rational(196, 100)*se1*100, "59.9")
```
:::
::::

:::: exercise 哪个答案胜出 {#ex-13-2} ★★
一道题有三个答案，各答案词元的对数概率如下：A 为 $(-1.2,-0.4)$；B 为 $(-0.9)$；C 为 $(-0.5,-0.6,-0.7)$。按总对数概率打分选哪个答案？按每词元平均打分又选哪个？
::: solution
总和分别为 $-1.6$、$-0.9$ 和 $-1.8$，所以按总和选 B，也就是最短的那个。每词元平均分别为 $-0.8$、$-0.9$ 和 $-0.6$，所以按每词元平均是 C 胜出：它最长，但它的每个词元都比 B 唯一的那个词元更可能。
```check
A13, B13, C13 = [Rational(-12, 10), Rational(-4, 10)], [Rational(-9, 10)], [Rational(-5, 10), Rational(-6, 10), Rational(-7, 10)]
totals = [sum(x) for x in (A13, B13, C13)]
same(totals, [Rational(-16, 10), Rational(-9, 10), Rational(-18, 10)])
same(max(range(3), key=lambda i: totals[i]), 1)
means = [sum(x)/len(x) for x in (A13, B13, C13)]
same(means, [Rational(-8, 10), Rational(-9, 10), Rational(-6, 10)])
same(max(range(3), key=lambda i: means[i]), 2)
```
:::
::::

:::: exercise 需要多少道题 {#ex-13-3} ★★★
两个准确率都在 70% 左右的模型，预计相差 2 个百分点，并在 10% 的题目上有分歧。如果每个模型各在自己的一套题目上打分，需要多少道题，才能使它们之差的 95% 区间半宽为 2 个百分点？如果两者在同一批题目上打分，又需要多少道？为什么这样宽的区间还不足以让人相当有把握地检测出这个差异？
::: solution
在不同的题目集上，差的方差为 $2\times0.7\times0.3/n$，所以由 $1.96\sqrt{0.42/n}=0.02$ 得 $n=0.42\times(1.96/0.02)^2\approx4{,}034$，每个模型各需这么多道题。在同一批题目上，方差约为 $(d-\delta^2)/n$，其中分歧率 $d=0.1$，差 $\delta=0.02$，所以 $n=0.0996\times(1.96/0.02)^2\approx957$：配对后每个模型只需要原来约四分之一的题目。真实差异为 2 个百分点时，以它为中心、半宽为 2 个百分点的区间正好碰到零，所以有一半的时候，测得的差异并不显著。要有 80% 的机会检测出这个差异，半宽必须是差异的 $1.96/(1.96+0.84)\approx0.7$ 倍，这又需要大约两倍的题目。
```check
rounds(Rational(42, 100)*(Rational(196, 100)/Rational(2, 100))**2, "4033.7")
same(ceiling(Rational(42, 100)*(Rational(196, 100)/Rational(2, 100))**2), 4034)
rounds((Rational(1, 10) - Rational(2, 100)**2)*(Rational(196, 100)/Rational(2, 100))**2, "956.6")
same(ceiling((Rational(1, 10) - Rational(2, 100)**2)*(Rational(196, 100)/Rational(2, 100))**2), 957)
rounds(Rational(196, 100)/(Rational(196, 100) + Rational(84, 100)), "0.7")
rounds(((Rational(196, 100) + Rational(84, 100))/Rational(196, 100))**2, "2.04")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么按总对数概率给答案打分可能偏向错误答案？
- [x] 每个词元都要花掉对数概率，所以短的错误答案可能胜过长的正确答案
- [ ] 长答案总是错的
- [ ] 模型无法计算多于一个词元的概率
> 除以词元数或字符数，可以减轻对长度的惩罚。

? 某个模型在 1,000 道题上得 70%。它的 95% 区间大约是多少？
- [ ] ±0.5 个百分点
- [x] ±2.8 个百分点
- [ ] ±10 个百分点
> $1.96\sqrt{0.7\times0.3/1000}\approx0.028$。

? 为什么要在同一批题目上比较两个模型？
- [ ] 这会让两个模型都更准确
- [x] 两者都答对或都答错的题目对差值的贡献为零，配对往往能提高精度
- [ ] 这样就不再需要置信区间
> 每个模型的题量相同时，正误指标正相关会降低标准误。只看两者答题结果是否一致还不够。两个准确率均为 90% 的模型如果错题完全不重叠，即使有 80% 的题都答对了，正误指标仍然负相关。
```
