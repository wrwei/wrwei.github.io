---
title: Predicting the next token
part: 1
minutes: 80
needs: Probability and logarithms ([Maths for AI and LLMs, Modules 1](../ai-maths/module_01_EN.html) to [3](../ai-maths/module_03_EN.html))
lead: Measure a language model by its predictions and find the lowest expected loss possible.
goals:
  - Compute cross-entropy, perplexity and bits per byte, and convert between them
  - Fit n-gram models by counting, and explain why they need smoothing
  - Explain why a source's entropy is a lower bound on a model's expected loss
---

## A model is a distribution over the next token {#loss}

A **language model** gives, at every point in a text, a probability to each token that could come next: $p(x_t\mid x_{<t})$, where $x_{<t}$ are the tokens before position $t$. A token is a unit of text, a word for now; Module 3 shows how real models cut text into tokens. By the chain rule of probability, the conditional probabilities multiply to the probability of this length-$T$ prefix:
$$
p(x_1,\dots,x_T)=\prod_{t=1}^{T}p(x_t\mid x_{<t}).
$$
To score a complete document including the decision to stop, include its end token as a target. A model is judged by the probability it gives to text it has not seen. Its **cross-entropy** on a held-out text of $T$ tokens is the average surprise,
$$
\mathcal L=-\frac1T\sum_{t=1}^{T}\log_2p(x_t\mid x_{<t}),
$$
in bits per token. With natural logarithms it is in nats, and one bit is $\ln2\approx0.693$ nats. Training minimises loss on training text. We evaluate it on separate held-out text. Its **perplexity**, $2^{\mathcal L}$ (or $e^{\mathcal L}$ in nats), is the number of equally likely choices that would be as surprising: perplexity 4 means the observed tokens have the same average surprise as uniform choices among four alternatives.

::: example Three tokens
A model gives the three tokens of a text probabilities 0.5, 0.25 and 0.125. Their surprises are 1, 2 and 3 bits, so the cross-entropy is 2 bits per token and the perplexity is $2^2=4$. In nats the loss is $2\ln2\approx1.386$.
```check
bits = [-log(pk, 2) for pk in (Rational(1, 2), Rational(1, 4), Rational(1, 8))]
same(bits, [1, 2, 3])
same(sum(bits)/3, 2)
same(2**(sum(bits)/3), 4)
rounds(2*log(2), "1.386")
```
:::

A per-token score depends on how we divide the text. To compare different tokenizers, start with the same bytes and use lossless encodings. Each model assigns a total cost of $-\log_2 p(x_1,\dots,x_T)$ bits to its tokenizer's sequence. Divide by the original byte count to get **bits per byte**, or equivalently multiply bits per token by tokens per byte. This puts the costs on a common scale. If several token sequences decode to the same text, the probability of that text [sums over those sequences](https://aclanthology.org/2021.emnlp-main.161/). Here we score only the sequence chosen by each tokenizer.

::: example Two tokenizers, one text
Two models read the same text of 1,200 bytes. Model A cuts it into 300 tokens and scores 3.6 bits per token; model B cuts it into 400 tokens and scores 2.8. By perplexity per token B looks far better: $2^{2.8}\approx6.96$ against $2^{3.6}\approx12.1$. But A spends $300\times3.6/1200=0.9$ bits per byte and B $400\times2.8/1200\approx0.933$: A uses fewer bits per byte.
```check
rounds(2**Rational(28, 10), "6.96")
rounds(2**Rational(36, 10), "12.1")
same(Rational(300*36, 10)/1200, Rational(9, 10))
rounds(Rational(400*28, 10)/1200, "0.933")
```
:::

## Counting: n-gram models {#ngrams}

