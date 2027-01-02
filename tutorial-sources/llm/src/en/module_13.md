---
title: Evaluating a base model
part: 5
minutes: 80
needs: Modules 1 and 5; standard errors and paired comparisons ([Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html))
lead: Measure what a base model can do, and how sure you can be of the number.
goals:
  - Score multiple-choice questions by log-likelihood, with and without length normalisation
  - Put a confidence interval on a benchmark score: 70% on 1,000 questions is ±2.8 points at 95%
  - Compare two models on the same questions, and recognise the other ways a score misleads
---

## Held-out loss and few-shot prompts {#prompts}

The first measure of a base model is its loss on held-out text, in bits per byte when tokenizers differ (Module 1). It falls smoothly with scale (Module 10), and most abilities improve with it, but it does not say which tasks a model can do. For that, models are given **benchmarks**: sets of questions with known answers. MMLU (Hendrycks and others, 2021), for instance, has four-option questions on 57 subjects, from elementary mathematics to law.

A base model has not been trained to follow instructions, so it is tested by continuation. A **few-shot** prompt shows some solved examples, then the question, and lets the model continue; a zero-shot prompt shows only the question. A question with a short answer can be scored by generating text and checking it, as GSM8K, a set of grade-school word problems, does with the final number of each answer. A multiple-choice question is usually scored without generating anything, by asking which answer the model finds most probable.

Small choices move the scores: the prompt's format, the number and choice of examples, and how the answers are scored. The developers of the evaluation harness that many papers use (Biderman and others, 2024) and of the [OLMES standard](https://arxiv.org/abs/2406.08446) (Gu and others, 2024) found that such choices change results by several points, enough to reorder models. A score means little without the exact setup beside it.

## Scoring answers {#scoring}

To score a multiple-choice question, append each answer to the prompt and add up the log-probabilities of its tokens, as in Module 1: the answer's log-likelihood. The model's choice is the answer with the largest. That favours short answers, since every token costs some log-probability, and a long right answer can lose to a short wrong one. **Length normalisation** divides each answer's log-likelihood by its number of tokens, or by its number of characters, which does not depend on the tokenizer. Another fix divides each answer's probability by its probability after a neutral prompt, such as "Answer:", in place of the question, so that answers that are likely anyway gain nothing (Holtzman and others, 2021). Scoring the answers' own text, by any of these rules, suits small models. Larger ones can also be shown the options labelled A to D and asked for the letter, and OLMES takes the higher of the two scores for each model and task. It does not choose separately on each question.

::: example Three ways to score
A question has two answers. "cat" is one token with log-probability $-2.0$; "the small cat" is three tokens with log-probabilities adding up to $-4.5$. By total log-probability the model picks "cat", since $-2.0>-4.5$. Per token it picks "the small cat", at $-1.5$ against $-2.0$. Per character, counting the spaces, it also picks "the small cat": $-4.5/13\approx-0.35$ against $-2.0/3\approx-0.67$.
```check
same(Rational(-45, 10)/3, Rational(-3, 2))
holds(Rational(-2, 1) > Rational(-45, 10))
holds(Rational(-45, 10)/3 > Rational(-2, 1)/1)
same(len("the small cat"), 13)
rounds(Rational(-45, 10)/13, "-0.35")
rounds(Rational(-2, 1)/3, "-0.67")
```
:::

## How sure {#sure}

A fixed score on a fixed benchmark has no sampling uncertainty about that benchmark. To generalise to a wider population, suppose the questions are independent draws from it. If the model's probability of a correct answer on a random draw is $p$, its accuracy on $n$ questions has **standard error**
$$
\mathrm{SE}=\sqrt{\frac{p(1-p)}{n}},
$$
which we estimate by substituting the observed score for $p$. The score plus or minus $1.96\,\mathrm{SE}$ using this estimate gives an approximate 95% confidence interval. Near 0% or 100% this simple interval fails, and at 100% it shrinks to nothing. The **Wilson interval**, which the compute block uses, does not: it keeps every accuracy $p$ whose own interval, $p\pm1.96\sqrt{p(1-p)/n}$, contains the observed score. With no errors in $n$ questions it runs from $1/(1+1.96^2/n)$ to 1.

