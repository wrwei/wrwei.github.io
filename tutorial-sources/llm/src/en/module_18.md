---
title: What pretraining learns
part: 6
minutes: 90
needs: Modules 5 and 16
lead: Look behind the falling loss: measure what a model learns from its context, watch an induction head form, and say what it memorises and what it can recall.
goals:
  - Measure in-context learning as the fall of the loss along the context, and compute Olsson's score from Kaplan's fitted curves, about −0.36 nats for the largest model
  - Explain the induction head and why it needs two layers, and watch one form in Module 5's model, whose loss on copyable tokens falls from 2.89 to 1.24 nats in 150 steps
  - Say what verbatim memorisation and factual recall depend on, and why a fact seen in one wording can be recited but not retrieved: 9.7% of questions answered, against 96.6% after varied wordings
---

A pretraining loss curve falls smoothly, and the smoothness suggests a model that gets a little better at everything at once. The average hides three things. The loss depends on where a token sits: later tokens, with more of the document behind them, are predicted better, and how much better measures how well the model learns from its context. Some abilities arrive suddenly: models small and large acquire a circuit, the induction head, in a narrow window early in training, and the window shows in the loss. And what a model remembers depends on its data: how often a passage or a fact appears, and in how many wordings, decides whether the model can recite it, answer questions about it, or neither. This lesson takes the three in turn, and shows the second happening in Module 5's model.

## Loss along the context {#context}

Module 5 averaged the loss over the last eight positions of each context and left out the first eight. Kept apart, the positions say more. Write $L(t)$ for the mean loss on the $t$-th token of a context, averaged over many documents. Early tokens have little to go on and late ones have the document so far, so $L(t)$ falls as $t$ grows, and how far and for how long it falls says how much the model draws from the context.

Kaplan and others (2020) measured $L(t)$ for transformers with a context of 1,024 tokens. For a fixed model it followed a power law in the position,
$$
L(t)\approx a+b\,t^{-c},
$$
with $a$, $b$ and $c$ fitted for each model size: in nats, from $4.0+3.2\,t^{-0.47}$ for the smallest model they plotted to $2.3+5.4\,t^{-0.62}$ for the largest. Larger models have a lower floor $a$ and a steeper fall. LSTMs predicted early tokens as well as transformers did but levelled off within the first 100 tokens, while the transformers improved across the whole context. Their models also learned short-range structure first and longer-range correlations later in training.

