---
title: 稳定性、精度与一次训练的成本
part: 4
minutes: 85
needs: 模块 5 和 11；了解数值格式会有帮助（AI 与大语言模型的数学基础，模块 19）
lead: 防止长时间的训练发散，并算出它在内存、时间和能源上的成本。
goals:
  - 解释损失尖峰，以及梯度裁剪、z-loss 和 QK-norm 各自约束的量
  - 统计混合精度 AdamW 的内存：每个参数 16 字节，因此 70 亿个参数在不计激活值时需要 112 GB
  - 估算一次训练的 GPU 小时数和能耗
---

## 损失尖峰 {#spikes}

长时间训练的损失通常平稳下降，但偶尔会突然跳高：这就是**损失尖峰**（loss spike）。大多数尖峰会在若干步内恢复；有些不会，训练随之发散。PaLM 最大的模型在训练中出现过约 20 次尖峰，即使使用了梯度裁剪也是如此，而且间隔并不规则。团队每次都从尖峰前约 100 步的检查点重新开始，并跳过 200 到 500 个 batch，结果发现尖峰既需要特定的 batch，也需要模型处于特定的状态：同样的 batch 在训练的另一个时刻并无害处。

Wortsman 等（2023）在用高学习率训练的小模型中重现了两种已知的原因。第一种，注意力分数 $q\cdot k/\sqrt d$ 不断增大，直到 softmax 把几乎全部权重都放在一个位置上。softmax 的熵崩塌，梯度消失，训练偏离轨道。第二种，输出 logits 漂移：给每个 logit 加上同一个常数不会改变任何概率，所以交叉熵中没有任何东西把它们的整体水平固定住，这个水平可能漂到离零很远的地方。每种补救措施各约束一个量。

- **梯度裁剪**（gradient clipping）在梯度的范数超过阈值 $c$ 时，把整个梯度按比例缩小：$g\leftarrow g\min(1,c/\|g\|)$。这样，一个坏 batch 交给优化器的梯度最多只有这么大；对于步长本来就经过归一化的 Adam，这主要是防止一个巨大的梯度淹没其后各步的矩估计。GPT-3 和 Llama 2 的裁剪阈值都是 1.0。
- **z-loss** 在每个位置给损失加上 $\lambda(\log Z)^2$，其中 $Z=\sum_je^{z_j}$ 是 softmax 的归一化常数。它把 $\log Z$ 保持在零附近，从而也把 logits 的水平固定住；低精度运算需要这一点，因为大的数会失去分辨率。PaLM 使用 $\lambda=10^{-4}$（练习 12.3）。
- **QK-norm** 在计算点积之前对每个查询和键做归一化，所以分数只能通过归一化层学到的增益增大，而不会随权重的平方增长。Dehghani 等（2023）训练一个 220 亿参数的视觉 Transformer 时就需要它，否则其注意力分数会一直增大，直到注意力权重几乎变成独热的。

更低的学习率、预热以及 Adam 的 $\beta_2=0.95$（模块 5）也有帮助。

::: example 裁剪一个梯度
梯度 $(3,4,12)$ 的范数为 13。以 1 为阈值裁剪后，它变为 $(3,4,12)/13\approx(0.231,0.308,0.923)$：方向不变，范数为 1。范数为 0.8 的梯度则保持原样。在动手计算中最糟的一步，范数达到 33.4，所以以 1 为阈值裁剪会把它乘以约 0.030。
```check
g_ = Matrix([3, 4, 12])
same(sqrt(g_.dot(g_)), 13)
same(g_/13, Matrix([Rational(3, 13), Rational(4, 13), Rational(12, 13)]))
rounds(Rational(3, 13), "0.231")
rounds(Rational(4, 13), "0.308")
rounds(Rational(12, 13), "0.923")
same(sqrt((g_/13).dot(g_/13)), 1)
rounds(1/Rational(334, 10), "0.030")
```
:::