::: example An interval for a score
A model scores 70% on 1,000 questions. Its standard error is $\sqrt{0.7\times0.3/1000}\approx0.0145$, so the 95% interval is $\pm1.96\times0.0145\approx\pm2.8$ points: 67.2% to 72.8%. On 100 questions the same score is $\pm9.0$ points. A perfect 600 out of 600 has a simple interval of no width at all, but a Wilson interval from $1/(1+1.96^2/600)\approx99.4\%$ to 100%.
```check
se_ = sqrt(Rational(7, 10)*Rational(3, 10)/1000)
rounds(se_, "0.0145")
rounds(Rational(196, 100)*se_*100, "2.8")
rounds(70 - Rational(196, 100)*se_*100, "67.2")
rounds(Rational(196, 100)*sqrt(Rational(21, 100)/100)*100, "9.0")
rounds(100/(1 + Rational(196, 100)**2/600), "99.4")
```
:::

On the same questions, subtract the second model's correctness indicator from the first's. The result is 1 on the $a$ questions only the first gets right, $-1$ on the $b$ questions only the second gets right, and 0 on the rest, even if their wrong answers differ. The mean is $(a-b)/n$ and the mean square is $(a+b)/n$. Subtract the squared mean from the mean square and divide by $n$ to estimate the variance of the mean. The resulting standard error estimate is $\sqrt{a+b-(a-b)^2/n}\,/\,n$. Pairing improves precision over independent samples of the same size when the correctness indicators are positively correlated. For a test of equal accuracy, especially with few discordant pairs, use McNemar's exact test ([Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#paired)).

::: example Paired evidence
Two models answer 1,000 questions: the first gets 720 right, the second 700. They disagree on 100: the first alone is right on 60, the second alone on 40. Treated as separate samples, the difference of 2 points has standard error $\sqrt{(0.72\times0.28+0.7\times0.3)/1000}\approx0.0203$, and its 95% interval, $\pm4.0$ points, includes zero. Paired, it has standard error $\sqrt{100-20^2/1000}/1000\approx0.0100$, and the interval, $\pm2.0$ points, runs from 0.04 to 3.96: just above zero. Pairing halved the uncertainty.

The conclusion is sensitive to the method. Under equal accuracy, conditional on 100 discordant pairs, the first model's wins follow a fair binomial law. The exact two-sided probability of 40 or fewer or 60 or more wins is about 0.0569, just above 0.05. The normal interval and the exact test fall on opposite sides of the cutoff.
```check
se_unpaired = sqrt((Rational(72, 100)*Rational(28, 100) + Rational(7, 10)*Rational(3, 10))/1000)
rounds(se_unpaired, "0.0203")
rounds(Rational(196, 100)*se_unpaired*100, "4.0")
se_paired = sqrt(60 + 40 - Rational(20**2, 1000))/1000
rounds(se_paired, "0.0100")
rounds((Rational(20, 1000) - Rational(196, 100)*se_paired)*100, "0.04")
rounds((Rational(20, 1000) + Rational(196, 100)*se_paired)*100, "3.96")
rounds(2*sum(binomial(100, k) for k in range(41))/2**100, "0.0569")
```
:::

