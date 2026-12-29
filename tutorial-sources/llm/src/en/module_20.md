---
title: Anatomy of a pretraining run
part: 6
minutes: 90
needs: Modules 9, 11 and 12
lead: Follow a pretraining run from its first step to its final checkpoint, choose its data with small experiments, and keep it running through failures.
goals:
  - Lay out the stages of a modern run, from warmup to annealing on high-quality data and checkpoint averaging, as Llama 3, OLMo 2 and DeepSeek-V3 ran them
  - Judge data with small runs, from annealing tests on a half-trained model to small models that order about 80% of pairs of corpora as 1-billion-parameter models do
  - Set a checkpoint interval with Young's rule, $\sqrt{2\delta M}$: 19 minutes for a one-minute save at Llama 3's rate of one interruption every 3.1 hours
---

A pretraining run is where the parts of this series meet: the data of Modules 7 to 9, the budget of Module 10, the schedule and batch of Module 11, the stability measures and the bill of Module 12, the decoder of Module 17 and the long context of Module 19. Three things decide whether a run pays: the order of its stages, the data chosen for it with small experiments before it starts, and how it survives the failures that interrupt it every few hours.

## Stages of a run {#stages}

Many large runs combine four stages. During **warmup** the learning rate rises, often while the batch grows. The **main phase** spends most of the compute on a broad mixture. **Annealing** reduces the learning rate and can be paired with a change of mixture, as in OLMo 2's **mid-training**. A **long-context stage** can come before or after the final decay or be omitted. Compare these reported schedules. Here M, B and T mean million, billion and trillion.

| Stage | Llama 3 405B | OLMo 2 7B | DeepSeek-V3 |
|---|---|---|---|
| Warmup | 8,000 steps | 2,000 steps | 2,000 steps |
| Main phase | cosine, 1.2 million steps | cosine, about 4T tokens | constant, then cosine |
| Final decay | 40M tokens as printed, to 0 | 50B tokens per branch, to 0 | 500B tokens at low rates |
| Long context | 8K to 128K, 800B tokens | none | 4K to 128K, 2,000 steps |
| Final weights | average of checkpoints | average of three runs | not stated |