::: compute 一次尖峰与两种补救措施
以 0.05 的学习率（模块 5 的 17 倍）训练模块 5 的双块模型，预热 100 步，用不同的 batch 训练三次。然后在两种设置下再训练：把梯度裁剪到范数 1；在裁剪之外再加上系数为 $10^{-4}$ 的 z-loss。统计尖峰的次数，记录最大的梯度范数和最终的平均 $|\log Z|$，并打印最糟的尖峰前后的各步。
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


def loss_and_grads(p, X, Y, z_weight):
    """The next-token loss, plus z_weight * (log Z)^2 at every position, and the gradients of both."""
    logp, (X, x, caches) = forward(p, X)
    logits = x @ p["U"] + p["c"]
    top = logits.max(-1, keepdims=True)
    log_z = (top + np.log(np.exp(logits - top).sum(-1, keepdims=True)))[..., 0]   # the softmax normaliser
    loss = -np.take_along_axis(logp, Y[..., None], -1).mean()
    probs = np.exp(logp)
    dl = probs.copy()                                 # softmax minus one-hot
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl += 2 * z_weight * log_z[..., None] * probs     # the gradient of (log Z)^2 is 2 log Z softmax
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return loss, g, np.abs(log_z).mean()


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)


def held_out_bits(p):                                 # positions with at least 8 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def train_run(seed, clip=None, z_weight=0.0, lr=0.05, steps=1000, warmup=100):
    """Two blocks, AdamW with a linear warmup; optionally clip the gradient's global norm and add a z-loss."""
    p, rs = init(2), np.random.default_rng(seed)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    losses, largest = [], 0.0
    for step in range(1, steps + 1):
        loss, g, log_z = loss_and_grads(p, *batch(train_ids, 32, rs), z_weight)
        norm = math.sqrt(sum((w ** 2).sum() for w in g.values()))
        largest = max(largest, norm)
        if clip is not None and norm > clip:          # rescale the whole gradient to norm `clip`
            g = {name: w * (clip / norm) for name, w in g.items()}
        rate = lr * min(1.0, step / warmup)
        for name in p:
            m[name] = 0.9 * m[name] + 0.1 * g[name]
            v[name] = 0.95 * v[name] + 0.05 * g[name] ** 2
            direction = (m[name] / (1 - 0.9 ** step)) / (np.sqrt(v[name] / (1 - 0.95 ** step)) + 1e-8)
            p[name] -= rate * (direction + (0.1 * p[name] if p[name].ndim == 2 else 0))
        losses.append(loss / math.log(2))
    return np.array(losses), largest, log_z, held_out_bits(p)


print("learning rate 0.05, 17 times Module 5's, with 100 warmup steps; 1,000 steps of batch 32")
print("spikes: steps whose training loss is at least 1 bit above the lowest of the 50 steps before them")
print("                    seed  held-out  worst loss  spikes  largest gradient  |log Z|")
traces = {}
for label, clip, z_weight in (("plain", None, 0.0), ("clipped at 1", 1.0, 0.0), ("clipped + z-loss", 1.0, 1e-4)):
    for seed in (1, 2, 3):
        losses, largest, log_z, held = train_run(seed, clip, z_weight)
        spikes = sum(losses[t] > losses[t - 50:t].min() + 1 for t in range(100, len(losses)))
        worst = 100 + int(losses[100:].argmax())
        traces[label, seed] = losses
        print(f"{label:17s} {seed:4d} {held:9.3f} {losses[worst]:6.2f} at {worst + 1:3d} {spikes:5d} {largest:13.1f} {log_z:10.1f}")
for label in ("plain", "clipped at 1"):
    print(f"{label}, seed 1, steps 121 to 130: " + " ".join(f"{x:.2f}" for x in traces[label, 1][120:130]))
print("plain, seed 1, mean over steps 101-120, 121-140, ..., 221-240: "
      + " ".join(f"{traces['plain', 1][s:s + 20].mean():.2f}" for s in range(100, 240, 20)))
