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

A modern run passes through four stages. In the **warmup** the learning rate rises from near zero over the first few thousand steps (Module 11), and the batch often starts small and grows. The **main phase** spends most of the compute on the broad mixture (Module 9), at a high learning rate that is held or decays slowly. In the **annealing** phase, which OLMo 2 calls **mid-training**, the learning rate falls to zero or close to it while the mixture shifts towards high-quality and target-domain sources. A **long-context stage** trains on longer sequences; it comes late because attention's cost grows with their length (Module 19). The released weights are often an average of several checkpoints. Three published recipes:

| Stage | Llama 3 405B | OLMo 2 7B | DeepSeek-V3 |
|---|---|---|---|
| Warmup | 8,000 steps | 2,000 steps | 2,000 steps |
| Main phase | cosine, 1.2 million steps | cosine, cut at 4T tokens | constant, then cosine |
| Final decay | final 40M tokens, to 0 | 50B tokens, to 0 | 500B tokens at low rates |
| Long context | 8K to 128K, 800B tokens | none | 4K to 128K, 2,000 steps |
| Final weights | average of checkpoints | average of three runs | not stated |

Llama 3 405B followed its cosine schedule from a peak of $8\times10^{-5}$ (Module 11), in batches of 4 million tokens at first, 8 million after 252 million tokens and 16 million after 2.87 trillion. Its team changed the mixture along the way: more non-English text and more mathematics, more recent web data late in the run, and less of the subsets later found to be of lower quality. It lengthened the context from 8K to 128K tokens in six stages, on about 800 billion tokens, 5.1% of its 15.6 trillion. Then it annealed: the learning rate fell linearly to zero while sources of very high quality were upsampled, and the final model is the average of checkpoints from the annealing. The paper puts the annealing at the final 40 million tokens, which at 16 million tokens per batch is two and a half steps; the figure may be a misprint.

OLMo 2 7B spent about 4 trillion tokens of mostly web text in its main phase, on a cosine schedule meant for 5 trillion that it cut off at 4 trillion. Its mid-training then decays the learning rate linearly to zero over 50 billion tokens of a mixture called Dolmino Mix 1124: about half web text filtered more strictly than before, plus instruction data, academic papers, encyclopaedias, questions and answers, and mathematics, much of it synthetic. It ran this stage three times with different data orders and averaged the three models. The paper counts 4.05 trillion tokens in all, 150 billion of them, 3.7%, in the three mid-training runs. Mid-training lifted its GSM8K score from 24.1 to 67.5 and its MMLU from 59.8 to 63.7; its mathematics data included GSM8K's own training split, so part of the first jump comes from training on the benchmark's own kind of problem.

DeepSeek-V3 held its peak learning rate, $2.2\times10^{-4}$, until 10 trillion tokens, decayed it along a cosine to $2.2\times10^{-5}$ over the next 4.3 trillion, and spent the last 500 billion at $2.2\times10^{-5}$ and then $7.3\times10^{-6}$. Its batch grew from 3,072 to 15,360 sequences over the first 469 billion tokens. Two long-context phases of 1,000 steps each then took it from 4K to 32K and 128K tokens, at the final learning rate; Llama 3, by contrast, lengthened its context before its final decay. Throughout, DeepSeek-V3 kept an exponential moving average of the weights in CPU memory, to estimate how the model would perform after the decay.