That fall is the in-context learning of [Module 2](module_02_EN.html#one-model), seen in the loss: the model predicts a document better the more of it it has read, with no change to its weights. Olsson and others (2022) reduced it to one number, the **in-context learning score**: the mean loss on the 500th token of a context minus that on the 50th. By the 50th token the language and kind of document are clear; the 500th is near the end of a 512-token window. The more negative the score, the more the model gains from its context. In their models, with contexts of 8,192 tokens, the score stayed above −0.15 nats until a narrow window early in training and was about −0.4 nats from then on, for every model with more than one layer, from small attention-only models to one of 13 billion parameters. The next section is about that window.

**Few-shot prompting** (Module 13) uses the same ability on purpose: each solved example in the prompt is context from which the model predicts the answer, without any training. Olsson and others call few-shot tasks the micro view of in-context learning and the loss along the context the macro view, which measures the ability without choosing a task.

::: example Two models along the context
Kaplan's curves give the largest model $L(50)=2.3+5.4\times50^{-0.62}\approx2.78$ nats and $L(500)\approx2.41$, a score of $-0.36$. The smallest has $L(50)\approx4.51$ and $L(500)\approx4.17$, a score of $-0.34$. At the 500th token their losses differ by about 1.8 nats, yet their scores almost agree, as Olsson and others found for their own models. The large model wins its advantage early: at the 10th token the gap is already about 1.5 nats, 85% of the gap at the 500th. Olsson and others saw the same in their models, where most of the difference between large and small models formed within the first ten tokens. Kaplan and others print each fit to two figures, so these losses are good to about 0.05 nats, their differences to about 0.1, and the scores, which do not depend on $a$, to about 0.01.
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

Olsson and others traced most of that in-context learning, in small models at least, to one circuit. An **induction head** completes a repeated pattern: having seen the tokens A B earlier in the context, at a later A it predicts B. On the first paragraph of Harry Potter, a model with induction heads predicts "Dursley" after a later "Mrs", because "Mrs" was followed by "Dursley" before. The rule holds whatever A and B are, so it can continue sequences never seen in training. It takes two attention heads in different layers.

- A **previous-token head** in an earlier layer. Each position attends to the one before it and copies that token into its own residual stream, so the stream at B's position holds, besides B, "the token before me was A".
- The induction head, in a later layer. At the later A its query asks for a position whose previous token was A; the keys built from what the first head wrote match at B's position; the head attends there and copies B into the prediction.

Olsson and others call this reading of one head's output by a later head's keys **K-composition**.

One layer cannot do this. A head's score between query position $t$ and key position $j$ depends only on the residual stream at $t$ and at $j$, and in the first layer the stream at $j$ holds only the token at $j$ and the position $j$. A first-layer head can look for a token, such as earlier copies of A, or for a position, such as three back, but not for "the token after an A", which is a fact about position $j-1$ (Exercise 18.3). Learned positions do allow a shortcut: if the repeat always lay the same distance back, a first-layer head could attend to that offset by position alone and copy, with no induction head at all. In GPT-2, which adds learned positions to its stream as Module 5's model does, Olsson and others saw evidence of a second two-layer route: an earlier head attends to the previous copy of the current token and copies its position, and the later head attends one position further on.

Induction heads appear suddenly. In a narrow window a few billion tokens into training, Olsson and others saw three things happen together: induction heads formed, the in-context learning score fell from above −0.15 to about −0.4 nats, and the training loss showed a bump, a stretch of steeper fall, the only place where the loss curve was not convex. They called this the **phase change**. For their large models it came perhaps 1 to 2% of the way through training. One-layer models formed no induction heads, showed no bump and gained little from their context.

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
First, train Module 5's two-block model exactly as Module 5 did, and score its held-out loss by how many tokens of context each prediction has. Then train the same model afresh on other data: sequences of 17 random tokens from the same 33-token vocabulary, in each of which a stretch of $k$ tokens, with $k$ from 3 to 8, recurs right after itself, starting anywhere. A target is copyable if it lies in the second copy, after its first token, so that the token that followed the current token $k$ positions back predicts it. Since $k$ varies, no fixed offset finds the source. Train one block and two blocks for 1,000 steps on batches of 64 at a learning rate of 0.01, rather than Module 5's 32 and 0.003, which brings the change forward: with Module 5's settings it also came in our runs, but around step 1,000 or later. Every 50 steps, score 512 held-out sequences: the loss on the copyable targets (copy) and on all targets (all), the share of the last block's attention at the copyable targets on the token after the earlier occurrence (after), and the share of the first block's attention at that token on the token before it (before), which is what the last block's keys read. Last, score an exact induction rule, which shares the probability equally among the tokens that followed earlier occurrences of the current token. The training loop is Module 5's, changed only to take its batches and its evaluation as arguments.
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
    starts = rs.integers(0, len(ids) - T - 1, size)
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
1: 2.930  2: 2.896  3-4: 2.561  5-8: 2.494  9-16: 2.479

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

Module 5's model shows the fall along the context in miniature. Predicting from one token of context it scores 2.930 bits, from three or four 2.561, and from nine or more 2.479, the figure Module 5 reported. It gains 0.37 bits by three or four tokens of context and only 0.08 after: the sentences are drawn independently and average 7.875 tokens, so nothing before the start of the current sentence helps, and the context soon has little more to teach. Natural text goes on rewarding context; Kaplan's transformers improved across all 1,024 tokens of theirs.

On the repeats, the two models learn alike for 200 steps. Their loss on the copyable targets falls from 3.5 nats, about the 3.497 of guessing among 33 tokens, to 2.79 with one block and 2.89 with two. That is about what one layer can learn: that a token already in the context is likely to come again, and roughly how far back the source of a copy lies. The one-block model puts 0.21 of its attention on the token to copy, and its loss settles near 2.6. The two-block model's loss goes on falling: from 2.89 at step 200 to 1.24 at step 350, and to 0.64 by step 1,000. Over those 150 steps its last block's attention on the token after the earlier occurrence rises from 0.21 to 0.71, and its first block's attention, at that token, on the token before it from 0.19 to 0.60, on its way to 0.95: an induction head, and the previous-token head whose output its keys read, forming together. The loss on all targets shows the change: it falls 0.43 nats between steps 200 and 400, against 0.15 in the 200 steps before and 0.12 in the 600 after, a small version of the bump Olsson and others saw. With other seeds the drop came a little earlier or later; every two-block run made it, and no one-block run did.

::: example What copying costs
Of the 8,192 held-out targets, 2,310 are copyable, so the loss on the other 5,882 follows from the table. At step 200 it is 3.37 × 8,192 less 2.89 × 2,310, shared among 5,882 targets: about 3.56 nats. At step 1,000 it is about 3.68. Both are above the 3.497 of guessing. Expecting tokens from the context to recur costs 0.06 nats on the other targets by step 200, and expecting them to continue as they did before costs about 0.12 more by step 1,000, wherever a token recurs by chance or is followed by something new: the "Mrs Potter" that Olsson and others found predicted worse after the phase change.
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
rounds(Rational(2930 - 2561, 1000), "0.37")
rounds(Rational(2561 - 2479, 1000), "0.08")
np18_ = 2 + Rational(1, 3)/(1 - Rational(1, 3))       # determiner, noun and on average half an adjective
same(np18_ + Rational(1, 4)*(1 + np18_) + 1 + np18_ + 1, Rational(7875, 1000))
same(Rational(352 - 337, 100), Rational(15, 100))
same(Rational(337 - 294, 100), Rational(43, 100))
same(Rational(294 - 282, 100), Rational(12, 100))
rounds(Rational(64, 100) - Rational(156, 1000), "0.48")
```
:::

The copy loss ends at 0.64 nats, 0.48 above the 0.156 that the exact rule scores. Random tokens recur by chance, so an earlier occurrence is sometimes ambiguous, and the exact rule pays for that too; the rest of the gap is the model's, whose attention on the right token, 0.85, is not yet sharp. The toy shows the two heads forming together and the loss dropping as they form. It cannot show that induction heads carry the in-context learning of models trained on text, with contexts of thousands of tokens: that is Olsson and others' claim, and it rests on their evidence.

Sudden drops are not peculiar to induction heads. Chen and others (2023) found the masked-language-model loss of BERT falling steeply between about steps 20,000 and 30,000, in each of their three random seeds, as attention heads that follow syntactic relations formed, and the model's grammatical judgements improved straight after. Holding those heads back for the first few thousand steps made later training more effective, an advantage that faded in longer runs; holding them back throughout kept the grammatical abilities from appearing.

## Memorisation and knowledge {#memory}

A model also keeps pieces of its training data, of two kinds: passages it can reproduce word for word, and facts it can use when asked about them in other words. They follow different rules.

A string in the training data is **extractable** with a prompt of a given length if greedy decoding, prompted with that many of the tokens that precede it there, reproduces it. [Module 16](module_16_EN.html#release) gave the trends that Carlini and others (2023) found with this test: more is extractable from larger models, from passages repeated more often and with longer prompts, each growing log-linearly; from GPT-J, of 6 billion parameters, at least 1% of its training set, the Pile, was extractable.

The Pythia suite (Biderman and others, 2023a) was built to watch such things during training: eight model sizes from 70 million to 12 billion parameters, each trained once on the Pile and once on a deduplicated Pile, for about 300 billion tokens, with every model of a set seeing the same data in the same order, and 154 checkpoints of each. With prompts of 32 tokens and continuations of 32, the sequences that the trained 12-billion-parameter model had memorised turned up evenly along the data: their counts per batch fit a Poisson process, so text seen early in training was memorised no more and no less than text seen late. Putting a sensitive passage first does not keep it from being memorised; the authors suggest doing so only so that the memorisation shows up in an early checkpoint.

Nor can a small run say which sequences a large one will memorise. Biderman and others (2023b) used each smaller Pythia model to predict which sequences the 12-billion-parameter model memorises. The **precision** of such a forecast is the share of the sequences it flags that the large model does memorise, and its **recall** the share of the large model's memorised sequences that it flags. Precision was high, 0.956 for the 70-million-parameter model, but recall low, 0.197: what a small model memorises, the large one almost always memorises too, but the large one memorises far more. The 6.9-billion-parameter model reached a recall of only 0.795, and the 12-billion-parameter model's own checkpoint after 23 million of its 146 million training sequences, 0.500. A small or early run says what will be memorised, not what will not.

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

Facts follow frequency. Kandpal and others (2023) counted, for each question of TriviaQA and Natural Questions, the pretraining documents in which the question's main entity and the answer appear together. Accuracy rose steadily with that count: BLOOM, of 176 billion parameters, answered 25% of the questions with about 10 such documents and over 55% of those with 10,000. Retraining a model of 4.8 billion parameters on C4 without the relevant documents of some TriviaQA questions lowered its accuracy on those questions, little where they had had few documents and much where they had had many, which the authors read as a causal link. Scale helps, slowly: on questions with fewer than 100 documents, BLOOM's accuracy grew with the logarithm of its size, and reaching human accuracy that way would take models many orders of magnitude larger. Pythia's checkpoints show the dependence appearing during training: from step 65,000 of 143,000, and mainly in the models of 2.8 billion parameters or more, accuracy on such questions began to track how often their terms had occurred in the data seen so far (Biderman and others, 2023a).

Storing a fact is not the same as being able to retrieve it. Allen-Zhu and Li (2023) pretrained a GPT-2-sized model, of 124 million parameters, on synthetic biographies of 100,000 people, six facts each, then fine-tuned it to answer questions about half of the people and asked it about the other half. Given one biography per person, its sentences always in the same order, the model memorised the biographies, predicting the first token of each fact with over 99% accuracy, yet answered only 9.7% of the questions about people outside the fine-tuning set. Given five biographies per person, worded differently and with their sentences shuffled, it answered 96.6%. Probes showed why: with varied wordings the facts were stored with the person's name, where a question can reach them; with one wording each fact was tied to the words before it in the biography, stored but out of a question's reach, however the model was then fine-tuned. Mixing question-answer pairs into pretraining also worked, and varying the wording for some of the people helped with the rest. For a real corpus this argues for rephrasing important but rare facts in the pretraining data, since fine-tuning comes too late.

## Elsewhere on this site {#elsewhere}

[Module 5](module_05_EN.html#training) compared one block with two on the synthetic language, where the second block finds the subject that a verb must agree with. [Module 16](module_16_EN.html#lens) reads the residual stream through which the heads of an induction circuit compose, [its section on superposition](module_16_EN.html#superposition) explains why heads and neurons seldom do one clean job, and [its section on release](module_16_EN.html#release) covers memorisation tests. [Module 13](module_13_EN.html#prompts) evaluates base models with few-shot prompts, [Module 8](module_08_EN.html#duplicates) removes the duplicates that memorisation feeds on, and [Module 9](module_09_EN.html#repetition) weighs the cost of repeating data. [Module 10](module_10_EN.html#beyond) asks that a sudden jump on a benchmark be checked against a continuous measure before it is called emergent; the phase change shows in the loss itself. [AI Module 6](../ai/module_06_EN.html#s4) places induction heads among the other kinds of attention head, and [its Lab 6](../ai/module_06_EN.html#lab6) finds one in PyTorch and knocks out each head in turn; [AI Module 7](../ai/module_07_EN.html#s6) covers in-context learning and prompting. [Module 19](module_19_EN.html#long-eval) uses the loss by position to test long contexts.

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
An exact induction rule predicts the next token by sharing the probability equally among the tokens that followed earlier occurrences of the current token, and says nothing at a token's first occurrence. Apply it to "the cat sat . the cat ran . the cat sat", one token per word. At which tokens does it predict, what, and where does it fail? What loss does it pay at the 10th token?
::: solution
It is silent at the first four tokens and at "ran", all first occurrences. At the 5th token, "the", it predicts "cat", rightly. At the 6th, "cat", it predicts "sat", but "ran" follows: a familiar token continued in a new way defeats it, as "Mrs Potter" did. At the 8th, ".", it predicts "the", and at the 9th, "the", it predicts "cat", which followed both earlier copies; both are right. At the 10th, "cat", the earlier copies were followed by "sat" and "ran", so each gets a half; "sat" follows, and the loss is $\ln2\approx0.693$ nats. Of five predictions, three are right, one is wrong and one is split. A model that trusted the rule alone would give "ran" probability 0, which is why a real model mixes copying with its other predictions.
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
In one attention layer with learned positions, the stream at position $j$ is $x_j=E_{s_j}+P_j$, the embedding of the token $s_j$ there plus that of the position, and the head puts weight $a_{tj}=e^{x_t^\top Wx_j}/Z_t$ on key $j$ from query $t$, where $W$ is a fixed matrix and $Z_t$ the sum of the numerators over $j\le t$. (a) Show that $a_{tj}/a_{tj'}$ depends only on the tokens and positions at $t$, $j$ and $j'$. (b) Two sequences differ only in that the tokens A and C at positions $i$ and $r$ swap places: "A B … C D … A" and "C B … A D … A", with B at $i+1$, D at $r+1$ and the query A at $t$. An induction head would attend to B in the first and to D in the second. Show that one layer cannot. (c) Why would a fixed distance between the copies change that?
::: solution
(a) $Z_t$ cancels, so $a_{tj}/a_{tj'}=e^{x_t^\top W(x_j-x_{j'})}$, and $x_t$, $x_j$ and $x_{j'}$ each depend only on the token and position at $t$, $j$ and $j'$.

(b) In both sequences the query is A at $t$, B is at $i+1$ and D at $r+1$, so the ratio of the weights on B and on D is the same number in both. The swap changes only the keys at $i$ and $r$, and through them $Z_t$, which scales every weight alike. If the head puts ten times as much weight on B as on D in the first sequence, it does so in the second too, where D is the answer: whatever $W$, it cannot attend mostly to B in one and mostly to D in the other. A second layer removes the obstacle: a previous-token head writes A into the stream at $i+1$ in the first sequence and at $r+1$ in the second, and a later head's keys can match on it.

(c) If every repeat lay $k$ back, the answer would always sit at $t-k+1$, and $W$ could make $x_t^\top Wx_j$ large for $j=t-k+1$ through the position terms alone, with no need to know the token before $j$. Nor could both sequences hold a repeat at that one distance, since B and D lie at different distances from the query. In the check below, with two-dimensional embeddings, seven positions and one $W$, the swap moves the weights of the swapped keys a long way, yet the head gives B 1.41 times the weight of D in both sequences: right in the first, wrong in the second.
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

? Why can one attention layer not implement an induction head when the distance to the earlier copy varies?
- [ ] One layer has too few parameters to store the copied tokens
- [x] A first-layer key holds only its own token and position, so it cannot say which token came before it
- [ ] Softmax attention cannot put most of its weight on one position
> An earlier head must first write the previous token into each position's stream; with a fixed distance, position alone would do.

? In Allen-Zhu and Li's experiment, what made facts about people outside the fine-tuning set answerable?
- [ ] Fine-tuning on more questions
- [ ] Seeing each biography more often in pretraining
- [x] Several differently worded, shuffled biographies of each person in pretraining
> With one wording each fact was stored but tied to the words before it in the biography; varied wordings stored the facts with the name, where a question can reach them.
```