```
```output
learning rate 0.05, 17 times Module 5's, with 100 warmup steps; 1,000 steps of batch 32
spikes: steps whose training loss is at least 1 bit above the lowest of the 50 steps before them
                    seed  held-out  worst loss  spikes  largest gradient  |log Z|
plain                1     2.566   9.25 at 127    14          33.4        5.4
plain                2     2.629   4.05 at 111     1           6.1        5.7
plain                3     2.585   2.89 at 124     0           2.1        6.6
clipped at 1         1     2.582   2.91 at 377     0           2.8        5.8
clipped at 1         2     2.592   2.87 at 118     0           2.5        5.5
clipped at 1         3     2.584   2.84 at 112     0           2.2        4.8
clipped + z-loss     1     2.610   2.87 at 109     0           2.6        3.9
clipped + z-loss     2     2.590   2.90 at 107     0           2.6        3.5
clipped + z-loss     3     2.661   2.80 at 162     0           7.7        3.4
plain, seed 1, steps 121 to 130: 2.88 2.92 3.80 3.97 3.55 3.52 9.25 6.34 6.36 3.94
clipped at 1, seed 1, steps 121 to 130: 2.71 2.68 2.84 2.77 2.73 2.72 2.66 2.69 2.67 2.75
plain, seed 1, mean over steps 101-120, 121-140, ..., 221-240: 2.89 4.24 3.34 3.05 2.95 2.82 2.70
```
:::

三次普通训练中有两次出现尖峰。用种子 1 时，训练损失在几步之内从 2.9 比特跳到 9.25，梯度范数为 33，大约要 80 步才恢复：按 20 步取平均，尖峰之前是 2.89，尖峰期间是 4.24，直到第 201 到 220 步才回到这个值以下。它那一行中的 14 统计的是步数，其中大多数出在这一次尖峰中。把梯度裁剪到范数 1 就消除了所有尖峰，而这些训练最终的损失与普通训练大致相同。这些尖峰会自行过去。[AI 系列模块 8 的实验 3](../ai/module_08_ZH.html#lab3) 中注意力分数的持续增长则是另一回事：在那里，预热、裁剪和 z-loss 都没能阻止它，QK-norm 做到了。z-loss 把 $\log Z$ 拉向零，$|\log Z|$ 约为 3.5，而其他训练是 4.8 到 6.6。在这个小模型上，这没有带来任何好处：它所防范的危险，即 logits 漂移到低精度数值失去准确度的范围，在 64 位运算、短时间训练并且有权重衰减的情况下不会出现。加了 z-loss 的三次训练中，有两次最终比只做裁剪时差，其中一次差 0.077 比特，但这是随机种子带来的噪声：用种子 1 到 10 重新运行，只做裁剪的训练平均为 2.588 比特，加了 z-loss 的为 2.586 比特。这些补救措施都不能挽救学习率本身。每次训练最终都比模块 5 在合理学习率下达到的 2.479 比特差。

## 精度与内存 {#memory}

大模型用 16 位数值计算。**bf16** 保留了 32 位浮点数的 8 个指数位，因而也保留了它的表示范围，但只有 7 个尾数位，即两到三位有效十进制数字。fp16 的尾数位更多，但范围更小，需要把损失放大，以免小梯度变成零（Micikevicius 等，2018）。较新的 GPU 还能用 8 位格式做乘法，DeepSeek-V3 的大部分矩阵乘法就是用 fp8 运行的。用 16 位训练就是**混合精度**（mixed precision）：矩阵乘法以 bf16 运行，并在 32 位下累加乘积，而优化器保留一份 32 位的权重主副本，因为典型的更新太小，bf16 记录不下来。

::: example bf16 存不下的更新
一个等于 1 的权重收到 $3\times10^{-4}$ 的更新，即 Llama 2 的峰值学习率乘以大小为 1 的 Adam 步长。离 1 最近的 bf16 数是 $1-2^{-8}\approx0.9961$ 和 $1+2^{-7}\approx1.0078$，所以 $1\pm3\times10^{-4}$ 会舍入回 1，更新就丢失了。在 32 位下，1 附近的间距是 $2^{-23}\approx1.2\times10^{-7}$，更新得以记录下来。
```check
holds(Rational(3, 10**4) < Rational(1, 2**8)/2)
holds(Rational(3, 10**4) < Rational(1, 2**7)/2)
rounds(1 - Rational(1, 2**8), "0.9961")
rounds(1 + Rational(1, 2**7), "1.0078")
rounds(Float(2)**-23*10**7, "1.2")
holds(Rational(3, 10**4) > Rational(1, 2**23))
```
:::

用 AdamW 以混合精度训练时，每个参数要存储：bf16 权重 2 字节，它的 bf16 梯度 2 字节，fp32 主权重（master weight）4 字节，以及 Adam 的两个 fp32 矩各 4 字节。在不计任何激活值时，这就是**每个参数 16 字节**。一个 70 亿参数的模型仅这些就需要 112 GB，超过了一块 80 GB GPU 的容量。激活值还要另算，它与 batch 大小、序列长度、宽度和深度成正比。**激活检查点**（activation checkpointing）只保留其中一部分激活值，其余的在反向传播中重新计算，代价是多花约三分之一的计算量，即多做一次前向传播。ZeRO（Rajbhandari 等，2020）把这 16 字节分片到多块 GPU 上，每块 GPU 都在不同的 batch 上训练模型的一个副本（即数据并行，见下文）。它的第一阶段切分 12 字节的优化器状态，第二阶段把梯度也切分，第三阶段连权重也切分，这正是 PyTorch 的 FSDP（全分片数据并行，fully sharded data parallel）所做的。

::: example 70 亿个参数需要 112 GB
$7\times10^9\times(2+2+4+4+4)=1.12\times10^{11}$ 字节，即 112 GB。在 ZeRO 第三阶段下分片到八块 GPU 上，每块存其中的 14 GB，在 80 GB 的 GPU 上为激活值留出了空间。
```check
same(2 + 2 + 4 + 4 + 4, 16)
same(7*10**9*16, 112*10**9)
same(Rational(112, 8), 14)
```
:::

## 账单 {#bill}

一次训练的计算量为 $6ND$ 次浮点运算（模块 4），它通过 GPU 的峰值速率和训练所能持续达到的峰值比例换算成时间，这个比例就是**模型浮点运算利用率**（model FLOPs utilisation，MFU）：
$$
\text{GPU 小时数}=\frac{6ND}{\text{峰值}\times\text{MFU}\times3600}.
$$
大型、调优良好的训练报告的利用率在 40% 左右：提出这一指标的 PaLM 达到了 46%。能耗等于 GPU 小时数乘以功率，再加上数据中心用于冷却等方面的额外开销。Llama 2 7B 在额定功率 400 W 的 A100 上用了 184,320 GPU 小时，约 74 MWh，Meta 估计其排放量为 31 吨 CO₂ 当量。

::: example Llama 3 405B 的账单
它的预训练在最多 16,384 块 H100 GPU 上用了 $3.8\times10^{25}$ 次浮点运算，bf16 下的 MFU 为 38–43%。按 H100 的 989 TFLOP/s 的 40% 计算，约为 2,670 万 GPU 小时，在 16,384 块 GPU 上约为 1,600 小时，即 68 天。Meta 的模型卡报告 405B 模型用了 3,084 万 GPU 小时，多出 16%：这个估算只涵盖以恒定利用率进行的主预训练。按 GPU 的额定功率 700 W 计，3,084 万 GPU 小时约为 21.6 GWh。
```check
hours405 = Float(3.8e25)/(Rational(4, 10)*989*10**12)/3600
rounds(hours405/10**6, "26.7")
rounds(hours405/16384, "1629")
rounds(hours405/16384/24, "68")
rounds(Float(30.84e6)/hours405 - 1, "0.16")
rounds(Float(30.84e6)*700/10**9, "21.6")
same(184320*400, 73728000)
rounds(Rational(184320, 24)/Rational(36525, 100), "21.0")
```
:::

正是并行，才让这样的训练得以进行。一个 70 亿参数模型的 112 GB 训练状态放不进一块 GPU，而 Llama 2 7B 的 184,320 GPU 小时在一块 GPU 上要花 21 年。**数据并行**（data parallelism）在不同的 batch 上运行模型的多个副本，并对它们的梯度取平均；ZeRO 和 FSDP 则把这些副本会重复存储的内容分片。**张量并行**（tensor parallelism）把每次矩阵乘法拆分到多块 GPU 上，**流水线并行**（pipeline parallelism）拆分各层，**上下文并行**（context parallelism）拆分一个长序列。大型训练把这些方式全部结合起来，并把交换数据最多的 GPU 放得最近。

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 讲解数值格式和[混合精度](../ai-maths/module_19_ZH.html#mixed)，[模块 20](../ai-maths/module_20_ZH.html#flops) 计算浮点运算次数和时间。[AI 系统，模块 8](../ai-systems/module_08_ZH.html#memory) 把一个训练步拆分为计算、内存和通信，并[选择并行布局](../ai-systems/module_08_ZH.html#layouts)；[该系列的模块 6](../ai-systems/module_06_ZH.html#mfu) 测量利用率。[AI 系列模块 8](../ai/module_08_ZH.html#s7) 讲解大规模下的稳定性和精度，[统计内存](../ai/module_08_ZH.html#s8)，并[在实验 3 中引发不稳定](../ai/module_08_ZH.html#lab3)。在预训练实战中，[模块 3](../pretrain/module_03_ZH.html#memory) 测量一个训练步保存的张量，以及 bf16 和激活检查点带来的变化，[模块 6](../pretrain/module_06_ZH.html#zero) 按 ZeRO 的各个阶段分摊每个参数的 16 字节，并统计每个 rank 持有多少，[模块 9](../pretrain/module_09_ZH.html#budget) 把预算变成一次运行的内存、并行布局、GPU 小时数和费用；[模块 10](../pretrain/module_10_ZH.html#spikes) 用事先写明的规则发现尖峰，回滚到最近一个正常的检查点，并跳过出问题的数据。

## 练习 {#exercises}

:::: exercise 130 亿个参数的内存 {#ex-12-1} ★
对一个 130 亿参数的模型，混合精度 AdamW 在不计激活值时需要多少内存？至少需要多少块 80 GB 的 GPU 来分担？如果八块 GPU 只对优化器状态分片（即 ZeRO 的第一阶段），每块存多少？
::: solution
$16\times13\times10^9=208$ GB，所以至少需要三块 80 GB 的 GPU，因为 $208/80=2.6$；把激活值算进来还需要更多。在 ZeRO 的第一阶段，每块 GPU 为每个参数保存 4 字节的 bf16 权重和梯度，共 52 GB，再加上 12 字节优化器状态的八分之一，即 19.5 GB：每块 71.5 GB。
```check
same(16*13*10**9, 208*10**9)
same(Rational(208, 80), Rational(13, 5))
same(ceiling(Rational(208, 80)), 3)
same(4*13, 52)
same(Rational(12*13, 8), Rational(195, 10))
same(52 + Rational(195, 10), Rational(715, 10))
```
:::
::::

:::: exercise 报告的利用率是多少 {#ex-12-2} ★★
Llama 2 70B 用 2 万亿个词元（token）训练。估算它的训练浮点运算次数，以及按 312 TFLOP/s 的 40% 计算所需的 A100 GPU 小时数。Meta 报告的是 1,720,320 GPU 小时。这意味着多大的利用率？按每块 GPU 400 W 计，能耗是多少？
::: solution
$6\times70\times10^9\times2\times10^{12}=8.4\times10^{23}$ 次浮点运算。按 $1.248\times10^{14}$ FLOP/s 计算，这相当于 $6.73\times10^9$ GPU 秒，约 187 万 GPU 小时。按满速计算是 747,863 GPU 小时，所以报告的 1,720,320 GPU 小时意味着 MFU 为 43.5%。能耗为 $1{,}720{,}320\times400$ W，约 688 MWh。
```check
C70 = 6*70*10**9*2*10**12
same(C70, Rational(84, 10)*10**23)
rounds(C70/(Rational(4, 10)*312*10**12)/3600/10**6, "1.87")
same(floor(C70/(312*10**12)/3600), 747863)
rounds(C70/(312*10**12)/3600/1720320, "0.435")
rounds(1720320*400/Rational(10**6), "688")
```
:::
::::

:::: exercise z-loss 如何约束归一化常数 {#ex-12-3} ★★★
对 logits $z_1,\dots,z_V$ 做 softmax，其归一化常数为 $Z=\sum_je^{z_j}$。证明：给每个 logit 加上常数 $c$，每个概率都不变，因而交叉熵也不变，但 $\log Z$ 增加 $c$。再证明：沿着这种平移，z-loss $\lambda(\log Z)^2$ 的变化率为 $2\lambda\log Z$，所以沿着它，总损失在 $\log Z=0$ 处最低。取 PaLM 的 $\lambda=10^{-4}$ 和 $|\log Z|=5$，z-loss 给每个词元增加多少损失？它的拉力有多强？
::: solution
$e^{z_i+c}/\sum_je^{z_j+c}=e^ce^{z_i}/(e^c\sum_je^{z_j})=e^{z_i}/\sum_je^{z_j}$，所以没有任何概率变化，而只依赖于概率的交叉熵无法区分平移后的 logits。但 $\log\sum_je^{z_j+c}=c+\log Z$。沿着这种平移，交叉熵保持不变，而 z-loss 为 $\lambda(\log Z+c)^2$，它对 $c$ 的导数是 $2\lambda(\log Z+c)$：只在平移后归一化常数的对数为 0 处为零，在其他任何地方都指向那里。所以梯度下降把 $\log Z$ 拉向 0，而损失中没有其他任何东西抵抗。在 $|\log Z|=5$ 时，z-loss 给每个词元增加 $10^{-4}\times25=0.0025$ 奈特，拉力强度为 $2\times10^{-4}\times5=0.001$：与交叉熵相比微不足道，但它是损失中唯一作用于 $\log Z$ 的项；权重衰减会缩小产生 logits 的权重，是唯一的另一种约束。
```check
z1_, z2_, z3_, c_ = symbols("z1_ z2_ z3_ c_", real=True)
Z0 = exp(z1_) + exp(z2_) + exp(z3_)
Zc = exp(z1_ + c_) + exp(z2_ + c_) + exp(z3_ + c_)
same(simplify(exp(z1_ + c_)/Zc - exp(z1_)/Z0), 0)
same(simplify(Zc - exp(c_)*Z0), 0)
lam_z = Rational(1, 10**4)
same(simplify(diff(lam_z*(log(Z0) + c_)**2, c_) - 2*lam_z*(log(Z0) + c_)), 0)
same(lam_z*5**2, Rational(25, 10**4))
same(2*lam_z*5, Rational(1, 1000))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么混合精度训练要保留一份 32 位的权重副本？
- [ ] bf16 无法表示像权重那么大的数
- [x] 典型的更新小于 bf16 在权重附近的间距，会被舍入掉
- [ ] 梯度必须用 32 位计算
> 在 1 附近，bf16 的相邻数分别在下方约 0.0039 和上方约 0.0078 处，远大于 $3\times10^{-4}$ 的更新。

? 混合精度 AdamW 每个参数的 16 字节由什么组成？
- [x] bf16 权重和梯度、一份 fp32 主权重，以及两个 fp32 矩
- [ ] 权重的四份 fp32 副本
- [ ] fp32 权重和梯度，以及两个 bf16 矩
> $2+2+4+4+4=16$，不计激活值。

? 梯度裁剪约束的是什么？
- [ ] 学习率
- [x] 一步交给优化器的梯度的范数
- [ ] logits 的大小
> 当梯度的范数超过阈值时，它把整个梯度按比例缩小，方向保持不变。
```
