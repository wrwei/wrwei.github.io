---
title: Adapting a foundation model
part: 5
minutes: 85
needs: Modules 2, 5 and 12; AI Module 9 helps
lead: Fit a pretrained model to new work by prompting, fine-tuning, low-rank updates or distillation.
goals:
  - Compare in-context learning, full fine-tuning and LoRA: rank 8 on a 4,096 × 4,096 matrix trains 65,536 new numbers, 0.39% as many as the matrix holds
  - Distil a model with soft targets at a temperature (Hinton and others, 2015)
  - Explain forgetting in continued pretraining, and how replay limits it
---

## Prompting against training {#prompting}

Module 2 named three ways to use a pretrained model: freeze its features and train a probe, fine-tune all of it, or prompt it. Prompting changes no weights. It needs no training data beyond a few examples, and one model serves every task, but every request carries the instructions and examples, and the model does only as well as the prompt can make it. **Full fine-tuning** updates every weight on examples of the task. It can teach what no prompt can, but it needs data, the 16 bytes per parameter of training with AdamW in mixed precision (Module 12), and a full copy of the model for every task.

::: example The cost of a long prompt
A model of 7 billion parameters serves a million requests, each carrying 1,000 tokens of instructions and examples. Reading them costs about $2N$ FLOPs per token (Module 4), $2\times7\times10^9\times10^9=1.4\times10^{19}$ FLOPs. Fine-tuning on 10 million tokens instead costs $6\times7\times10^9\times10^7=4.2\times10^{17}$, a thirty-third as much. Counted this way, training pays off once a task is used often enough. In practice the gap is smaller: the shared part of a prompt can be read once and its keys and values cached for every request.
```check
same(2*7*10**9*10**9, 14*10**18)
same(6*7*10**9*10**7, 42*10**16)
rounds(Rational(14*10**18, 42*10**16), "33.3")
```
:::

## Low-rank updates {#lora}

Fine-tuning changes a pretrained matrix $W$ by some $\Delta W$, and the changes useful for one task seem to need far fewer degrees of freedom than $W$ has. **LoRA** (Hu and others, 2021) freezes $W$ and learns the change as a product of two thin matrices,
$$
W'=W+\frac{\alpha}{r}BA,
$$
where $A$ is $r\times d_{\text{in}}$, $B$ is $d_{\text{out}}\times r$, the rank $r$ is small, and $\alpha$ is a fixed scale. $B$ starts at zero, so training starts from the pretrained model exactly. Only $A$ and $B$ are trained, $r(d_{\text{in}}+d_{\text{out}})$ numbers per matrix, so the optimiser's memory shrinks with them, and each task stores only its small matrices. After training, $BA$ can be added into $W$, and the model runs exactly as fast as before. On GPT-3 its authors cut the trainable parameters 10,000-fold and the GPU memory threefold against full fine-tuning with Adam, with results as good or better. QLoRA (Dettmers and others, 2023) keeps the frozen weights in 4 bits, enough to fine-tune a 65-billion-parameter model on one 48 GB GPU.

::: example LoRA on one matrix
A $4{,}096\times4{,}096$ matrix has 16,777,216 entries. A rank-8 update trains $8\times(4{,}096+4{,}096)=65{,}536$ new numbers, 0.39% as many. Merged, it adds nothing to the model's size.
```check
same(4096*4096, 16777216)
same(8*(4096 + 4096), 65536)
rounds(Rational(65536, 16777216)*100, "0.39")
```
:::

## Distillation {#distillation}