[Llama 3 405B](https://arxiv.org/html/2407.21783v3) used a peak learning rate of $8\times10^{-5}$ and token batches of 4M, 8M and 16M. The team increased the shares of mathematics and non-English text, then extended the context from 8K to 128K over about 800B tokens. This is 5.1% **relative to** the 15.6T standard pretraining budget reported in the introduction. They then reduced the learning rate linearly to zero, upsampled selected data and averaged checkpoints. Read the units carefully. Section 3.4.3 says 40M tokens, equivalent to just 2.5 batches of 16M. Treat that duration as uncertain. The separate data experiments below used 40B tokens on a smaller model.

[OLMo 2 7B](https://arxiv.org/html/2501.00656v2) illustrates two ways to count tokens. From a common checkpoint at 3.90T tokens (rounded to 4T in Table 9), the team trained three branches of 50B tokens each on different orders of Dolmino Mix 1124 and averaged their weights. Each path saw 3.95T tokens. Total work across the branches and shared prefix was 4.05T, of which 150B, or 3.7%, went to mid-training. GSM8K rose from 24.1 to 67.5 and MMLU from 59.8 to 63.7. The mixture included GSM8K training examples. The comparison alone cannot separate the effects of data, decay and averaging.

[DeepSeek-V3](https://arxiv.org/html/2412.19437v1) warmed up to $2.2\times10^{-4}$ and held that rate until the cumulative count reached 10T. It decayed to $2.2\times10^{-5}$ over 4.3T tokens, held that rate for 333B and used $7.3\times10^{-6}$ for the last 167B. The batch grew from 3,072 to 15,360 sequences over the first 469B tokens. Two further phases of 1,000 steps each extended the window to 32K and 128K at the final rate. The team also kept an exponential moving average of the weights in CPU memory to estimate performance after decay.

::: example DeepSeek-V3's stages in tokens and hours
A main-phase step of 15,360 sequences of 4,096 tokens holds 62.9 million tokens, and so does a long-context step: 1,920 sequences of 32,768 tokens, then 480 of 131,072. The 2,000 long-context steps are therefore 126 billion tokens, 0.85% of the 14.8 trillion of pretraining. They took 119,000 GPU-hours, 4.5% of pretraining's 2,664,000. At pretraining's 180,000 GPU-hours per trillion tokens they would have taken about 22,600, so a long-context token cost 5.3 times as much as a pretraining token. Warmup and the peak-rate plateau together covered about 68% of pretraining tokens. Cosine decay covered 29% and the two low rates the last 3.4%.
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

The annealing does two jobs at once. The first is Module 11's: at a high learning rate the weights jitter around a minimum, and lowering the rate lets them settle, so the loss falls fast once the decay starts. [MiniCPM](https://arxiv.org/abs/2404.06395) (Hu and others, 2024) found a decay over 10% of the tokens enough for the best result, and one over 2.5% too short. OLMo 2's team compared peak learning rates from $3\times10^{-4}$ to $1.2\times10^{-3}$. Decayed to zero, a run with a higher peak gained more, but "by exactly the amount that the pretraining is worse", and all ended at nearly the same training loss.

The second job is the data's. MiniCPM's team argued that data seen during the decay, while the loss falls fastest, counts most, and that a small high-quality set spread over the whole run would have to be repeated many times. MiniCPM decayed a 2.4-billion-parameter model on its pretraining data with high-quality and instruction data mixed in, and after the same fine-tuning it scored 50.9 on MMLU and 42.3 on GSM8K, against 44.6 and 27.7 when it decayed on pretraining data alone. [Blakeney and colleagues](https://arxiv.org/abs/2406.03476) (2024) trained a 7-billion-parameter model on 1 trillion tokens, and for the last 20% dropped its large, lightly filtered Common Crawl component and raised domain-specific data and code to 35% each: MMLU rose by 6.90 points, GSM8K by 8.26 and the coding benchmark HumanEval by 6.17. The best span was 10% to 20% of the run. MMLU peaked at 10% and the average over all their tasks at 20%; beyond that, mathematics and code kept improving at the cost of general abilities. The gains can shrink with scale: annealing on the training sets of GSM8K and MATH raised a Llama 3 8B model's validation scores by 24.0% and 6.4%, but made a negligible difference to the 405B model. Llama 3's own annealing data left out the training sets of common benchmarks.

Averaging finishes what the decay starts. Llama 3 averaged checkpoints from its annealing phase. OLMo 2 averaged three mid-training runs that started from the same checkpoint with different data orders, which it calls **souping**. On six candidate mixtures, the average did at least as well as the best single run on the general benchmarks every time, and on a 200-question sample of GSM8K in five of the six. Sanyal and others (2023) averaged the latest five checkpoints, spaced apart, of GPT-2-sized models trained at high learning rates, and found that averaging acts like a decay. Their 125-million-parameter model's held-out loss after 70,000 steps fell from 2.963 to 2.917, and the gain grew with the learning rate and, up to a point, with the spacing of the checkpoints. Hägele and others (2024) found that averaging along a constant-rate run improves the loss markedly but leaves a gap to a real decay. **Checkpoint averaging** works for the reason decay does: near a minimum, checkpoints far enough apart scatter almost independently around it, and the average of $k$ of them has about $1/k$ of their variance, and so about $1/k$ of their excess loss (Exercise 20.3). The compute block separates the two jobs of the annealing.

::: compute Finishing a run five ways
Make a noisy web text from Module 5's 20,000 training sentences by turning a fifth of them into word salad, their words shuffled with the full stop kept at the end; Module 7's rule-based filters let such salad through. Make a small clean source of 5,000 new sentences. Train Module 5's two-block model for 1,000 steps, the first 800 on the web text at Module 5's constant learning rate. From the state at step 800, finish in four ways: (a) at the same constant rate on the web text; (b) with the learning rate decaying linearly to zero over the last 200 steps, still on the web text; (c) with the same decay on the clean text only, an anneal; (e) with the decay on batches half clean and half web. Run (d) averages the ten checkpoints that (a) saved every 20 steps from step 820. Score each model on Module 5's held-out sentences, both clean and with a fifth of them shuffled the same way, by the share of the verb's probability on the right number after a near phrase, and by its loss on the clean text at the first words of sentences, at verbs and at the other words. Each of three seeds sets the initial weights and the batches. Compared with Module 5's block, the data, the scoring on web text and by kind of word, the split of training into a main phase and a finish, AdamW as a function, and the averaging are new, and the agreement test keeps only its near-phrase half. The model and its gradients are unchanged, so the gradient check and the sampling are left out.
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

For each seed, compare the finishes from the same checkpoint. Mean clean loss starts at 2.608 bits per token. Another 200 steps at a constant rate (a) save 0.026 bits. Decay on the same batches (b) saves 0.045. By seed, (b) beats (a) by 0.022, 0.019 and 0.016 bits using the printed values. Averaging the ten checkpoints (d) matches (b) to three decimals on clean text (2.563) and comes close on web text (2.916 against 2.914). Equal rounded means can hide different individual runs.

Decay on clean text alone (c) reaches 2.478 bits on clean text, 0.085 below (b), but its web loss jumps from (b)'s 2.914 to 3.472. Shuffled sentences are now more surprising. On clean sentences with a *near* phrase, the mean share of verb probability assigned to the correct number rises from 0.700 in (b) to 0.883 in (c). It rises in all three paired runs, although it varies from 0.741 to 0.970 in (c). This statistic conditions on predicting a verb. It is not the fraction of sentences generated correctly.

With half of each batch from each source, (e) gains 0.042 bits on clean text over (b), about half of (c)'s gain, at a cost of 0.010 bits on web text. A team choosing between (c) and (e) needs to know how often its users encounter noisy text. Here both sources come from the same grammar. The experiment cannot tell us how adding mathematics or code would affect other tasks.

::: example What salad costs a clean sentence
The grammar starts a sentence with “the”, “a” or “some” with probabilities $\tfrac12$, $\tfrac14$ and $\tfrac14$. Its first-word entropy is 1.5 bits. For a fixed sentence, a random shuffle puts a determiner first with probability equal to the number of determiners divided by the number of words before the full stop. There are two determiners without *near* and three with it. Averaging those ratios over the grammar gives 0.339. The choice of determiner is independent of the adjective counts, so its relative probabilities stay the same.

If a fifth of sentences are shuffled, a predictor that knows the mixture gives each clean first word $0.8+0.2\times0.339\approx0.868$ of its clean probability. This costs $-\log_2 0.868\approx0.20$ extra bits. The predicted 1.70 bits are close to (b)'s 1.707. With no shuffling (c) scores 1.493. For roughly a tenth shuffled, the prediction is 1.60 and (e) scores 1.593.

Weight the differences between (b) and (c) by the printed position frequencies. First words contribute about 0.027 bits, verbs 0.019 and all remaining positions 0.039. The 200 steps in (c) predict 102,400 tokens, equivalent in volume to 2.6 passes over 39,386 tokens. Windows are sampled with replacement.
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

## Choosing data with small runs {#ablations}

A data decision tested at full scale costs a full run, and a test at small scale may not carry over. Small models sit at chance on many benchmarks, and even Blakeney and others' 7-billion-parameter model scored 24.70 on MMLU, chance for four options, after 0.5 trillion tokens, and 35.69 after 1 trillion. Where small models do score, a change of random seed moves the score. Two kinds of experiment are in use.

The first trains small models from scratch on each candidate and ranks them, the proxy models of [Module 9](module_09_EN.html#mixtures). Llama 3 chose its mixture with such scaling-law experiments: small models trained on a candidate mixture predicted how a large model would do on it, and the best candidates were checked on a larger model. [Magnusson and colleagues](https://arxiv.org/abs/2504.11393) (2025) measured how far such rankings carry. Their DataDecide suite holds 1,050 models: 25 corpora, 14 sizes from 4 million to 1 billion parameters and 3 seeds, trained to 100 tokens per parameter (the second and third seeds of the smaller sizes were stopped early). They scored each way of choosing by its **decision accuracy**: the share of pairs of corpora that it puts in the order of the 1-billion-parameter models' scores, each averaged over three seeds. Ranking the corpora by 150-million-parameter models got about 80% of the pairs right, and eight ways of fitting scaling laws across several small sizes did no better for the same compute. The metric mattered more. Scored by the likelihood of the correct answer instead of by accuracy (Module 13), small models predicted the ranking on MMLU, ARC, HellaSwag, MBPP and HumanEval more than 80% of the time with 0.01% of the compute of the target models. Some tasks stayed hard to predict at every size, and for some corpora the seeds alone gave the 1-billion-parameter models' accuracy a standard deviation of up to 2 points.

The second tests data where it will be used: at the end of a run. Llama 3 judged each small domain-specific data set by taking a Llama 3 8B model halfway through its training and annealing its learning rate linearly to zero over 40 billion tokens, with the new data at 30% of the mixture and the default mixture at 70%. Its team found this cheaper than running scaling-law experiments for every small data set. OLMo 2 calls its version **microannealing**: a candidate source is mixed with web text in a chosen proportion, and the learning rate decays to zero at the pace suited to that small budget. Its 19 microanneals, 130 billion tokens in all, cost less than its three 50-billion-token mid-training runs, and showed results within 10 billion tokens. One, with 35% mathematics, GSM8K's training split among it, and 65% web text, raised the score on a 200-question sample of GSM8K from 28.5 to 63.5 in 576 million tokens. Blakeney and others used their end-of-training phase the same way. Dropping the mathematics subsets from it left GSM8K at 11.37 and MMLU at 29.71, against 20.47 and 43.19 with them and 14.71 and 35.69 with no upsampling at all, so those subsets carried most of the model's mathematics, a finding made an order of magnitude more cheaply than with full runs.

An annealing test measures the data at the stage where it will be used, on a model large enough and far enough into training to register on hard benchmarks. It does not say what the data would be worth in the main mixture, and a gain seen on a smaller model can vanish on the largest, as Llama 3's mathematics gains did. And a score on few questions is noisy (Module 13): 200 questions are enough to see a jump from 28.5 to 63.5, not to rank mixtures a few points apart.

::: example What a data test costs
Llama 3's annealing test runs an 8-billion-parameter model over 40 billion tokens: $6ND=1.92\times10^{21}$ FLOPs, 0.27% of the 8B model's full run on 15 trillion tokens, $7.2\times10^{23}$ FLOPs, and 0.005% of the 405B model's $3.8\times10^{25}$. One 8B run pays for 375 such tests, each of which sees 12 billion tokens of the new data. In DataDecide, a 150-million-parameter model (151.9 million without the embedding) on 15 billion tokens costs $1.37\times10^{19}$ FLOPs, 1.9% of the 1-billion-parameter model, 1,176.8 million parameters on 100 billion tokens. Ranking all 25 corpora at the small size costs about half of one large run, against 75 large runs to rank them with three seeds. On a 200-question sample, a score of 63.5% has a standard error of $\sqrt{0.635\times0.365/200}\approx0.034$, so its 95% interval is about ±6.7 points.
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

## Keeping the run alive {#operations}

In a synchronous run, one GPU failure can stop the entire job. The job may have to restart from the last durable checkpoint. Over a 54-day stretch of Llama 3 405B's pretraining there were 466 interruptions. Forty-seven were planned, for firmware upgrades and changes to the configuration or the data. The other 419 were not, and about 78% of those were put down to confirmed or suspected hardware faults. Faulty GPUs caused 148, their HBM3 memory 72, software bugs 54, and network switches and cables 35; six were **silent data corruption**, hardware computing wrong values without raising an error. Automation handled all but three, and for Llama 3 as a whole the team kept the **effective training time**, the share of elapsed time spent on useful training, above 90%. Failures grow with the job. In Meta's research clusters, Kokolis and others (2025) found a job's **mean time between failures** to fall in inverse proportion to its number of GPUs. From one cluster's rate of 6.5 failures per 1,000 days of an eight-GPU server, they projected 1.8 hours for a job on 16,384 GPUs, the same order as Llama 3's one unexpected interruption every 3.1 hours, and 0.23 hours on 131,072. Smaller effects show too: Llama 3's throughput varied by 1–2% with the time of day, as heat slowed the GPUs, and when all its GPUs paused at once, for a checkpoint or a collective operation, the data centre's power draw swung by tens of megawatts.

To resume at an optimiser step boundary, save the master weights, Adam's two moments, the step and scheduler, the sampler position and random states for each worker. Keep the tokenizer, data manifest, configuration and any extra state such as a moving average. Test a restore against an uninterrupted run. Exact replay also depends on deterministic operations and batch construction. A checkpoint halfway through gradient accumulation needs the partial gradients and microbatch position as well.

In Module 12's mixed-precision example, the bf16 copies can be regenerated and the next step starts with fresh gradients. Three fp32 arrays cost 12 bytes per parameter, 4.86 TB for 405 billion parameters before metadata or extra copies. This estimates a payload. It does not measure Llama 3's checkpoint size. With asynchronous writes the visible pause may be short while a snapshot is still in transit. Keep the last verified, durable checkpoint until the next one is complete, and retain older versions in case corruption is detected late ([AI Module 8](../ai/module_08_EN.html#s11)).

Consider periodic blocking saves. Let $\delta$ be the pause per save, $\tau$ the useful work between saves and $M$ the mean time between job interruptions. Suppose failures are rare, independent of the schedule and approximately uniform within an interval. Ignore failures during saving or recovery. A failure then loses about $\tau/2$ work on average. For $\delta\ll\tau\ll M$ the first-order estimate of time lost per unit of training is
$$
\frac{\delta}{\tau}+\frac{\tau}{2M},
$$
smallest at **Young's interval** (Young, 1974)
$$
\tau^*=\sqrt{2\delta M},
$$
where the two terms are equal, totalling $\sqrt{2\delta/M}$. A constant restart time $R$ adds about $R/M$ independently of $\tau$. [Daly's higher-order model](https://doi.org/10.1016/j.future.2004.11.016) refines the approximation. A save ten times slower increases the optimal interval and minimum save-plus-replay overhead by $\sqrt{10}\approx3.2$. If independent GPU failures dominate and any one stops the job, four times as many GPUs halve the interval and double that overhead (Exercise 20.1).

::: example Estimating an interval from the Llama 3 interruption rate
From 419 unexpected interruptions in 54 days, use $M=1{,}296/419\approx3.09$ hours, about 11,135 seconds. Imagine writing 4.86 TB at a sustained 2 TB/s with no contention or staging overhead. With $\delta=2.43$ s we get $\sqrt{2\times2.43\times11{,}135}\approx233$ s, under four minutes, and about $\sqrt{2\delta/M}\approx2.1\%$ overhead before restarts. A one-minute pause gives 19.3 minutes and 10.4%. Saving hourly with that pause gives 17.8%, a rougher estimate because an hour is a substantial fraction of $M$. These are hypothetical policies.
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

## Choose a checkpoint interval {#checkpoint-lab}

::: widget name=checkpoint-cost
Try the one-minute save above. Double the interval and watch the two costs move in opposite directions. Now change only the restart time. Explain why the minimum moves up but stays at the same interval in this model.
:::

A run is watched through a few signals, each pointing at a different fault.

- The training loss, overall and for each source, and the loss on held-out text: a source that moves alone points at its data.
- The gradient norm. In the OLMo team's runs before OLMo 2, its spikes often came before loss spikes, and its slow growth over a run went with more frequent spikes.
- The size of each update relative to the weights, $\lVert\Delta\theta\rVert/\lVert\theta\rVert$ for each layer: a learning rate too high for some layer, or a layer that has stopped learning.
- Activation and logit statistics: the largest attention scores and the output layer's $\log Z$, which QK-norm and the z-loss hold down (Module 12), and the size of each layer's activations.
- Throughput, in tokens per second and MFU (Module 12): a drop flags a slow GPU or link, and Llama 3's team found that a single straggler can slow thousands of GPUs.
- Benchmark scores at intervals (Module 13), since a smooth loss can hide a wrong mixture.
- An estimate of the finished model. At a high learning rate the loss of the raw weights sits above what a decay would reach, so DeepSeek-V3 kept a moving average of the weights to estimate the decayed model, and a short decay branched off a checkpoint (Module 11) gives a direct reading.

OLMo 2's **spike score** is the percentage of observations at least seven standard deviations away from a rolling mean over 1,000 values. In an initialisation ablation the gradient norm score dropped from 0.40% to 0.03%.

If loss spikes, check whether it recovers, examine recent batches and rule out hardware or numerical faults. A persistent problem may call for **rollback** to an earlier checkpoint. PaLM's team restarted about 100 steps before a spike and skipped 200 to 500 batches. From earlier checkpoints the same data could be harmless ([Module 12](module_12_EN.html#spikes)). OLMo 2 identified long repetitions in its data as one contributor. Keep the original logs and data positions so that any intervention can be investigated.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s11) operates a long run: what breaks, what a checkpoint holds, a recovery interval and what to monitor. [Its Section 12](../ai/module_08_EN.html#s12) evaluates during the run, and [Section 14](../ai/module_08_EN.html#s14) covers mid-training and continued pretraining. [Systems for AI, Module 6](../ai-systems/module_06_EN.html#mfu) measures the utilisation a monitor tracks. In this series, [Module 9](module_09_EN.html#mixtures) sets mixture weights with proxy models, [Module 10](module_10_EN.html#beyond) covers over-training and predicting benchmark scores from the loss, and [Module 11](module_11_EN.html#schedules) explains the warmup–stable–decay schedule behind annealing. [Module 12](module_12_EN.html#spikes) treats spikes, [memory](module_12_EN.html#memory) and [the bill](module_12_EN.html#bill), [Module 13](module_13_EN.html#sure) puts intervals on scores, and [Module 14](module_14_EN.html#forgetting) shows why replaying general data limits forgetting, as a mixed anneal does. [Pretraining in Practice, Module 8](../pretrain/module_08_EN.html#alive) recovers a four-process CPU run from an injected crash and a hang at its last checkpoint, bit for bit, and sets Young's interval for failure rates measured in Meta's clusters; [its Module 10](../pretrain/module_10_EN.html#midrun) finishes a run with a decay, an annealing test of a data source and a checkpoint average, and [its capstone, Module 12](../pretrain/module_12_EN.html), takes a 124M model from budget to model card on one rented 8-GPU node.

## Exercises {#exercises}

:::: exercise Young's interval {#ex-20-1} ★
A run on 4,096 GPUs saves its state in 90 seconds and stops unexpectedly once every 12 hours on average. Use Young's rule to estimate the optimal interval and the time lost to saves and replay. Repeat for 16,384 GPUs. Assume independent failures at a fixed rate per GPU, any one of which stops the job, and unchanged save time.
::: solution
$M=43{,}200$ s, so $\tau^*=\sqrt{2\times90\times43{,}200}\approx2{,}789$ s, about 46 minutes, and saving and lost work cost $\sqrt{2\times90/43{,}200}\approx6.5\%$ of the time. On four times the GPUs, failures come four times as often, every 3 hours, so $\tau^*=\sqrt{2\times90\times10{,}800}\approx1{,}394$ s, about 23 minutes, and the cost doubles to 12.9%. The square root halves the interval and doubles the share.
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

:::: exercise What failures cost {#ex-20-2} ★★
Llama 3 405B met 419 unexpected interruptions in 54 days. Suppose it saved every 30 minutes, each save paused training for a minute, and each restart took 10 minutes. How much time does a failure cost on average, restart included? What share of the time goes to saving, to lost work and to restarts? Llama 3's team reported more than 90% effective training time. If that held over these 54 days, what is the most each of the 466 interruptions could have cost on average, and what does that say about saving and restarting?
::: solution
Under the first-order model the failure loses about 15 minutes of work plus 10 minutes of restart time. With $M=1{,}296/419$ hours, about 185.6 minutes, saving costs $1/30\approx3.3\%$, replay $15/185.6\approx8.1\%$ and restarts $10/185.6\approx5.4\%$. Total overhead is about 16.8%. If useful time exceeded 90%, the entire downtime budget would be below $0.1\times1{,}296$ hours, or under 16.7 minutes per interruption averaged over all 466 events. This upper bound includes planned interruptions and any other lost time. Even 419 unexpected failures at 25 minutes each would exceed it. At Young's 19.3 minutes the estimate still gives 10.4% plus 5.4%. The assumed costs are too high to explain that target under this model. The aggregate figure cannot identify the actual save interval or restart time.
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

:::: exercise What averaging buys {#ex-20-3} ★★★
In Module 11's noisy quadratic, let $\theta\leftarrow(1-\eta h)\theta-\eta\xi$ with independent zero-mean noise of variance $\sigma^2>0$, $h>0$ and $0<\eta h<2$. At stationarity the variance is $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$ and mean excess loss is $\tfrac12hV$. Show that checkpoints $s$ steps apart have correlation $\rho=(1-\eta h)^s$ and that the mean of $k$ such regularly spaced checkpoints has variance
$$
\frac{V}{k^2}\Bigl(k+2\sum_{j=1}^{k-1}(k-j)\rho^j\Bigr).
$$
With $\eta=0.1$ and $h=\sigma^2=1$, compare the excess loss of one checkpoint, of the average of 10 checkpoints 20 steps apart, of the average of 10 consecutive steps, and of one checkpoint at $\eta=0.01$.
::: solution
After $s$ steps, $\theta_{t+s}=(1-\eta h)^s\theta_t$ plus noise added after step $t$, which is independent of $\theta_t$. So $\operatorname{cov}(\theta_t,\theta_{t+s})=(1-\eta h)^sV$, and the correlation is $\rho=(1-\eta h)^s$. The variance of an average is the mean of all $k^2$ covariances between its terms: $k$ of them are $V$, and $2(k-j)$ come from pairs $j$ places apart, each $\rho^jV$, which gives the formula. It is $V/k$ when $\rho=0$ and $V$ when $\rho=1$. Here $V=0.1/1.9\approx0.0526$, so one checkpoint sits 0.0263 above the minimum. Twenty steps apart, $\rho=0.9^{20}\approx0.122$, the variance falls to 0.125 of $V$, and the average sits 0.00328 above: 8.0 times closer, near the tenfold gain of independent checkpoints. Consecutive steps have $\rho=0.9$, the variance stays at 0.728 of $V$, and the average sits 0.0191 above: neighbours carry nearly the same noise. A tenfold smaller learning rate gives 0.00251 (Module 11), 10.5 times closer. Averaging well-spaced checkpoints buys nearly what a decay buys, without changing the run, as (d) matched (b) in the compute block. In a real run the weights also drift, so too long a window averages in stale ones.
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

## Check yourself {#quiz}

```quiz
? Why do runs upsample high-quality data while the learning rate decays at the end, rather than throughout?
- [ ] High-quality data cannot be learned at a high learning rate
- [x] It concentrates a limited source near the target evaluation while keeping repeated exposure manageable
- [ ] Upsampling early in a run causes loss spikes
> The useful duration depends on the source and task. Compare both target and general evaluations as you change the mixture.

? Why did Llama 3 judge a small new data set by annealing a half-trained 8B model on it, rather than by training small models on it from scratch?
- [ ] Small models cannot be trained on a small data set
- [x] The test sees the data where it will be used, on a model that registers on hard benchmarks, for a fraction of a run
- [ ] An annealing test also says what the data is worth in the main mixture
> Small models sit near chance on hard benchmarks, and Llama 3's team found the test cheaper than scaling-law experiments for every small data set. It says nothing about the data's worth earlier in a run.

? In the compute block, what did averaging the last ten checkpoints of the constant-rate run do?
- [x] Came within a few thousandths of a bit of the run whose learning rate decayed
- [ ] Changed nothing
- [ ] Matched the anneal on clean text
> Averaging cancels much of the jitter around the minimum that a decay removes, without changing the run; on web text it fell slightly short of the decay.
```
