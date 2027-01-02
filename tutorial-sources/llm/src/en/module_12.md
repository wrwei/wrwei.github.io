---
title: Stability, precision and the cost of a run
part: 4
minutes: 85
needs: Modules 5 and 11; number formats help ([Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html))
lead: Keep a long run from diverging, and work out what it costs in memory, time and energy.
goals:
  - Explain loss spikes and how gradient clipping, the z-loss and QK-norm address different risks
  - Count the memory of mixed-precision AdamW, 16 bytes per parameter, so 112 GB for 7 billion parameters before activations
  - Estimate the GPU-hours and energy of a run
---

## Spikes {#spikes}

A sudden jump in training loss is a **loss spike**. Loss can recover quickly or keep rising until the run diverges. [PaLM, Section 5.1](https://arxiv.org/abs/2204.02311) reports roughly 20 spikes at irregular intervals in its largest model despite gradient clipping. The team restarted from checkpoints about 100 steps before spikes and skipped 200 to 500 batches. Replaying the batches from earlier checkpoints did not reproduce the spikes, suggesting an interaction between the batch and the model state.

[Wortsman and others (2023)](https://arxiv.org/abs/2309.14322) reproduced two instabilities with small models at high learning rates. First, gaps between attention scores $q\cdot k/\sqrt d$ can grow until the softmax puts almost all the weight on one position. Its entropy collapses and its derivatives with respect to the scores shrink. Second, the output logits can drift together. Adding a common offset leaves the probabilities unchanged, so cross-entropy gives no preference among such offsets.

- **Gradient clipping** rescales the whole gradient when its norm exceeds a threshold $c$: $g\leftarrow g\min(1,c/\|g\|)$. Leave a zero gradient unchanged. For Adam this limits the input to the moment estimates. The parameter update can still have norm above $c$. [GPT-3](https://arxiv.org/abs/2005.14165) and Llama 2 clipped at 1.0.
- The **z-loss** adds $\lambda(\log Z)^2$ to the loss at every position, where $Z=\sum_je^{z_j}$ is the softmax's normaliser. It encourages $\log Z$ to stay near zero without imposing a hard bound on the logits. This can help in low precision, where a large common offset can erase small differences. PaLM used $\lambda=10^{-4}$ (Exercise 12.3).
- **QK-norm** normalises queries and keys before the dot product. Simply scaling both inputs up can no longer inflate scores quadratically. Their alignment and any learned gains still matter. [Dehghani and others (2023)](https://arxiv.org/abs/2302.05442) observed nearly one-hot attention and divergence while scaling up vision transformers. QK-norm helped them train a 22-billion-parameter model.

A lower learning rate, a warmup and Adam's $\beta_2=0.95$ (Module 5) help too.

::: example Clipping a gradient
A gradient $(3,4,12)$ has norm 13. Clipped at 1 it becomes $(3,4,12)/13\approx(0.231,0.308,0.923)$: the same direction with norm 1. A gradient of norm 0.8 is left alone. In the compute block's worst step the norm reached 17.1, so clipping at 1 would have scaled it by about 0.058.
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

::: compute A spike and two remedies
Train Module 5's two-block model at a learning rate of 0.05 (about 17 times Module 5's), with 100 warmup steps. Hold initial weights fixed. We chose batch seeds 7–9 to include a visible spike. Repeat each sequence of batches with clipping at norm 1, then with clipping plus a z-loss coefficient of $10^{-4}$. Count post-warmup steps whose loss exceeds the previous 50-step minimum by at least one bit. The worst loss also excludes warmup. The peak gradient norm covers all steps before clipping. Record the mean $|\log Z|$ on the last training batch before its update. All losses shown are cross-entropies in bits per token, excluding the penalty.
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

The plain runs with seeds 7 and 8 each flag one step. With seed 8 the loss goes from 3.41 bits to 5.23 at step 119 and back to 3.00 at step 120. A plot of 20-step means would hide much of that jump. No clipped run crosses the threshold here, although the raw gradient norm can exceed 1. The z-loss reduces the final batch's mean $|\log Z|$ from 5.4–7.2 with clipping alone to 3.6–4.0. Its effect on held-out loss varies in sign. Three selected seeds in 64-bit arithmetic give little evidence about its benefit at low precision. For a different failure mode see [AI Module 8's Lab 3](../ai/module_08_EN.html#lab3), where QK-norm curbs sustained growth in attention scores.

## Precision and memory {#memory}

**bf16** has the same eight exponent bits as fp32, giving a similar range, but only seven fraction bits, about two to three significant decimal digits. fp16 has more fraction bits and a narrower range. [Loss scaling](https://arxiv.org/abs/1710.03740) can keep small fp16 gradients from rounding to zero. Some GPUs also support 8-bit products, as in [DeepSeek-V3's fp8 matrix multiplications](https://arxiv.org/abs/2412.19437). In the **mixed precision** scheme below, matrix multiplications use bf16 inputs and fp32 accumulation, and the optimiser updates an fp32 master copy so that even small changes register.

::: example An update that bf16 cannot hold
A weight equal to 1 receives an update of $3\times10^{-4}$, Llama 2 7B's peak learning rate times an Adam step of 1. The bf16 numbers nearest 1 are $1-2^{-8}\approx0.9961$ and $1+2^{-7}\approx1.0078$, so $1\pm3\times10^{-4}$ rounds back to 1, and the update is lost. In fp32 the spacing immediately above 1 is $2^{-23}\approx1.2\times10^{-7}$, and the update registers.
```check
holds(Rational(3, 10**4) < Rational(1, 2**8)/2)
holds(Rational(3, 10**4) < Rational(1, 2**7)/2)
rounds(1 - Rational(1, 2**8), "0.9961")
rounds(1 + Rational(1, 2**7), "1.0078")
rounds(Float(2)**-23*10**7, "1.2")
holds(Rational(3, 10**4) > Rational(1, 2**23))
```
:::

This version of mixed-precision AdamW stores, per parameter, the bf16 weight (2 bytes), its bf16 gradient (2), the fp32 master weight (4) and Adam's two fp32 moments (4 each): **16 bytes per parameter** before any activations. A model of 7 billion parameters needs 112 GB for these alone, more than one 80 GB GPU holds. The activations come on top, with many tensors scaling as batch size times sequence length times width per layer. Materialising attention matrices also costs space quadratic in sequence length. **Activation checkpointing** keeps only some of them and recomputes the rest in the backward pass, with about a third more compute if we repeat a full forward pass. [ZeRO](https://arxiv.org/abs/1910.02054) shards the 16 bytes across GPUs that each train a copy of the model on different batches (data parallelism, below). Its first stage splits the 12 bytes of optimiser state, the second also the gradients, and the third the weights too, as in PyTorch's FSDP (fully sharded data parallel) with full sharding.

::: example 112 GB for 7 billion parameters
$7\times10^9\times(2+2+4+4+4)=1.12\times10^{11}$ bytes, 112 GB. Sharded across eight GPUs in ZeRO's third stage, each holds 14 GB of it, leaving room for activations on an 80 GB GPU.
```check
same(2 + 2 + 4 + 4 + 4, 16)
same(7*10**9*16, 112*10**9)
same(Rational(112, 8), 14)
```
:::

## The bill {#bill}

Approximate a dense model's forward and backward work by $6ND$ FLOPs (Module 4). This shortcut can undercount attention at long contexts. **Model FLOPs utilisation** (MFU) divides useful model FLOPs per second by aggregate peak throughput, excluding recomputation from the useful work. With a single GPU's dense peak rate in FLOP/s and MFU as a fraction, estimate total GPU-hours by
$$
\text{GPU-hours}\approx\frac{6ND}{\text{peak}\times\text{MFU}\times3600}.
$$
PaLM reported 46.2% MFU including attention. GPU energy is GPU-hours times average GPU power. Using rated power gives a rough estimate that excludes other hardware and cooling. The [Llama 2 model card](https://huggingface.co/meta-llama/Llama-2-7b) lists 184,320 A100 GPU-hours for the 7B model, 400 W per GPU and estimated emissions of 31 tonnes of CO₂ equivalent. At rated power those GPUs would consume about 74 MWh.

::: example Llama 3 405B's bill
The [Llama 3 paper](https://arxiv.org/abs/2407.21783) gives a pretraining budget of $3.8\times10^{25}$ FLOPs and reports 38–43% bf16 MFU on up to 16,384 H100 GPUs. Assume 40% of a dense bf16 peak of about 989 TFLOP/s per [H100 SXM](https://www.nvidia.com/en-us/data-center/h100/). That gives about 26.7 million GPU-hours, or 1,629 hours (68 days) at a constant 16,384 GPUs. The [Llama 3.1 model card](https://huggingface.co/meta-llama/Llama-3.1-405B) reports 30.84 million GPU-hours for 405B, 16% more. Our estimate ignores downtime and variations in throughput. At a constant 700 W per GPU, the reported hours would correspond to about 21.6 GWh.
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

Parallelism is what makes such runs possible at all. A 7-billion-parameter model's 112 GB of training state does not fit one 80 GB GPU, and Llama 2 7B's 184,320 GPU-hours equal 21 GPU-years. **Data parallelism** runs copies of the model on different batches and averages their gradients; ZeRO and FSDP shard what the copies would duplicate. **Tensor parallelism** splits large matrix multiplications across GPUs, **pipeline parallelism** splits the layers, and **context parallelism** splits a long sequence. A large run can combine all of them, with the GPUs that exchange the most data placed closest together.

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 19](../ai-maths/module_19_EN.html#formats) covers the number formats and [mixed precision](../ai-maths/module_19_EN.html#mixed), and [Module 20](../ai-maths/module_20_EN.html#flops) counts FLOPs and time. [Systems for AI, Module 8](../ai-systems/module_08_EN.html#memory) breaks a training step into compute, memory and communication and [chooses a parallel layout](../ai-systems/module_08_EN.html#layouts); [its Module 6](../ai-systems/module_06_EN.html#mfu) measures utilisation. [AI Module 8](../ai/module_08_EN.html#s7) covers stability and precision at scale, [counts memory](../ai/module_08_EN.html#s8), and [provokes an instability in Lab 3](../ai/module_08_EN.html#lab3). In Pretraining in Practice, [Module 3](../pretrain/module_03_EN.html#memory) measures the tensors a training step saves and what bf16 and activation checkpointing change, [Module 6](../pretrain/module_06_EN.html#zero) divides the 16 bytes per parameter by ZeRO's stages and counts what each rank holds, and [Module 9](../pretrain/module_09_EN.html#budget) turns a budget into the memory, layout, GPU-hours and cost of a run; [Module 10](../pretrain/module_10_EN.html#spikes) catches a spike with a stated rule, rolls back to the last good checkpoint and skips the offending data.

## Exercises {#exercises}

:::: exercise Memory for 13 billion parameters {#ex-12-1} ★
How much memory does mixed-precision AdamW need for a model of 13 billion parameters, before activations? How many 80 GB GPUs must share it, at the least? If eight GPUs shard only the optimiser state, ZeRO's first stage, how much does each hold?
::: solution
$16\times13\times10^9=208\times10^9$ bytes, or 208 GB, so at least three 80 GB GPUs, since $208/80=2.6$, and possibly more once activations and temporary buffers are counted. In ZeRO's first stage each GPU keeps the 4 bytes of bf16 weight and gradient for every parameter, 52 GB, plus an eighth of the 12 bytes of optimiser state, 19.5 GB: 71.5 GB each.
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
$6\times70\times10^9\times2\times10^{12}=8.4\times10^{23}$ FLOPs. At $1.248\times10^{14}$ FLOP/s that is $6.73\times10^9$ GPU-seconds, about 1.87 million GPU-hours. At full rate it would be 747,863 GPU-hours, so the reported 1,720,320 imply an estimated MFU of 43.5%. The estimated GPU energy is $1{,}720{,}320\times400$ Wh, about 688 MWh.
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
$e^{z_i+c}/\sum_je^{z_j+c}=e^ce^{z_i}/(e^c\sum_je^{z_j})=e^{z_i}/\sum_je^{z_j}$, so no probability moves, and the cross-entropy, which depends only on the probabilities, cannot tell the shifted logits apart. But $\log\sum_je^{z_j+c}=c+\log Z$. Along the shift the cross-entropy is constant and the z-loss is $\lambda(\log Z+c)^2$, whose derivative in $c$ is $2\lambda(\log Z+c)$. For $\lambda>0$ this derivative has the sign of $\log Z+c$. Moving in the negative gradient direction therefore pulls the shifted log normaliser towards zero. At $|\log Z|=5$ the z-loss adds $10^{-4}\times25=0.0025$ nats per token, and pulls with strength $2\times10^{-4}\times5=0.001$. This is a derivative along a shared logit shift. An update to model parameters can change the differences between logits as well.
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
- [x] An update smaller than half the gap to the next bf16 number in its direction would round away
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
