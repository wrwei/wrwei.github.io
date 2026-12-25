---
title: Inside a foundation model, and releasing one
part: 5
minutes: 90
needs: Modules 5, 9 and 13
lead: Look inside a trained model, then decide what to measure and publish before releasing it.
goals:
  - Apply the logit lens and a linear probe to Module 5's model
  - Explain superposition (Elhage and others, 2022), and why sparse autoencoders find more features than dimensions (Cunningham and others, 2023)
  - List what a model card records: data, evaluations, limits, memorisation and energy
---

## Reading the residual stream {#lens}

Every block of a decoder adds its output to the residual stream, and the output layer reads only the last version of it (Module 4). The **logit lens** (nostalgebraist, 2020) applies the final normalisation and the output layer to the stream after every block, to see what the model would predict if it stopped there. The stream in the middle of a model is not written for the output layer, so the lens can mislead, and the tuned lens (Belrose and others, 2023) learns an affine map for each block, applied before the output layer, instead.

A **probe** asks whether some property can be read from the stream. Collect the stream at many positions, label each with the property, and train a linear classifier on part of them (Alain and Bengio, 2016). High accuracy on the rest shows that the property is there and linearly readable, not that the model uses it. And a probe powerful enough can learn the task itself, which Hewitt and Liang (2019) test with control tasks that only the probe could learn. To show that the model uses something, change it and watch the output. **Activation patching** runs the model on two inputs that differ in one detail and copies an activation from one run into the other: if the output switches, that activation carried the detail. Meng and others (2022) located factual recall in the middle layers' MLPs with a variant that corrupts the subject with noise instead of using a second input, then edited single facts by changing those weights.

::: example Reading an intermediate stream
A model of width 2 has, after its first block, the stream $(2,1)$ at some position. Its output layer gives "cat", "cats" and "sees" the columns $(1,0)$, $(0,1)$ and $(-1,1)$. The logit lens computes the logits $(2,1,-1)$ and the distribution $(0.705,0.259,0.035)$: halfway through, the model already leans to "cat".
```check
r_ = Matrix([2, 1])
U_ = Matrix([[1, 0, -1], [0, 1, 1]])
lg = (r_.T*U_).T
same(lg, Matrix([2, 1, -1]))
pr = [exp(lg[i])/sum(exp(lg[j]) for j in range(3)) for i in range(3)]
rounds(pr[0], "0.705")
rounds(pr[1], "0.259")
rounds(pr[2], "0.035")
```
:::

## Superposition {#superposition}

One might hope that each neuron stands for one feature of the input. Often it does not: a neuron responds to several unrelated things. Elhage and others (2022) explained this with **superposition**: a model can store more features than it has dimensions, as directions that are not orthogonal, if the features are sparse, rarely present at once. Two features at an angle interfere: reading one picks up part of the other. But when at most one is usually present there is nothing to interfere with, and a bias and a ReLU can cut off the small readings that leak through. Their toy model squeezes features through a few dimensions and reconstructs them, and as the features grow sparser it stores more of them, in regular shapes: two orthogonal directions, antipodal pairs, a pentagon.

If a model's features are directions, possibly more of them than dimensions, then reading the neurons one by one cannot find them. A **sparse autoencoder** learns them instead: it maps an activation to many more numbers than its dimensions, most of them zero, and back again, and each of those numbers is a candidate feature. Cunningham and others (2023) found that features learned this way from a language model's activations were easier to interpret than its neurons.

::: example Five features in two dimensions
Store five features as unit vectors 72° apart, read back each one as $\max(0,\,w_j\cdot h+b)$ with $b=-\cos72°\approx-0.309$. With only feature 1 present, at value 1, it reads $1-0.309=0.691$, its two neighbours read $\cos72°-0.309=0$, and the other two $\cos144°-0.309<0$, cut to 0. With features 1 and 3 present at once, feature 2, between them, reads $2\cos72°-0.309\approx0.309$, and features 1 and 3 themselves read $1+\cos144°-0.309<0$, cut to 0: errors that only arise when two features coincide.
```check
c72, c144 = cos(2*pi/5), cos(4*pi/5)
rounds(c72, "0.309")
rounds(1 - c72, "0.691")
same(simplify(c72 - (sqrt(5) - 1)/4), 0)
same(simplify(c144 + (sqrt(5) + 1)/4), 0)
holds(c144 - c72 < 0)
rounds(2*c72 - c72, "0.309")
holds(1 + c144 - c72 < 0)
```
:::

