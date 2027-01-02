---
title: 适配基础模型
part: 5
minutes: 85
needs: 模块 2、5 和 12；了解 [AI 系列模块 9](../ai/module_09_ZH.html) 会有帮助
lead: 通过提示、微调、低秩更新或蒸馏，让预训练模型适应新的工作。
goals:
  - 比较上下文学习、全量微调和 LoRA：在一个 4,096 × 4,096 的矩阵上，秩为 8 的 LoRA 训练 65,536 个新的数，是矩阵所含数目的 0.39%
  - 用某个温度下的软目标蒸馏模型（Hinton 等，2015）
  - 解释继续预训练中的遗忘，以及回放如何限制遗忘
---

## 提示还是训练 {#prompting}

模块 2 列举了使用预训练模型的三种方式：冻结它的特征，在上面训练一个探针；对整个模型做微调；或者对它进行提示。提示不改变任何权重。除了几个示例，它不需要训练数据，一个模型就能服务所有任务；但每个请求都要带上说明和示例，而且模型的表现只能达到提示词所能激发的程度。**全量微调**（full fine-tuning）在任务的示例上更新每一个权重。它能改善那些用提示词很难引导出来的行为。除了数据，还要为每个任务保存一份完整的模型副本。按模块 12 的混合精度 AdamW 配置，训练时模型与优化器的状态合计每个参数约占 16 字节。

::: example 长提示词的代价
一个 70 亿参数的模型要处理 100 万个请求，每个请求都带着 1,000 个词元（token）的说明和示例。读入这些词元每个约需 $2N$ 次浮点运算（模块 4），共 $2\times7\times10^9\times10^9=1.4\times10^{19}$ 次。改为在 1,000 万个词元上微调，则需要 $6\times7\times10^9\times10^7=4.2\times10^{17}$ 次，只有前者的三十三分之一。若微调能省去全部 1,000 个额外词元，且其他开销不变，那么在不使用缓存的情况下，处理 30,000 个请求就能抵消微调的计算成本。实际的差距要小一些：提示词中共享的部分可以只读一次，把它的键和值缓存起来，供每个请求使用。
```check
same(2*7*10**9*10**9, 14*10**18)
same(6*7*10**9*10**7, 42*10**16)
rounds(Rational(14*10**18, 42*10**16), "33.3")
same(Rational(42*10**16, 2*7*10**9*1000), 30000)
```
:::

## 低秩更新 {#lora}

