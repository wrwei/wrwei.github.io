---
title: 一次预训练的全过程
part: 6
minutes: 90
needs: 模块 9、11 和 12
lead: 跟随一次预训练从第一步走到最后一个检查点，用小规模实验为它挑选数据，并让它在故障中坚持运行下去。
goals:
  - 列出一次现代训练的各个阶段，从预热到在高质量数据上退火，再到检查点平均，以 Llama 3、OLMo 2 和 DeepSeek-V3 的做法为例
  - 用小规模训练评判数据：从在训练到一半的模型上做的退火测试，到对约 80% 的语料对给出与 10 亿参数模型相同排序的小模型
  - 用 Young 规则 $\sqrt{2\delta M}$ 设定检查点间隔：按 Llama 3 每 3.1 小时中断一次的频率，保存一次需要一分钟时，间隔为 19 分钟
---

一次预训练（pretraining）是本系列各部分交汇的地方：模块 7 到 9 的数据，模块 10 的预算，模块 11 的调度和 batch，模块 12 的稳定性措施和账单，模块 17 的解码器，以及模块 19 的长上下文。一次训练是否物有所值，取决于三件事：各个阶段的顺序，开始之前用小规模实验为它挑选的数据，以及它如何挺过每隔几小时就会打断它的故障。

## 训练的各个阶段 {#stages}

许多大规模训练会组合以下四个阶段。**预热**时逐渐提高学习率，往往也增大批量。**主阶段**在广泛的混合数据上花掉大部分算力。**退火**时降低学习率，有时也调整数据配比，例如 OLMo 2 的**中期训练**。**长上下文阶段**可以放在最终衰减之前或之后，也可以省略。下表比较三份技术报告中的调度方案。M、B、T 分别表示百万、十亿和万亿。

| 阶段 | Llama 3 405B | OLMo 2 7B | DeepSeek-V3 |
|---|---|---|---|
| 预热 | 8,000 步 | 2,000 步 | 2,000 步 |
| 主阶段 | 余弦衰减，120 万步 | 余弦衰减，约 4T 个词元 | 先恒定，再余弦衰减 |
| 最终衰减 | 论文写作 40M 个词元，降到 0 | 每条分支 50B 个词元，降到 0 | 500B 个词元，低学习率 |
| 长上下文 | 8K 到 128K，800B 个词元 | 无 | 4K 到 128K，2,000 步 |
| 最终权重 | 检查点的平均 | 三次训练的平均 | 未说明 |

