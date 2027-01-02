---
title: 稳定性、精度与一次训练的成本
part: 4
minutes: 85
needs: 模块 5 和 11；了解数值格式会有帮助（[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html)）
lead: 防止长时间的训练发散，并算出它在内存、时间和能源上的成本。
goals:
  - 解释损失尖峰，以及梯度裁剪、z-loss 和 QK-norm 各自针对的风险
  - 统计混合精度 AdamW 的内存：每个参数 16 字节，因此 70 亿个参数在不计激活值时需要 112 GB
  - 估算一次训练的 GPU 小时数和能耗
---

## 损失尖峰 {#spikes}

训练损失突然跃升，就出现了**损失尖峰**（loss spike）。损失可能很快回落，也可能持续上升，直到训练发散。据 [PaLM 论文第 5.1 节](https://arxiv.org/abs/2204.02311) 报告，最大的模型即使做了梯度裁剪，也出现过约 20 次尖峰，间隔很不规则。团队从尖峰前约 100 步的检查点重新开始，跳过 200 到 500 个批次。从更早的检查点开始，用原来的批次训练却没有复现尖峰，说明尖峰可能与这批数据和当时的模型状态共同有关。

[Wortsman 等（2023）](https://arxiv.org/abs/2309.14322) 用高学习率训练小模型，重现了两种不稳定现象。其一，注意力分数 $q\cdot k/\sqrt d$ 之间的差距可能越来越大，直到 softmax 把几乎全部权重都分给一个位置。此时注意力分布的熵骤降，softmax 对分数的导数也变小。其二，输出 logits 可能整体漂移。给它们都加上同一个常数不会改变概率，因此交叉熵无法区分这些偏移量。

- **梯度裁剪**（gradient clipping）在梯度的范数超过阈值 $c$ 时，把整个梯度按比例缩小：$g\leftarrow g\min(1,c/\|g\|)$。零梯度保持不变。对 Adam 来说，裁剪限制的是进入矩估计的梯度，参数更新量的范数仍可能超过 $c$。[GPT-3](https://arxiv.org/abs/2005.14165) 和 Llama 2 的裁剪阈值都是 1.0。
- **z-loss** 在每个位置给损失加上 $\lambda(\log Z)^2$，其中 $Z=\sum_je^{z_j}$ 是 softmax 的归一化常数。它让 $\log Z$ 趋近于零，但并没有给 logits 设定硬性界限。这有利于低精度计算，因为过大的共同偏移量可能使细微差异在舍入时消失。PaLM 使用 $\lambda=10^{-4}$（练习 12.3）。
- **QK-norm** 在点积之前对查询和键做归一化。这样，即使把二者同时放大，分数也不会因此按平方增长。两者方向的一致程度以及学到的增益仍会影响分数。[Dehghani 等（2023）](https://arxiv.org/abs/2302.05442) 在扩大视觉 Transformer 规模时，观察到注意力权重几乎变成独热向量，训练随之发散。QK-norm 帮助他们成功训练了一个 220 亿参数的模型。

更低的学习率、预热以及 Adam 的 $\beta_2=0.95$（模块 5）也有帮助。

::: example 裁剪一个梯度
梯度 $(3,4,12)$ 的范数为 13。以 1 为阈值裁剪后，它变为 $(3,4,12)/13\approx(0.231,0.308,0.923)$：方向不变，范数为 1。范数为 0.8 的梯度则保持原样。在动手计算中最糟的一步，范数达到 17.1，所以以 1 为阈值裁剪会把它乘以约 0.058。
```check
g_ = Matrix([3, 4, 12])
same(sqrt(g_.dot(g_)), 13)
same(g_/13, Matrix([Rational(3, 13), Rational(4, 13), Rational(12, 13)]))
rounds(Rational(3, 13), "0.231")
rounds(Rational(4, 13), "0.308")
rounds(Rational(12, 13), "0.923")
same(sqrt((g_/13).dot(g_/13)), 1)
rounds(1/Rational(171, 10), "0.058")
```
:::

::: compute 一次尖峰与两种补救措施
以 0.05 的学习率（约为模块 5 的 17 倍）训练模块 5 的双块模型，预热 100 步。固定初始权重，选取 7 至 9 这三个控制批次抽样的种子，以便观察明显的尖峰。对每组批次再各训练两次，先把梯度范数裁剪到 1 以内，再在裁剪的基础上加入系数为 $10^{-4}$ 的 z-loss。预热结束后，统计损失比前 50 步的最低值至少高 1 比特的步数。最高损失也排除预热阶段，而梯度范数峰值取自所有步骤，按裁剪前的梯度计算。在最后一批训练数据上，记录更新前的平均 $|\log Z|$。列出的损失都是每个词元的交叉熵，以比特计，不含惩罚项。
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
    """Return mean next-token loss, gradients including z-loss, and mean absolute log normaliser."""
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
    starts = rs.integers(0, len(ids) - T, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)


def held_out_bits(p):                                 # last eight targets have 9 to 16 tokens of context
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


print("learning rate 0.05, about 17 times Module 5's, with 100 warmup steps; 1,000 steps of batch 32")
print("spikes: post-warmup steps whose training loss is at least 1 bit above the lowest of the 50 steps before them")
print("                    seed  held-out  worst loss  spikes  peak raw norm     |log Z|")
traces = {}
for label, clip, z_weight in (("plain", None, 0.0), ("clipped at 1", 1.0, 0.0), ("clipped + z-loss", 1.0, 1e-4)):
    for seed in (7, 8, 9):
        losses, largest, log_z, held = train_run(seed, clip, z_weight)
        spikes = sum(losses[t] >= losses[t - 50:t].min() + 1 for t in range(100, len(losses)))
        worst = 100 + int(losses[100:].argmax())
        traces[label, seed] = losses
        print(f"{label:17s} {seed:4d} {held:9.3f} {losses[worst]:6.2f} at {worst + 1:3d} {spikes:5d} {largest:13.1f} {log_z:10.1f}")
for label in ("plain", "clipped at 1"):
    print(f"{label}, seed 8, steps 115 to 124: " + " ".join(f"{x:.2f}" for x in traces[label, 8][114:124]))
print("plain, seed 8, mean over steps 101-120, 121-140, ..., 221-240: "
      + " ".join(f"{traces['plain', 8][s:s + 20].mean():.2f}" for s in range(100, 240, 20)))
```
```output
learning rate 0.05, about 17 times Module 5's, with 100 warmup steps; 1,000 steps of batch 32
spikes: post-warmup steps whose training loss is at least 1 bit above the lowest of the 50 steps before them
                    seed  held-out  worst loss  spikes  peak raw norm     |log Z|
plain                7     2.586   3.99 at 326     1           4.8        5.6
plain                8     2.564   5.23 at 119     1          17.1        5.3
plain                9     2.588   2.86 at 202     0           2.5        5.9
clipped at 1         7     2.572   3.12 at 140     0           4.6        6.0
clipped at 1         8     2.593   2.89 at 556     0           3.8        7.2
clipped at 1         9     2.559   2.94 at 124     0           2.3        5.4
clipped + z-loss     7     2.587   2.90 at 108     0           2.9        4.0
clipped + z-loss     8     2.559   2.90 at 106     0           2.6        3.9
clipped + z-loss     9     2.558   3.02 at 110     0           2.3        3.6
plain, seed 8, steps 115 to 124: 3.15 3.38 3.16 3.41 5.23 3.00 3.11 3.18 3.25 3.03
clipped at 1, seed 8, steps 115 to 124: 2.78 2.71 2.65 2.65 2.74 2.73 2.70 2.73 2.77 2.79
plain, seed 8, mean over steps 101-120, 121-140, ..., 221-240: 3.12 3.05 2.80 2.70 2.68 2.69 2.70
```
:::

未裁剪时，种子 7 和 8 各有一步触发尖峰判据。用种子 8 时，损失从 3.41 比特跳到第 119 步的 5.23 比特，第 120 步就回落到 3.00。若每 20 步取平均再作图，就很难看清这次跳变。本例中，所有做了裁剪的训练都没有触发判据，虽然裁剪前的梯度范数仍可能超过 1。仅做裁剪时，最后一批的平均 $|\log Z|$ 为 5.4 至 7.2，加入 z-loss 后降至 3.6 至 4.0。留出集损失则有升有降。只看三个特意选取的种子在 64 位计算下的表现，很难判断它对低精度训练有多大帮助。[AI 系列模块 8 的实验 3](../ai/module_08_ZH.html#lab3) 展示了另一种问题，那里用 QK-norm 抑制了注意力分数的持续增长。

## 精度与内存 {#memory}

**bf16** 与 fp32 一样有 8 个指数位，表示范围相近，但只有 7 个小数位，十进制有效数字约为两到三位。fp16 的小数位更多，表示范围较窄。[损失缩放](https://arxiv.org/abs/1710.03740) 可以减少微小的 fp16 梯度被舍入为零的情况。有些 GPU 还支持 8 位乘法，例如 [DeepSeek-V3 中的 fp8 矩阵乘法](https://arxiv.org/abs/2412.19437)。下文采用一种**混合精度**（mixed precision）方案，矩阵乘法以 bf16 为输入，用 fp32 累加乘积。优化器更新一份 fp32 权重主副本，以便保留微小的改变量。

::: example bf16 存不下的更新
一个等于 1 的权重收到 $3\times10^{-4}$ 的更新，即 Llama 2 7B 的峰值学习率乘以大小为 1 的 Adam 步长。离 1 最近的 bf16 数是 $1-2^{-8}\approx0.9961$ 和 $1+2^{-7}\approx1.0078$，所以 $1\pm3\times10^{-4}$ 会舍入回 1，更新就丢失了。在 fp32 下，1 与比它大的最近邻之间的间距是 $2^{-23}\approx1.2\times10^{-7}$，更新得以记录下来。
```check
holds(Rational(3, 10**4) < Rational(1, 2**8)/2)
holds(Rational(3, 10**4) < Rational(1, 2**7)/2)
rounds(1 - Rational(1, 2**8), "0.9961")
rounds(1 + Rational(1, 2**7), "1.0078")
rounds(Float(2)**-23*10**7, "1.2")
holds(Rational(3, 10**4) > Rational(1, 2**23))
```
:::

在这种混合精度 AdamW 方案中，每个参数要存储：bf16 权重 2 字节，它的 bf16 梯度 2 字节，fp32 主权重（master weight）4 字节，以及 Adam 的两个 fp32 矩各 4 字节。在不计任何激活值时，这就是**每个参数 16 字节**。一个 70 亿参数的模型仅这些就需要 112 GB，超过了一块 80 GB GPU 的容量。激活值还要另算。每层许多张量所占的空间与批量大小、序列长度和宽度三者的乘积成正比。如果还要保存注意力矩阵，那部分空间会随序列长度的平方增长。**激活检查点**（activation checkpointing）只保留其中一部分激活值，其余的在反向传播中重新计算，如果完整重算一次前向传播，就要多花约三分之一的计算量。[ZeRO](https://arxiv.org/abs/1910.02054)把这 16 字节分片到多块 GPU 上，每块 GPU 都在不同的 batch 上训练模型的一个副本（即数据并行，见下文）。它的第一阶段切分 12 字节的优化器状态，第二阶段把梯度也切分，第三阶段连权重也切分，这正是 PyTorch 的 FSDP（全分片数据并行，fully sharded data parallel）在全分片模式下的做法。

::: example 70 亿个参数需要 112 GB
$7\times10^9\times(2+2+4+4+4)=1.12\times10^{11}$ 字节，即 112 GB。在 ZeRO 第三阶段下分片到八块 GPU 上，每块存其中的 14 GB，在 80 GB 的 GPU 上为激活值留出了空间。
```check
same(2 + 2 + 4 + 4 + 4, 16)
same(7*10**9*16, 112*10**9)
same(Rational(112, 8), 14)
```
:::

## 账单 {#bill}

稠密模型的前向与反向传播计算量约为 $6ND$ 次浮点运算（模块 4）。上下文较长时，这个近似可能低估注意力的开销。**模型浮点运算利用率**（model FLOPs utilisation，MFU）是每秒完成的有效模型计算量除以总峰值吞吐量，重计算不计入有效计算量。以单块 GPU 的稠密计算峰值速率（FLOP/s）和用小数表示的 MFU 估算总 GPU 小时数，得到
$$
\text{GPU 小时数}\approx\frac{6ND}{\text{峰值}\times\text{MFU}\times3600}.
$$
计入注意力计算后，PaLM 报告的 MFU 为 46.2%。GPU 能耗等于 GPU 小时数乘以 GPU 的平均功率。用额定功率只能粗估 GPU 能耗，且不含其他硬件和冷却系统的耗电。[Llama 2 模型卡](https://huggingface.co/meta-llama/Llama-2-7b) 列出的 7B 模型用时为 184,320 个 A100 GPU 小时，每块 GPU 额定功率 400 W，估计排放量为 31 吨 CO₂ 当量。按额定功率计算，这些 GPU 约耗电 74 MWh。

::: example Llama 3 405B 的账单
[Llama 3 论文](https://arxiv.org/abs/2407.21783) 给出的预训练预算为 $3.8\times10^{25}$ 次浮点运算，在最多 16,384 块 H100 GPU 上报告的 bf16 MFU 为 38–43%。假设每块 [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/) 的稠密 bf16 计算峰值约为 989 TFLOP/s，实际达到峰值的 40%。由此估计需要约 2,670 万 GPU 小时，若一直使用 16,384 块 GPU，约需 1,629 小时（68 天）。[Llama 3.1 模型卡](https://huggingface.co/meta-llama/Llama-3.1-405B) 报告 405B 模型用了 3,084 万 GPU 小时，比估算值高 16%。估算忽略了停机时间和吞吐量变化。如果每块 GPU 一直以 700 W 运行，报告的时长就对应约 21.6 GWh 的耗电量。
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

正是并行，才让这样的训练得以进行。一个 70 亿参数模型的 112 GB 训练状态放不进一块 80 GB GPU，而 Llama 2 7B 的 184,320 GPU 小时相当于 21 个 GPU 年。**数据并行**（data parallelism）在不同的 batch 上运行模型的多个副本，并对它们的梯度取平均；ZeRO 和 FSDP 则把这些副本会重复存储的内容分片。**张量并行**（tensor parallelism）把大型矩阵乘法拆分到多块 GPU 上，**流水线并行**（pipeline parallelism）拆分各层，**上下文并行**（context parallelism）拆分一个长序列。大规模训练可以把这些方式全部结合起来，并把交换数据最多的 GPU 放得最近。

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 19](../ai-maths/module_19_ZH.html#formats) 讲解数值格式和[混合精度](../ai-maths/module_19_ZH.html#mixed)，[模块 20](../ai-maths/module_20_ZH.html#flops) 计算浮点运算次数和时间。[AI 系统，模块 8](../ai-systems/module_08_ZH.html#memory) 把一个训练步拆分为计算、内存和通信，并[选择并行布局](../ai-systems/module_08_ZH.html#layouts)；[该系列的模块 6](../ai-systems/module_06_ZH.html#mfu) 测量利用率。[AI 系列模块 8](../ai/module_08_ZH.html#s7) 讲解大规模下的稳定性和精度，[统计内存](../ai/module_08_ZH.html#s8)，并[在实验 3 中引发不稳定](../ai/module_08_ZH.html#lab3)。在预训练实战中，[模块 3](../pretrain/module_03_ZH.html#memory) 测量一个训练步保存的张量，以及 bf16 和激活检查点带来的变化，[模块 6](../pretrain/module_06_ZH.html#zero) 按 ZeRO 的各个阶段分摊每个参数的 16 字节，并统计每个 rank 持有多少，[模块 9](../pretrain/module_09_ZH.html#budget) 把预算变成一次运行的内存、并行布局、GPU 小时数和费用；[模块 10](../pretrain/module_10_ZH.html#spikes) 用事先写明的规则发现尖峰，回滚到最近一个正常的检查点，并跳过出问题的数据。

## 练习 {#exercises}

:::: exercise 130 亿个参数的内存 {#ex-12-1} ★
对一个 130 亿参数的模型，混合精度 AdamW 在不计激活值时需要多少内存？至少需要多少块 80 GB 的 GPU 来分担？如果八块 GPU 只对优化器状态分片（即 ZeRO 的第一阶段），每块存多少？
::: solution
$16\times13\times10^9=208\times10^9$ 字节，即 208 GB，所以至少需要三块 80 GB 的 GPU，因为 $208/80=2.6$；计入激活值和临时缓冲区后可能需要更多。在 ZeRO 的第一阶段，每块 GPU 为每个参数保存 4 字节的 bf16 权重和梯度，共 52 GB，再加上 12 字节优化器状态的八分之一，即 19.5 GB：每块 71.5 GB。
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
$6\times70\times10^9\times2\times10^{12}=8.4\times10^{23}$ 次浮点运算。按 $1.248\times10^{14}$ FLOP/s 计算，这相当于 $6.73\times10^9$ GPU 秒，约 187 万 GPU 小时。按满速计算是 747,863 GPU 小时，所以报告的 1,720,320 GPU 小时对应的估算 MFU 为 43.5%。估算的 GPU 能耗为 $1{,}720{,}320\times400$ Wh，约 688 MWh。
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
$e^{z_i+c}/\sum_je^{z_j+c}=e^ce^{z_i}/(e^c\sum_je^{z_j})=e^{z_i}/\sum_je^{z_j}$，所以没有任何概率变化，而只依赖于概率的交叉熵无法区分平移后的 logits。但 $\log\sum_je^{z_j+c}=c+\log Z$。沿着这种平移，交叉熵保持不变，而 z-loss 为 $\lambda(\log Z+c)^2$，它对 $c$ 的导数是 $2\lambda(\log Z+c)$。当 $\lambda>0$ 时，这个导数与 $\log Z+c$ 同号。沿负梯度方向移动，就会使平移后的对数归一化常数趋近于零。在 $|\log Z|=5$ 时，z-loss 给每个词元增加 $10^{-4}\times25=0.0025$ 奈特，拉力强度为 $2\times10^{-4}\times5=0.001$。这个导数对应的是所有 logits 一起平移的方向。更新模型参数还可能改变 logits 之间的差值。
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
- [x] 若更新量不到沿更新方向到相邻 bf16 数间距的一半，舍入就会使更新消失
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