::: compute Looking inside, and a toy model of superposition
Train Module 5's two-block model. Decode the residual stream after the embedding and after each block with the output layer, and score the held-out text. Then take the stream at the last word of 3,000 near phrases and probe it for the number of the sentence's subject, training on 2,000 phrases and testing on 1,000. Last, train the toy model of superposition, five features of falling importance passed through two dimensions, with the features present all the time, 10% of the time and 5% of the time.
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


model = train_model(2)
STAGES = ["the embedding", "block 1", "block 2"]


def streams(p, X):
    """The residual stream after the embedding and after each block."""
    x = p["E"][X] + p["P"][:X.shape[1]]
    out = [x]
    for l in range(2):
        x, _ = block(p, l, x)
        out.append(x)
    return out


# The logit lens: decode each stage of the stream with the output layer, and score the held-out text
n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
for stage, x in zip(STAGES, streams(model, HX)):
    logits = x @ model["U"] + model["c"]
    logp = logits - logits.max(-1, keepdims=True)
    logp -= np.log(np.exp(logp).sum(-1, keepdims=True))
    print(f"logit lens after {stage:13s}: {-np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2):.3f} bits per token")

# A linear probe: at the last word of a near phrase, is the subject's number readable from the stream?
prng = random.Random(11)
features, labels = [[], [], []], []
while len(labels) < 3000:
    s = sentence(prng)
    at = next(i for i, w in enumerate(s) if any(w in pair for pair in VERBS))
    ids = [index[w] for w in ["."] + s[:at]]
    if "near" in s and len(ids) <= T:
        for stage, x in enumerate(streams(model, np.array([ids]))):
            features[stage].append(x[0, -1])
        labels.append(int(s[at] in [plural for _, plural in VERBS]))
labels = np.array(labels)


def probe_accuracy(F, y, n_train=2000, steps=2000, lr=0.1, l2=1e-3):
    """Logistic regression on the first n_train examples; accuracy on the rest."""
    F = (F - F[:n_train].mean(0)) / (F[:n_train].std(0) + 1e-8)
    w, b0 = np.zeros(F.shape[1]), 0.0
    for _ in range(steps):
        q = 1 / (1 + np.exp(-(F[:n_train] @ w + b0)))
        w -= lr * (F[:n_train].T @ (q - y[:n_train]) / n_train + l2 * w)
        b0 -= lr * (q - y[:n_train]).mean()
    return ((F[n_train:] @ w + b0 > 0) == y[n_train:]).mean()


for stage, F in zip(STAGES, features):
    print(f"probe for the subject's number after {stage:13s}: {probe_accuracy(np.array(F), labels):.3f} on 1,000 held-out phrases")

# The toy model of superposition (Elhage and others, 2022): five features through two dimensions
importance = 0.8 ** np.arange(5)


def superposition(p_active, steps=10000, batch_size=1024, lr=0.01, seed=0):
    """Train x' = ReLU(W^T W x + b), W of shape 2 x 5, on features active with probability p_active."""
    rs = np.random.default_rng(seed)
    params = [rs.normal(0, 0.1, (2, 5)), np.zeros(5)]
    m, v = [np.zeros_like(q) for q in params], [np.zeros_like(q) for q in params]
    for step in range(1, steps + 1):
        W, b = params
        x = rs.uniform(0, 1, (batch_size, 5)) * (rs.uniform(size=(batch_size, 5)) < p_active)
        h = x @ W.T                                   # two hidden numbers per example
        pre = h @ W + b
        d_pre = 2 * importance * (np.maximum(pre, 0) - x) * (pre > 0) / batch_size
        grads = [h.T @ d_pre + W @ d_pre.T @ x, d_pre.sum(0)]   # W appears twice: in h and in the readout
        for i, g in enumerate(grads):
            m[i] = 0.9 * m[i] + 0.1 * g
            v[i] = 0.999 * v[i] + 0.001 * g ** 2
            params[i] -= lr * (m[i] / (1 - 0.9 ** step)) / (np.sqrt(v[i] / (1 - 0.999 ** step)) + 1e-8)
    return params