A large model can also teach a small one. In **distillation** (Hinton and others, 2015) a student is trained to match the teacher's whole distribution, not just the right answer. Both distributions are softened by a temperature $\tau$, as in sampling (Module 5), so that the teacher's small probabilities, which say which wrong answers are nearly right, carry more weight. The loss is
$$
\tau^2\,\mathrm{CE}\big(\mathrm{softmax}(z_t/\tau),\ \mathrm{softmax}(z_s/\tau)\big),
$$
where $z_t$ and $z_s$ are the teacher's and the student's logits, often mixed with the ordinary loss on the data; Hinton and others write the temperature $T$, which this series keeps for the context length. The factor $\tau^2$ keeps the soft loss's gradients about the same size whatever the temperature, once it is high (Exercise 14.3), so the soft and hard losses keep their balance as $\tau$ changes. An optimiser such as Adam, which divides each step by the gradient's recent size, cancels any constant factor, so for the soft loss alone the $\tau^2$ changes nothing; it matters when the two losses are mixed, or with plain gradient descent. DistilBERT (Sanh and others, 2019) was 40% smaller and 60% faster than BERT and kept 97% of its language understanding, and Gemma 2's models of 2 and 9 billion parameters were trained by distillation instead of on the next token alone.

::: example Soft targets at two temperatures
A teacher's logits for three tokens are $(4,2,0)$. At $\tau=1$ its distribution is $(0.867,0.117,0.016)$: almost a hard target. At $\tau=2$ the logits become $(2,1,0)$, and the distribution $(0.665,0.245,0.090)$, the one in Module 5's example at $\tau=1$. The student now learns that the second token is far more plausible than the third.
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

::: compute Distilling two blocks into one
Train Module 5's two-block model as the teacher. Then train one-block students for 1,000 steps on the same batches as before: on the data's next tokens, or on the teacher's distribution at $\tau=1$, 2 or 4. Compare their held-out loss and their agreement after a near phrase, the one thing Module 5's one-block model failed to learn, for two orders of batches.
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
    starts = rs.integers(0, len(ids) - T - 1, size)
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


