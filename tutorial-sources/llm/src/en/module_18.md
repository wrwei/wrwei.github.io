---
title: What pretraining learns
part: 6
minutes: 90
needs: Modules 5 and 16
lead: Look behind the falling loss: measure what a model learns from its context, watch an induction head form, and say what it memorises and what it can recall.
goals:
  - Measure in-context learning as the fall of the loss along the context, and compute Olsson's score from Kaplan's fitted curves, about −0.36 nats for the largest model
  - Explain a two-layer induction circuit and track it in Module 5's architecture, where loss on copyable targets falls from 2.89 to 1.24 nats in 150 steps
  - Distinguish verbatim memorisation from factual recall in a biography experiment where question-answering accuracy rose from 9.7% to 96.6%
---

A smoothly falling average loss can hide several patterns. Later tokens often have lower loss than early ones. A model can learn to continue repeated sequences over a short interval of training. And a model that can recite a passage may struggle to answer a question about it. This lesson studies all three patterns and uses Module 5's decoder to look for a circuit that copies from context.

## Loss along the context {#context}

Module 5 averaged loss over the last eight prediction positions in each window. Separating the positions shows how the predictions change. Write $L(t)$ for the mean loss on the $t$-th token of a context, averaged over many documents. A later target has a longer prefix. In many datasets $L(t)$ tends to fall with $t$, though this need not hold at every position.

