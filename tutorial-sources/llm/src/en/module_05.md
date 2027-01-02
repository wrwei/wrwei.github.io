---
title: Training a tiny language model
part: 2
minutes: 90
needs: Module 4; the gradient of softmax cross-entropy ([AI Module 2](../ai/module_02_EN.html)); gradients and Adam ([Maths for AI and LLMs, Modules 5](../ai-maths/module_05_EN.html) and [6](../ai-maths/module_06_EN.html))
lead: Train a small model on the synthetic language and watch its loss approach the floor.
goals:
  - Write the training loop, with batches of sequences, shifted targets and AdamW
  - Read a loss curve against the entropy floor
  - Sample from the trained model with a temperature
---

## Next-token targets {#targets}

For next-token pretraining on plain text, draw windows of $T+1$ consecutive tokens. For each window the **context** length is $T$. The inputs are tokens 1 to $T$ and the **targets** are tokens 2 to $T+1$: the same text shifted by one. One forward pass gives logits at all $T$ positions (Module 4), and the loss is the cross-entropy averaged over the positions and over the $B$ sequences of a batch. Every position is a training example, so a batch gives $B\times T$ predictions.

With natural logarithms, the gradient with respect to a position's logits is the predicted probability vector with 1 subtracted at the target entry, divided by the total predictions in the batch ([AI Module 2](../ai/module_02_EN.html#s3) derives it). A loss in bits introduces another factor of $1/\ln 2$. Our code trains in nats and converts to bits for reporting. Backpropagation carries the gradient through the output layer, the MLP, attention and the embeddings. The code checks selected entries against finite differences.

::: example Five targets
The text "the cat sees a dog ." gives, with $T=5$, the inputs "the cat sees a dog" and the targets "cat sees a dog .". If the model gives the five targets probabilities 0.1, 0.3, 0.5, 0.5 and 0.9, their losses are 3.32, 1.74, 1, 1 and 0.15 bits, and the loss of the sequence is their average, 1.44 bits per token.
```check
probs_ = [Rational(1, 10), Rational(3, 10), Rational(1, 2), Rational(1, 2), Rational(9, 10)]
losses_ = [-log(pk, 2) for pk in probs_]
rounds(losses_[0], "3.32")
rounds(losses_[1], "1.74")
rounds(losses_[4], "0.15")
rounds(sum(losses_)/5, "1.44")
```
:::

## AdamW {#adamw}

