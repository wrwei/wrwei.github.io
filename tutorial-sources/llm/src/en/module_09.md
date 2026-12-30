---
title: Mixtures, repetition and documentation
part: 3
minutes: 85
needs: Modules 5 and 8
lead: Decide how much of each source to train on and how often to repeat it, and record what you did.
goals:
  - Set mixture weights, including temperature sampling across languages
  - Explain what repeating data costs, and what synthetic data adds and risks
  - List the facts a datasheet records, including licences
---

## Mixtures {#mixtures}

A pretraining corpus is a mixture of sources: web pages, code, books, scientific papers, encyclopaedias, forums, and text in many languages. The **mixture weights** say what share of the training tokens each source supplies. They need not match the sources' sizes. A small source of high quality, such as an encyclopaedia, may be **upsampled**, seen more often than its size alone would give, and a huge source of low quality downsampled.

If a language accounts for 1% of the tokens, proportional sampling gives it 1% of training in expectation. Uniform sampling gives every language equal weight and may reuse scarce data many times. **Temperature sampling** lets us interpolate. For equal-length training sequences, select source $i$ with probability
$$
p_i=\frac{q_i^{1/\tau}}{\sum_jq_j^{1/\tau}},
$$
where $q_i$ is its share of available tokens and $\tau>0$ is the temperature. At $\tau=1$ we recover the original shares. Increasing $\tau$ moves towards uniform sampling over sources with positive shares. [mBERT](https://github.com/google-research/bert/blob/master/multilingual.md) used $1/\tau=0.7$ and [XLM-R](https://arxiv.org/abs/1911.02116) used $1/\tau=0.3$. AI Module 8 calls the exponent $1/\tau$ by the name $\alpha$.

Weights can also be learned. [DoReMi (Xie and others, 2023)](https://arxiv.org/abs/2305.10429) trains a small reference model on a default mixture. A second small model, the proxy, gives more weight to domains where its losses exceed the reference model's. The time-averaged weights guide sampling for the larger model. On The Pile, their 8B model matched the baseline's average few-shot accuracy in about $1/2.6\approx38\%$ of its training steps.

::: example Two languages at temperature 2
Two languages have 90% and 10% of the text. At $\tau=2$, the weights are $\sqrt{0.9}$ and $\sqrt{0.1}$, about 0.949 and 0.316, normalised to 0.75 and 0.25. The smaller language now supplies a quarter of the training tokens, 2.5 times its natural share.
```check
w1, w2 = sqrt(Rational(9, 10)), sqrt(Rational(1, 10))
rounds(w1, "0.949")
rounds(w2, "0.316")
same(simplify(w1/(w1 + w2)), Rational(3, 4))
same(simplify(w2/(w1 + w2)), Rational(1, 4))
```
:::

Training uses all 16 predictions in each window. For evaluation, `held_out_bits` selects the target log probabilities and then applies `[:, 8:]`. Which axis does this shorten, and how many predictions remain per window? Try the [NumPy batch lab's final check](../math/numpy_batches_EN.html#summary).

::: compute Mixing two dialects
Train the one-block model of Module 5 for 800 steps per setting. As in Module 7, dialect B differs from A in three words. For each 16-token training window, choose B with probability 0%, 2%, 10%, 25% or 50%, then sample a valid start uniformly. These are sampling probabilities, so the realised fractions can vary. Test on the same held-out sentences rendered in both dialects, scoring the last eight predictions in each window. The 2.4648-bit reference is the entropy rate of either dialect in isolation. A finite sample with limited context need not attain it.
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


DIALECT_B = {"small": "wee", "quiet": "hush", "near": "nigh"}
rng = random.Random(0)


def text(sentences, dialect):
    words = [w for _ in range(sentences) for w in sentence(rng)]
    return [DIALECT_B.get(w, w) for w in words] if dialect == "B" else words


corpus = {"A": text(20000, "A"), "B": text(20000, "B"), "A held out": text(1500, "A")}
corpus["B held out"] = [DIALECT_B.get(w, w) for w in corpus["A held out"]]  # the same sentences, in dialect B
words = sorted(set(corpus["A"]) | set(corpus["B"]))
index = {w: i for i, w in enumerate(words)}
ids = {name: np.array([index[w] for w in ws]) for name, ws in corpus.items()}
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
    x, q, k, v, a, o, x1, z, r = cache
    g[f"{l}W2"], g[f"{l}b2"] = np.einsum("btf,btd->fd", r, dout), dout.sum((0, 1))
    dz = (dout @ p[f"{l}W2"].T) * (z > 0)
    g[f"{l}W1"], g[f"{l}b1"] = np.einsum("btd,btf->df", x1, dz), dz.sum((0, 1))
    dx1 = dout + dz @ p[f"{l}W1"].T
    g[f"{l}Wo"] = np.einsum("btd,bte->de", o, dx1)
    do = dx1 @ p[f"{l}Wo"].T
    da, dv = do @ v.transpose(0, 2, 1), a.transpose(0, 2, 1) @ do
    ds = a * (da - (da * a).sum(-1, keepdims=True)) / math.sqrt(d)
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
    dl = np.exp(logp)
    np.put_along_axis(dl, Y[..., None], np.take_along_axis(dl, Y[..., None], -1) - 1, -1)
    dl /= Y.size
    g = {"U": np.einsum("btd,btv->dv", x, dl), "c": dl.sum((0, 1))}
    dx = dl @ p["U"].T
    for l in reversed(range(len(caches))):
        dx = block_backward(p, l, caches[l], dx, g)
    g["P"], g["E"] = dx.sum(0), np.zeros_like(p["E"])
    np.add.at(g["E"], X, dx)
    return g


def held_out_bits(p, test):                           # the last eight predictions have 9 to 16 context tokens
    n = (len(test) - 1) // T
    X, Y = test[:n * T].reshape(n, T), test[1:n * T + 1].reshape(n, T)
    logp, _ = forward(p, X)
    return -np.take_along_axis(logp, Y[..., None], -1)[:, 8:].mean() / math.log(2)


def train(share_b, steps=800, lr=3e-3, beta1=0.9, beta2=0.95, decay=0.1):
    p, rs = init(1), np.random.default_rng(1)
    m = {name: np.zeros_like(w) for name, w in p.items()}
    s2 = {name: np.zeros_like(w) for name, w in p.items()}
    for step in range(1, steps + 1):
        rows = []
        for from_b in rs.random(32) < share_b:        # each sequence comes from B with probability share_b
            source = ids["B"] if from_b else ids["A"]
            start = rs.integers(0, len(source) - T)
            rows.append(source[start:start + T + 1])
        rows = np.array(rows)
        g = loss_and_grads(p, rows[:, :-1], rows[:, 1:])
        for name in p:
            m[name] = beta1 * m[name] + (1 - beta1) * g[name]
            s2[name] = beta2 * s2[name] + (1 - beta2) * g[name] ** 2
            step_size = (m[name] / (1 - beta1 ** step)) / (np.sqrt(s2[name] / (1 - beta2 ** step)) + 1e-8)
            p[name] -= lr * (step_size + (decay * p[name] if p[name].ndim == 2 else 0))
    return held_out_bits(p, ids["A held out"]), held_out_bits(p, ids["B held out"])


print("share of B   bits on A   bits on B   (each dialect's entropy rate is 2.4648)")
for share in (0.0, 0.02, 0.1, 0.25, 0.5):
    on_a, on_b = train(share)
    print(f"{share:10.0%} {on_a:11.3f} {on_b:11.3f}")
```
```output
share of B   bits on A   bits on B   (each dialect's entropy rate is 2.4648)
        0%       2.502       5.217
        2%       2.508       3.043
       10%       2.514       2.795
       25%       2.520       2.660
       50%       2.583       2.561
```
:::

When trained only on A, the model scores 5.22 bits per token on B, more than twice its loss on A. The shared vocabulary contains "wee", "hush" and "nigh", but none is a target in A. With just 2% sampling from B, B's loss falls to 3.043 while A's rises by 0.006. At the natural share of 10% in our hypothetical crawl, B's loss still exceeds A's by 0.28 bits. At 25%, the share given by $\tau=2$, the gap is 0.14 bits and A's loss has risen by 0.02 from the A-only baseline.

Moving from 25% to 50% improves B by about 0.10 bits but costs A about 0.06, more than three times A's earlier increase. Now B scores 0.022 bits better than A. Equal sampling probabilities need not yield identical losses in one run. Vary the initialisation, sampling seed and held-out sentences before drawing conclusions about a difference this small.

One possible cost of mixing comes from ambiguous contexts. Almost half of individual sentences contain no distinctive word. A training window may span several sentences, but if its visible prefix gives no clue to the dialect, a predictor must share probability between "small" and "wee", "quiet" and "hush", or "near" and "nigh". To test this explanation, try adding a dialect label to the context.

::: example Why the dialects blur
A noun phrase contains neither "small" nor "quiet" when each of its adjectives is one of the other two. It has $n$ adjectives with probability $\tfrac23(\tfrac13)^n$, so this happens with probability $\sum_n\tfrac23(\tfrac13)^n(\tfrac12)^n=\tfrac23\big/\big(1-\tfrac16\big)=0.8$. A sentence has two noun phrases, and with probability $\tfrac34$ no "near" phrase, which would bring a third noun phrase and the word "near" itself. So it contains none of the three words with probability $0.8^2\times\tfrac34=0.48$: about half the sentences carry no sign of their dialect.
```check
k_np = symbols("k_np", integer=True, nonnegative=True)
none_np = summation(Rational(2, 3)*(Rational(1, 3))**k_np*(Rational(1, 2))**k_np, (k_np, 0, oo))
same(simplify(none_np), Rational(4, 5))
same(none_np**2*Rational(3, 4), Rational(12, 25))
same(Rational(12, 25), Rational(48, 100))
rounds(Rational(5217, 1000), "5.22")
holds(Rational(5217, 1000) > 2*Rational(2502, 1000))
rounds(Rational(2795 - 2514, 1000), "0.28")
rounds(Rational(2660 - 2520, 1000), "0.14")
rounds(Rational(2520 - 2502, 1000), "0.02")
rounds(Rational(2660 - 2561, 1000), "0.10")
rounds(Rational(2583 - 2520, 1000), "0.06")
holds(2583 - 2520 > 3*(2520 - 2502))
rounds(Rational(2583 - 2561, 1000), "0.022")
```
:::

## Repetition and synthetic data {#repetition}

A source's expected training tokens divided by its available tokens gives its effective number of **epochs**. Sampling with replacement can repeat some passages and miss others even within one effective epoch. [Muennighoff and others (2023)](https://arxiv.org/abs/2305.16264) found that for up to about four epochs, repeating data often gave nearly as much benefit as using fresh data. Further passes gave diminishing returns, with little marginal gain by 40 epochs in their experiments. They repeated whole datasets. Applying the same guideline to a single component of a mixture is a hypothesis to test.

Models can generate exercises, explanations and translations, but can also reproduce errors or omit rare cases. [Shumailov and others (2024)](https://www.nature.com/articles/s41586-024-07566-y) observed loss of the original distribution's tails across generations trained recursively on synthetic outputs. In experiments by [Gerstgrasser and others (2024)](https://arxiv.org/abs/2404.01413), accumulating successive generations of synthetic examples alongside the original data avoided collapse. This does not guarantee that every mixture will work. Track provenance, check generated content and screen for benchmark overlap.

::: example Epochs per source
A run of 1 trillion tokens draws 70% from web text, 20% from code and 10% from books. The web source holds 2 trillion tokens, the code 300 billion and the books 50 billion. The run sees $0.7\times10^{12}/(2\times10^{12})=0.35$ epochs of the web, 0.67 of the code and 2 of the books. Only the book allocation exceeds the available supply, so only the books necessarily repeat.
```check
same(Rational(7, 10)*10**12/(2*10**12), Rational(35, 100))
rounds(Rational(2, 10)*10**12/(300*10**9), "0.67")
same(Rational(1, 10)*10**12/(50*10**9), 2)
```
:::

## Documentation and licences {#documentation}

A record of training data helps explain a model’s behaviour. **Datasheets for datasets** (Gebru and others, 2021) set out the questions to answer for every data set: why it was made, what it contains, how it was collected and by whom, how it was processed, what it should and should not be used for, how it is distributed, and who maintains it. Data cards (Pushkarna and others, 2022) answer similar questions as a structured summary. For a pretraining corpus, the minimum record is a **manifest** listing every component with its source, snapshot or date, licence, filters and token count (AI Module 8).

Record the licence, applicable exceptions, collection restrictions and rights reservations separately. Requirements differ by jurisdiction. The [robots exclusion protocol](https://www.rfc-editor.org/rfc/rfc9309.html) communicates instructions to crawlers. Permission to crawl does not by itself establish permission to train or redistribute.

For example, [Article 53(1)(c)–(d) of the EU AI Act](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-53) requires covered general-purpose AI model providers to have a policy for complying with EU copyright law, including relevant text-and-data-mining rights reservations, and publish a sufficiently detailed training-content summary using the [AI Office template](https://digital-strategy.ec.europa.eu/en/library/explanatory-notice-and-template-public-summary-training-content-general-purpose-ai-models). [Article 111(3)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-111) sets a compliance date of 2 August 2027 for models placed on the market before 2 August 2025.

Also check for **personal data** such as names, addresses and phone numbers that a model might memorise (Module 16). Minimise collection, respect applicable restrictions and keep component versions traceable. Removing a source from a future run does not remove its influence from existing weights.

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s4) sets the mixture and the multilingual balance of a real corpus, and [its section on data sources](../ai/module_08_EN.html#s2) describes the corpus manifest. Module 10 of this series asks how much data a model of a given size should see.

## Exercises {#exercises}

:::: exercise Three languages {#ex-9-1} ★
Three languages have 70%, 20% and 10% of the text. What are their sampling weights at temperature 2? What would they be as the temperature grows without limit?
::: solution
The square roots are 0.837, 0.447 and 0.316, which normalise to about 0.523, 0.279 and 0.198. As $\tau$ grows, every $q_i^{1/\tau}$ tends to 1, so the weights tend to a third each.
```check
qs = [Rational(7, 10), Rational(2, 10), Rational(1, 10)]
ws9 = [sqrt(q9)/sum(sqrt(q8) for q8 in qs) for q9 in qs]
rounds(ws9[0], "0.523")
rounds(ws9[1], "0.279")
rounds(ws9[2], "0.198")
T_ = symbols("T_", positive=True)
same(limit(Rational(1, 10)**(1/T_), T_, oo), 1)
```
:::
::::

:::: exercise Too many epochs {#ex-9-2} ★★
A run of 2 trillion tokens draws 60% from a web source of 5 trillion tokens, 30% from a code source of 400 billion and 10% from an encyclopaedia of 5 billion. How many epochs of each does it see, and which share would Muennighoff and others' finding warn about?
::: solution
The web gives $1.2\times10^{12}/(5\times10^{12})=0.24$ epochs, the code $6\times10^{11}/(4\times10^{11})=1.5$ and the encyclopaedia $2\times10^{11}/(5\times10^9)=40$. The encyclopaedia's 40 epochs warrant a comparison with a 1% allocation, which reduces it to four epochs. Measure the resulting trade-off on held-out data.
```check
same(Rational(6, 10)*2*10**12/(5*10**12), Rational(24, 100))
same(Rational(3, 10)*2*10**12/(400*10**9), Rational(3, 2))
same(Rational(1, 10)*2*10**12/(5*10**9), 40)
same(4*5*10**9/(2*10**12), Rational(1, 100))
```
:::
::::

:::: exercise Repeat or add? {#ex-9-3} ★★★
A team can train on a high-quality source of 100 billion tokens, worth 1.5 times as much per token as ordinary web text, of which it has plenty. As a simple model, suppose the $k$-th pass over a source is worth $0.9^{k-1}$ of a fresh pass. Compare four epochs of the high-quality source with one epoch of it plus 300 billion web tokens, and eight epochs with one epoch plus 700 billion web tokens. What does the model say, and what would change its answer?
::: solution
In units of web tokens, four epochs are worth $150\times(1+0.9+0.81+0.729)\approx515.9$ billion, against $150+300=450$ for one epoch plus web text: repeating wins. Eight epochs are worth $150\times(1-0.9^8)/(1-0.9)\approx854.3$ billion, against $150+700=850$: about even. The model's own answer is sharper: the $k$-th pass is worth $1.5\times0.9^{k-1}$ web tokens per token, more than one fresh web token for $k\le4$ and less from the fifth pass on, so the best use of 800 billion tokens is four epochs plus 400 billion web tokens, worth 915.9 billion. The answer depends on the quality ratio and on how fast repetition loses value, neither of which is known in advance. Both are measured with small proxy runs before the large one.
```check
rq = Rational(9, 10)
rounds(150*sum(rq**k9 for k9 in range(4)), "515.9")
rounds(150*(1 - rq**8)/(1 - rq), "854.3")
same(150 + 700, 850)
holds(150*sum(rq**k9 for k9 in range(12)) < 150 + 1100)
holds(150*sum(rq**k9 for k9 in range(9)) < 150 + 800)
holds(Rational(3, 2)*rq**3 > 1)
holds(Rational(3, 2)*rq**4 < 1)
rounds(150*sum(rq**k9 for k9 in range(4)) + 400, "915.9")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Two languages have 90% and 10% of the text. What weights does temperature sampling give them at $\tau=2$?
- [ ] 0.9 and 0.1
- [x] 0.75 and 0.25
- [ ] 0.5 and 0.5
> $\sqrt{0.9}$ and $\sqrt{0.1}$, normalised.

? What did Muennighoff and others find about repeating data?
- [x] Up to about four epochs, repeated tokens are worth nearly as much as new ones
- [ ] Any repetition makes a model worse
- [ ] Repetition is harmless however often it happens
> In those experiments, further repetitions brought diminishing returns. The exact trade-off depends on the corpus and model.

? Why does a corpus need a manifest?
- [ ] To speed up training
- [x] So that anyone can say what a model was trained on, and a problem component can be removed
- [ ] Because the tokenizer reads it
> It records each component's source, date, licence, filters and token count.
```