[Kaplan and others (2020)](https://arxiv.org/abs/2001.08361) measured $L(t)$ for transformers with a context of 1,024 tokens. For a fixed model it followed a power law in the position,
$$
L(t)\approx a+b\,t^{-c},
$$
with $a$, $b$ and $c$ fitted for each model size: in nats, from $4.0+3.2\,t^{-0.47}$ for the smallest model they plotted to $2.3+5.4\,t^{-0.62}$ for the largest. Larger models have a lower floor $a$ and a steeper fall. LSTMs predicted early tokens as well as transformers did but levelled off within the first 100 tokens, while the transformers improved across the whole context. Their models also learned short-range structure first and longer-range correlations later in training.

[Olsson and others (2022)](https://transformer-circuits.pub/2022/in-context-learning-and-induction-heads/index.html) use this fall as a broad measure of [in-context learning](module_02_EN.html#one-model) without weight updates. Their **in-context learning score** is $L(500)-L(50)$. By position 50 the model may already infer the language or document type. Position 500 leaves much more context to use. A more negative score indicates a larger average loss reduction between these positions. The targets themselves differ, so this comparison alone cannot isolate the causal effect of extra context. For that, compare losses on the same targets with different prefix lengths.

**Few-shot prompting** (Module 13) uses the same ability on purpose: each solved example in the prompt is context from which the model predicts the answer, without any training. Olsson and others call few-shot tasks the micro view of in-context learning and the loss along the context the macro view, which measures the ability without choosing a task.

::: example Two models along the context
Kaplan's curves give the largest model $L(50)=2.3+5.4\times50^{-0.62}\approx2.78$ nats and $L(500)\approx2.41$, a score of $-0.36$. The smallest has $L(50)\approx4.51$ and $L(500)\approx4.17$, a score of $-0.34$. At the 500th token their losses differ by about 1.8 nats, yet their scores almost agree, as Olsson and others found for their own models. By the 10th token the large model already leads by about 1.5 nats, 85% of the gap at the 500th. Olsson and others saw the same in their models, where most of the difference between large and small models formed within the first ten tokens.

Subtract before rounding. The constant $a$ cancels, leaving $b(500^{-c}-50^{-c})$. How much could rounding the coefficients matter? Try all four combinations of $b\pm0.05$ and $c\pm0.005$ for each model. These changes are half a unit in the last printed digit. The maximum absolute change in the score is about 0.0092 nats for the largest model and 0.0099 for the smallest. Both are below 0.01 nats. This calculation does not estimate the statistical uncertainty of the fit.
```check
Lbig_ = lambda t_: Rational(23, 10) + Rational(54, 10)*Integer(t_)**Rational(-62, 100)
Lsmall_ = lambda t_: 4 + Rational(32, 10)*Integer(t_)**Rational(-47, 100)
rounds(Lbig_(50), "2.78")
rounds(Lbig_(500), "2.41")
rounds(Lbig_(500) - Lbig_(50), "-0.36")
rounds(Lsmall_(50), "4.51")
rounds(Lsmall_(500), "4.17")
rounds(Lsmall_(500) - Lsmall_(50), "-0.34")
rounds(Lsmall_(500) - Lbig_(500), "1.8")
rounds(Lsmall_(10) - Lbig_(10), "1.5")
rounds((Lsmall_(10) - Lbig_(10))/(Lsmall_(500) - Lbig_(500)), "0.85")
score_ = lambda b_, c_: b_*(Integer(500)**(-c_) - Integer(50)**(-c_))     # b and c as printed, to two figures
for b0_, c0_ in ((Rational(54, 10), Rational(62, 100)), (Rational(32, 10), Rational(47, 100))):
    holds(all(abs(N(score_(b0_ + db_, c0_ + dc_) - score_(b0_, c0_))) < Rational(1, 100)
              for db_ in (Rational(-5, 100), Rational(5, 100)) for dc_ in (Rational(-5, 1000), Rational(5, 1000))))
```
:::

The compute block in the next section measures the same fall in Module 5's model, on the synthetic language.

## Induction heads {#induction}

In small attention-only models, Olsson and others traced much of the gain to one circuit. An **induction head** helps complete a repeated pattern. After seeing A B earlier, it boosts the prediction of B at a later A. For example, after “station Oak” a later “station” may prompt “Oak”. This works even for unfamiliar pairs, but the next station may have a different name. The standard circuit uses two attention heads in different layers.

- A **previous-token head** in an earlier layer. Each position attends to the one before it and copies that token into its own residual stream, so the stream at B's position holds, besides B, "the token before me was A".
- The induction head, in a later layer. At the later A its query asks for a position whose previous token was A; the keys built from what the first head wrote match at B's position; the head attends there and copies B into the prediction.

Olsson and others call this reading of one head's output by a later head's keys **K-composition**.

Why two layers? In the first layer of this decoder a query at $t$ scores a key at $j$ using only the tokens and positions at $t$ and $j$. The key cannot encode what was at $j-1$. A single such head cannot reliably select “the position after an A” by comparing candidate keys at variable distances (Exercise 18.3). This limits one attention pattern, not every possible one-layer predictor. If the repeat always lay the same distance back, a first-layer head could exploit the offset alone. In GPT-2, Olsson and others also saw evidence of another two-layer route. An earlier head copies the position of the previous occurrence, then a later head attends one position further on.

Olsson and others saw three changes over a narrow interval early in training. Induction heads formed, the in-context learning score dropped from above −0.15 to around −0.4 nats in many of their models, and the overall training loss fell more steeply for a time. They called this a **phase change**. Their standard one-layer models showed little such improvement.

Coincidence in time does not prove cause, so they changed the model. With **smeared keys**, each key mixed with the previous position's key by a learned weight, a single layer can express an induction head; one-layer models then gained in-context learning, and deeper ones reached the phase change earlier. Knocking the induction heads out of small attention-only models removed most of their in-context learning. In a model of 13 billion parameters, heads that copied random sequences also did fuzzier versions of the same thing: one attended to the next word of the same sentence written earlier in another language, which helps to translate it, and another completed abstract patterns. The authors rate their evidence that induction heads carry most in-context learning as strong and causal for small attention-only models, and as medium and correlational for large ones, whose training they followed through only 14 or 15 snapshots each.

::: example How sharply a head must match
Let the first head write each position's previous token into its stream, and let the induction head score $m$ for the one key whose previous token matches its query and 0 for the others. Among $n$ positions the match then receives the weight
$$
w=\frac{e^m}{e^m+n-1}.
$$
With $n=10$, a score of 2 gives 0.45 and a score of 4 gives 0.86. Solved for the score, $m=\ln\big(w(n-1)/(1-w)\big)$: a weight of 0.85 needs 3.93 among 10 positions and 6.33 among 100. The longer the context, the sharper the match must be.
```check
w_ = lambda s_, n_: exp(s_)/(exp(s_) + n_ - 1)
rounds(w_(2, 10), "0.45")
rounds(w_(4, 10), "0.86")
sfor_ = lambda wt_, n_: log(wt_*(n_ - 1)/(1 - wt_))
rounds(sfor_(Rational(85, 100), 10), "3.93")
rounds(sfor_(Rational(85, 100), 100), "6.33")
same(simplify(w_(sfor_(Rational(85, 100), 10), 10)), Rational(85, 100))
```
:::

::: compute An induction head forms
First, train Module 5's two-block model and score its held-out loss by prefix length. Here the label $t$ counts visible input tokens, so the target is token $t+1$ in the window. Then train fresh models on sequences of 17 tokens drawn from the same 33-token vocabulary. Starting at a random valid position, repeat a stretch of $k$ tokens immediately, with $k$ drawn uniformly from 3 to 8. Mark the last $k-1$ targets in the second copy as **copyable**. If the current input index is $j$, the earlier occurrence is at $j-k$ and its follower at $j-k+1$. No single offset works for every sequence.

Train one block and two blocks for 1,000 steps on batches of 64 at a learning rate of 0.01. Every 50 steps evaluate 512 held-out sequences. The table gives mean losses on copyable targets (copy) and all targets (all). At a copyable prediction, “after” measures the last block's attention from $j$ to $j-k+1$, and “before” measures the first block's attention from $j-k+1$ to $j-k$. Finally, score an exact induction rule on copyable targets. It gives equal weight to each earlier occurrence of the current token and adds the weights of occurrences with the same follower.
```python
import math
import os
import random

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")    # before NumPy loads: one thread is about as fast here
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


def train_model(layers, draw, steps, lr, evaluate=None, beta1=0.9, beta2=0.95, decay=0.1):
    """Module 5's training run, on batches from draw(rs); evaluate(p) at the start and every 50 steps."""
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [evaluate(p)] if evaluate else []
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *draw(rs)[:2])
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if evaluate and step % 50 == 0:
            curve.append(evaluate(p))
    return p, curve


# Loss along the context: Module 5's two-block model, held-out text scored at each position
n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
model, _ = train_model(2, lambda rs: batch(train_ids, 32, rs), 1000, 3e-3)
logp, _ = forward(model, HX)
bits = -np.take_along_axis(logp, HY[..., None], -1)[..., 0].mean(0) / math.log(2)
print("Module 5's two-block model, held-out bits per token by the tokens of context it has:")
print("  ".join(f"{label}: {bits[a:b].mean():.3f}" for label, a, b in
                (("1", 0, 1), ("2", 1, 2), ("3-4", 2, 4), ("5-8", 4, 8), ("9-16", 8, 16))))


# Induction: random tokens in which a stretch repeats, at an offset that varies
def repeats(rs, size):
    """Sequences of T + 1 random tokens in which a stretch of k tokens, 3 <= k <= 8, recurs right after itself."""
    S = rs.integers(0, V, (size, T + 1))
    offset, copyable = rs.integers(3, 9, size), np.zeros((size, T), dtype=bool)
    for b, k in enumerate(offset):
        start = rs.integers(0, T + 2 - 2 * k)
        S[b, start + k:start + 2 * k] = S[b, start:start + k]
        copyable[b, start + k:start + 2 * k - 1] = True      # targets that copying from k back predicts
    return S[:, :-1], S[:, 1:], copyable, offset


RX, RY, copyable, offset = repeats(np.random.default_rng(3), 512)     # held-out sequences
rows, cols = np.nonzero(copyable)


def copy_scores(p):
    """Loss in nats on the copyable targets and on all targets; attention of the first and the last block."""
    logp, (_, _, caches) = forward(p, RX)
    nll = -np.take_along_axis(logp, RY[..., None], -1)[..., 0]
    first, last = caches[0][4], caches[-1][4]         # attention maps of the first and the last block
    source = cols - offset[rows] + 1                  # the token after the earlier occurrence
    previous = first[rows, source, source - 1].mean()    # its attention on the token before it
    after = last[rows, cols, source].mean()           # the copyable target's attention on it
    return nll[copyable].mean(), nll.mean(), previous, after


runs = {layers: train_model(layers, lambda rs: repeats(rs, 64), 1000, 1e-2, copy_scores)[1] for layers in (1, 2)}
print(f"\n{copyable.sum():,} of the {copyable.size:,} held-out targets can be copied; losses in nats (chance {math.log(V):.3f})")
print("       one block          two blocks")
print(" step  copy  after    copy   all  before  after")
for i, (one, two) in enumerate(zip(runs[1], runs[2])):
    print(f"{50 * i:5d}  {one[0]:4.2f}  {one[3]:4.2f}    {two[0]:4.2f}  {two[1]:4.2f}   {two[2]:4.2f}   {two[3]:4.2f}")

losses = []                                           # the exact rule: share among the tokens that followed
for b, t in zip(rows, cols):                          # earlier occurrences of the current token
    followers = RX[b, 1:t + 1][RX[b, :t] == RX[b, t]]
    losses.append(-math.log(np.mean(followers == RY[b, t])))
print(f"an exact induction rule scores {np.mean(losses):.3f} nats on the copyable targets")
```
```output
Module 5's two-block model, held-out bits per token by the tokens of context it has:
1: 2.925  2: 2.897  3-4: 2.562  5-8: 2.491  9-16: 2.479

2,310 of the 8,192 held-out targets can be copied; losses in nats (chance 3.497)
       one block          two blocks
 step  copy  after    copy   all  before  after
    0  3.51  0.09    3.52  3.52   0.19   0.09
   50  3.43  0.09    3.44  3.49   0.19   0.09
  100  3.18  0.17    3.34  3.47   0.17   0.13
  150  2.89  0.20    3.10  3.42   0.18   0.17
  200  2.79  0.21    2.89  3.37   0.19   0.21
  250  2.77  0.21    2.50  3.29   0.31   0.34
  300  2.72  0.21    1.83  3.14   0.46   0.56
  350  2.69  0.21    1.24  2.99   0.60   0.71
  400  2.66  0.22    1.18  2.94   0.68   0.71
  450  2.61  0.22    0.83  2.90   0.80   0.77
  500  2.65  0.22    0.81  2.88   0.87   0.79
  550  2.61  0.22    0.81  2.85   0.87   0.80
  600  2.53  0.24    0.70  2.84   0.90   0.81
  650  2.65  0.22    0.75  2.84   0.92   0.80
  700  2.61  0.22    0.73  2.83   0.92   0.83
  750  2.57  0.23    0.66  2.81   0.95   0.83
  800  2.59  0.23    0.71  2.82   0.94   0.83
  850  2.57  0.23    0.71  2.82   0.94   0.83
  900  2.56  0.23    0.67  2.81   0.95   0.83
  950  2.53  0.23    0.64  2.81   0.96   0.85
 1000  2.64  0.23    0.64  2.82   0.95   0.85
an exact induction rule scores 0.156 nats on the copyable targets
```
:::

With one visible token, Module 5's model scores 2.925 bits. With three or four it scores 2.562, and with nine to sixteen it scores 2.479, as in Module 5. The first improvement is about 0.36 bits and the next about 0.08. The synthetic sentences are independent and average 7.875 tokens, so once the model sees the sentence boundary there is little to gain from seeing earlier sentences. Kaplan's transformers on natural text improved across all 1,024 positions.

Both models start near the uniform baseline of 3.497 nats. After 200 steps, copy loss reaches 2.79 with one block and 2.89 with two. The one-block loss then stays near 2.6. The two-block loss falls to 1.24 at step 350 and 0.64 by step 1,000. During the 150 steps from 200 to 350 the last block's mean “after” weight rises from 0.21 to 0.71 and the first block's “before” weight from 0.19 to 0.60. These simultaneous changes fit the two-head account. A causal test would intervene on the heads. The two-block loss on all targets falls by 0.43 nats between steps 200 and 400, against 0.15 in the preceding 200 steps and 0.12 in the following 600.

::: example What copying costs
Of the 8,192 held-out targets, 2,310 are copyable. To recover the loss on the remaining 5,882 at step 200, subtract 2.89 × 2,310 from 3.37 × 8,192 and divide by 5,882. The result is about 3.56 nats, 0.06 above uniform guessing. By step 1,000 it is about 3.68, up another 0.12. A tendency to copy can hurt when a token happens to recur with a different follower. The aggregate loss does not tell us how much of the increase that mechanism caused.
```check
same(8192 - 2310, 5882)
same(350 - 200, 150)
other200_ = (Rational(337, 100)*8192 - Rational(289, 100)*2310)/5882
other1000_ = (Rational(282, 100)*8192 - Rational(64, 100)*2310)/5882
rounds(other200_, "3.56")
rounds(other1000_, "3.68")
rounds(log(33), "3.497")
rounds(other200_ - log(33), "0.06")
rounds(other1000_ - other200_, "0.12")
rounds(Rational(2925 - 2562, 1000), "0.36")
rounds(Rational(2562 - 2479, 1000), "0.08")
np18_ = 2 + Rational(1, 3)/(1 - Rational(1, 3))       # determiner, noun and on average half an adjective
same(np18_ + Rational(1, 4)*(1 + np18_) + 1 + np18_ + 1, Rational(7875, 1000))
same(Rational(352 - 337, 100), Rational(15, 100))
same(Rational(337 - 294, 100), Rational(43, 100))
same(Rational(294 - 282, 100), Rational(12, 100))
rounds(Rational(64, 100) - Rational(156, 1000), "0.48")
```
:::

The final copy loss is 0.64 nats, about 0.48 above the exact rule's 0.156. The rule itself can be uncertain because random tokens recur with different followers. The model's attention on the intended source averages 0.85, but attention weights are not output probabilities. Values, the residual stream and the output layer also affect the loss. This toy alone cannot tell us how much in-context learning in large language models depends on induction heads.

[Chen and others (2023)](https://arxiv.org/abs/2309.07311) studied another abrupt change in masked language modelling. A drop in loss coincided with the emergence of attention patterns that track syntactic relations in BERT. Suppressing those patterns changed the course of training, with effects depending on when the suppression ended.

## Memorisation and knowledge {#memory}

A model also keeps pieces of its training data, of two kinds: passages it can reproduce word for word, and facts it can use when asked about them in other words. They follow different rules.

For the test used here, a training passage is **extractable** if a prefix of a specified length prompts greedy decoding to reproduce the continuation exactly. The continuation length matters too. As [Module 16](module_16_EN.html#release) noted, [Carlini and others (2023)](https://arxiv.org/abs/2212.09251) generally found higher extraction rates with larger models, more copies of a passage and longer prefixes. The test measures what this particular prompt and decoder recover.

The [Pythia suite](https://arxiv.org/abs/2304.01373) (Biderman and others, 2023a) let researchers track eight model sizes from 70 million to 12 billion parameters through training. Within a suite, models saw the same data in the same order. In the 12-billion-parameter model, the counts of memorised sequences across training batches fit a Poisson model well. The researchers found little evidence that memorised sequences clustered at the start or end of training. This does not guarantee that order never matters or that placing a sensitive passage early prevents memorisation.

Can a smaller run flag which sequences a larger one will memorise? [Biderman and others (2023b)](https://arxiv.org/abs/2304.11158) used a smaller model's memorised sequences to predict those of the 12-billion-parameter model. **Precision** is the share of flagged sequences that the larger model memorises. **Recall** is the share of the larger model's memorised sequences that the smaller model flags. At 70 million parameters, precision was high (0.956) but recall low (0.197). Even the 6.9-billion-parameter model reached a recall of only 0.795. Positive flags can be useful while missing many cases.

::: example What a forecast misses
Suppose the 12-billion-parameter model memorises 10,000 of the sequences tested. With recall 0.197 and precision 0.956, the 70-million-parameter model flags about 2,061 sequences, of which 1,970 are among the 10,000; the other 8,030 go unflagged. The 6.9-billion-parameter model, with recall 0.795 and precision 0.884, flags about 8,993 and still misses 2,050.
```check
caught70_ = 10000*Rational(197, 1000)
same(caught70_, 1970)
rounds(caught70_/Rational(956, 1000), "2061")
same(10000 - caught70_, 8030)
caught69_ = 10000*Rational(795, 1000)
rounds(caught69_/Rational(884, 1000), "8993")
same(10000 - caught69_, 2050)
```
:::

[Kandpal and others (2023)](https://arxiv.org/abs/2211.08411) counted the pretraining documents in which the main entity of a question and its answer occur together. In their analysis, BLOOM with 176 billion parameters answered about 25% of questions with around 10 such documents and over 55% with around 10,000. Co-occurrence is an imperfect proxy for evidence. Two names can occur in the same document without the document stating the relevant fact. The authors also retrained a smaller model after removing relevant documents for selected questions and observed lower accuracy on those questions, providing stronger evidence that the training data mattered.

[Allen-Zhu and Li (2023)](https://arxiv.org/abs/2309.14316) pretrained a model on synthetic biographies of 100,000 people with six facts each. They then fine-tuned it on questions about half the people and tested it on the other half. The test people had appeared in pretraining. With a single fixed biography per person the model could reproduce the biographies but averaged only 9.7% on questions about the test people. With five differently worded biographies per person and shuffled sentence order it scored 96.6%. Their probes suggest that the varied presentation made facts easier to read from representations of the name. The comparison changes both the amount and presentation of the evidence. It cannot tell us what the same intervention would achieve on a real corpus.

## Elsewhere on this site {#elsewhere}

[Module 5](module_05_EN.html#training) compared one block with two on the synthetic language. After a “near” phrase, the mean share of verb probability assigned to the correct grammatical number was 0.700 with one block and 0.996 with two. The comparison alone cannot tell us how the model recovered the subject’s number. [Module 16](module_16_EN.html#lens) reads the residual stream through which the heads of an induction circuit compose, [its section on superposition](module_16_EN.html#superposition) explains why heads and neurons seldom do one clean job, and [its section on release](module_16_EN.html#release) covers memorisation tests. [Module 13](module_13_EN.html#prompts) evaluates base models with few-shot prompts, [Module 8](module_08_EN.html#duplicates) removes the duplicates that memorisation feeds on, and [Module 9](module_09_EN.html#repetition) weighs the cost of repeating data. [Module 10](module_10_EN.html#beyond) asks that a sudden jump on a benchmark be checked against a continuous measure before it is called emergent; the phase change shows in the loss itself. [AI Module 6](../ai/module_06_EN.html#s4) places induction heads among the other kinds of attention head, and [its Lab 6](../ai/module_06_EN.html#lab6) finds one in PyTorch and knocks out each head in turn; [AI Module 7](../ai/module_07_EN.html#s6) covers in-context learning and prompting. [Module 19](module_19_EN.html#long-eval) uses the loss by position to test long contexts.

## Exercises {#exercises}

:::: exercise A score from a fitted curve {#ex-18-1} ★
Kaplan's fitted curve for a mid-sized model is $L(t)=2.9+4.5\,t^{-0.56}$ nats. Compute its in-context learning score. How far is its loss on the 500th token above the largest model's, 2.41 nats? Which of the two learns more from its context?
::: solution
$L(50)=2.9+4.5\times50^{-0.56}\approx3.40$ and $L(500)\approx3.04$, so the score is $-0.36$, the same as the largest model's within the precision of the fits, though its loss on the 500th token is about 0.6 nats higher. By the score the two learn equally from their context: it measures how much the context helps, not how good the predictions are.
```check
Lmid_ = lambda t_: Rational(29, 10) + Rational(45, 10)*Integer(t_)**Rational(-56, 100)
rounds(Lmid_(50), "3.40")
rounds(Lmid_(500), "3.04")
rounds(Lmid_(500) - Lmid_(50), "-0.36")
rounds(Lbig_(500) - Lbig_(50), "-0.36")
rounds(Lmid_(500) - Lbig_(500), "0.6")
```
:::
::::

:::: exercise What an induction head predicts {#ex-18-2} ★★
An exact induction rule predicts the next token by sharing the probability equally among the tokens that followed earlier occurrences of the current token, and says nothing at a token's first occurrence. Apply it to "the cat sat . the cat ran . the cat sat", counting every word and full stop as a token. Only evaluate positions with an observed next token. At which tokens does it predict, what, and where does it fail? What loss does it pay at the 10th token?
::: solution
It is silent at the first four tokens and at "ran", all first occurrences. At the 5th token, "the", it predicts "cat", rightly. At the 6th, "cat", it predicts "sat", but "ran" follows: a familiar token continued in a new way defeats it, as when a familiar name has a new continuation. At the 8th, ".", it predicts "the", and at the 9th, "the", it predicts "cat", which followed both earlier copies; both are right. At the 10th, "cat", the earlier copies were followed by "sat" and "ran", so each gets a half; "sat" follows, and the loss is $\ln2\approx0.693$ nats. Of five predictions, three are right, one is wrong and one is split. A model that trusted the rule alone would give "ran" probability 0, which is why a real model mixes copying with its other predictions.
```check
seq_ = "the cat sat . the cat ran . the cat sat".split()
rule_ = lambda t_: [seq_[j + 1] for j in range(t_) if seq_[j] == seq_[t_]]
preds_ = {t_: rule_(t_) for t_ in range(len(seq_) - 1) if rule_(t_)}
same(sorted(preds_), [4, 5, 7, 8, 9])
holds([seq_[t_] for t_ in sorted(preds_)] == ["the", "cat", ".", "the", "cat"])
holds(preds_[4] == ["cat"] and seq_[5] == "cat")
holds(preds_[5] == ["sat"] and seq_[6] == "ran")
holds(preds_[7] == ["the"] and seq_[8] == "the")
holds(preds_[8] == ["cat", "cat"] and seq_[9] == "cat")
holds(preds_[9] == ["sat", "ran"] and seq_[10] == "sat")
rounds(-log(Rational(preds_[9].count(seq_[10]), len(preds_[9]))), "0.693")
```
:::
::::

:::: exercise One layer cannot find the token after a match {#ex-18-3} ★★★
In one attention layer with learned positions, the stream at position $j$ is $x_j=E_{s_j}+P_j$, the embedding of the token $s_j$ there plus that of the position, and the head puts weight $a_{tj}=e^{x_t^\top Wx_j}/Z_t$ on key $j$ from query $t$, where $W$ is a fixed matrix and $Z_t$ the sum of the numerators over $j\le t$. (a) Show that $a_{tj}/a_{tj'}$ depends only on the tokens and positions at $t$, $j$ and $j'$. (b) Two sequences differ only in that the tokens A and C at positions $i$ and $r$ swap places: "A B … C D … A" and "C B … A D … A", with B at $i+1$, D at $r+1$ and the query A at $t$. An induction head would attend to B in the first and to D in the second. Show that a single first-layer head cannot switch its preference this way. (c) Why would a fixed distance between the copies change that?
::: solution
(a) $Z_t$ cancels, so $a_{tj}/a_{tj'}=e^{x_t^\top W(x_j-x_{j'})}$, and $x_t$, $x_j$ and $x_{j'}$ each depend only on the token and position at $t$, $j$ and $j'$.

(b) In both sequences the query is A at $t$, B is at $i+1$ and D at $r+1$. Swapping the tokens at $i$ and $r$ can change the keys and values there and the normaliser $Z_t$, but that normaliser divides both candidate weights equally. Whatever $W$, a single head cannot prefer B to D in one sequence and D to B in the other. This restricts the attention pattern, not every possible prediction. A previous-token head could write A into the stream at $i+1$ in the first sequence and at $r+1$ in the second. A later head could then match on it.

For a numerical example, compare "A B X C D X A" and "C B X A D X A". Number the positions $j=0,\ldots,6$ and take $P_j=(j/7,1-j/7)^\top$. The columns of $E$ are the embeddings of A, B, C, D and X, in that order.
$$
E=\begin{bmatrix}1&0&1&2&-1\\0&1&1&-1&1\end{bmatrix},
\qquad W=\begin{bmatrix}1&1\\0&1\end{bmatrix}.
$$
From the final A, the attention weight on position 0 rises from 0.090 to 0.644 after the swap. But B stays at position 1 and D at position 4. In both sequences $x_6=(13,1)^\top/7$ and $x_1-x_4=(-17,17)^\top/7$. Multiplying by $W$ gives $W(x_1-x_4)=(0,17)^\top/7$. Hence
$$
\frac{a_{6,1}}{a_{6,4}}=\exp\bigl(x_6^\top W(x_1-x_4)\bigr)
=e^{17/49}\approx1.41.
$$
The head gives B more weight than D both times. Only in the first sequence does B follow the earlier A.

(c) If the earlier copy always lay $k$ positions back, its follower would always be at $t-k+1$. With suitable learned position embeddings and $W$, a head could favour that offset using positions alone. The two sequences in (b) cannot both satisfy the same fixed-distance rule.
```check
E18_ = {"A": Matrix([1, 0]), "B": Matrix([0, 1]), "C": Matrix([1, 1]), "D": Matrix([2, -1]), "X": Matrix([-1, 1])}
P18_ = [Matrix([Rational(j, 7), 1 - Rational(j, 7)]) for j in range(7)]
W18_ = Matrix([[1, 1], [0, 1]])


def weights_(tokens):
    xs = [E18_[tok] + P18_[j] for j, tok in enumerate(tokens)]
    scores = [exp((xs[-1].T*W18_*xj)[0, 0]) for xj in xs]
    return [sc/sum(scores) for sc in scores]


first_ = weights_(["A", "B", "X", "C", "D", "X", "A"])
second_ = weights_(["C", "B", "X", "A", "D", "X", "A"])
same(first_[1]/first_[4], second_[1]/second_[4])
rounds(first_[1]/first_[4], "1.41")
holds(abs(N(first_[0] - second_[0])) > Rational(1, 2))
holds(abs(N(first_[3] - second_[3])) > Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? A model's in-context learning score is −0.4 nats. What does that say?
- [ ] Its loss is 0.4 nats below that of a model without induction heads
- [x] Its mean loss on the 500th token of a context is 0.4 nats below that on the 50th
- [ ] It answers 40% of few-shot questions correctly
> The score compares two positions of the same model: how much the context helps, not how good the model is.

? Why can't a single standard first-layer attention head always prefer the position after a matching token at a variable distance?
- [ ] One layer has too few parameters to store the copied tokens
- [x] A first-layer key holds only its own token and position, so it cannot say which token came before it
- [ ] Softmax attention cannot put most of its weight on one position
> A previous-token head can supply the missing information in a two-layer circuit. At a fixed distance, position alone can suffice.

? In Allen-Zhu and Li's experiment, what made facts about people outside the fine-tuning set answerable?
- [ ] Fine-tuning on more questions
- [ ] Seeing each biography more often in pretraining
- [x] Several differently worded, shuffled biographies of each person in pretraining
> In this synthetic task the facts became easier to read from representations of the name and easier to retrieve in questions about held-out people.
```