::: example DeepSeek-V3's stages in tokens and hours
A main-phase step of 15,360 sequences of 4,096 tokens holds 62.9 million tokens, and so does a long-context step: 1,920 sequences of 32,768 tokens, then 480 of 131,072. The 2,000 long-context steps are therefore 126 billion tokens, 0.85% of the 14.8 trillion of pretraining. They took 119,000 GPU-hours, 4.5% of pretraining's 2,664,000. At pretraining's 180,000 GPU-hours per trillion tokens they would have taken about 22,600, so a long-context token cost 5.3 times as much as a pretraining token. The learning rate sat at its peak for 68% of the pretraining tokens, decayed during 29%, and spent the last 3.4% at its two low rates.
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
rounds(Rational(150, 4050)*100, "3.7")
```
:::

The annealing does two jobs at once. The first is Module 11's: at a high learning rate the weights jitter around a minimum, and lowering the rate lets them settle, so the loss falls fast once the decay starts. MiniCPM (Hu and others, 2024) found a decay over 10% of the tokens enough for the best result, and one over 2.5% too short. OLMo 2's team compared peak learning rates from $3\times10^{-4}$ to $1.2\times10^{-3}$. Decayed to zero, a run with a higher peak gained more, but "by exactly the amount that the pretraining is worse", and all ended at nearly the same training loss.

The second job is the data's. MiniCPM's team argued that data seen during the decay, while the loss falls fastest, counts most, and that a small high-quality set spread over the whole run would have to be repeated many times. MiniCPM decayed a 2.4-billion-parameter model on its pretraining data with high-quality and instruction data mixed in, and after the same fine-tuning it scored 50.9 on MMLU and 42.3 on GSM8K, against 44.6 and 27.7 when it decayed on pretraining data alone. Blakeney and others (2024) trained a 7-billion-parameter model on 1 trillion tokens, and for the last 20% dropped its large, lightly filtered Common Crawl component and raised domain-specific data and code to 35% each: MMLU rose by 6.90 points, GSM8K by 8.26 and the coding benchmark HumanEval by 6.17. The best span was 10% to 20% of the run. MMLU peaked at 10% and the average over all their tasks at 20%; beyond that, mathematics and code kept improving at the cost of general abilities. The gains can shrink with scale: annealing on the training sets of GSM8K and MATH raised a Llama 3 8B model's validation scores by 24.0% and 6.4%, but made a negligible difference to the 405B model. Llama 3's own annealing data left out the training sets of common benchmarks.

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
    starts = rs.integers(0, len(ids) - T - 1, size)
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


def windows(ids):
    n = (len(ids) - 1) // T
    return ids[:n * T].reshape(n, T), ids[1:n * T + 1].reshape(n, T)


HX, HY = windows(ids["test"])                         # Module 5's held-out text, clean
WX, WY = windows(ids["web_test"])                     # the same sentences, a fifth of them shuffled
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p, X, Y):                           # positions with at least 8 tokens of context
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
after 800 steps                    2.601        2.961          0.652
(a) constant rate, web             2.587        2.946          0.724
(b) decay, web                     2.562        2.915          0.723
(c) decay, clean only              2.476        3.460          0.915
(d) average of (a)'s last 10       2.561        2.917          0.711
(e) decay, half clean              2.520        2.925          0.780
by seed: bits on clean text; agreement after a near phrase
after 800 steps                2.612 2.591 2.599;  0.555 0.576 0.825
(a) constant rate, web         2.604 2.591 2.566;  0.611 0.724 0.837
(b) decay, web                 2.577 2.565 2.543;  0.613 0.675 0.881
(c) decay, clean only          2.478 2.479 2.470;  0.842 0.925 0.977
(d) average of (a)'s last 10   2.577 2.565 2.542;  0.607 0.661 0.863
(e) decay, half clean          2.530 2.525 2.504;  0.684 0.742 0.913
bits on clean text, mean of seeds: first words of sentences (12.6% of positions), verbs (12.6%), the rest
after 800 steps                1.692  2.671  2.742
(a) constant rate, web         1.718  2.562  2.738
(b) decay, web                 1.708  2.519  2.713
(c) decay, clean only          1.493  2.356  2.662
(d) average of (a)'s last 10   1.705  2.514  2.714
(e) decay, half clean          1.597  2.465  2.685
```
:::

Every finish starts from the same model at step 800, at 2.601 bits per token on clean text. Kept at the constant rate, (a) gains only 0.014 bits in its last 200 steps. With the decay, (b) gains 0.039 and ends 0.025 bits below (a). That is Module 11's noise floor: the decay lets the jittering weights settle. The gap is itself noisy, since (a) stops wherever its jitter has taken it: it is 0.023 to 0.027 in these seeds, but in one of ten further seeds the constant run finished slightly ahead. Averaging does nearly the same without touching the run. Run (d), the mean of (a)'s last ten checkpoints, scores 2.561 on clean text and 2.917 on web text, against (b)'s 2.562 and 2.915. Over ten further seeds it stayed within a few thousandths of a bit of (b) on clean text, on either side, and fell slightly short of it on web text every time: close to a decay without quite matching it, as Hägele and others (2024) found at larger scale.