A simple way to estimate probabilities is to count. An **n-gram model** assumes that the next token depends only on the $n-1$ tokens before it, and estimates
$$
p(w\mid c)=\frac{\#(c,w)}{\#(c)},
$$
where $c$ is the context of $n-1$ tokens, $\#(c,w)$ counts how often $c$ was followed by $w$ in the training text, and $\#(c)$ counts occurrences of that context with a following token. For a context with positive count, this is the maximum-likelihood estimate (Maths for AI and LLMs, Module 2). A **unigram** model ignores the context, a **bigram** model looks back one token and a **trigram** model two.

If a context occurred in training but was never followed by a particular token, that token gets probability zero. One such event in held-out text makes its cross-entropy infinite. A wholly unseen context gives $0/0$. Both problems grow more common with long contexts. **Smoothing** reserves probability for unseen events. In **add-$k$ smoothing** we add a positive pseudocount $k$ to each possible next token for every context:
$$
p_k(w\mid c)=\frac{\#(c,w)+k}{\#(c)+kV},
$$
where $V$ is the number of words in the vocabulary. With $k=1$ it is called add-one or Laplace smoothing. It is crude: it gives impossible continuations the same share as merely unseen ones, and too large a $k$ flattens every distribution. For a wholly unseen context this formula gives a uniform distribution. More advanced methods such as Kneser–Ney smoothing draw on shorter contexts.

::: example Counting pairs
The training text is "the cat sees the dog . the dog sees the cat .", with 5 distinct words. "the" occurs 4 times as a context, followed twice by "cat" and twice by "dog", so the bigram estimate of $p(\text{cat}\mid\text{the})$ is $2/4=0.5$. "the sees" never occurs, so a held-out text containing it would get probability zero. With add-one smoothing, $p(\text{sees}\mid\text{the})=(0+1)/(4+5)=1/9\approx0.111$ and $p(\text{cat}\mid\text{the})=(2+1)/9=1/3$.
```check
words_ = "the cat sees the dog . the dog sees the cat .".split()
after_the = [w2 for w1, w2 in zip(words_, words_[1:]) if w1 == "the"]
same(len(set(words_)), 5)
same(len(after_the), 4)
same(Rational(after_the.count("cat"), len(after_the)), Rational(1, 2))
same(after_the.count("sees"), 0)
same(Rational(0 + 1, 4 + 5), Rational(1, 9))
rounds(Rational(1, 9), "0.111")
same(Rational(2 + 1, 4 + 5), Rational(1, 3))
```
:::

## The entropy floor {#floor}

How good could a model be? Fix a prediction context. Suppose the text comes from a source whose true next-token distribution is $p$, and a model predicts with its own distribution $q$. Its expected loss is
$$
\begin{aligned}H(p,q)&=-\sum_xp(x)\log_2q(x)\\&=H(p)+\mathrm{KL}(p\,\|\,q),\end{aligned}
$$
the **entropy** of the source plus the **KL divergence** from $p$ to $q$ (Maths for AI and LLMs, Module 3). This divergence is nonnegative, with equality only when $q=p$. Averaging over contexts preserves the bound. At a fixed source and context distribution, only the divergence can change. Training aims to reduce it but a particular update can make it larger. For real text the entropy is unknown, so this series uses a synthetic language whose entropy rate is known exactly.

Each sentence of the language has a subject, a verb and an object, and ends with a full stop:

> the small cat near some dogs sees a bird .

A noun phrase picks singular or plural with equal probability. Then it picks a determiner, each of two equally likely: "the" or "a" for a singular, "the" or "some" for a plural. Next come adjectives: with probability 1/3 an adjective is added, and again after each one, each chosen uniformly from "small", "red", "big" and "quiet". Last comes one of eight nouns, uniformly, in the right number. A quarter of subjects carry a phrase "near" plus a noun phrase. The verb, one of four chosen uniformly, agrees in number with the subject, however far back the subject is. Every sentence is generated independently of the others.

Each sentence comes from exactly one sequence of choices, so its entropy is the expected total entropy of the choices made along the way. With independent sentences, each ending in a full stop that appears nowhere else, the entropy per token is the entropy of a sentence divided by its expected length.

::: example The entropy of the language
A noun phrase chooses its number (1 bit), its determiner (1 bit) and its noun (3 bits, one of eight). Its adjectives cost a yes-or-no choice each time, $1/(1-\tfrac13)=1.5$ choices on average, each of entropy $H(\tfrac13)\approx0.918$ bits. That is 1.377 bits, plus 2 bits for each of the 0.5 adjectives expected: 7.377 bits in all, over 2.5 tokens. A sentence has two noun phrases, the choice of a "near" phrase ($H(\tfrac14)\approx0.811$ bits) with a quarter of a noun phrase more, and a verb (2 bits); the full stop costs nothing, since it always follows the object. That is 19.41 bits over $2.5+2.5+\tfrac14\times3.5+2=7.875$ tokens, the last 2 being the verb and the full stop: 2.465 bits per token, or 1.708 nats.
```check
def h2_(pk):
    return -pk*log(pk, 2) - (1 - pk)*log(1 - pk, 2)
q_adj, q_near = Rational(1, 3), Rational(1, 4)
rounds(h2_(q_adj), "0.918")
same(1/(1 - q_adj), Rational(3, 2))
rounds(h2_(q_adj)/(1 - q_adj), "1.377")
phrase = 1 + 1 + 3 + h2_(q_adj)/(1 - q_adj) + q_adj/(1 - q_adj)*2
rounds(phrase, "7.377")
same(2 + q_adj/(1 - q_adj), Rational(5, 2))
rounds(h2_(q_near), "0.811")
sentence_bits = 2*phrase + h2_(q_near) + q_near*phrase + 2
rounds(sentence_bits, "19.41")
length_ = Rational(5, 2) + Rational(5, 2) + q_near*(1 + Rational(5, 2)) + 2
same(length_, Rational(63, 8))
rounds(sentence_bits/length_, "2.465")
rounds(sentence_bits/length_*log(2), "1.708")
```
:::

::: compute Counting against the floor
Generate 20,000 training sentences and 2,000 held-out ones. Score the held-out text with the grammar's own probabilities, then fit n-gram models of orders 1 to 4 with add-$k$ smoothing, and compare their held-out losses with the entropy rate. Each order skips its first few tokens until it has a full context. The minimum over smoothing settings is a validation score. For a final test, choose the setting first and generate fresh sentences.
```python
import math
import random
from collections import Counter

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


def h2(p):                                            # entropy of a yes-or-no choice, in bits
    return -p * math.log2(p) - (1 - p) * math.log2(1 - p)


phrase_bits = 1 + 1 + h2(P_ADJ) / (1 - P_ADJ) + P_ADJ / (1 - P_ADJ) * 2 + 3
phrase_tokens = 2 + P_ADJ / (1 - P_ADJ)
sentence_bits = 2 * phrase_bits + h2(P_NEAR) + P_NEAR * phrase_bits + 2
sentence_tokens = 2 * phrase_tokens + P_NEAR * (1 + phrase_tokens) + 2
entropy = sentence_bits / sentence_tokens
print(f"entropy: {sentence_bits:.3f} bits in {sentence_tokens:.3f} tokens a sentence, {entropy:.4f} bits per token")

rng = random.Random(0)
train = [w for _ in range(20000) for w in sentence(rng)]
held_out = [sentence(rng) for _ in range(2000)]
test = [w for s in held_out for w in s]
vocab = len(set(train))
print(f"{len(train):,} training tokens, {len(test):,} held-out tokens, {vocab} word types")


def grammar_bits(s):
    """-log2 of the grammar's own probability of sentence s, choice by choice."""
    near = "near" in s
    phrases = 3 if near else 2
    adjectives = sum(w in ADJECTIVES for w in s)
    bits = phrases * (1 + 1 + 3)                      # each phrase: number, determiner, noun
    bits += phrases * math.log2(3 / 2)                # each phrase stops adding adjectives (2/3)
    bits += adjectives * (math.log2(3) + 2)           # each adjective: go on (1/3), then one of four
    bits += 2 if near else math.log2(4 / 3)           # a "near" phrase (1/4) or not (3/4)
    return bits + 2                                   # the verb, one of four


print(f"the grammar itself on the held-out text: {sum(map(grammar_bits, held_out)) / len(test):.4f} bits per token")


def held_out_bits(order, k):
    """Bits per held-out token under an add-k n-gram model, and the share of n-grams unseen in training."""
    grams = Counter(tuple(train[i - order + 1:i + 1]) for i in range(order - 1, len(train)))
    contexts = Counter(tuple(train[i - order + 1:i]) for i in range(order - 1, len(train)))
    bits, unseen, n = 0.0, 0, 0
    for i in range(order - 1, len(test)):
        gram = tuple(test[i - order + 1:i + 1])
        unseen += grams[gram] == 0
        bits -= math.log2((grams[gram] + k) / (contexts[gram[:-1]] + k * vocab))
        n += 1
    return bits / n, unseen / n


print("order  unseen    k=1  k=0.1 k=0.01   best - entropy")
for order in (1, 2, 3, 4):
    results = [held_out_bits(order, k) for k in (1, 0.1, 0.01)]
    best = min(loss for loss, _ in results)
    print(f"{order:5d} {results[0][1]:7.2%} " + " ".join(f"{loss:6.3f}" for loss, _ in results) + f"   {best - entropy:6.3f}")
```
```output
entropy: 19.411 bits in 7.875 tokens a sentence, 2.4648 bits per token
157,170 training tokens, 15,707 held-out tokens, 33 word types
the grammar itself on the held-out text: 2.4640 bits per token
order  unseen    k=1  k=0.1 k=0.01   best - entropy
    1   0.00%  4.586  4.586  4.586    2.121
    2   0.00%  2.884  2.878  2.877    0.412
    3   0.03%  2.918  2.861  2.856    0.391
    4   1.78%  3.001  2.757  2.768    0.293
```
:::

The grammar scores 2.464 bits per token on the held-out text, within sampling error of the exact entropy. The unigram model is 2.1 bits above the floor. A bigram model closes most of that gap, since the previous word fixes its class and so much of what can follow. A trigram adds little, and a 4-gram more, at the cost of sparsity: 1.78% of the held-out 4-grams never occurred in training. Add-one smoothing hands so much probability to the unseen that its 4-gram is worse than the bigram. Even the best model stays 0.29 bits above the floor, for two reasons. Its counts are sparse: 157,170 training tokens are too few to estimate every 4-gram well, and more text would shrink that part of the gap. And it cannot see past its context. After "near some dogs", the verb's number depends on a subject at least four tokens back. After a noun phrase with an adjective, such as "the small cat", a 4-gram no longer sees what came before the phrase, so it cannot tell whether "near", a verb or the full stop comes next. A transformer can look back that far; Module 5 trains one on this language.

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 3](../ai-maths/module_03_EN.html#cross-entropy) derives entropy, cross-entropy and the KL divergence. [Module 4](../ai-maths/module_04_EN.html#loss) turns them into the next-token loss and perplexity, and [Module 2](../ai-maths/module_02_EN.html#held-out) explains held-out evaluation. [AI Module 7](../ai/module_07_EN.html#s1) measures real language models in bits per byte.

## Exercises {#exercises}

:::: exercise Bits per byte {#ex-1-1} ★
A model scores 3 bits per token on a text whose tokens hold 4 bytes each on average. What is its loss in bits per byte? What are its perplexities per token and per byte?
::: solution
$3/4=0.75$ bits per byte. The perplexity per token is $2^3=8$ and per byte $2^{0.75}\approx1.68$.
```check
same(Rational(3, 4), Rational(75, 100))
same(2**3, 8)
rounds(2**Rational(3, 4), "1.68")
```
:::
::::

:::: exercise An impossible pair {#ex-1-2} ★★
In a training text of the synthetic language, "a" occurs 1,200 times as a context: 100 times followed by "big", and never by "cats". The vocabulary has 33 words. Give the add-one estimates of $p(\text{big}\mid\text{a})$ and $p(\text{cats}\mid\text{a})$. Only adjectives and singular nouns can follow "a", 12 words in all. How much probability does add-one smoothing give to words that can never follow it?
::: solution
$p(\text{big}\mid\text{a})=101/1233\approx0.0819$, a little below the count's $1/12\approx0.0833$, which is also the grammar's own probability (an adjective with probability 1/3, then one of four), and $p(\text{cats}\mid\text{a})=1/1233\approx0.00081$. Each of the $33-12=21$ impossible words gets $1/1233$, so $21/1233\approx1.7\%$ of the probability after "a" is wasted on continuations the language never produces.
```check
rounds(Rational(100 + 1, 1200 + 33), "0.0819")
same(Rational(100, 1200), Rational(1, 12))
rounds(Rational(1, 12), "0.0833")
same(Rational(1, 3)*Rational(1, 4), Rational(1, 12))
rounds(Rational(0 + 1, 1200 + 33), "0.00081")
same(33 - (4 + 8), 21)
rounds(Rational(21, 1233), "0.017")
```
:::
::::

:::: exercise Entropy plus divergence {#ex-1-3} ★★★
Show that $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)$, and conclude that no model has an expected loss below the entropy of the source. Check the identity for $p=(\tfrac12,\tfrac14,\tfrac14)$ and $q=(\tfrac14,\tfrac12,\tfrac14)$.
::: solution
If $p(x)>0$ but $q(x)=0$ for any token, the cross-entropy and divergence are both infinite. Otherwise sum over the support of $p$. Then $H(p,q)=-\sum_xp(x)\log q(x)=-\sum_xp(x)\log p(x)+\sum_xp(x)\log\frac{p(x)}{q(x)}=H(p)+\mathrm{KL}(p\,\|\,q)$. By Gibbs' inequality the divergence is never negative: applying $-\ln r\ge1-r$ to $r=q(x)/p(x)$ gives $\mathrm{KL}(p\,\|\,q)\ge\sum_{x:p(x)>0}p(x)\bigl(1-q(x)/p(x)\bigr)=1-\sum_{x:p(x)>0}q(x)\ge0$ in nats, and in bits it differs only by the factor $1/\ln2$ (Maths for AI and LLMs, Module 3). So $H(p,q)\ge H(p)$, with equality only when $q=p$. Here $H(p)=1.5$ bits, $H(p,q)=0.5\times2+0.25\times1+0.25\times2=1.75$ bits, and $\mathrm{KL}=0.5\times1+0.25\times(-1)+0=0.25$ bits.
```check
p_ = [Rational(1, 2), Rational(1, 4), Rational(1, 4)]
q_ = [Rational(1, 4), Rational(1, 2), Rational(1, 4)]
Hp = -sum(pk*log(pk, 2) for pk in p_)
Hpq = -sum(pk*log(qk, 2) for pk, qk in zip(p_, q_))
KL = sum(pk*log(pk/qk, 2) for pk, qk in zip(p_, q_))
same(simplify(Hp), Rational(3, 2))
same(simplify(Hpq), Rational(7, 4))
same(simplify(KL), Rational(1, 4))
same(simplify(Hpq - Hp - KL), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? A model's perplexity on a text is 8 per token. What is its loss?
- [x] 3 bits per token
- [ ] 8 bits per token
- [ ] 0.125 bits per token
> Perplexity is $2^{\mathcal L}$, and $2^3=8$.

? Why compare models with different tokenizers in bits per byte?
- [ ] Bytes are smaller than tokens, so the numbers are more precise
- [x] The number of bytes belongs to the text, while the number of tokens depends on the tokenizer
- [ ] Perplexity cannot be computed for some tokenizers
> Divide the total bits for each model's encoding by the same number of original bytes.

? Why can no model's expected loss fall below the entropy of the source?
- [ ] Models have too few parameters
- [ ] Smoothing always adds loss
- [x] Cross-entropy is the entropy plus a KL divergence, which is never negative
> $H(p,q)=H(p)+\mathrm{KL}(p\,\|\,q)\ge H(p)$.
```
