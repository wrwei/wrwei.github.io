---
title: Stability, precision and the cost of a run
part: 4
minutes: 85
needs: Modules 5 and 11; number formats help (Maths for AI and LLMs, Module 19)
lead: Keep a long run from diverging, and work out what it costs in memory, time and energy.
goals:
  - Explain loss spikes and what gradient clipping, the z-loss and QK-norm each bound
  - Count the memory of mixed-precision AdamW, 16 bytes per parameter, so 112 GB for 7 billion parameters before activations
  - Estimate the GPU-hours and energy of a run
---

## Spikes {#spikes}

A long run's loss usually falls smoothly, but now and then it jumps: a **loss spike**. Most spikes recover within some steps; some do not, and the run diverges. PaLM's largest model spiked about 20 times in training, even with gradient clipping, at irregular intervals. Its team restarted each time from a checkpoint about 100 steps before the spike and skipped 200 to 500 batches, and found that a spike needed both particular batches and a particular state of the model: the same batches did no harm at another point in training.

Wortsman and others (2023) reproduced two known causes in small models trained at high learning rates. In the first, the attention scores $q\cdot k/\sqrt d$ grow until the softmax puts almost all the weight on one position. Its entropy collapses, its gradients vanish, and training is thrown off course. In the second, the output logits drift: adding the same constant to every logit changes no probability, so nothing in the cross-entropy holds their overall level in place, and it can wander far from zero. Each remedy bounds one quantity.

- **Gradient clipping** rescales the whole gradient when its norm exceeds a threshold $c$: $g\leftarrow g\min(1,c/\|g\|)$. One bad batch then feeds the optimiser only so large a gradient; with Adam, whose steps are normalised anyway, this mainly keeps one huge gradient from swamping the moment estimates of the steps that follow. GPT-3 and Llama 2 clipped at 1.0.
- The **z-loss** adds $\lambda(\log Z)^2$ to the loss at every position, where $Z=\sum_je^{z_j}$ is the softmax's normaliser. It holds $\log Z$ near zero, and so the logits' level, which low-precision arithmetic needs, since large numbers lose resolution. PaLM used $\lambda=10^{-4}$ (Exercise 12.3).
- **QK-norm** normalises each query and key before their dot product, so a score can grow only through the norms' learned gains, not with the square of the weights. Dehghani and others (2023) needed it to train a 22-billion-parameter vision transformer, whose attention scores otherwise grew until the weights were almost one-hot.

A lower learning rate, a warmup and Adam's $\beta_2=0.95$ (Module 5) help too.

::: example Clipping a gradient
A gradient $(3,4,12)$ has norm 13. Clipped at 1 it becomes $(3,4,12)/13\approx(0.231,0.308,0.923)$: the same direction with norm 1. A gradient of norm 0.8 is left alone. In the compute block's worst step the norm reached 33.4, so clipping at 1 would have scaled it by about 0.030.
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

::: compute A spike and two remedies
Train Module 5's two-block model at a learning rate of 0.05, 17 times Module 5's, with 100 warmup steps, three times with different batches. Then train it again with the gradient clipped at norm 1, and with clipping plus a z-loss of $10^{-4}$. Count the spikes, record the largest gradient norm and the final mean $|\log Z|$, and print the steps around the worst spike.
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