Test items may be in the training data (Module 8), and answer keys can be wrong. [Gema and others (2024)](https://arxiv.org/abs/2406.04127) found errors in 57% of the MMLU virology questions they checked. That rate applies to the inspected subset. Uniform guessing scores 25% on average with four options and one correct answer. Reporting only the best of many prompts or runs inflates the score. Questions about one passage may also be correlated. [Miller (2024)](https://arxiv.org/abs/2411.00640) shows how to estimate the standard error by grouping such questions together.

::: compute Scoring a test two ways
Train Module 5's one-block and two-block models. Write a test of 600 questions from the synthetic language: given the words before the verb, which of four endings is right? The right ending is the sentence's own verb and object; the other three take a verb of the wrong number and a new object, of whatever length the grammar gives it. Score every ending by its total log-probability and per token, and give each accuracy a 95% interval. Then compare the scorings, and the two models, on the same questions.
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
    starts = rs.integers(0, len(ids) - T, size)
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


models = {"one block": train_model(1), "two blocks": train_model(2)}

# The test: after the words before the verb, which of four endings is right? The right one keeps the
# sentence's verb and object; the three others take a verb of the wrong number and a new object.
qrng = random.Random(7)
questions = []
while len(questions) < 600:
    s = sentence(qrng)
    at = next(i for i, w in enumerate(s) if any(w in pair for pair in VERBS))
    plural = s[at] in [pl for _, pl in VERBS]
    options = [s[at:]]
    for _ in range(3):
        wrong = [qrng.choice(VERBS)[not plural]]
        noun_phrase(qrng, wrong)
        options.append(wrong + ["."])
    if 1 + at + max(map(len, options)) <= T:             # everything fits in the context window
        questions.append((s[:at], options))


def option_scores(p, context, option):
    """The option's total log-probability after the context, and its number of tokens."""
    ids = [index[w] for w in ["."] + context + option]
    logp, _ = forward(p, np.array([ids]))
    return sum(logp[0, t - 1, ids[t]] for t in range(len(ids) - len(option), len(ids))), len(option)


def wilson(k, n, z=1.96):                             # a 95% interval for a proportion k/n
    centre = (k / n + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(k / n * (1 - k / n) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return centre - half, centre + half


n, near = len(questions), np.array(["near" in c for c, _ in questions])
right = {}
for name, p in models.items():
    scores = [[option_scores(p, c, o) for o in opts] for c, opts in questions]
    right[name, "sum"] = np.array([np.argmax([t for t, _ in sc]) == 0 for sc in scores])
    right[name, "per token"] = np.array([np.argmax([t / k for t, k in sc]) == 0 for sc in scores])
    if name == "two blocks":
        example = next(i for i in range(n) if right[name, "per token"][i] and not right[name, "sum"][i])
        example_scores = scores[example]
print(f"{n} questions with 4 endings each; {near.sum()} have a near phrase before the verb")
print("model       scoring     accuracy   95% interval   after a near phrase")
for (name, how), r in right.items():
    low, high = wilson(r.sum(), n)
    print(f"{name:11s} {how:9s}   {r.mean():8.3f}   {low:.3f}-{high:.3f}   {r[near].mean():.3f}")


def paired(a, b):
    """Difference in accuracy of a over b on the same questions, with a 95% interval."""
    only_a, only_b = int((a & ~b).sum()), int((b & ~a).sum())
    diff = (only_a - only_b) / n
    se = math.sqrt(only_a + only_b - (only_a - only_b) ** 2 / n) / n
    return only_a, only_b, diff, diff - 1.96 * se, diff + 1.96 * se


for a, b in ((("two blocks", "per token"), ("two blocks", "sum")), (("two blocks", "per token"), ("one block", "per token"))):
    only_a, only_b, diff, low, high = paired(right[a], right[b])
    print(f"{' '.join(a)} against {' '.join(b)}:")
    print(f"  right only by the first {only_a}, only by the second {only_b}")
    print(f"  difference {diff:.3f}, 95% interval {low:.3f} to {high:.3f}")
context, options = questions[example]
print("a question the two scorings answer differently, after:", " ".join(context))
for option, (total, k) in zip(options, example_scores):
    print(f"  {' '.join(option):32s} total {total:6.2f} nats, per token {total / k:6.2f}")
```
```output
600 questions with 4 endings each; 142 have a near phrase before the verb
model       scoring     accuracy   95% interval   after a near phrase
one block   sum            0.850   0.819-0.876   0.521
one block   per token      0.918   0.894-0.938   0.655
two blocks  sum            0.938   0.916-0.955   0.937
two blocks  per token      1.000   0.994-1.000   1.000
two blocks per token against two blocks sum:
  right only by the first 37, only by the second 0
  difference 0.062, 95% interval 0.042 to 0.081
two blocks per token against one block per token:
  right only by the first 49, only by the second 0
  difference 0.082, 95% interval 0.060 to 0.104
a question the two scorings answer differently, after: the bee
  follows the red red dog .        total -10.47 nats, per token  -1.74
  follow a bee .                   total  -9.72 nats, per token  -2.43
  like some red dogs .             total -12.41 nats, per token  -2.48
  like a quiet small frog .        total -15.30 nats, per token  -2.55
```
:::

Every wrong ending has a verb of the wrong number, so choosing by agreement alone would be perfect. The scores also depend on the object. The two-block model gets all 600 right per token but misses 37 by total log-probability. In the printed example the short ending “follow a bee .” wins on total score despite its verb. Normalising gives the longer, grammatical option the advantage.

On the 142 questions with a near phrase, per-token scoring gives the one-block model 93 correct (65.5%), above the 25% guessing baseline. Its 49 misses here account for the entire gap of 8.2 percentage points on the full test. The two-block model's Wilson interval is 0.994 to 1. Even a perfect result leaves room for an error rate of about 0.6% on new questions from the same generator.

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 18](../ai-maths/module_18_EN.html#standard-error) derives the standard error and [paired comparisons](../ai-maths/module_18_EN.html#paired). [AI Module 7](../ai/module_07_EN.html#s12) shows how to evaluate a claim about a model, and [AI Module 9](../ai/module_09_EN.html#s12) evaluates a post-trained one.

## Exercises {#exercises}

:::: exercise An interval {#ex-13-1} ★
A model scores 55% on a four-option benchmark of 400 questions. Give a 95% interval for its accuracy. Is it clearly better than guessing?
::: solution
$\mathrm{SE}=\sqrt{0.55\times0.45/400}\approx0.0249$, so the interval is $\pm1.96\times0.0249\approx\pm4.9$ points: 50.1% to 59.9%. Guessing among four options gives 25%, far below the interval, so the model is clearly better than chance, though its exact accuracy is uncertain by about five points either way.
```check
se1 = sqrt(Rational(55, 100)*Rational(45, 100)/400)
rounds(se1, "0.0249")
rounds(Rational(196, 100)*se1*100, "4.9")
rounds(55 - Rational(196, 100)*se1*100, "50.1")
rounds(55 + Rational(196, 100)*se1*100, "59.9")
```
:::
::::

:::: exercise Which answer wins {#ex-13-2} ★★
A question has three answers, whose tokens have these log-probabilities: A, $(-1.2,-0.4)$; B, $(-0.9)$; C, $(-0.5,-0.6,-0.7)$. Which answer does scoring by total log-probability choose, and which does scoring per token choose?
::: solution
The totals are $-1.6$, $-0.9$ and $-1.8$, so the total chooses B, the shortest. Per token they are $-0.8$, $-0.9$ and $-0.6$, so per token C wins, the longest, whose every token is more likely than B's one.
```check
A13, B13, C13 = [Rational(-12, 10), Rational(-4, 10)], [Rational(-9, 10)], [Rational(-5, 10), Rational(-6, 10), Rational(-7, 10)]
totals = [sum(x) for x in (A13, B13, C13)]
same(totals, [Rational(-16, 10), Rational(-9, 10), Rational(-18, 10)])
same(max(range(3), key=lambda i: totals[i]), 1)
means = [sum(x)/len(x) for x in (A13, B13, C13)]
same(means, [Rational(-8, 10), Rational(-9, 10), Rational(-6, 10)])
same(max(range(3), key=lambda i: means[i]), 2)
```
:::
::::

:::: exercise How many questions {#ex-13-3} ★★★
Two models near 70% accuracy are expected to differ by 2 points, and to disagree on 10% of the questions. How many questions make the half-width of the 95% interval for their difference 2 points if each model is scored on its own set of questions? How many if both are scored on the same questions? Why is an interval of that width not enough to be fairly sure of detecting the difference?
::: solution
On separate sets the difference has variance $2\times0.7\times0.3/n$, so $1.96\sqrt{0.42/n}=0.02$ gives $n=0.42\times(1.96/0.02)^2\approx4{,}034$ questions each. On the same questions the variance is about $(d-\delta^2)/n$, with disagreement rate $d=0.1$ and difference $\delta=0.02$, so $n=0.0996\times(1.96/0.02)^2\approx957$: pairing needs about a quarter as many questions per model. An interval of half-width 2 points around a true difference of 2 points touches zero, so half the time the measured difference would not be significant. For an 80% chance of detecting it, the half-width must be $1.96/(1.96+0.84)\approx0.7$ of the difference, which takes about twice as many questions again.
```check
rounds(Rational(42, 100)*(Rational(196, 100)/Rational(2, 100))**2, "4033.7")
same(ceiling(Rational(42, 100)*(Rational(196, 100)/Rational(2, 100))**2), 4034)
rounds((Rational(1, 10) - Rational(2, 100)**2)*(Rational(196, 100)/Rational(2, 100))**2, "956.6")
same(ceiling((Rational(1, 10) - Rational(2, 100)**2)*(Rational(196, 100)/Rational(2, 100))**2), 957)
rounds(Rational(196, 100)/(Rational(196, 100) + Rational(84, 100)), "0.7")
rounds(((Rational(196, 100) + Rational(84, 100))/Rational(196, 100))**2, "2.04")
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can scoring answers by total log-probability favour wrong answers?
- [x] Every token costs log-probability, so a short wrong answer can beat a long right one
- [ ] Long answers are always wrong
- [ ] The model cannot compute the probability of more than one token
> Dividing by the number of tokens or characters reduces the penalty for length.

? A model scores 70% on 1,000 questions. Roughly what is the 95% interval?
- [ ] ±0.5 points
- [x] ±2.8 points
- [ ] ±10 points
> $1.96\sqrt{0.7\times0.3/1000}\approx0.028$.

? Why compare two models on the same questions?
- [ ] It makes both models more accurate
- [x] Items both get right or both get wrong contribute zero to the difference, often improving precision
- [ ] It removes the need for a confidence interval
> With the same number of questions per model, positive correlation in correctness reduces the standard error. Agreement alone is no guarantee. Two 90%-accurate models with disjoint errors agree on 80%, yet their correctness indicators are negatively correlated.
```