[**AdamW**](https://arxiv.org/abs/1711.05101) applies weight decay separately from the adaptive gradient update in [Adam](https://arxiv.org/abs/1412.6980). For a parameter $\theta$ with gradient $g$, it maintains moving averages of the gradient and its square and corrects for initialising them at zero (Maths for AI and LLMs, Module 6):
$$
\begin{aligned}
m&\leftarrow\beta_1m+(1-\beta_1)g,\\
v&\leftarrow\beta_2v+(1-\beta_2)g^2,\\
\hat m&=\frac{m}{1-\beta_1^t},\qquad\hat v=\frac{v}{1-\beta_2^t},\\
\theta&\leftarrow\theta-\eta\Big(\frac{\hat m}{\sqrt{\hat v}+\epsilon}+\lambda\theta\Big),
\end{aligned}
$$
at step $t$, with learning rate $\eta$ and decay $\lambda$. Pretraining runs commonly use $\beta_1=0.9$, $\beta_2=0.95$ and $\lambda=0.1$, with the decay on the weight matrices only (AI Module 8). Dividing by a running root mean square reduces sensitivity to gradient scale. Directions that frequently reverse can still cancel in the numerator, and $\epsilon$ limits the update for very small gradients.

::: example One AdamW step
Ignore $\epsilon$ for the hand calculations. A weight $\theta=1$ has gradient 0.5 at the first step, with $\eta=0.01$, $\beta_1=0.9$, $\beta_2=0.95$ and $\lambda=0.1$. Then $m=0.05$ and $v=0.0125$, so $\hat m=0.05/0.1=0.5$ and $\hat v=0.0125/0.05=0.25$, and $\hat m/\sqrt{\hat v}=1$. The weight becomes $1-0.01\times(1+0.1\times1)=0.989$. For nonzero gradients the first ratio is $\pm1$ under this approximation. Here the gradient reduces the weight by 0.01 and decay by a further 0.001.
```check
eta_, b1_, b2_, lam_ = Rational(1, 100), Rational(9, 10), Rational(95, 100), Rational(1, 10)
g1 = Rational(1, 2)
m1, v1 = (1 - b1_)*g1, (1 - b2_)*g1**2
same(m1, Rational(5, 100))
same(v1, Rational(125, 10000))
mh, vh = m1/(1 - b1_), v1/(1 - b2_)
same(mh, Rational(1, 2))
same(vh, Rational(1, 4))
same(mh/sqrt(vh), 1)
same(1 - eta_*(mh/sqrt(vh) + lam_*1), Rational(989, 1000))
```
:::

## Sampling {#sampling}

To generate text, give the model a context, take its distribution at the last position, draw a token from it, append the token and repeat. A positive **temperature** $\tau$ divides the logits before the softmax, $p_i\propto e^{z_i/\tau}$. Below 1 it sharpens the distribution towards the likeliest tokens, and above 1 it flattens it, giving unlikely tokens more chances.

::: example Two temperatures
Logits $(2,1,0)$ give probabilities $(0.665,0.245,0.090)$ at $\tau=1$. At $\tau=2$ the logits become $(1,0.5,0)$ and the probabilities $(0.506,0.307,0.186)$: the least likely token is now about twice as likely to be chosen.
```check
def soft(zs):
    ex = [exp(z_) for z_ in zs]
    return [e_/sum(ex) for e_ in ex]
one, two = soft([2, 1, 0]), soft([1, Rational(1, 2), 0])
rounds(one[0], "0.665")
rounds(one[1], "0.245")
rounds(one[2], "0.090")
rounds(two[0], "0.506")
rounds(two[1], "0.307")
rounds(two[2], "0.186")
rounds(two[2]/one[2], "2.07")
```
:::

## Training against the floor {#training}

We simplify the decoder from Module 4 to make the gradients easier to follow. We omit normalisation, reduce the MLP's hidden width from four times the stream width to twice that width and give the output layer its own matrix and bias.

Each position has a score for every vocabulary entry. In a smaller NumPy example, [select the target probability at each position](../math/numpy_batches_EN.html#targets) and [check one entry of the output matrix gradient by hand](../math/numpy_batches_EN.html#einsum). Here `loss_and_grads` uses the same indexing to select log probabilities for the loss. The call `np.exp(logp)` recovers the probabilities needed for the gradient.

::: compute Training against the floor
Train one-block and two-block decoders on the synthetic language. Both have width 32 and context length 16. Each block has one attention head and an MLP. Check selected gradients first. In held-out windows, score the last 8 predictions, whose targets have 9 to 16 tokens of left context. At verbs where the preceding full stop is visible, measure the fraction of verb probability assigned to the correct grammatical number. Compare verbs immediately after the subject noun with verbs after a “near” phrase. Finally sample from the larger model at two temperatures.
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
ENTROPY = 2.4648                                      # bits per token, from Module 1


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
    g["P"], g["E"] = np.zeros_like(p["P"]), np.zeros_like(p["E"])
    g["P"][:X.shape[1]] = dx.sum(0)
    np.add.at(g["E"], X, dx)
    return loss, g


def batch(ids, size, rs):
    starts = rs.integers(0, len(ids) - T, size)         # last valid start is len(ids) - T - 1
    return np.stack([ids[s:s + T] for s in starts]), np.stack([ids[s + 1:s + T + 1] for s in starts])


rs = np.random.default_rng(1)
p, (X, Y) = init(2), batch(train_ids, 4, rs)          # check the gradients by finite differences
_, g = loss_and_grads(p, X, Y)
worst = 0.0
for name in p:
    for _ in range(3):
        at = (X[0, 0],) if name == "E" else ()
        at += tuple(rs.integers(0, n) for n in p[name].shape[len(at):])
        old = p[name][at]
        p[name][at] = old + 1e-4
        up = loss_and_grads(p, X, Y)[0]
        p[name][at] = old - 1e-4
        down = loss_and_grads(p, X, Y)[0]
        p[name][at] = old
        numeric = (up - down) / 2e-4
        worst = max(worst, abs(numeric - g[name][at]) / (abs(numeric) + abs(g[name][at]) + 1e-12))
print(f"gradients agree with finite differences: {worst < 1e-5}")

n_held = (len(test_ids) - 1) // T
HX, HY = test_ids[:n_held * T].reshape(n_held, T), test_ids[1:n_held * T + 1].reshape(n_held, T)
verbs = [[index[pair[number]] for pair in VERBS] for number in (0, 1)]


def held_out_bits(p):                                 # 9 to 16 tokens before the target
    logp, _ = forward(p, HX)
    return -np.take_along_axis(logp, HY[..., None], -1)[:, 8:].mean() / math.log(2)


def agreement(p):
    """Correct-number shares and per-verb costs, conditioning on the next token being a verb."""
    logp, _ = forward(p, HX)
    share = {False: [], True: []}
    for b in range(n_held):
        for t in range(8, T):
            stops = np.flatnonzero(HX[b, :t + 1] == index["."])
            if stops.size == 0 or not any(HY[b, t] in group for group in verbs):
                continue
            probs = np.exp(logp[b, t])
            right = probs[verbs[int(HY[b, t] in verbs[1])]].sum() / probs[verbs[0] + verbs[1]].sum()
            share[index["near"] in HX[b, stops[-1]:t + 1]].append(right)
    near = np.asarray(share[True])
    return np.mean(share[False]), near


def train_model(layers, steps=1000, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(layers), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    v = {name: np.zeros_like(w) for name, w in p.items()}
    curve = [held_out_bits(p)]
    for step in range(1, steps + 1):
        _, g = loss_and_grads(p, *batch(train_ids, 32, rs))
        for name in p:                                # AdamW, with decay on the matrices only
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            v[name] = beta2 * v[name] + (1 - beta2) * g[name] ** 2
            direction = (m[name] / (1 - beta1 ** step)) / (np.sqrt(v[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (direction + (decay * p[name] if p[name].ndim == 2 else 0))
        if step in (100, 300, steps):
            curve.append(held_out_bits(p))
    return p, curve


print(f"held-out bits per token after 0, 100, 300 and 1000 steps (floor {ENTROPY}):")
for layers, label in ((1, "one block "), (2, "two blocks")):
    p, curve = train_model(layers)
    near_free, near = agreement(p)
    print(f"{label}: " + "  ".join(f"{c:.3f}" for c in curve)
          + f"; share on the right verb number {near_free:.3f} after the subject, {near.mean():.3f} after a near phrase")
    costs = -np.log2(near)
    print(f"  after near: {len(near)} verbs; correct majority {np.mean(near > 0.5):.3f}; "
          f"{costs.mean():.4f} bits per verb, {costs.sum() / HY[:, 8:].size:.5f} per scored token")

rs = np.random.default_rng(2)


def sample(p, temperature, length=24):
    out = [index["."]]
    for _ in range(length):
        logp, _ = forward(p, np.array([out[-T:]]))
        z = logp[0, -1] / temperature
        q = np.exp(z - z.max())
        out.append(rs.choice(V, p=q / q.sum()))
    return " ".join(words[i] for i in out[1:])


for temperature in (1.0, 3.0):
    print(f"two blocks, temperature {temperature}: {sample(p, temperature)}")
```
```output
gradients agree with finite differences: True
held-out bits per token after 0, 100, 300 and 1000 steps (floor 2.4648):
one block : 5.041  2.850  2.576  2.500; share on the right verb number 0.989 after the subject, 0.700 after a near phrase
  after near: 253 verbs; correct majority 0.814; 0.5804 bits per verb, 0.01871 per scored token
two blocks: 5.070  2.790  2.536  2.479; share on the right verb number 0.996 after the subject, 0.996 after a near phrase
  after near: 253 verbs; correct majority 1.000; 0.0051 bits per verb, 0.00017 per scored token
two blocks, temperature 1.0: some cat near a hen likes a bee . the frogs chase some hens . the small mice like a cat . the quiet
two blocks, temperature 3.0: dogs sees red like a big bird . some red hens fox like some red fox . some quiet foxes near dogs like bee
```
:::

Both models start near the loss of a uniform guess over 33 words ($\log_2 33\approx5.04$ bits). After 300 steps their losses are below the n-gram scores in Module 1, although the scored positions differ. After 1,000 steps the one-block model scores 2.500 bits per token and the two-block model 2.479, respectively 0.035 and 0.014 above the entropy rate. Each score averages 7,848 held-out positions. The entropy rate is a long-run reference with full context. A finite sample, restricted context and training randomness all matter here.

Across the 253 qualifying verbs after “near”, the smaller model assigns an average of 0.700 of its verb probability to the correct number. It puts more than half on the correct number in 81.4% of those cases. These are different measurements. The larger model averages 0.996 and clears the halfway mark on every one of those verbs.

Immediately after the subject noun, its number is available in the current input. After a “near” phrase, the relevant noun comes before “near”. A first-layer key depends only on the token and position. A second layer can attend to representations that already encode information from earlier words. This is one plausible explanation for the difference. The experiment measures behaviour and does not identify the circuit or prove that one block cannot learn agreement.

Both samples contain errors. At temperature 1, “some cat” violates the determiner rule. At temperature 3, “dogs sees” lacks a determiner and violates agreement. A pair of short samples illustrates possible errors but cannot estimate their frequency.

::: example Measuring the cost of agreement errors
Suppose a model split its verb probability evenly between the two numbers after every “near” phrase. Each such verb would then cost $\log_2(1/0.5)=1$ extra bit for number alone. With one such phrase in a quarter of sentences and 7.875 tokens per sentence on average, this would cost $\tfrac14\times1/7.875\approx0.032$ bits per token.

For the actual model, let $s$ be the correct-number share at a verb. Compute $-\log_2 s$ separately at each of those verbs, then average. The one-block model spends 0.5804 bits per such verb, or $253\times0.5804/7848\approx0.01871$ bits per scored token. Taking the logarithm of the mean share would miss the larger penalties for very small shares. The two-block model spends just 0.00017 bits per scored token on this component.
```check
same(((15707 - 1)//16)*(16 - 8), 7848)
same(log(1/Rational(1, 2), 2), 1)
rounds(Rational(1, 4)/Rational(63, 8), "0.032")
rounds(Rational(2500, 1000) - Rational(24648, 10000), "0.035")
rounds(253 * Rational(5804, 10000) / 7848, "0.01871")
rounds(Rational(2479, 1000) - Rational(24648, 10000), "0.014")
rounds(log(33, 2), "5.04")
```
:::

## Elsewhere on this site {#elsewhere}

[AI Module 6](../ai/module_06_EN.html#s12) trains a tiny GPT with PyTorch, and [AI Module 8](../ai/module_08_EN.html#s6) sets AdamW, the schedule and the batch for real pretraining. [Maths for AI and LLMs, Module 6](../ai-maths/module_06_EN.html#adam) derives Adam's moments and bias correction, and [Module 4](../ai-maths/module_04_EN.html#sampling) covers sampling with a temperature. [AI Module 7](../ai/module_07_EN.html#s7) compares decoding methods. [Pretraining in Practice, Module 1](../pretrain/module_01_EN.html#tensors) ports this lesson's decoder to PyTorch and compares it with a NumPy reference. Exact replication also requires matching the sampled windows. Here the upper bound of [`integers`](https://numpy.org/doc/stable/reference/random/generated/numpy.random.Generator.integers.html) is exclusive, so `len(ids) - T` includes the last valid start. The pretraining lesson also sets up [AdamW with parameter groups and a schedule written as a function of the step](../pretrain/module_01_EN.html#optimiser).

## Exercises {#exercises}

:::: exercise Inputs and targets {#ex-5-1} ★
The stream "some dogs see the cat ." is cut into a sequence of $T=4$ tokens starting at "some". What are the inputs and the targets? How many predictions does a batch of 32 sequences of 16 tokens give?
::: solution
The inputs are "some dogs see the" and the targets "dogs see the cat". A batch of 32 sequences of 16 tokens gives $32\times16=512$ predictions.
```check
stream = "some dogs see the cat .".split()
same(stream[0:4], ["some", "dogs", "see", "the"])
same(stream[1:5], ["dogs", "see", "the", "cat"])
same(32*16, 512)
```
:::
::::

:::: exercise The second step {#ex-5-2} ★★
Continue the worked AdamW example. At the second step the gradient is 0.3. Find $m$, $v$, $\hat m$, $\hat v$ and the new weight.
::: solution
$m=0.9\times0.05+0.1\times0.3=0.075$ and $v=0.95\times0.0125+0.05\times0.09=0.016375$. The corrections divide by $1-0.9^2=0.19$ and $1-0.95^2=0.0975$, giving $\hat m\approx0.3947$ and $\hat v\approx0.1679$, so $\hat m/\sqrt{\hat v}\approx0.963$. The weight becomes $0.989-0.01\times(0.963+0.1\times0.989)\approx0.9784$. Now that the gradients differ, the gradient's part of the step, 0.00963, is a little smaller than the learning rate.
```check
g2 = Rational(3, 10)
m2, v2 = b1_*m1 + (1 - b1_)*g2, b2_*v1 + (1 - b2_)*g2**2
same(m2, Rational(75, 1000))
same(v2, Rational(16375, 1000000))
mh2, vh2 = m2/(1 - b1_**2), v2/(1 - b2_**2)
rounds(mh2, "0.3947")
rounds(vh2, "0.1679")
rounds(mh2/sqrt(vh2), "0.963")
rounds(Rational(989, 1000) - eta_*(mh2/sqrt(vh2) + lam_*Rational(989, 1000)), "0.9784")
rounds(eta_*mh2/sqrt(vh2), "0.00963")
```
:::
::::

:::: exercise The coldest temperature {#ex-5-3} ★★★
Assume one token has the largest logit. Show that as the temperature $\tau$ falls to 0, sampling converges to greedy decoding, which always picks that token. What changes if two tokens share the largest logit?
::: solution
Let $z^*$ be the largest logit. Then $p_i=e^{(z_i-z^*)/\tau}\big/\sum_je^{(z_j-z^*)/\tau}$. For a token with $z_i<z^*$ the numerator $e^{(z_i-z^*)/\tau}$ tends to 0 as $\tau\to0$, while every token with $z_j=z^*$ contributes 1 to the denominator. So all the probability goes to the tokens with the largest logit: with one such token, sampling always picks it, which is greedy decoding. With two tied tokens, each tends to probability $\tfrac12$, so the limit is a fair choice between them.
```check
tau = symbols("tau", positive=True)
same(limit(exp(-1/tau), tau, 0, "+"), 0)
same(limit(exp(Rational(-1, 2)/tau)/(1 + exp(Rational(-1, 2)/tau)), tau, 0, "+"), 0)
same(limit(1/(2 + exp(-1/tau)), tau, 0, "+"), Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? The inputs of a training sequence are "the cat sees". What are its targets?
- [ ] "the cat sees"
- [x] "cat sees" followed by the token after "sees"
- [ ] Only the token after "sees"
> The targets are the inputs shifted by one, so every position predicts its next token.

? Ignoring decay, why is the magnitude of Adam's first update close to the learning rate when $|g|\gg\epsilon$?
- [ ] The gradient is normalised before training
- [x] After bias correction, $\hat m/\sqrt{\hat v}=g/|g|=\pm1$ at the first step
- [ ] Weight decay cancels the gradient
> Both moments start from the one gradient seen so far.

? What does a temperature above 1 do?
- [x] Flattens the distribution, so unlikely tokens are chosen more often
- [ ] Makes sampling greedy
- [ ] Removes tokens below a probability threshold
> Dividing the logits by $\tau>1$ shrinks their differences.
```