微调让预训练矩阵 $W$ 改变某个 $\Delta W$，而对单个任务有用的改变，所需的自由度似乎远少于 $W$ 所拥有的自由度。**LoRA**（[Hu 等，2021](https://arxiv.org/abs/2106.09685)）冻结 $W$，把这一改变学成两个细长矩阵的乘积，
$$
W'=W+\frac{\alpha}{r}BA,
$$
其中 $A$ 的形状为 $r\times d_{\text{in}}$，$B$ 的形状为 $d_{\text{out}}\times r$，$\alpha$ 是固定的缩放系数。更新矩阵的秩至多为 $r$。随机初始化 $A$，将 $B$ 初始化为零，就能让模型一开始与预训练模型完全相同，同时允许第一步的 $B$ 梯度非零。如果两者都从零开始，两个梯度就都会为零。只训练 $A$ 和 $B$，每个矩阵只需训练 $r(d_{\text{in}}+d_{\text{out}})$ 个参数，既节省优化器内存，也减少每个任务所需的存储空间。训练后把 $(\alpha/r)BA$ 并入 $W$，推理时就不用做额外的矩阵乘法。作者报告，在 GPT-3 上，相比用 Adam 做全量微调，可训练参数量降至万分之一，显存用量降至三分之一。[QLoRA](https://arxiv.org/abs/2305.14314) 用 4 比特存储冻结的基座模型权重。Dettmers 等（2023）用这种方法在一块 48 GB 的 GPU 上微调了一个 650 亿参数的模型。

::: example 单个矩阵上的 LoRA
一个 $4{,}096\times4{,}096$ 矩阵有 16,777,216 个元素。秩为 8 的更新训练 $8\times(4{,}096+4{,}096)=65{,}536$ 个新的数，是前者的 0.39%。合并之后，它完全不增加模型的大小。
```check
same(4096*4096, 16777216)
same(8*(4096 + 4096), 65536)
rounds(Rational(65536, 16777216)*100, "0.39")
```
:::

## 蒸馏 {#distillation}

大模型还可以教小模型。在**蒸馏**（distillation，[Hinton 等，2015](https://arxiv.org/abs/1503.02531)）中，学生模型（student）学习匹配教师模型（teacher）的整个分布。像采样时那样（模块 5），把温度（temperature）$\tau$ 提高到 1 以上会让两个分布都变得平缓，教师模型认为可能性较低的选项也会获得更大的权重。即使教师模型出错，这些相对概率也可能传递有用的信息。软目标损失为
$$
\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\ \mathrm{softmax}(z_s/\tau)\big),
$$
其中 $z_t$ 和 $z_s$ 分别为教师和学生的 logits。Hinton 等把温度写作 $T$，本系列则把这个符号留给上下文长度。软目标损失常与数据上的普通损失混合使用。温度很高时，乘以 $\tau^2$ 能让软目标梯度与硬目标梯度的相对大小大致稳定（练习 14.3）。在温度固定、只用软目标损失的情况下，Adam 的一阶矩与二阶矩平方根之比基本能抵消这个常数因子。若分母含非零的小常数，或使用了梯度裁剪，就未必能完全抵消。

[DistilBERT](https://arxiv.org/abs/1910.01108) 比 BERT 小 40%，在 GLUE 上的平均得分约为 BERT 的 97%，在作者的 CPU 测试中快了 60%。[Gemma 2](https://arxiv.org/abs/2408.00118) 的 20 亿和 90 亿参数模型也使用了蒸馏。

::: example 两个温度下的软目标
教师模型给三个词元的 logits 为 $(4,2,0)$。在 $\tau=1$ 时，它的分布为 $(0.867,0.117,0.016)$，几乎就是一个硬目标（hard target）。在 $\tau=2$ 时，logits 变为 $(2,1,0)$，分布变为 $(0.665,0.245,0.090)$，也就是模块 5 的例子中 $\tau=1$ 时的那个分布。这时学生模型就能学到：第二个词元远比第三个合理。
```check
zt = [4, 2, 0]
pt1 = [exp(v)/sum(exp(u) for u in zt) for v in zt]
pt2 = [exp(Rational(v, 2))/sum(exp(Rational(u, 2)) for u in zt) for v in zt]
rounds(pt1[0], "0.867")
rounds(pt1[1], "0.117")
rounds(pt1[2], "0.016")
rounds(pt2[0], "0.665")
rounds(pt2[1], "0.245")
rounds(pt2[2], "0.090")
```
:::

::: compute 把两个块蒸馏成一个
训练模块 5 的双块模型，作为教师模型。然后用和之前相同的 batch，把单块学生模型训练 1,000 步：以数据中的下一个词元为目标，或者以教师模型在 $\tau=1$、2 或 4 时的分布为目标。在两种 batch 顺序下，比较它们的留出损失，以及它们在 near 短语之后的主谓一致，这是模块 5 中单块模型的薄弱之处。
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


n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # positions with 9 to 16 tokens of context
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def near_agreement(p):
    """Share of the verb probability on the right number, for verbs after a near phrase (Module 5)."""
    logp, _ = forward(p, HX)
    share = []
    for b in range(n_held):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size and any(HY[b, t] in group for group in verbs) and index["near"] in HX[b, stops[-1]:t + 1]:
                probs = np.exp(logp[b, t])
                share.append(probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum())
    return np.mean(share)


teacher = train_model(2)
print(f"teacher, two blocks: {held_out_bits(teacher):.3f} bits; right verb number after a near phrase {near_agreement(teacher):.3f}")


def student_grads(p, X, Y, temperature):
    """Gradients of the hard-target loss (temperature None), or of tau^2 times the cross-entropy
    between the teacher's and the student's distributions at temperature tau."""
    logp, (X, x, caches) = forward(p, X)
    if temperature is None:
        dl = np.exp(logp)                             # softmax minus one-hot
        np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    else:
        _, (_, tx, _) = forward(teacher, X)
        soft = lambda z: np.exp(z - z.max(-1, keepdims=True)) / np.exp(z - z.max(-1, keepdims=True)).sum(-1, keepdims=True)
        p_teacher = soft((tx @ teacher["U"] + teacher["c"]) / temperature)
        p_student = soft((x @ p["U"] + p["c"]) / temperature)
        dl = temperature * (p_student - p_teacher)    # tau^2 times the soft loss's gradient, (p_s - p_t) / tau
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return g


def train_student(temperature, seed, steps=1000, lr=3e-3):
    """A one-block student, trained like Module 5's models on the same batches whatever its targets."""
    p, rs = init(1), np.random.default_rng(seed)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = []
    for step in range(1, steps + 1):
        g = student_grads(p, *batch(train_ids, 32, rs), temperature)
        for name in p:
            m[name] = 0.9 * m[name] + 0.1 * g[name]
            v[name] = 0.95 * v[name] + 0.05 * g[name] ** 2
            direction = (m[name] / (1 - 0.9 ** step)) / (np.sqrt(v[name] / (1 - 0.95 ** step)) + 1e-8)
            p[name] -= lr * (direction + (0.1 * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return curve, near_agreement(p)


print("one-block student       batches   bits after 100, 300, 1000 steps   right number after a near phrase")
for label, temperature in (("hard targets", None), ("soft targets, τ = 1", 1), ("soft targets, τ = 2", 2), ("soft targets, τ = 4", 4)):
    for seed in (1, 2):
        curve, near = train_student(temperature, seed)
        print(f"{label:23s} {seed:6d}     " + "  ".join(f"{c:.3f}" for c in curve) + f"   {near:12.3f}")
```
```output
teacher, two blocks: 2.479 bits; right verb number after a near phrase 0.996
one-block student       batches   bits after 100, 300, 1000 steps   right number after a near phrase
hard targets                 1     2.850  2.576  2.500          0.700
hard targets                 2     2.860  2.565  2.511          0.651
soft targets, τ = 1          1     2.766  2.521  2.486          0.906
soft targets, τ = 1          2     2.779  2.523  2.484          0.934
soft targets, τ = 2          1     2.818  2.535  2.487          0.900
soft targets, τ = 2          2     2.856  2.536  2.485          0.916
soft targets, τ = 4          1     3.099  2.575  2.514          0.503
soft targets, τ = 4          2     3.191  2.582  2.513          0.501
```
:::

最后一列考察 near 短语之后的动词位置。在模型分给所有动词的概率中，单复数正确的动词平均占多少？用硬目标训练的两个学生模型分别达到 0.700 和 0.651。取 $\tau=1$ 时，这一比例分别升至 0.906 和 0.934。相比对应的硬目标实验，留出损失分别低了约 0.014 和 0.027 比特，与双块教师模型都相差不到 0.01 比特。一个硬目标只指明一个动词。教师模型把概率分给四个单复数正确的动词，让学生更容易看出它们的共同特征。

取 $\tau=2$ 时，两次实验中这一比例仍都至少达到 0.900。取 $\tau=4$ 时，两者都降到一半左右，损失也都略高于硬目标实验。高温会促使学生连教师模型很低的 logits 也尽量匹配，而教师模型自身的训练可能对这些值约束很弱。这里有用的信号已经包含在大概率中。仅凭两次实验无法确定普遍适用的最优温度。

## 继续预训练与遗忘 {#forgetting}

基座模型还可以在新语言、某领域的文献或更新的文本上继续预训练。随着模型逐渐适应新数据，它在旧分布上的损失可能上升，这是**遗忘**（forgetting）的表现。**回放**（replay）就是在新的训练数据中混入旧样本。[Ibrahim 等（2024）](https://arxiv.org/abs/2403.08763)对一个 4.05 亿参数的模型继续预训练，先重新预热学习率，再让它衰减。分布偏移较小时，他们把第二阶段词元预算的 5% 用于回放，从英语转向德语时则用了 25%。在他们报告的综合指标上，效果与从头重新训练相近，但个别任务的表现仍可能下降。

## 本站相关内容 {#elsewhere}

[AI 系列模块 9](../ai/module_09_ZH.html#s4) 讲解后训练中的 LoRA 和 QLoRA，[其第 13 节](../ai/module_09_ZH.html#s13)讲解模型的合并与平均。[AI 系列模块 8](../ai/module_08_ZH.html#s14) 讲解带回放和不带回放的继续预训练，[其实验 5](../ai/module_08_ZH.html#lab5) 动手运行了这两种做法。

## 练习 {#exercises}

:::: exercise 整个模型上的 LoRA {#ex-14-1} ★
一个 67.4 亿参数的模型有 32 层，每层都有 $4{,}096\times4{,}096$ 的查询矩阵和值矩阵。在每一层中对这两个矩阵都施加秩为 16 的 LoRA。它要训练多少个参数？占模型的多大比例？
::: solution
每个矩阵得到 $16\times(4{,}096+4{,}096)=131{,}072$ 个，所以每层 262,144 个，整个模型 $32\times262{,}144=8{,}388{,}608$ 个：约 840 万，占模型的 0.12%。
```check
same(16*(4096 + 4096), 131072)
same(32*2*131072, 8388608)
rounds(Rational(8388608, 6740000000)*100, "0.12")
```
:::
::::

:::: exercise 软损失 {#ex-14-2} ★★
教师模型的 logits 为 $(4,2,0)$。在 $\tau=2$ 时，学生模型给三个词元的概率为 $(0.6,0.3,0.1)$。求软交叉熵、其中学生模型还能消除的部分，以及乘上因子 $\tau^2$ 之后的损失。
::: solution
计算时保留完整精度。为便于展示，教师模型的软目标取近似值 $(0.665,0.245,0.090)$。交叉熵为 $-(0.665\ln0.6+0.245\ln0.3+0.090\ln0.1)\approx0.842$ 奈特。它最小只能是教师模型自己在这个温度下的熵，即 0.832，所以学生模型还能消除的是两者之差，也就是它们的 KL 散度，约 0.0094。乘上因子 $\tau^2=4$ 后，损失约为 3.37，其中 0.0375 可以消除。
```check
ps2 = [Rational(6, 10), Rational(3, 10), Rational(1, 10)]
ce2 = -sum(a*log(b) for a, b in zip(pt2, ps2))
h2 = -sum(a*log(a) for a in pt2)
rounds(ce2, "0.842")
rounds(h2, "0.832")
rounds(ce2 - h2, "0.0094")
rounds(4*ce2, "3.37")
rounds(4*(ce2 - h2), "0.0375")
```
:::
::::

:::: exercise 为什么要乘以 τ² {#ex-14-3} ★★★
证明 $\mathrm{CE}(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau))$ 对学生模型的 logit $z_{s,i}$ 的梯度为 $(p_{s,i}-p_{t,i})/\tau$，其中 $p$ 是软化后的分布。对于很高的温度，在 $V$ 个词元的词表上 logits 均值为零时，证明这个梯度约为 $(z_{s,i}-z_{t,i})/(V\tau^2)$，并解释为什么要把损失乘以 $\tau^2$。
::: solution
令 $u=z_s/\tau$，交叉熵对 $u_i$ 的梯度为 $p_{s,i}-p_{t,i}$，这对任何以某个分布为目标的 softmax 都成立，而 $\partial u_i/\partial z_{s,i}=1/\tau$。当 $\tau$ 很大时，$e^{z/\tau}\approx1+z/\tau$，所以对均值为零的 logits，$\mathrm{softmax}(z/\tau)_i\approx(1+z_i/\tau)/V$，于是 $p_{s,i}-p_{t,i}\approx(z_{s,i}-z_{t,i})/(V\tau)$。梯度因此约为 $(z_{s,i}-z_{t,i})/(V\tau^2)$：它按 $1/\tau^2$ 缩小。把损失乘以 $\tau^2$ 就能抵消这个主导项的温度依赖，使高温下的梯度大小大致稳定。这在混合使用软目标损失和硬目标损失时尤其重要。
```check
a_, b_, tau_, q_ = symbols("a_ b_ tau_ q_", positive=True)   # two student logits; the teacher's soft target (q_, 1 - q_)
ps_a = exp(a_/tau_)/(exp(a_/tau_) + exp(b_/tau_))
ce_ = -(q_*log(ps_a) + (1 - q_)*log(1 - ps_a))
same(simplify(diff(ce_, a_) - (ps_a - q_)/tau_), 0)
N3 = 3
zsv, ztv = [1, 0, -1], [2, 0, -2]
Tbig = 1000
diff_ = [exp(Rational(a, Tbig))/sum(exp(Rational(c, Tbig)) for c in zsv) - exp(Rational(b, Tbig))/sum(exp(Rational(c, Tbig)) for c in ztv) for a, b in zip(zsv, ztv)]
rounds(N(diff_[0]/Tbig*N3*Tbig**2), "-1.00")
```
:::
::::

## 自测 {#quiz}

```quiz
? LoRA 训练的是什么？
- [ ] 模型的每一个权重，只是学习率更低
- [x] 每个待调整的矩阵对应两个细长矩阵，两者的乘积经缩放后加到冻结的权重上
- [ ] 只训练一个新的输出层
> $W'=W+\tfrac{\alpha}{r}BA$，只训练 $A$ 和 $B$。

? 软目标能提供什么额外的信息？
- [x] 教师模型在各个可能答案上的概率分布，包括实际答案以外的其他选项
- [ ] 它们是在更多数据上算出来的
- [ ] 它们让学生模型变大
> 硬标签只指明一个答案。在本课的实验中，教师模型把概率分散在每个单复数正确的动词上，这就直接说出了单复数。

? 在继续预训练中，回放起什么作用？
- [ ] 把新数据重复几遍
- [x] 混入一部分原始数据，减轻遗忘
- [ ] 从原始检查点重新开始训练
> 在上述实验中，回放按分布偏移的情况占用了继续预训练预算的 5% 或 25%。
```