Annealed on clean text, (c) is far ahead on the clean held-out text: 2.476 bits, 0.086 below (b), about the 2.479 that Module 5's model reached on clean text alone at a constant rate. On web text it is far behind, at 3.460 bits against (b)'s 2.915. It has not simply become a better model: it has become a model of clean text, and the salad that makes up a fifth of the web now surprises it. So much of its gain on the clean held-out text comes from that text being clean, like the anneal's own data: nearly a third of the gain is on the first word of each sentence, where (b) must allow for salad and (c) no longer does (example below). Part of the gain is in what the model does, not only in what it expects. After a near phrase, (a) and (b) put 0.72 of the verb's probability on the right number on average, from 0.61 to 0.88 across seeds: salad puts verbs after random nouns, so the web text teaches agreement noisily. The clean anneal raises the share to 0.915, higher in every seed, though short of Module 5's 0.996. Decay and averaging do not raise it, and in most of ten further seeds both lowered it a little.

Mixing web text into the anneal keeps much of both. Decayed on batches half clean and half web, (e) gains 0.042 bits on clean text over (b), about half of (c)'s gain, and loses only 0.010 on web text. Real anneals mix the same way: Llama 3 tested new data at 30% of its annealing mixture, OLMo 2's mid-training mixtures are about half web text, and Blakeney and others kept a filtered Common Crawl component at 30% to avoid a large shift in the data. On clean text the order is (c), (e), then (b) and (d) together, then (a), in all three seeds, and the same order of the averages came out when the salad was made of random words instead, or made up a tenth or a third of the web. What the toy cannot show is what real annealing data adds, such as mathematics and code, and the benchmark gains that come with it. And its held-out text comes from the same grammar as its clean source, the best case for an anneal.