print("features active    lengths of the five columns of W   stored   angles between stored directions")
for p_active in (1.0, 0.1, 0.05):
    W, b = superposition(p_active)
    lengths = np.linalg.norm(W, axis=0)
    angles = np.sort(np.degrees(np.arctan2(W[1], W[0]))[lengths > 0.5] % 360)
    gaps = np.diff(np.append(angles, angles[0] + 360))
    print(f"{p_active:9.0%} of the time   " + " ".join(f"{n:.2f}" for n in lengths)
          + f"   {(lengths > 0.5).sum():6d}   " + " ".join(f"{g:.0f}" for g in gaps))
```
```output
logit lens after the embedding: 4.718 bits per token
logit lens after block 1      : 3.712 bits per token
logit lens after block 2      : 2.479 bits per token
probe for the subject's number after the embedding: 0.508 on 1,000 held-out phrases
probe for the subject's number after block 1      : 0.524 on 1,000 held-out phrases
probe for the subject's number after block 2      : 1.000 on 1,000 held-out phrases
features active    lengths of the five columns of W   stored   angles between stored directions
     100% of the time   1.00 1.00 0.00 0.01 0.02        2   90 270
      10% of the time   1.02 1.00 0.04 1.01 1.01        4   90 90 90 90
       5% of the time   1.14 1.13 1.13 1.13 1.10        5   75 72 67 72 73