def held_out_bits(p):                                 # positions with at least 8 tokens of context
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
hard targets                 1     2.854  2.573  2.512          0.500
hard targets                 2     2.862  2.563  2.523          0.500
soft targets, τ = 1          1     2.767  2.527  2.487          0.914
soft targets, τ = 1          2     2.779  2.525  2.484          0.942
soft targets, τ = 2          1     2.792  2.526  2.512          0.503
soft targets, τ = 2          2     2.881  2.537  2.488          0.913
soft targets, τ = 4          1     3.128  2.586  2.513          0.502
soft targets, τ = 4          2     3.026  2.583  2.518          0.495
```
:::

Trained on the data, neither student learns agreement across a near phrase in 1,000 steps, as in Module 5. Trained on the teacher's distribution at $\tau=1$, both do, to 0.914 and 0.942, and they end 0.025 and 0.039 bits lower, within 0.01 of the teacher with one block instead of two. At a verb after a near phrase, the teacher puts about a quarter of the probability on each verb of the right number and almost none on the others: it states the number outright. A hard target names one verb, and the number is a weaker signal mixed with which verb it happened to be. At $\tau=2$ the teacher's distribution is flatter, and one of the two students missed the agreement; at $\tau=4$ both missed it, and ended no better than the students on hard targets. The miss at $\tau=2$ is partly the luck of one run: over eight orders of batches, students taught at $\tau=1$ learned the agreement every time and those at $\tau=2$ all but once, while at $\tau=4$ none did, and students on hard targets learned it only partly, if at all. A high temperature makes the student match the teacher's logits for every token, including the many the teacher rules out, whose values its own training never pinned down (Hinton and others make this point). Here the information sits in the large probabilities, so a low temperature serves best; a high one helps most when the small probabilities carry the information.

## Continued pretraining and forgetting {#forgetting}

A base model can also keep pretraining on new text, such as a new language, a field's literature or more recent data. As it adapts it **forgets**: its loss on the old distribution rises, because nothing in the new data holds the old abilities in place. The simplest remedy is **replay**: keep mixing in a share of the original data. Ibrahim and others (2024) continued pretraining a 405-million-parameter model on new data, warming the learning rate up again and decaying it again, as a fresh run would. With 5% of the original data replayed for a mild shift and 25% for a strong one, from English to German, they matched a model retrained from scratch on all the data.

## Elsewhere on this site {#elsewhere}

[AI Module 9](../ai/module_09_EN.html#s4) covers LoRA and QLoRA in post-training, and [its Section 13](../ai/module_09_EN.html#s13) merges and averages models. [AI Module 8](../ai/module_08_EN.html#s14) covers continued pretraining with and without replay, which [its Lab 5](../ai/module_08_EN.html#lab5) runs.

## Exercises {#exercises}

:::: exercise LoRA on a whole model {#ex-14-1} ★
A model of 6.74 billion parameters has 32 layers, each with $4{,}096\times4{,}096$ query and value matrices. LoRA of rank 16 is applied to both in every layer. How many parameters does it train, and what share of the model is that?
::: solution
Each matrix gets $16\times(4{,}096+4{,}096)=131{,}072$, so each layer 262,144 and the model $32\times262{,}144=8{,}388{,}608$: about 8.4 million, 0.12% of the model.
```check
same(16*(4096 + 4096), 131072)
same(32*2*131072, 8388608)
rounds(Rational(8388608, 6738415616)*100, "0.12")
```
:::
::::

:::: exercise A soft loss {#ex-14-2} ★★
A teacher's logits are $(4,2,0)$. At $\tau=2$ a student gives the three tokens probabilities $(0.6,0.3,0.1)$. Find the soft cross-entropy, the part of it the student could still remove, and the loss with the factor $\tau^2$.
::: solution
The teacher's soft targets are $(0.665,0.245,0.090)$. The cross-entropy is $-(0.665\ln0.6+0.245\ln0.3+0.090\ln0.1)\approx0.842$ nats. The least it could be is the teacher's own entropy at this temperature, 0.832, so the student could still remove the difference, their KL divergence, about 0.0094. With the factor $\tau^2=4$ the loss is about 3.37, of which 0.0375 can be removed.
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

:::: exercise Why multiply by τ² {#ex-14-3} ★★★
Show that the gradient of $\mathrm{CE}(\mathrm{softmax}(z_t/\tau),\mathrm{softmax}(z_s/\tau))$ with respect to the student's logit $z_{s,i}$ is $(p_{s,i}-p_{t,i})/\tau$, where $p$ are the softened distributions. For a large temperature, with logits of mean zero over a vocabulary of $V$ tokens, show that this is about $(z_{s,i}-z_{t,i})/(V\tau^2)$, and explain why the loss is multiplied by $\tau^2$.
::: solution
With $u=z_s/\tau$, the cross-entropy's gradient with respect to $u_i$ is $p_{s,i}-p_{t,i}$, as for any softmax with a target distribution, and $\partial u_i/\partial z_{s,i}=1/\tau$. For large $\tau$, $e^{z/\tau}\approx1+z/\tau$, so with logits of mean zero, $\mathrm{softmax}(z/\tau)_i\approx(1+z_i/\tau)/V$, and $p_{s,i}-p_{t,i}\approx(z_{s,i}-z_{t,i})/(V\tau)$. The gradient is then about $(z_{s,i}-z_{t,i})/(V\tau^2)$: it shrinks as $1/\tau^2$. Multiplying the loss by $\tau^2$ cancels that, so the soft loss keeps the same weight against the hard one whatever the temperature, and with plain gradient descent changing $\tau$ does not change the effective learning rate; Adam rescales every gradient anyway, so for it the factor matters only in the mix.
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

## Check yourself {#quiz}

```quiz
? What does LoRA train?
- [ ] Every weight of the model, at a lower learning rate
- [x] Two thin matrices per adapted matrix, whose product is added to the frozen weights
- [ ] A new output layer only
> $W'=W+\tfrac{\alpha}{r}BA$, with only $A$ and $B$ trained.

? Why do soft targets teach more than hard ones?
- [x] They give the teacher's whole distribution: which other answers are as good as the one that occurred, or nearly
- [ ] They are computed on more data
- [ ] They make the student larger
> A hard label names one answer. In this lesson's experiment the teacher spread its probability over every verb of the right number, which states the number outright.

? What does replay do in continued pretraining?
- [ ] Repeats the new data several times
- [x] Mixes in a share of the original data, so that old abilities are not forgotten
- [ ] Restarts training from the original checkpoint
> Ibrahim and others replayed 5% to 25% of the original data and matched retraining from scratch.
```