[Llama 3 405B](https://arxiv.org/html/2407.21783v3) 的峰值学习率为 $8\times10^{-5}$，每批词元数从 4M 增至 8M，再到 16M。团队提高了数学和非英语文本的占比，后来又用约 800B 个词元把上下文从 8K 扩展到 128K。这个用量**相当于**引言所列常规预训练预算 15.6T 的 5.1%。之后，团队把学习率线性降至零，提高选定数据的采样权重，并对检查点取平均。要留意单位。论文第 3.4.3 节写的是 40M 个词元，按每批 16M 算仅为 2.5 批，因此这段时长存疑。下文另一个用较小模型做的数据实验用了 40B 个词元。

[OLMo 2 7B](https://arxiv.org/html/2501.00656v2) 展示了两种词元计数方式。团队从训练了 3.90T 个词元（表 9 约写为 4T）的同一检查点出发，按三种不同顺序分别用 Dolmino Mix 1124 训练 50B 个词元，再对三条分支的权重取平均。沿任一条路径看，模型见过 3.95T 个词元。把共享的前段算一次，再加上三条分支，总训练量为 4.05T，其中中期训练用了 150B，占 3.7%。GSM8K 从 24.1 升至 67.5，MMLU 从 59.8 升至 63.7。混合数据包含 GSM8K 训练样本，仅凭这组比较无法分离数据、学习率衰减和权重平均各自的作用。

[DeepSeek-V3](https://arxiv.org/html/2412.19437v1) 预热至 $2.2\times10^{-4}$，保持这个学习率直到累计训练量达到 10T。随后用 4.3T 个词元衰减至 $2.2\times10^{-5}$，维持 333B 个词元，最后 167B 个词元用 $7.3\times10^{-6}$。在最初 469B 个词元中，每批序列数从 3,072 增至 15,360。此后以最终学习率再训练两个阶段，各 1,000 步，把窗口先后扩展到 32K 和 128K。团队还在 CPU 内存中维护权重的指数移动平均，用于估计衰减后的性能。

::: example DeepSeek-V3 各阶段的词元数和小时数
主阶段的一步含 15,360 个 4,096 词元的序列，共 6,290 万个词元；长上下文阶段的一步也是如此：先是 1,920 个 32,768 词元的序列，然后是 480 个 131,072 词元的序列。因此，2,000 个长上下文步共 1,260 亿个词元，占预训练 14.8 万亿个词元的 0.85%。它们用了 119,000 GPU 小时，占预训练 2,664,000 GPU 小时的 4.5%。按预训练每万亿词元 180,000 GPU 小时计，它们本应只用约 22,600 GPU 小时，所以一个长上下文词元的成本是一个预训练词元的 5.3 倍。预热和峰值学习率阶段合计覆盖约 68% 的预训练词元，余弦衰减阶段占 29%，最后的 3.4% 使用两个较低的学习率。
```check
step_ = 15360*4096
same(step_, 1920*32768)
same(step_, 480*131072)
rounds(step_/Rational(10**6), "62.9")
long_ = 2*1000*step_
rounds(long_/Rational(10**9), "126")
rounds(long_/(Rational(148, 10)*10**12)*100, "0.85")
rounds(Rational(119000, 2664000)*100, "4.5")
same(Rational(2664000, 148)*10, 180000)
rounds(180000*long_/Rational(10**12)/100, "226")
rounds(119000/(180000*long_/Rational(10**12)), "5.3")
rounds(Rational(100, 148)*100, "68")
rounds(Rational(43, 148)*100, "29")
rounds(Rational(5, 148)*100, "3.4")
same(10 + Rational(43, 10) + Rational(5, 10), Rational(148, 10))
rounds(Rational(800, 15600)*100, "5.1")
same(Rational(40*10**6, 16*10**6), Rational(5, 2))
same(Rational(390, 100) + 3*Rational(50, 1000), Rational(405, 100))
same(Rational(390, 100) + Rational(50, 1000), Rational(395, 100))
rounds(Rational(150, 4050)*100, "3.7")
```
:::

退火同时做两件事。第一件是模块 11 讲过的：学习率高时，权重在极小值附近抖动，降低学习率让它们停稳下来，所以衰减一开始，损失就迅速下降。[MiniCPM](https://arxiv.org/abs/2404.06395)（Hu 等，2024）发现，在 10% 的词元上衰减就足以得到最好的结果，在 2.5% 的词元上衰减则太短。OLMo 2 的团队比较了从 $3\times10^{-4}$ 到 $1.2\times10^{-3}$ 的峰值学习率。衰减到零时，峰值较高的训练收益更大，但“恰好等于预训练变差的量”，最终所有训练的训练损失都几乎相同。

第二件事与数据有关。MiniCPM 的团队认为，衰减期间损失下降最快，这时看到的数据最重要；而且一个小的高质量数据集如果分散在整个训练中，就得重复许多次。MiniCPM 让一个 24 亿参数的模型在混入了高质量数据和指令数据的预训练数据上衰减，经过同样的微调后，它在 MMLU 上得 50.9，在 GSM8K 上得 42.3；只在预训练数据上衰减时，则分别为 44.6 和 27.7。[Blakeney 等人](https://arxiv.org/abs/2406.03476)（2024）用 1 万亿个词元训练了一个 70 亿参数的模型，在最后 20% 的训练中去掉了规模很大、只经过轻度过滤的 Common Crawl 部分，并把领域专用数据和代码各提高到 35%：MMLU 提高了 6.90 个百分点，GSM8K 提高了 8.26 个百分点，代码基准 HumanEval 提高了 6.17 个百分点。最好的区段长度是整个训练的 10% 到 20%。MMLU 在 10% 时达到最高，他们所有任务的平均分在 20% 时达到最高；再长下去，数学和代码继续提高，通用能力却随之下降。收益可能随规模缩小：在 GSM8K 和 MATH 的训练集上退火，使一个 Llama 3 8B 模型的验证得分分别提高了 24.0% 和 6.4%，对 405B 模型却几乎没有影响。Llama 3 自己的退火数据排除了常见基准的训练集。

衰减开了头，平均来收尾。Llama 3 对退火阶段的检查点取平均。OLMo 2 对从同一个检查点出发、数据顺序不同的三次中期训练取平均，它称之为**模型汤**（souping）。在六个候选混合上，这个平均在通用基准上每次都至少和最好的单次训练一样好，在 GSM8K 的 200 道题样本上，六次中有五次如此。Sanyal 等（2023）对以高学习率训练的 GPT-2 规模的模型，取其最近五个彼此相隔一段距离的检查点做平均，发现平均的作用就像衰减。他们的 1.25 亿参数模型在 70,000 步后的留出损失从 2.963 降到 2.917，而且收益随学习率增大而增大，在一定范围内也随检查点间隔的增大而增大。Hägele 等（2024）发现，沿着恒定学习率的训练取平均能明显降低损失，但与真正的衰减仍有差距。**检查点平均**（checkpoint averaging）之所以有效，原因与衰减相同：在极小值附近，相距足够远的检查点几乎独立地散布在它周围，$k$ 个检查点的平均的方差约为它们的 $1/k$，因而多出的损失也约为它们的 $1/k$（练习 20.3）。下面的动手计算把退火的这两件工作分开。

::: compute 一次训练的五种收尾方式
用模块 5 的 20,000 条训练句子制作一份有噪声的网页文本：把其中五分之一变成词语沙拉（word salad），即打乱它们的词，只把句号留在末尾；模块 7 的基于规则的过滤器会放过这种词语沙拉。再制作一个由 5,000 条新句子组成的小而干净的来源。训练模块 5 的双块模型 1,000 步，前 800 步以模块 5 的恒定学习率在网页文本上训练。从第 800 步的状态出发，以四种方式收尾：(a) 以同样的恒定学习率继续在网页文本上训练；(b) 学习率在最后 200 步内线性降到零，仍在网页文本上训练；(c) 同样的衰减，但只用干净文本，即一次退火；(e) 同样的衰减，用一半干净、一半网页的 batch。(d) 对 (a) 从第 820 步起每 20 步保存的十个检查点取平均。在模块 5 的留出句子上给每个模型打分：既用干净的版本，也用以同样方式打乱了五分之一的版本；还按 near 短语之后动词概率落在正确单复数上的份额打分，并按它在干净文本上句首词、动词和其余词处的损失打分。三个随机种子各自决定初始权重和 batch。与模块 5 的代码相比，新的部分是：数据，在网页文本上和按词的种类打分，把训练分成主阶段和收尾，把 AdamW 写成函数，以及平均；主谓一致测试只保留了 near 短语那一半。模型及其梯度没有变，所以省去了梯度检验和采样。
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
SHUFFLED = 0.2                                        # share of web sentences whose words are shuffled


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


def web_text(sentences, rng):
    """Shuffle the words of a share SHUFFLED of the sentences, keeping each full stop at the end."""
    out, shuffled = [], 0
    for s in sentences:
        if rng.random() < SHUFFLED:
            s, shuffled = rng.sample(s[:-1], len(s) - 1) + ["."], shuffled + 1
        out += s
    return out, shuffled


rng = random.Random(0)
train_sentences = [sentence(rng) for _ in range(20000)]   # Module 5's training and held-out text
test_sentences = [sentence(rng) for _ in range(2000)]
noise = random.Random(1)
web, n_shuffled = web_text(train_sentences, noise)    # the large, noisy source
clean = [w for _ in range(5000) for w in sentence(noise)]  # a small, clean source
web_test, _ = web_text(test_sentences, noise)         # the held-out sentences, made noisy the same way
words = sorted(set(w for s in train_sentences for w in s))
index = {w: i for i, w in enumerate(words)}
ids = {name: np.array([index[w] for w in ws]) for name, ws in
       dict(web=web, clean=clean, test=[w for s in test_sentences for w in s], web_test=web_test).items()}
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
    starts = rs.integers(0, len(ids) - T, size)       # last valid start is len(ids) - T - 1
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


def windows(ids):
    n = (len(ids) - 1) // T
    return ids[:n * T].reshape(n, T), ids[1:n * T + 1].reshape(n, T)


HX, HY = windows(ids["test"])                         # Module 5's held-out text, clean
WX, WY = windows(ids["web_test"])                     # the same sentences, a fifth of them shuffled
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p, X, Y):                           # targets with 9 to 16 preceding tokens
    logp, _ = forward(p, X)
    return -np.take_along_axis(logp, Y[..., None], -1)[:, 8:].mean() / math.log(2)


def agreement_after_near(p):
    """Average share of the verb probability on the right number when a near phrase precedes the verb."""
    logp, _ = forward(p, HX)
    shares = []
    for b in range(len(HX)):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size == 0 or not any(HY[b, t] in group for group in verbs):
                continue
            if index["near"] in HX[b, stops[-1]:t + 1]:
                probs = np.exp(logp[b, t])
                shares.append(probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum())
    return np.mean(shares)


FIRST = HX[:, 8:] == index["."]                       # scored positions whose word starts a sentence
VERB = np.isin(HY[:, 8:], verbs[0] + verbs[1])        # ... whose word is a verb


def bits_by_word(p):
    """Held-out bits on clean text at the first words of sentences, at verbs, and at the other words."""
    logp, _ = forward(p, HX)
    bits = -np.take_along_axis(logp, HY[..., None], -1)[:, 8:, 0] / math.log(2)
    return [bits[kind].mean() for kind in (FIRST, VERB, ~FIRST & ~VERB)]


def adamw(p, m, v, g, step, rate, beta1=0.9, beta2=0.95, decay=0.1):
    for name in p:                                    # AdamW, with decay on the matrices only
        m[name] = beta1 * m[name] + (1 - beta1) * g[name]
        v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
        direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
        p[name] -= rate * (direction + (decay * p[name] if p[name].ndim == 2 else 0))


def copy(weights):
    return {name: w.copy() for name, w in weights.items()}


def main_phase(seed, steps=800, lr=3e-3):
    """The first 800 of 1,000 steps, the same for every finish: two blocks on the web text, constant rate."""
    p, rs = init(2, seed), np.random.default_rng(seed)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    for step in range(1, steps + 1):
        adamw(p, m, v, loss_and_grads(p, *batch(ids["web"], 32, rs))[1], step, lr)
    return p, m, v


def finish(state, seed, draw, decays, start=801, steps=1000, lr=3e-3, every=20):
    """Steps 801 to 1,000 from the main phase's state, at a constant rate or one decaying linearly to zero.
    draw(rs) gives a batch; returns the final weights and the checkpoints saved every 20 steps."""
    p, m, v = (copy(part) for part in state)
    rs, saved = np.random.default_rng(seed + 100), []  # the same random stream for every finish of a seed
    for step in range(start, steps + 1):
        rate = lr * (steps - step) / (steps - start + 1) if decays else lr
        adamw(p, m, v, loss_and_grads(p, *draw(rs))[1], step, rate)
        if step % every == 0:
            saved.append(copy(p))
    return p, saved


def from_web(rs):
    return batch(ids["web"], 32, rs)


def from_clean(rs):
    return batch(ids["clean"], 32, rs)


def half_and_half(rs):                                # 16 web sequences and 16 clean ones
    return tuple(np.concatenate(pair) for pair in zip(batch(ids["web"], 16, rs), batch(ids["clean"], 16, rs)))


print(f"web text: {len(web):,} tokens, {n_shuffled:,} of its 20,000 sentences shuffled; "
      f"clean text: {len(clean):,} tokens")
LABELS = ["after 800 steps", "(a) constant rate, web", "(b) decay, web", "(c) decay, clean only",
          "(d) average of (a)'s last 10", "(e) decay, half clean"]
results = {label: [] for label in LABELS}
for seed in (1, 2, 3):
    state = main_phase(seed)
    constant, saved = finish(state, seed, from_web, decays=False)
    averaged = {name: np.mean([c[name] for c in saved], 0) for name in constant}
    finals = [state[0], constant, finish(state, seed, from_web, decays=True)[0],
              finish(state, seed, from_clean, decays=True)[0], averaged,
              finish(state, seed, half_and_half, decays=True)[0]]
    for label, p in zip(LABELS, finals):
        results[label].append((held_out_bits(p, HX, HY), held_out_bits(p, WX, WY), agreement_after_near(p),
                               *bits_by_word(p)))
print("mean of seeds 1 to 3           bits on clean  bits on web  agreement after near")
for label, rows in results.items():
    clean_bits, web_bits, near = np.mean(rows, 0)[:3]
    print(f"{label:30s} {clean_bits:9.3f} {web_bits:12.3f} {near:14.3f}")
print("by seed: bits on clean text; agreement after a near phrase")
for label, rows in results.items():
    seeds = " ".join(f"{r[0]:.3f}" for r in rows) + ";  " + " ".join(f"{r[2]:.3f}" for r in rows)
    print(f"{label:30s} {seeds}")
print(f"bits on clean text, mean of seeds: first words of sentences ({FIRST.mean():.1%} of positions), "
      f"verbs ({VERB.mean():.1%}), the rest")
for label, rows in results.items():
    print(f"{label:30s} " + "  ".join(f"{x:.3f}" for x in np.mean(rows, 0)[3:]))
```
```output
web text: 157,170 tokens, 3,995 of its 20,000 sentences shuffled; clean text: 39,386 tokens
mean of seeds 1 to 3           bits on clean  bits on web  agreement after near
after 800 steps                    2.608        2.972          0.635
(a) constant rate, web             2.582        2.938          0.710
(b) decay, web                     2.563        2.914          0.700
(c) decay, clean only              2.478        3.472          0.883
(d) average of (a)'s last 10       2.563        2.916          0.686
(e) decay, half clean              2.521        2.924          0.737
by seed: bits on clean text; agreement after a near phrase
after 800 steps                2.618 2.592 2.615;  0.540 0.592 0.772
(a) constant rate, web         2.603 2.580 2.562;  0.552 0.734 0.843
(b) decay, web                 2.581 2.561 2.546;  0.572 0.678 0.851
(c) decay, clean only          2.486 2.476 2.472;  0.741 0.938 0.970
(d) average of (a)'s last 10   2.583 2.557 2.548;  0.558 0.666 0.833
(e) decay, half clean          2.536 2.519 2.509;  0.601 0.738 0.871
bits on clean text, mean of seeds: first words of sentences (12.6% of positions), verbs (12.6%), the rest
after 800 steps                1.699  2.673  2.751
(a) constant rate, web         1.734  2.542  2.732
(b) decay, web                 1.707  2.533  2.713
(c) decay, clean only          1.493  2.379  2.661
(d) average of (a)'s last 10   1.709  2.525  2.713
(e) decay, half clean          1.593  2.491  2.684
```
:::

对每个种子，从同一个检查点出发比较不同收尾方法。干净文本上的平均损失起初为每词元 2.608 比特。按恒定学习率继续训练 200 步的 (a) 降低了 0.026 比特。使用相同批次但衰减学习率的 (b) 降低了 0.045 比特。按打印出的各次结果计算，(b) 分别比 (a) 低 0.022、0.019 和 0.016 比特。对十个检查点取平均的 (d) 在干净文本上与 (b) 保留三位小数后相同（2.563），在网页文本上也相近（2.916 和 2.914）。舍入后的均值相同，各次训练结果仍可能不同。

只用干净文本衰减的 (c) 在干净文本上达到 2.478 比特，比 (b) 低 0.085，但网页损失从 (b) 的 2.914 升到 3.472。乱序句子变得更难预测。在带有 *near* 短语的干净句子中，正确单复数在全部动词概率中所占的平均份额从 (b) 的 0.700 提高到 (c) 的 0.883。三组配对实验都有提升，但 (c) 各次的结果从 0.741 到 0.970 不等。这个统计量以预测动词为条件，不能当作完整句子的生成正确率。

每批从两种来源各取一半的 (e) 相比 (b) 在干净文本上降低了 0.042 比特，约为 (c) 收益的一半，代价是网页文本上的损失增加了 0.010 比特。要在 (c) 和 (e) 之间取舍，得先了解用户多常遇到带噪声的文本。这里两个来源都来自同一个语法，无法据此推断加入数学或代码会怎样影响其他任务。

::: example 词语沙拉让干净句子付出的代价
语法以 $\tfrac12$、$\tfrac14$ 和 $\tfrac14$ 的概率分别生成首词“the”“a”和“some”，首词的熵为 1.5 比特。对一条给定的句子，随机打乱后首词是限定词的概率等于限定词数除以句号前的单词总数。没有 *near* 时有两个限定词，有 *near* 时有三个。按语法对这些比例求平均得到 0.339。限定词的选择与形容词的个数独立，因此三种限定词之间的相对概率保持不变。

若有五分之一的句子被打乱，知道混合分布的预测器会把每种干净首词的概率降到原来的 $0.8+0.2\times0.339\approx0.868$，额外付出 $-\log_2 0.868\approx0.20$ 比特。预测值 1.70 比特接近 (b) 的 1.707。没有打乱的 (c) 得到 1.493。如果约十分之一的句子被打乱，预测值为 1.60，(e) 得到 1.593。

按输出中的位置频率给 (b) 和 (c) 的差值加权。首词贡献约 0.027 比特，动词贡献 0.019，其余位置合计贡献 0.039。(c) 的 200 步共预测 102,400 个词元，数据量相当于把 39,386 个词元读 2.6 遍。窗口采用有放回抽样。
```check
m_ = symbols("m_", integer=True, nonnegative=True)
def inverse_length_(c0_, r0_):    # mean of 1/(c0_ + K), K the adjectives in r0_ noun phrases
    return summation(binomial(m_ + r0_ - 1, r0_ - 1)*Rational(2, 3)**r0_*Rational(1, 3)**m_/(c0_ + m_), (m_, 0, oo))
first_det_ = Rational(3, 4)*2*inverse_length_(5, 2) + Rational(1, 4)*3*inverse_length_(8, 3)
rounds(first_det_, "0.339")
rounds(Rational(4, 5) + Rational(1, 5)*first_det_, "0.868")
hedge_ = -log(Rational(4, 5) + Rational(1, 5)*first_det_, 2)
rounds(hedge_, "0.20")
same(-(Rational(1, 2)*log(Rational(1, 2), 2) + 2*Rational(1, 4)*log(Rational(1, 4), 2)), Rational(3, 2))
rounds(Rational(3, 2) + hedge_, "1.70")
rounds(Rational(3, 2) - log(Rational(9, 10) + Rational(1, 10)*first_det_, 2), "1.60")
rounds(Rational(126, 1000)*Rational(1707 - 1493, 1000), "0.027")
rounds(Rational(126, 1000)*Rational(2533 - 2379, 1000), "0.019")
rounds(Rational(748, 1000)*Rational(2713 - 2661, 1000), "0.039")
same(126 + 126 + 748, 1000)
same(27 + 19 + 39, 85)
same(200*32*16, 102400)
rounds(Rational(102400, 39386), "2.6")
rounds(Rational(2608 - 2582, 1000), "0.026")
rounds(Rational(2608 - 2563, 1000), "0.045")
rounds(Rational(2582 - 2563, 1000), "0.019")
same([2603 - 2581, 2580 - 2561, 2562 - 2546], [22, 19, 16])
rounds(Rational(2563 - 2478, 1000), "0.085")
rounds(Rational(2563 - 2521, 1000), "0.042")
rounds(Rational(42, 85), "0.49")
rounds(Rational(2924 - 2914, 1000), "0.010")
```
:::

## 用小规模训练挑选数据 {#ablations}

在完整规模上检验一项数据决策，要花掉一次完整的训练；而在小规模上的检验，结论未必能推广。小模型在许多基准上只有随机猜测的水平，即使是 Blakeney 等的 70 亿参数模型，训练 5,000 亿个词元后在 MMLU 上也只得 24.70，即四选一的随机水平，训练 1 万亿个词元后为 35.69。在小模型确实能得分的地方，换一个随机种子，分数就会变。目前有两类实验在用。

第一类是在每个候选上从头训练小模型并据此排序，这些小模型就是[模块 9](module_09_ZH.html#mixtures) 中的代理模型。Llama 3 就是用这样的缩放定律实验选定混合的：在候选混合上训练的小模型预测大模型在其上的表现，最好的几个候选再在更大的模型上检验。[Magnusson 等人](https://arxiv.org/abs/2504.11393)（2025）测量了这样的排序能推广多远。他们的 DataDecide 套件包含 1,050 个模型：25 个语料、从 400 万到 10 亿参数的 14 种规模，以及 3 个随机种子，每个模型都训练到每参数 100 个词元（较小规模的第二和第三个种子提前停止）。他们用**决策准确率**（decision accuracy）给每种挑选方法打分：在它排出的语料对中，与 10 亿参数模型得分顺序一致的比例，每个得分都是三个种子的平均。用 1.5 亿参数的模型给语料排序，约有 80% 的语料对排对了；在相同的计算量下，跨越几种小规模拟合缩放定律的八种方法都没有做得更好。评价指标更重要。按正确答案的似然而不是按准确率打分（模块 13），小模型只用目标模型 0.01% 的计算量，就能在 MMLU、ARC、HellaSwag、MBPP 和 HumanEval 上以超过 80% 的比例预测出排序。有些任务在每种规模上都难以预测；对某些语料，光是随机种子就让 10 亿参数模型准确率的标准差高达 2 个百分点。

第二类在数据将被使用的地方检验它：训练的末尾。Llama 3 评判每个领域专用小数据集的方法是：取一个训练到一半的 Llama 3 8B 模型，在 400 亿个词元上把它的学习率线性退火到零，其中新数据占混合的 30%，默认混合占 70%。它的团队发现，这比为每个小数据集做缩放定律实验更便宜。OLMo 2 把它的版本称为**微退火**（microannealing）：把候选来源与网页文本按选定比例混合，学习率以适合这个小预算的速度衰减到零。它的 19 次微退火共用了 1,300 亿个词元，花费少于三次 500 亿词元的中期训练，并在 100 亿个词元内就显出结果。其中一次用 35% 的数学数据（其中包括 GSM8K 的训练集）和 65% 的网页文本，在 5.76 亿个词元内把 GSM8K 的 200 道题样本上的得分从 28.5 提高到 63.5。Blakeney 等以同样的方式使用他们的训练末段。从中去掉数学子集后，GSM8K 只有 11.37，MMLU 只有 29.71，而保留这些子集时为 20.47 和 43.19，完全不上采样时为 14.71 和 35.69，所以模型的数学能力大多来自这些子集；得出这个发现的成本比用完整训练低一个数量级。

退火测试在数据将被使用的阶段测量它，用的模型足够大、训练得足够久，能在困难的基准上显出差别。它不能说明这些数据放在主混合中有多大价值，而且在较小模型上看到的收益可能在最大的模型上消失，Llama 3 在数学上的收益就是这样。此外，只有少数题目的得分带有噪声（模块 13）：200 道题足以看出从 28.5 到 63.5 的跃升，却不足以给相差几个百分点的混合排序。

::: example 一次数据测试的成本
Llama 3 的退火测试让一个 80 亿参数的模型跑 400 亿个词元：$6ND=1.92\times10^{21}$ 次浮点运算，是 8B 模型在 15 万亿个词元上完整训练（$7.2\times10^{23}$ 次浮点运算）的 0.27%，是 405B 模型 $3.8\times10^{25}$ 次的 0.005%。一次 8B 训练的计算量够做 375 次这样的测试，每次测试看到 120 亿个新数据的词元。在 DataDecide 中，一个 1.5 亿参数的模型（不计嵌入为 1.519 亿）在 150 亿个词元上的成本为 $1.37\times10^{19}$ 次浮点运算，是 10 亿参数模型（11.768 亿个参数，1,000 亿个词元）的 1.9%。在小规模上给全部 25 个语料排序，约花一次大规模训练的一半，而用三个种子在大规模上排序需要 75 次大规模训练。在 200 道题的样本上，63.5% 的得分的标准误为 $\sqrt{0.635\times0.365/200}\approx0.034$，所以其 95% 区间约为 ±6.7 个百分点。
```check
anneal_ = 6*8*10**9*40*10**9
same(anneal_, Rational(192, 100)*10**21)
full8_ = 6*8*10**9*15*10**12
same(full8_, Rational(72, 10)*10**23)
rounds(Rational(anneal_, full8_)*100, "0.27")
same(Rational(full8_, anneal_), 375)
rounds(anneal_/(Rational(38, 10)*10**25)*100, "0.005")
same(Rational(3, 10)*40, 12)
small_ = 6*Rational(1519, 10)*10**6*15*10**9
rounds(small_/10**19, "1.37")
large_ = 6*Rational(11768, 10)*10**6*100*10**9
rounds(small_/large_*100, "1.9")
rounds(25*small_/large_, "0.48")
same(25*3, 75)
se_ = sqrt(Rational(635, 1000)*Rational(365, 1000)/200)
rounds(se_, "0.034")
rounds(Rational(196, 100)*se_*100, "6.7")
same(25*14*3, 1050)
holds(130 < 3*50)
```
:::

## 让训练持续运行 {#operations}

在同步训练中，一块 GPU 发生故障就可能使整个作业停下来，作业可能需要从最近一个已持久化的检查点重新开始。在 Llama 3 405B 预训练中为期 54 天的一段时间里，共发生了 466 次中断。其中 47 次是计划内的，用于固件升级以及更改配置或数据。其余 419 次是意外的，其中约 78% 归因于已确认或疑似的硬件故障。GPU 故障造成 148 次，GPU 的 HBM3 内存造成 72 次，软件缺陷 54 次，网络交换机和线缆 35 次；有六次是**静默数据损坏**（silent data corruption），即硬件算出错误的值却不报错。除三次之外，其余都由自动化系统处理；就 Llama 3 整体而言，团队把**有效训练时间**（effective training time），即用于有效训练的时间占总耗时的比例，保持在 90% 以上。故障随作业规模增长。Kokolis 等（2025）在 Meta 的研究集群中发现，一个作业的**平均故障间隔时间**（mean time between failures，MTBF）与它所用的 GPU 数成反比。根据某个集群每台八卡服务器每 1,000 天 6.5 次故障的速率，他们推算出 16,384 块 GPU 上的作业为 1.8 小时，与 Llama 3 每 3.1 小时一次意外中断属于同一数量级；131,072 块 GPU 上则为 0.23 小时。更小的效应也会显现：Llama 3 的吞吐量随一天中的时间变化 1–2%，因为高温会让 GPU 变慢；而当所有 GPU 同时暂停时（为了保存检查点或进行集合通信操作），数据中心的功耗会波动数十兆瓦。

要在优化器更新完一步时保存进度，需记录主权重、Adam 的两个矩、步数、调度器、采样位置及各工作进程的随机状态。还要保留分词器、数据清单、配置和移动平均等额外状态。试着恢复一次，与未中断的训练比较。能否精确复现还取决于运算和批次构造是否确定。如果在梯度累积过程中保存，还要记录已累积的梯度和微批次进度。

在模块 12 的混合精度示例中，可以重新生成 bf16 副本，下一步也会重新计算梯度。三个 fp32 数组每个参数占 12 字节，4050 亿个参数合计 4.86 TB，另计元数据和额外副本。这是对数据量的估算，不能当成 Llama 3 实测的检查点大小。采用异步写入时，训练可能只短暂停顿，快照却仍在传输。应保留上一个已验证且持久化的检查点，直至下一个完整写入，并留存旧版本以防较晚才发现数据损坏（[AI 模块 8](../ai/module_08_ZH.html#s11)）。

考虑定期暂停训练来保存检查点。设每次暂停 $\delta$，相邻两次保存之间有效训练 $\tau$，作业中断的平均间隔为 $M$。假设故障少见，与保存调度无关，在每个间隔内发生的时刻近似均匀，忽略保存和恢复期间的故障。每次故障平均损失约 $\tau/2$ 的工作。当 $\delta\ll\tau\ll M$ 时，单位训练时间内损失的一阶估计为
$$
\frac{\delta}{\tau}+\frac{\tau}{2M},
$$
它在 **Young 间隔**（Young's interval；Young，1974）处最小，即
$$
\tau^*=\sqrt{2\delta M},
$$
此时两项相等，合计为 $\sqrt{2\delta/M}$。若每次重启耗时固定为 $R$，还要加上约 $R/M$，与 $\tau$ 无关。[Daly 的高阶模型](https://doi.org/10.1016/j.future.2004.11.016) 改进了这一近似。保存耗时变为十倍时，最优间隔以及保存和重算的最小总开销都变为原来的 $\sqrt{10}\approx3.2$ 倍。如果故障主要来自彼此独立的 GPU，且任一 GPU 故障都会中断作业，那么 GPU 数量变为四倍时，最优间隔减半，这部分开销翻倍（练习 20.1）。

::: example 用 Llama 3 的中断频率估算保存间隔
54 天内发生 419 次意外中断，由此取 $M=1{,}296/419\approx3.09$ 小时，约 11,135 秒。假设持续以 2 TB/s 写入 4.86 TB，没有资源争用和暂存开销。此时 $\delta=2.43$ 秒，算得 $\sqrt{2\times2.43\times11{,}135}\approx233$ 秒，不到四分钟，未计重启的开销约为 $\sqrt{2\delta/M}\approx2.1\%$。若每次暂停一分钟，结果为 19.3 分钟和 10.4%。若仍暂停一分钟，但每小时才保存一次，估计为 17.8%。一小时已占 $M$ 的相当一部分，此时近似更粗略。这些都是假设的保存策略。
```check
M_ = Rational(1296*3600, 419)
rounds(Rational(1296, 419), "3.09")
rounds(Rational(1296, 419), "3.1")
per_hour_ = Rational(65, 10)/1000/24                 # failures per server-hour
rounds(1/(per_hour_*16384/8), "1.8")
rounds(1/(per_hour_*131072/8), "0.23")
rounds(M_, "11135")
state_ = 12*405*10**9
same(state_, Rational(486, 100)*10**12)
delta_ = Rational(state_, 2*10**12)
same(delta_, Rational(243, 100))
tau_ = sqrt(2*delta_*M_)
rounds(tau_, "233")
holds(tau_ < 4*60)
same(simplify(delta_/tau_ - tau_/(2*M_)), 0)
rounds(sqrt(2*delta_/M_)*100, "2.1")
rounds(tau_/2/60, "2")
tau60_ = sqrt(2*60*M_)
rounds(tau60_/60, "19.3")
rounds(sqrt(2*60/M_)*100, "10.4")
rounds(60/delta_, "25")
rounds(tau60_/tau_, "5.0")
rounds((Rational(60, 3600) + 3600/(2*M_))*100, "17.8")
rounds(sqrt(10), "3.2")
same(47 + 419, 466)
same(16 - 2 - 2, 12)
```
:::

## 选择检查点保存间隔 {#checkpoint-lab}

::: widget name=checkpoint-cost
先试试上例中暂停一分钟的情况。把间隔加倍，观察两项开销怎样朝相反方向变化。现在只改变重启时间。试着解释为什么在这个模型中最低点会上移，而对应的间隔不变。
:::

监控一次训练要看几个信号，每个信号指向一种不同的故障。

- 训练损失（总体的和每个来源的）以及留出文本上的损失：如果只有一个来源的损失在变，问题就出在它的数据上。
- 梯度范数。在 OLMo 团队于 OLMo 2 之前进行的训练中，梯度范数的尖峰常常出现在损失尖峰之前，而它在整个训练中的缓慢增长则伴随着更频繁的尖峰。
- 每次更新相对于权重的大小，即每一层的 $\lVert\Delta\theta\rVert/\lVert\theta\rVert$：它能揭示对某一层来说过高的学习率，或者已经停止学习的层。
- 激活值和 logits 的统计量：最大的注意力分数和输出层的 $\log Z$，QK-norm 和 z-loss 会把它们压住（模块 12）；以及每一层激活值的大小。
- 吞吐量，以每秒词元数和 MFU 计（模块 12）：吞吐量下降意味着某块 GPU 或某条链路变慢了；Llama 3 的团队发现，一个掉队者（straggler）就能拖慢数千块 GPU。
- 定期测量的基准得分（模块 13），因为平滑的损失可能掩盖错误的混合。
- 对最终模型的估计。学习率高时，原始权重的损失高于衰减后能达到的水平，所以 DeepSeek-V3 保存了权重的移动平均来估计衰减后的模型；从某个检查点分出一段短暂的衰减（模块 11），则能直接读出结果。

OLMo 2 的**尖峰分数**指与 1,000 个值的滚动均值相差至少七个标准差的观测值所占的百分比。在一组初始化消融实验中，梯度范数的尖峰分数从 0.40% 降至 0.03%。

若损失出现尖峰，先看能否恢复，再检查近期批次，并排查硬件或数值故障。问题持续时可能需要**回滚**到更早的检查点。PaLM 团队曾从尖峰前约 100 步重新开始并跳过 200 至 500 个批次。从更早的检查点出发，同样的数据又可能没有问题（[模块 12](module_12_ZH.html#spikes)）。OLMo 2 发现数据中的长重复序列是诱因之一。应保留原始日志和数据位置，便于事后分析干预效果。

## 本站相关内容 {#elsewhere}

[AI 系列模块 8](../ai/module_08_ZH.html#s11) 讲解如何运维一次长时间的训练：什么会出故障，检查点保存什么，恢复间隔，以及要监控什么。[其第 12 节](../ai/module_08_ZH.html#s12)讲解训练过程中的评估，[第 14 节](../ai/module_08_ZH.html#s14)讲解中期训练和继续预训练。[AI 系统，模块 6](../ai-systems/module_06_ZH.html#mfu) 测量监控所跟踪的利用率。在本系列中，[模块 9](module_09_ZH.html#mixtures) 用代理模型设定混合权重，[模块 10](module_10_ZH.html#beyond) 讲解过度训练以及从损失预测基准得分，[模块 11](module_11_ZH.html#schedules) 解释退火背后的预热-稳定-衰减调度。[模块 12](module_12_ZH.html#spikes) 讨论尖峰、[内存](module_12_ZH.html#memory)和[账单](module_12_ZH.html#bill)，[模块 13](module_13_ZH.html#sure) 给得分加上区间，[模块 14](module_14_ZH.html#forgetting) 说明为什么回放通用数据能限制遗忘，混合退火正是这样做的。[预训练实战，模块 8](../pretrain/module_08_ZH.html#alive) 在一次四进程的 CPU 运行中注入一次崩溃和一次挂起，从最近的检查点逐位一致地恢复，并按 Meta 集群中测得的故障率设定 Young 间隔；[该系列的模块 10](../pretrain/module_10_ZH.html#midrun) 以一次衰减、一次数据来源的退火测试和一次检查点平均结束一次运行，[该系列的综合项目模块 12](../pretrain/module_12_ZH.html) 则在一台租来的 8 GPU 节点上把一个 124M 模型从预算一直做到模型卡。

## 练习 {#exercises}

:::: exercise Young 间隔 {#ex-20-1} ★
一项使用 4,096 块 GPU 的训练作业保存状态需要 90 秒，平均每 12 小时意外中断一次。用 Young 公式估算最优保存间隔和保存及重算的时间开销。再对 16,384 块 GPU 计算一次。假设各 GPU 独立地按固定故障率发生故障，任一故障都会中断作业，保存耗时不变。
::: solution
$M=43{,}200$ 秒，所以 $\tau^*=\sqrt{2\times90\times43{,}200}\approx2{,}789$ 秒，约 46 分钟，保存和丢失的工作占 $\sqrt{2\times90/43{,}200}\approx6.5\%$ 的时间。GPU 增加到四倍，故障也变为四倍频繁，每 3 小时一次，所以 $\tau^*=\sqrt{2\times90\times10{,}800}\approx1{,}394$ 秒，约 23 分钟，代价翻倍，为 12.9%。平方根使间隔减半、份额翻倍。
```check
M1_ = 12*3600
tau1_ = sqrt(2*90*M1_)
rounds(tau1_, "2789")
rounds(tau1_/60, "46")
rounds(sqrt(Rational(2*90, M1_))*100, "6.5")
M4_ = Rational(M1_, 4)
same(M4_, 3*3600)
tau4_ = sqrt(2*90*M4_)
rounds(tau4_, "1394")
rounds(tau4_/60, "23")
rounds(sqrt(Rational(2*90, M4_))*100, "12.9")
same(tau1_/tau4_, 2)
same(sqrt(Rational(2*90, M4_))/sqrt(Rational(2*90, M1_)), 2)
```
:::
::::

:::: exercise 故障的代价 {#ex-20-2} ★★
Llama 3 405B 在 54 天内遇到了 419 次意外中断。假设它每 30 分钟保存一次，每次保存让训练暂停一分钟，每次重启需要 10 分钟。一次故障平均要花掉多少时间（包括重启）？保存、丢失的工作和重启各占多大比例的时间？Llama 3 的团队报告的有效训练时间超过 90%。如果这在这 54 天里也成立，那么 466 次中断平均每次最多可能花掉多少时间？这对保存和重启说明了什么？
::: solution
按一阶模型，每次故障损失约 15 分钟的工作，另需 10 分钟重启。$M=1{,}296/419$ 小时，约为 185.6 分钟。保存约占 $1/30\approx3.3\%$，重算占 $15/185.6\approx8.1\%$，重启占 $10/185.6\approx5.4\%$，合计约 16.8%。如果有效时间超过 90%，则全部损失时间应少于 $0.1\times1{,}296$ 小时，分摊到 466 次中断上，平均每次不足 16.7 分钟。这个上限还包括计划内中断和其他时间损失。仅 419 次意外中断若每次耗时 25 分钟就会超过上限。即便采用 Young 公式给出的 19.3 分钟间隔，估计开销仍为 10.4% 加 5.4%。在这个模型下，假设的开销太高，无法达到上述目标。只凭汇总数据推不出实际保存间隔或重启时间。
```check
Mmin_ = Rational(1296*60, 419)
rounds(Mmin_, "185.6")
same(Rational(30, 2) + 10, 25)
rounds(Rational(1, 30)*100, "3.3")
rounds(15/Mmin_*100, "8.1")
rounds(10/Mmin_*100, "5.4")
cost_ = Rational(1, 30) + 15/Mmin_ + 10/Mmin_
rounds(cost_*100, "16.8")
rounds((1 - cost_)*100, "83")
rounds(Rational(1296*60, 10)/466, "16.7")
holds(Rational(1296*60, 10)/466 < 25)
rounds(sqrt(2*1*Mmin_), "19.3")
rounds(sqrt(2/Mmin_)*100, "10.4")
rounds((sqrt(2/Mmin_) + 10/Mmin_)*100, "15.8")
```
:::
::::

:::: exercise 平均带来什么 {#ex-20-3} ★★★
在模块 11 的带噪二次函数中，设 $\theta\leftarrow(1-\eta h)\theta-\eta\xi$，各步噪声独立，均值为零，方差为 $\sigma^2>0$，且 $h>0$、$0<\eta h<2$。平稳状态下方差为 $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$，平均超额损失为 $\tfrac12hV$。证明相隔 $s$ 步的两个检查点的相关系数为 $\rho=(1-\eta h)^s$，且按此间隔取 $k$ 个检查点，它们的均值的方差为
$$
\frac{V}{k^2}\Bigl(k+2\sum_{j=1}^{k-1}(k-j)\rho^j\Bigr).
$$
取 $\eta=0.1$ 和 $h=\sigma^2=1$，比较以下几种情况多出的损失：一个检查点，相隔 20 步的 10 个检查点的平均，连续 10 步的平均，以及 $\eta=0.01$ 时的一个检查点。
::: solution
经过 $s$ 步后，$\theta_{t+s}=(1-\eta h)^s\theta_t$ 再加上第 $t$ 步之后加入的噪声，后者与 $\theta_t$ 独立。所以 $\operatorname{cov}(\theta_t,\theta_{t+s})=(1-\eta h)^sV$，相关系数为 $\rho=(1-\eta h)^s$。平均值的方差是其各项之间全部 $k^2$ 个协方差的平均：其中 $k$ 个等于 $V$，另有 $2(k-j)$ 个来自相隔 $j$ 个位置的项对，每个为 $\rho^jV$，由此得到上面的公式。$\rho=0$ 时它为 $V/k$，$\rho=1$ 时为 $V$。这里 $V=0.1/1.9\approx0.0526$，所以一个检查点比最小值高 0.0263。相隔二十步时，$\rho=0.9^{20}\approx0.122$，方差降到 $V$ 的 0.125，平均值比最小值高 0.00328，是单个检查点的 1/8.0，接近独立检查点带来的十倍收益。连续的步的 $\rho=0.9$，方差仍为 $V$ 的 0.728，平均值高 0.0191：相邻的步带有几乎相同的噪声。学习率降为十分之一时为 0.00251（模块 11），是单个检查点的 1/10.5。对间隔充分的检查点取平均，几乎能得到衰减带来的全部好处，而无须改变训练，正如动手计算中 (d) 赶上了 (b)。在真实的训练中，权重还会漂移，所以窗口太长就会把过时的权重也平均进来。
```check
rr_ = symbols("rr_")
for k0_ in (3, 4):
    same(sum(rr_**abs(i_ - j_) for i_ in range(k0_) for j_ in range(k0_)),
         k0_ + 2*sum((k0_ - j_)*rr_**j_ for j_ in range(1, k0_)))
def avg_var_(rho0_, k0_):
    return (k0_ + 2*sum((k0_ - j_)*rho0_**j_ for j_ in range(1, k0_)))/Rational(k0_**2)
same(avg_var_(0, 10), Rational(1, 10))
same(avg_var_(1, 10), 1)
V1_ = Rational(1, 10)/(2 - Rational(1, 10))
rounds(V1_, "0.0526")
rounds(V1_/2, "0.0263")
rho20_ = Rational(9, 10)**20
rounds(rho20_, "0.122")
rounds(avg_var_(rho20_, 10), "0.125")
rounds(V1_/2*avg_var_(rho20_, 10), "0.00328")
rounds(1/avg_var_(rho20_, 10), "8.0")
rounds(avg_var_(Rational(9, 10), 10), "0.728")
rounds(V1_/2*avg_var_(Rational(9, 10), 10), "0.0191")
V01_ = Rational(1, 100)/(2 - Rational(1, 100))
rounds(V01_/2, "0.00251")
rounds(V1_/V01_, "10.5")
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么训练在最后学习率衰减时对高质量数据上采样，而不是在整个训练中都这样做？
- [ ] 在高学习率下学不会高质量数据
- [x] 可以在临近目标评测时集中使用有限的数据，同时控制重复次数
- [ ] 在训练早期上采样会引起损失尖峰
> 合适的时长取决于来源和任务。调整配比时，既要比较目标任务表现，也要比较通用能力。

? Llama 3 为什么通过在一个新的小数据集上对训练到一半的 8B 模型退火来评判这个数据集，而不是在它上面从头训练小模型？
- [ ] 小模型无法在小数据集上训练
- [x] 这种测试在数据将被使用的地方检验数据，用的模型能在困难的基准上显出差别，而成本只是一次训练的一小部分
- [ ] 退火测试还能说明这些数据放在主混合中的价值
> 小模型在困难的基准上接近随机水平，而且 Llama 3 的团队发现，这种测试比为每个小数据集做缩放定律实验更便宜。它不能说明这些数据在训练更早阶段的价值。

? 在动手计算中，对恒定学习率训练的最后十个检查点取平均起了什么作用？
- [x] 与学习率衰减的训练只差千分之几比特
- [ ] 什么也没有改变
- [ ] 在干净文本上赶上了退火
> 极小值附近的抖动正是衰减所消除的，平均能抵消其中的大部分，而无须改变训练；在网页文本上，它略逊于衰减。
```