```
:::

The logit lens shows the prediction forming. Decoded straight after the embedding, the stream scores 4.72 bits per token, worse than Module 1's unigram model, since the output layer was never trained to read it there. After the first block it scores 3.71, and after the second 2.479, the model's own output. The probe shows where the subject's number travels. At the last word of a near phrase, where the verb is predicted, the number cannot be read after the embedding, 0.508, nor after the first block, 0.524, but after the second it can, perfectly. Only attention moves information between positions, so the second block's attention must bring it there, at least in a form a linear probe can read, consistent with Module 5's account, in which the first block marks the subject and the second fetches it. The 0.508 also serves as a baseline, since that word's own embedding says nothing about the subject.

The toy model changes shape with sparsity. With every feature present, it stores the two most important at right angles and drops the other three, outputting their average instead. Present 10% of the time, four features fit, in two antipodal pairs, though not the four most important: this run left out the third, an arrangement with a higher loss than leaving out the fifth, which training does not always escape. Present 5% of the time, all five fit, in a pentagon about 72° apart. With other random seeds the 10% setting stores three, four or five features, and the sparsest sometimes stops at four.

## Release {#release}

Before a model is released, its makers measure what it might do wrong and publish what they found. Three things deserve particular care.

**Memorisation.** A language model can reproduce parts of its training data word for word. Carlini and others (2021) extracted hundreds of verbatim sequences from GPT-2, among them names, telephone numbers and email addresses. Carlini and others (2023) found memorisation growing log-linearly with model size, with the number of times a passage is duplicated, and with the length of the prompt. Deduplication (Module 8) reduces it; tests prompt the model with the start of known training passages and count the verbatim continuations.

**Bias.** A model trained on the web inherits the web's associations. Benchmarks such as BBQ (Parrish and others, 2022) measure how often a model's answers rely on social stereotypes.

**Documentation.** A **model card** (Mitchell and others, 2019) is a short document that comes with a model. It states what the model is for and not for, how it was trained and on what data, how it was evaluated and on which groups, its known limits, and other ethical considerations. For a foundation model it gathers the rest of this series: the datasheet and licences of its data (Module 9), evaluations with their setups and intervals (Module 13), memorisation and safety tests, and the compute, energy and emissions of training (Module 12), which Meta's model cards report. The European Union's AI Act adds legal duties for providers of general-purpose models (Module 9).

## Elsewhere on this site {#elsewhere}

[AI Module 7](../ai/module_07_EN.html#s10) covers hallucination and calibration, and [its Section 11](../ai/module_07_EN.html#s11) sycophancy and prompt injection. [AI Module 9](../ai/module_09_EN.html#s10) covers safety training before release.

## Exercises {#exercises}

:::: exercise A probe's accuracy {#ex-16-1} ★
A probe labels 200 held-out phrases as singular or plural. Of 100 truly plural ones it calls 88 plural; of 100 truly singular ones it calls 92 singular. What are its accuracy, and its precision and recall for "plural"? Give a 95% interval for the accuracy.
::: solution
It is right on $88+92=180$ of 200, 90%. It calls $88+8=96$ phrases plural, of which 88 are, a precision of 0.917, and finds 88 of the 100 plurals, a recall of 0.88. The standard error is $\sqrt{0.9\times0.1/200}\approx0.0212$, so the interval is about $\pm4.2$ points, 85.8% to 94.2% (Module 13).
```check
same(Rational(88 + 92, 200), Rational(9, 10))
rounds(Rational(88, 88 + 8), "0.917")
rounds(Rational(88, 100), "0.88")
rounds(Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "4.2")
rounds(90 - Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "85.8")
rounds(90 + Rational(196, 100)*sqrt(Rational(9, 10)*Rational(1, 10)/200)*100, "94.2")
```
:::
::::

:::: exercise Interference at an angle {#ex-16-2} ★★
Two features are stored as unit vectors $w_1$ and $w_2$ at an angle $\theta$, and each is read back as $\max(0,\,w_j\cdot h+b)$. Only feature 1 is present, at value 1, so $h=w_1$. What does feature 2 read before the bias? What bias silences it, and what does feature 1 then read? Answer for $\theta=60°$ and $\theta=90°$.
::: solution
Feature 2 reads $w_2\cdot w_1=\cos\theta$: 0.5 at 60°, and 0 at 90°. A bias of $-\cos\theta$ silences it, leaving feature 1 at $1-\cos\theta$: 0.5 at 60°, half its value, and 1 at 90°, where no bias is needed. Closer directions interfere more, and silencing them costs more of the signal.
```check
same(cos(pi/3), Rational(1, 2))
same(cos(pi/2), 0)
same(1 - cos(pi/3), Rational(1, 2))
same(1 - cos(pi/2), 1)
```
:::
::::

:::: exercise Why sparsity makes room {#ex-16-3} ★★★
Five features, each present independently with probability $p$, are stored in two dimensions. Interference arises only when two or more are present at once. Find the chance of that for $p=1$, 0.1 and 0.05. Then explain why far more than $d$ features can share $d$ dimensions with little interference, given that two random unit vectors in $d$ dimensions have a cosine of mean 0 and standard deviation $1/\sqrt d$.
::: solution
The chance of at most one is $(1-p)^5+5p(1-p)^4$, so two or more are present with probability 1 at $p=1$, $1-(0.9^5+5\times0.1\times0.9^4)\approx0.081$ at $p=0.1$, and about 0.023 at $p=0.05$. The sparser the features, the rarer the moments when interference costs anything, so the model can afford to store more of them. In many dimensions there is also room: random directions are nearly orthogonal, with cosines of about $1/\sqrt d$, 0.016 for $d=4{,}096$, and the number of directions whose cosines all stay below a small bound grows exponentially with $d$. A model of width 4,096 can hold far more than 4,096 such features, each leaking only a little into the others.
```check
two_plus = lambda q: 1 - ((1 - q)**5 + 5*q*(1 - q)**4)
same(two_plus(1), 1)
rounds(two_plus(Rational(1, 10)), "0.081")
rounds(two_plus(Rational(5, 100)), "0.023")
rounds(1/sqrt(4096), "0.016")
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does the logit lens do?
- [x] Applies the output layer to the residual stream after an intermediate block
- [ ] Trains a new model on each layer's activations
- [ ] Removes a block and measures the change in loss
> It shows what the model would predict if it stopped at that block, a rough but cheap view.

? A probe reads a property with 100% accuracy from some layer. What does that show?
- [ ] That the model uses the property at that layer
- [x] That the property is linearly readable there, though not that the model uses it
- [ ] That the layer computes nothing else
> Using it is a causal claim, tested by changing the activation, as activation patching does.

? Why can a model store more features than it has dimensions?
- [ ] Because ReLU doubles the number of dimensions
- [x] Because sparse features are rarely present together, so their interference rarely matters
- [ ] Because every feature is stored in one neuron
> In the toy model, five features fit in two dimensions once each was present only 5% of the time.
```