Two of the three plain runs spike. With seed 1 the training loss jumps from 2.9 bits to 9.25 within a few steps, with a gradient norm of 33, and takes about 80 steps to come back: averaged over 20 steps it is 2.89 before the spike, 4.24 during it, and not back below that until steps 201 to 220. The 14 in its row counts steps, most of them in this one episode. Clipping the gradient at norm 1 removes every spike, and its runs end at about the same loss. These spikes pass. The sustained growth of attention scores in [AI Module 8's Lab 3](../ai/module_08_EN.html#lab3) is another matter: there warmup, clipping and the z-loss did not stop it, and QK-norm did. The z-loss pulls $\log Z$ towards zero, $|\log Z|$ about 3.5 against 4.8 to 6.6. On this small model that buys nothing: the danger it guards against, logits drifting to where low-precision numbers lose accuracy, does not arise in 64-bit arithmetic over a short run with weight decay. Two of the three runs with it end worse than with clipping alone, one by 0.077 bits, but that is the seeds' noise: rerun with seeds 1 to 10, the clipped runs average 2.588 bits and those with the z-loss 2.586. None of the remedies rescues the learning rate itself. Every run ends worse than the 2.479 bits Module 5 reached at a sensible rate.

## Precision and memory {#memory}

Large models compute in 16-bit numbers. **bf16** keeps the 8 exponent bits of 32-bit floats, and so their range, but only 7 bits of fraction, two to three significant decimal digits. fp16 has more fraction bits but a smaller range, and needs the loss scaled up to keep small gradients from becoming zero (Micikevicius and others, 2018). Newer GPUs also multiply in 8-bit formats, and DeepSeek-V3 ran most of its matrix multiplications in fp8. Training in 16 bits is **mixed precision**: the matrix multiplications run in bf16 and add up their products in 32 bits, while the optimiser keeps a 32-bit master copy of the weights, because a typical update is too small for bf16 to record.

::: example An update that bf16 cannot hold
A weight equal to 1 receives an update of $3\times10^{-4}$, Llama 2's peak learning rate times an Adam step of 1. The bf16 numbers nearest 1 are $1-2^{-8}\approx0.9961$ and $1+2^{-7}\approx1.0078$, so $1\pm3\times10^{-4}$ rounds back to 1, and the update is lost. In 32 bits the spacing near 1 is $2^{-23}\approx1.2\times10^{-7}$, and the update registers.
```check
holds(Rational(3, 10**4) < Rational(1, 2**8)/2)
holds(Rational(3, 10**4) < Rational(1, 2**7)/2)
rounds(1 - Rational(1, 2**8), "0.9961")
rounds(1 + Rational(1, 2**7), "1.0078")
rounds(Float(2)**-23*10**7, "1.2")
holds(Rational(3, 10**4) > Rational(1, 2**23))
```
:::

Training with AdamW in mixed precision stores, per parameter, the bf16 weight (2 bytes), its bf16 gradient (2), the fp32 master weight (4) and Adam's two fp32 moments (4 each): **16 bytes per parameter** before any activations. A model of 7 billion parameters needs 112 GB for these alone, more than one 80 GB GPU holds. The activations come on top, in proportion to the batch, the sequence length, the width and the depth. **Activation checkpointing** keeps only some of them and recomputes the rest in the backward pass, for about a third more compute, one extra forward pass. ZeRO (Rajbhandari and others, 2020) shards the 16 bytes across GPUs that each train a copy of the model on different batches (data parallelism, below). Its first stage splits the 12 bytes of optimiser state, the second also the gradients, and the third the weights too, which is what PyTorch's FSDP (fully sharded data parallel) does.

::: example 112 GB for 7 billion parameters
$7\times10^9\times(2+2+4+4+4)=1.12\times10^{11}$ bytes, 112 GB. Sharded across eight GPUs in ZeRO's third stage, each holds 14 GB of it, leaving room for activations on an 80 GB GPU.
```check
same(2 + 2 + 4 + 4 + 4, 16)
same(7*10**9*16, 112*10**9)
same(Rational(112, 8), 14)
```
:::

## The bill {#bill}

A run's compute, $6ND$ FLOPs (Module 4), becomes time through the GPU's peak rate and the share of it the run sustains, its **model FLOPs utilisation** (MFU):
$$
\text{GPU-hours}=\frac{6ND}{\text{peak}\times\text{MFU}\times3600}.
$$
Large, well-tuned runs report around 40%: PaLM, which introduced the measure, reached 46%. Energy is GPU-hours times power, plus the data centre's overhead for cooling and the rest. Llama 2 7B took 184,320 GPU-hours on A100s rated at 400 W, about 74 MWh, and Meta estimated its emissions at 31 tonnes of CO₂ equivalent.

::: example Llama 3 405B's bill
Its pretraining took $3.8\times10^{25}$ FLOPs on up to 16,384 H100 GPUs, at 38–43% MFU in bf16. At 40% of the H100's 989 TFLOP/s that is about 26.7 million GPU-hours, about 1,600 hours, or 68 days, on 16,384 GPUs. Meta's model card reports 30.84 million GPU-hours for the 405B model, 16% more: the estimate covers only the main pretraining at a constant utilisation. At the GPUs' rated 700 W, 30.84 million GPU-hours is about 21.6 GWh.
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

Parallelism is what makes such runs possible at all. A 7-billion-parameter model's 112 GB of training state does not fit one GPU, and Llama 2 7B's 184,320 GPU-hours would take 21 years on one. **Data parallelism** runs copies of the model on different batches and averages their gradients; ZeRO and FSDP shard what the copies would duplicate. **Tensor parallelism** splits each matrix multiplication across GPUs, **pipeline parallelism** splits the layers, and **context parallelism** splits a long sequence. A large run combines all of them, with the GPUs that exchange the most data placed closest together.

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) covers the number formats and [mixed precision](../ai-maths/module_19_EN.html#mixed), and [Module 20](../ai-maths/module_20_EN.html#flops) counts FLOPs and time. [Systems for AI, Module 8](../ai-systems/module_08_EN.html#memory) breaks a training step into compute, memory and communication and [chooses a parallel layout](../ai-systems/module_08_EN.html#layouts); [its Module 6](../ai-systems/module_06_EN.html#mfu) measures utilisation. [AI Module 8](../ai/module_08_EN.html#s7) covers stability and precision at scale, [counts memory](../ai/module_08_EN.html#s8), and [provokes an instability in Lab 3](../ai/module_08_EN.html#lab3). In Pretraining in Practice, [Module 3](../pretrain/module_03_EN.html#memory) measures the tensors a training step saves and what bf16 and activation checkpointing change, [Module 6](../pretrain/module_06_EN.html#zero) divides the 16 bytes per parameter by ZeRO's stages and counts what each rank holds, and [Module 9](../pretrain/module_09_EN.html#budget) turns a budget into the memory, layout, GPU-hours and cost of a run; [Module 10](../pretrain/module_10_EN.html#spikes) catches a spike with a stated rule, rolls back to the last good checkpoint and skips the offending data.

## Exercises {#exercises}

:::: exercise Memory for 13 billion parameters {#ex-12-1} ★
How much memory does mixed-precision AdamW need for a model of 13 billion parameters, before activations? How many 80 GB GPUs must share it, at the least? If eight GPUs shard only the optimiser state, ZeRO's first stage, how much does each hold?
::: solution
$16\times13\times10^9=208$ GB, so at least three 80 GB GPUs, since $208/80=2.6$, and more once activations are counted. In ZeRO's first stage each GPU keeps the 4 bytes of bf16 weight and gradient for every parameter, 52 GB, plus an eighth of the 12 bytes of optimiser state, 19.5 GB: 71.5 GB each.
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

:::: exercise What utilisation was reported {#ex-12-2} ★★
Llama 2 70B was trained on 2 trillion tokens. Estimate its training FLOPs and its GPU-hours on A100s at 40% of 312 TFLOP/s. Meta reported 1,720,320 GPU-hours. What utilisation does that imply, and what energy at 400 W per GPU?
::: solution
$6\times70\times10^9\times2\times10^{12}=8.4\times10^{23}$ FLOPs. At $1.248\times10^{14}$ FLOP/s that is $6.73\times10^9$ GPU-seconds, about 1.87 million GPU-hours. At full rate it would be 747,863 GPU-hours, so the reported 1,720,320 imply an MFU of 43.5%. The energy is $1{,}720{,}320\times400$ W, about 688 MWh.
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

:::: exercise How the z-loss holds the normaliser {#ex-12-3} ★★★
The softmax over logits $z_1,\dots,z_V$ has normaliser $Z=\sum_je^{z_j}$. Show that adding a constant $c$ to every logit leaves every probability, and so the cross-entropy, unchanged, but adds $c$ to $\log Z$. Then show that the z-loss $\lambda(\log Z)^2$ changes at rate $2\lambda\log Z$ along that shift, so that along it the total loss is lowest at $\log Z=0$. With PaLM's $\lambda=10^{-4}$ and $|\log Z|=5$, what does the z-loss add per token, and how strong is its pull?
::: solution
$e^{z_i+c}/\sum_je^{z_j+c}=e^ce^{z_i}/(e^c\sum_je^{z_j})=e^{z_i}/\sum_je^{z_j}$, so no probability moves, and the cross-entropy, which depends only on the probabilities, cannot tell the shifted logits apart. But $\log\sum_je^{z_j+c}=c+\log Z$. Along the shift the cross-entropy is constant and the z-loss is $\lambda(\log Z+c)^2$, whose derivative in $c$ is $2\lambda(\log Z+c)$: zero only where the shifted normaliser's logarithm is 0, and pointing towards it everywhere else. So gradient descent pulls $\log Z$ towards 0, and nothing else in the loss resists. At $|\log Z|=5$ the z-loss adds $10^{-4}\times25=0.0025$ nats per token, and pulls with strength $2\times10^{-4}\times5=0.001$: tiny beside the cross-entropy, but the only term of the loss that acts on $\log Z$; weight decay, which shrinks the weights that produce the logits, is the only other restraint.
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

## Check yourself {#quiz}

```quiz
? Why does mixed-precision training keep a 32-bit copy of the weights?
- [ ] bf16 cannot represent numbers as large as the weights
- [x] A typical update is smaller than bf16's spacing near the weight, so it would round away
- [ ] Gradients must be computed in 32 bits
> Near 1, bf16's neighbours are about 0.0039 below and 0.0078 above, far more than an update of $3\times10^{-4}$.

? What makes up the 16 bytes per parameter of mixed-precision AdamW?
- [x] bf16 weight and gradient, an fp32 master weight, and two fp32 moments
- [ ] Four fp32 copies of the weight
- [ ] An fp32 weight and gradient and two bf16 moments
> $2+2+4+4+4=16$, before activations.

? What does gradient clipping bound?
- [ ] The learning rate
- [x] The norm of the gradient that one step passes to the optimiser
- [ ] The size of the logits
> It rescales the whole gradient when its norm exceeds the threshold, keeping the direction.
```