::: example What salad costs a clean sentence
A clean sentence begins with "the", "a" or "some", with probabilities $\tfrac12$, $\tfrac14$ and $\tfrac14$, an entropy of 1.5 bits. A salad sentence begins with a determiner only when the shuffle puts one first, which happens with probability 0.339 averaged over the grammar's sentences, and the determiner is then "the", "a" or "some" in the same proportions. A model that knows both kinds, and expects a fifth of all sentences to be salad, can therefore give a clean sentence's first word only $0.8+0.2\times0.339=0.868$ of the grammar's probability, which adds $-\log_2 0.868\approx0.20$ bits: 1.70 in all. Run (b) pays 1.708 bits on the first words of the clean held-out text, and run (c), which no longer expects salad, 1.493. Run (e), whose last batches held salad in a tenth of their sentences, pays 1.597, against the 1.60 that a tenth predicts. First words are 12.6% of the scored positions, so they give 0.027 of (c)'s 0.086-bit gain over (b); verbs, another 12.6%, give 0.021, and the remaining three quarters of the words 0.038. The anneal's 200 steps of batch 32 predict 102,400 tokens, 2.6 passes over the 39,386 clean tokens.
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
rounds(Rational(126, 1000)*Rational(1708 - 1493, 1000), "0.027")
rounds(Rational(126, 1000)*Rational(2519 - 2356, 1000), "0.021")
rounds(Rational(748, 1000)*Rational(2713 - 2662, 1000), "0.038")
same(126 + 126 + 748, 1000)
rounds(Rational(27, 86), "0.31")
same(200*32*16, 102400)
rounds(Rational(102400, 39386), "2.6")
rounds(Rational(2601 - 2587, 1000), "0.014")
rounds(Rational(2601 - 2562, 1000), "0.039")
rounds(Rational(2587 - 2562, 1000), "0.025")
same([2604 - 2577, 2591 - 2565, 2566 - 2543], [27, 26, 23])
rounds(Rational(2562 - 2476, 1000), "0.086")
rounds(Rational(2562 - 2520, 1000), "0.042")
rounds(Rational(42, 86), "0.49")
rounds(Rational(2925 - 2915, 1000), "0.010")
```
:::

## Choosing data with small runs {#ablations}

A data decision tested at full scale costs a full run, and a test at small scale may not carry over. Small models sit at chance on many benchmarks, and even Blakeney and others' 7-billion-parameter model scored 24.70 on MMLU, chance for four options, after 0.5 trillion tokens, and 35.69 after 1 trillion. Where small models do score, a change of random seed moves the score. Two kinds of experiment are in use.

The first trains small models from scratch on each candidate and ranks them, the proxy models of [Module 9](module_09_EN.html#mixtures). Llama 3 chose its mixture with such scaling-law experiments: small models trained on a candidate mixture predicted how a large model would do on it, and the best candidates were checked on a larger model. Magnusson and others (2025) measured how far such rankings carry. Their DataDecide suite holds 1,050 models: 25 corpora, 14 sizes from 4 million to 1 billion parameters and 3 seeds, trained to 100 tokens per parameter (the second and third seeds of the smaller sizes were stopped early). They scored each way of choosing by its **decision accuracy**: the share of pairs of corpora that it puts in the order of the 1-billion-parameter models' scores, each averaged over three seeds. Ranking the corpora by 150-million-parameter models got about 80% of the pairs right, and eight ways of fitting scaling laws across several small sizes did no better for the same compute. The metric mattered more. Scored by the likelihood of the correct answer instead of by accuracy (Module 13), small models predicted the ranking on MMLU, ARC, HellaSwag, MBPP and HumanEval more than 80% of the time with 0.01% of the compute of the target models. Some tasks stayed hard to predict at every size, and for some corpora the seeds alone gave the 1-billion-parameter models' accuracy a standard deviation of up to 2 points.

The second tests data where it will be used: at the end of a run. Llama 3 judged each small domain-specific data set by taking a Llama 3 8B model halfway through its training and annealing its learning rate linearly to zero over 40 billion tokens, with the new data at 30% of the mixture and the default mixture at 70%. Its team found this cheaper than running scaling-law experiments for every small data set. OLMo 2 calls its version **microannealing**: a candidate source is mixed half and half with web text, and the learning rate decays to zero at the pace suited to that small budget. Its 19 microanneals, 130 billion tokens in all, cost less than its three 50-billion-token mid-training runs, and showed results within 10 billion tokens. One, with 35% mathematics, GSM8K's training split among it, and 65% web text, raised the score on a 200-question sample of GSM8K from 28.5 to 63.5 in 576 million tokens. Blakeney and others used their end-of-training phase the same way. Dropping the mathematics subsets from it left GSM8K at 11.37 and MMLU at 29.71, against 20.47 and 43.19 with them and 14.71 and 35.69 with no upsampling at all, so those subsets carried most of the model's mathematics, a finding made an order of magnitude more cheaply than with full runs.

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

A synchronous run is only as reliable as its least reliable GPU: one failure can stop the whole job, which then restarts from its last checkpoint. Over a 54-day stretch of Llama 3 405B's pretraining there were 466 interruptions. Forty-seven were planned, for firmware upgrades and changes to the configuration or the data. The other 419 were not, and about 78% of those were put down to confirmed or suspected hardware faults. Faulty GPUs caused 148, their HBM3 memory 72, software bugs 54, and network switches and cables 35; six were **silent data corruption**, hardware computing wrong values without raising an error. Automation handled all but three, and for Llama 3 as a whole the team kept the **effective training time**, the share of elapsed time spent on useful training, above 90%. Failures grow with the job. In Meta's research clusters, Kokolis and others (2025) found a job's **mean time between failures** to fall in inverse proportion to its number of GPUs. From one cluster's rate of 6.5 failures per 1,000 days of an eight-GPU server, they projected 1.8 hours for a job on 16,384 GPUs, the same order as Llama 3's one unexpected interruption every 3.1 hours, and 0.23 hours on 131,072. Smaller effects show too: Llama 3's throughput varied by 1–2% with the time of day, as heat slowed the GPUs, and when all its GPUs paused at once, for a checkpoint or a collective operation, the data centre's power draw swung by tens of megawatts.

A checkpoint must let the run continue as if it had never stopped. It holds the fp32 master weights, and Adam's two moments, without which the optimiser starts afresh and its first steps move every weight by about the learning rate, whatever its gradient (Module 5). It holds the step number, which sets the learning rate and the moments' bias corrections, and the position in the data, without which a restart repeats or skips batches. It holds the states of the random number generators, and the configuration, the tokenizer and the data manifest go beside it. PaLM's data pipeline made each batch a function of the step number alone, so that, with a deterministic framework, a run restarted from any checkpoint repeats the original exactly. The bf16 weights and the gradients need not be saved: the first are rounded from the master copy and the second recomputed. That leaves 12 of Module 12's 16 bytes per parameter, 4.86 TB for 405 billion parameters. Each of Llama 3's GPUs saved between 1 MB and 4 GB, in bursts that saturated a storage system rated at 2 TB/s sustained and 7 TB/s at peak, and its team worked to shorten the pause each save causes, so as to save more often and lose less work at each failure. A save can also be asynchronous: the state is copied to the hosts' memory and written out while training continues, so the pause is the copy, not the write. Kokolis and others estimated that in their clusters a job on about 12,000 GPUs would need saves of about 10 seconds to keep 90% effective training time, which such writes make possible. Older checkpoints are kept too, since a spike or silent corruption may call for one further back than the last, and a restore is tested before it is needed ([AI Module 8](../ai/module_08_EN.html#s11)).

How often to save is a trade. Each save takes a time $\delta$, once per interval $\tau$, and a failure, arriving on average every $M$, loses the work since the last save, half an interval on average. Per unit of time the loss is
$$
\frac{\delta}{\tau}+\frac{\tau}{2M},
$$
smallest at **Young's interval** (Young, 1974)
$$
\tau^*=\sqrt{2\delta M},
$$
where the two terms are equal and together cost $\sqrt{2\delta/M}$. Daly (2006) derived a more exact interval; while $\delta$ is a small fraction of $M$ the two agree closely. Each failure also costs its restart time $R$, a further $R/M$ per unit of time whatever the interval. The square roots soften every change. A save ten times slower lengthens the interval and the overhead only $\sqrt{10}\approx3.2$ times, and a job on four times the GPUs, failing four times as often, saves twice as often and loses twice the share (Exercise 20.1).

::: example How often Llama 3 405B should save
The 419 unexpected interruptions in 54 days give $M=1{,}296/419\approx3.09$ hours, 11,135 seconds. Written at the storage system's sustained 2 TB/s, the 4.86 TB state takes $\delta\approx2.43$ s: a lower bound, since it assumes the whole system serves this one job. Young's interval is then $\sqrt{2\times2.43\times11{,}135}\approx233$ s, under 4 minutes, and saves and lost work together cost $\sqrt{2\delta/M}\approx2.1\%$ of the run, each failure losing about 2 minutes of work. If a save takes a minute, the interval is 19.3 minutes and the cost 10.4%: about 25 times the save time gives 5 times the interval and the overhead. Saving every hour would cost 17.8%.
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

A run is watched through a few signals, each pointing at a different fault.

- The training loss, overall and for each source, and the loss on held-out text: a source that moves alone points at its data.
- The gradient norm. In the OLMo team's runs before OLMo 2, its spikes often came before loss spikes, and its slow growth over a run went with more frequent spikes.
- The size of each update relative to the weights, $\lVert\Delta\theta\rVert/\lVert\theta\rVert$ for each layer: a learning rate too high for some layer, or a layer that has stopped learning.
- Activation and logit statistics: the largest attention scores and the output layer's $\log Z$, which QK-norm and the z-loss hold down (Module 12), and the size of each layer's activations.
- Throughput, in tokens per second and MFU (Module 12): a drop flags a slow GPU or link, and Llama 3's team found that a single straggler can slow thousands of GPUs.
- Benchmark scores at intervals (Module 13), since a smooth loss can hide a wrong mixture.
- An estimate of the finished model. At a high learning rate the loss of the raw weights sits above what a decay would reach, so DeepSeek-V3 kept a moving average of the weights to estimate the decayed model, and a short decay branched off a checkpoint (Module 11) gives a direct reading.

OLMo 2 counts spikes with a **spike score**: the percentage of values in a series more than seven standard deviations from the rolling average of the previous 1,000. Its new initialisation lowered the gradient norm's spike score from 0.40 to 0.03.

When the loss spikes, the first question is whether it recovers. Most spikes pass within some steps, and the run continues; Module 12's toy spike took about 80. One that does not pass calls for a **rollback**. PaLM's team restarted about 100 steps before each of its roughly 20 spikes and skipped 200 to 500 batches, and the same batches did no harm from an earlier checkpoint ([Module 12](module_12_EN.html#spikes)). OLMo 2 traced many spikes to long repeated sequences, such as a number repeated over and over. It now removes documents in which an n-gram of up to 13 tokens repeats 32 or more times, and masks such sequences from the loss during training. The causes of spikes in the model itself, and their remedies, are Module 12's. Recent recipes report few spikes: Llama 3's needed no interventions to correct divergence, and DeepSeek-V3 had no irrecoverable spikes and no rollbacks.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s11) operates a long run: what breaks, what a checkpoint holds, a recovery interval and what to monitor. [Its Section 12](../ai/module_08_EN.html#s12) evaluates during the run, and [Section 14](../ai/module_08_EN.html#s14) covers mid-training and continued pretraining. [Systems for AI, Module 6](../ai-systems/module_06_EN.html#mfu) measures the utilisation a monitor tracks. In this series, [Module 9](module_09_EN.html#mixtures) sets mixture weights with proxy models, [Module 10](module_10_EN.html#beyond) covers over-training and predicting benchmark scores from the loss, and [Module 11](module_11_EN.html#schedules) explains the warmup–stable–decay schedule behind annealing. [Module 12](module_12_EN.html#spikes) treats spikes, [memory](module_12_EN.html#memory) and [the bill](module_12_EN.html#bill), [Module 13](module_13_EN.html#sure) puts intervals on scores, and [Module 14](module_14_EN.html#forgetting) shows why replaying general data limits forgetting, as a mixed anneal does. [Pretraining in Practice, Module 8](../pretrain/module_08_EN.html#alive) recovers a four-process CPU run from an injected crash and a hang at its last checkpoint, bit for bit, and sets Young's interval for failure rates measured in Meta's clusters; [its Module 10](../pretrain/module_10_EN.html#midrun) finishes a run with a decay, an annealing test of a data source and a checkpoint average, and [its capstone, Module 12](../pretrain/module_12_EN.html), takes a 124M model from budget to model card on one rented 8-GPU node.

## Exercises {#exercises}

:::: exercise Young's interval {#ex-20-1} ★
A run on 4,096 GPUs saves its training state in 90 seconds and is interrupted on average once every 12 hours. By Young's rule, how often should it save, and what share of the time goes to saving and lost work? The job then moves to 16,384 GPUs, with the same failure rate per GPU and the same save time. What changes?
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
A failure arrives on average halfway through an interval, so it loses 15 minutes of work, and the restart adds 10: 25 minutes. With $M=1{,}296/419$ hours, 185.6 minutes, saving costs $1/30\approx3.3\%$ of the time, lost work $15/185.6\approx8.1\%$ and restarts $10/185.6\approx5.4\%$: 16.8% in all, an effective training time of about 83%. At more than 90% over the 54 days, the 466 interruptions could lose at most $0.1\times1{,}296$ hours between them, 16.7 minutes each on average, saves included: less than the 25 minutes here. Saving at Young's interval for a one-minute save, 19.3 minutes, brings saving and lost work down to 10.4%, but with the restarts that is still 15.8%. The run needed saves far shorter than a minute and restarts of a few minutes, and shorter job startup and checkpointing is what Llama 3's team describes working on.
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
In Module 11's noisy quadratic, a weight follows $\theta\leftarrow(1-\eta h)\theta-\eta\xi$ with independent noise $\xi$ of variance $\sigma^2$. It settles to variance $V=\eta\sigma^2/\bigl(h(2-\eta h)\bigr)$ and sits $\tfrac12hV$ above the minimum on average. Show that two values $s$ steps apart have correlation $\rho=(1-\eta h)^s$, and that the average of $k$ values, each $s$ steps from the next, has variance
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
- [x] Data seen while the rate falls counts most, and a small set spread over the whole run would be repeated many times
- [ ] Upsampling early in a run causes loss spikes
> The loss falls fastest during the decay, so what the model sees then shapes it most (MiniCPM). Blakeney and others found the last 10% to 20% of the run the best span; used for longer, the upsampled mixture cost general abilities.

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
