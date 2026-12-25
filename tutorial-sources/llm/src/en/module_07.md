---
title: Where pretraining data comes from
part: 3
minutes: 80
needs: Module 1; logistic regression helps (AI Module 1)
lead: Follow web text from a crawl to a training set, and see what each filter changes.
goals:
  - Describe extraction, language identification and heuristic filters
  - Explain classifier-based quality filters, such as those of FineWeb-Edu and DCLM, and what they select for
  - Measure how filtering changes the distribution of what remains
---

## From crawl to text {#crawl}

Most of the text a foundation model learns from comes from the public web, through **Common Crawl**: a crawl released as snapshots, roughly monthly, each of billions of pages. A snapshot holds the raw HTML of every page, and turning it into training text takes a pipeline of stages, each of which keeps a fraction of what reaches it.

1. **Extraction.** A page is mostly not prose: navigation, cookie banners, footers. Purpose-built extractors find the main text in the HTML, and the FineWeb authors found that running one on the raw HTML beat Common Crawl's own text extraction.
2. **Language identification.** A linear classifier over character n-grams, usually fastText's, scores each page per language, and pages above a threshold are kept.
3. **Heuristic rules.** Cheap statistics remove pages that do not look like prose: too short, too many symbols, too few words with letters, too many repeated lines. AI Module 8 lists the Gopher rules and runs three pages through them.
4. **Deduplication,** the subject of Module 8.
5. **Model-based filters,** which score what is left with a classifier and keep the best.

Each stage is a rule with a threshold, and each removes some text it should have kept. Judged as a junk detector, a filter has a **precision**, the share of what it removes that is junk, and a **recall**, the share of the junk that it removes. The end product is far smaller than the crawl. FineWeb, built from 96 Common Crawl snapshots, had about 15 trillion tokens of English when it was released in 2024 (later versions add newer snapshots); filtering it for educational content left FineWeb-Edu, about 1.3 trillion.

::: example How much is enough
FineWeb-Edu keeps $1.3/15\approx8.7\%$ of FineWeb's tokens. A model of 7 billion parameters trained compute-optimally, at about 20 tokens per parameter (Module 10), needs 140 billion tokens, so FineWeb-Edu holds about 9.3 times that. But a model that will serve many users is trained far longer: Meta trained the 8-billion-parameter Llama 3 on over 15 trillion tokens, 11.5 times FineWeb-Edu. Strict filtering is affordable for a compute-optimal run, not for an over-trained one.
```check
rounds(Rational(13, 150), "0.087")
same(20*7*10**9, 140*10**9)
rounds(Rational(13, 10)*10**12/(140*10**9), "9.3")
rounds(15/Rational(13, 10), "11.5")
```
:::

## Rules and classifiers {#filters}

Rules judge form. They catch menus, keyword spam and tables of numbers, but they cannot judge content: real words in random order pass every one of them. For content, pipelines train a classifier, either to tell **reference text**, a sample of what the builders want more of, from random web pages, or to reproduce a large model's ratings of random pages, and keep what scores high.

- GPT-3 (Brown and others, 2020) used a logistic classifier with WebText, Wikipedia and books as its positives and raw Common Crawl as its negatives. It kept pages at random, with a probability that rose with their score.
- FineWeb-Edu (Penedo and others, 2024) had Llama-3-70B-Instruct rate about 450,000 FineWeb pages for educational value on a scale from 0 to 5. A small classifier trained on those ratings then scored every page, and pages scoring at least 3 were kept.
- DCLM (Li and others, 2024) trained a fastText classifier with instruction-style answers and answers from the r/ExplainLikeImFive forum as positives, and random web pages as negatives. Keeping the top 10% gave its best data set.

A classifier selects for whatever its positives look like. Models trained on such data do score better on knowledge and reasoning benchmarks such as MMLU and ARC. Some of that gain may come from resemblance rather than knowledge, since those benchmarks are exam questions and explanations much like the positives; the papers do not measure how much. The threshold is a dial between quality and quantity.

::: example One step on the dial
FineWeb-Edu keeps pages that its classifier scores at least 3, about 1.3 trillion tokens. Lowering the threshold to 2 keeps about 5.4 trillion, 4.2 times as much: more data, of lower average quality.
```check
rounds(Rational(54, 10)/Rational(13, 10), "4.2")
```
:::

## What filters do to the data {#shift}

Keeping the top fraction of a crawl by a score changes more than its quality. Every property that correlates with the score shifts too: topics, styles, dialects, languages and the communities whose writing survives. A classifier whose positives come from one kind of writing favours text that resembles it. Audits of real corpora have found this. Dodge and others (2021) found that the word blocklist used to build the C4 corpus removed text in African American English and Hispanic-aligned English, and text mentioning LGBTQ+ identities, at higher rates than other text. A foundation model inherits such gaps in its data, and passes them on to everything built on it (Module 2).

::: example A third becomes a fifteenth
Dialect B makes up a third of the good documents in a crawl, all of similar length. A filter keeps 70% of dialect A's good documents but only 10% of dialect B's. Afterwards B is $\tfrac13\times0.1\big/\big(\tfrac23\times0.7+\tfrac13\times0.1\big)\approx6.7\%$ of the good text, about one fifteenth, though its documents were no worse.
```check
share_b = Rational(1, 3)*Rational(1, 10)/(Rational(2, 3)*Rational(7, 10) + Rational(1, 3)*Rational(1, 10))
same(share_b, Rational(1, 15))
rounds(share_b, "0.067")
```
:::

::: compute A toy crawl, filtered twice
Build a crawl of 2,000 pages. There is prose in two dialects of the synthetic language, A and B, which differ in only three words ("wee", "hush" and "nigh" for "small", "quiet" and "near"). There are also menus, spam, and word salad made of real words in random order. Filter it with Gopher-style rules, and with a logistic classifier trained on word and word-pair counts to tell 500 reference pages, all in dialect A, from 500 random crawl pages. Count what each filter keeps.
```python
import random
from collections import Counter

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
MENU = ["home", "|", "about", "|", "contact", "|", "login", "|", "share", "|", "cookies"]
WORDS = sorted({w for pair in NOUNS + VERBS for w in pair} | set(ADJECTIVES) | {"the", "a", "some", "near", "."})


def document(rng, kind):
    """One page of the toy crawl, as lines of text."""
    if kind in ("A", "B"):                            # prose: three to eight sentences
        lines = [" ".join(sentence(rng)) for _ in range(rng.randint(3, 8))]
        if kind == "B":
            lines = [" ".join(DIALECT_B.get(w, w) for w in line.split()) for line in lines]
    elif kind == "menu":
        lines = [" ".join(MENU[:rng.randint(5, 11)]) for _ in range(rng.randint(3, 8))]
    elif kind == "spam":
        lines = ["buy cheap pills now !!!"] * rng.randint(3, 10)
    else:                                             # word salad: real words in random order
        lines = [" ".join(rng.choice(WORDS) for _ in range(rng.randint(5, 12))) for _ in range(rng.randint(3, 8))]
    return "\n".join(lines)


def passes_rules(doc):
    """Cheap statistics in the spirit of the Gopher rules."""
    words, lines = doc.split(), doc.split("\n")
    with_letters = sum(any(ch.isalpha() for ch in w) for w in words) / len(words)
    duplicated = 1 - len(set(lines)) / len(lines)
    return len(words) >= 20 and with_letters >= 0.8 and duplicated <= 0.3


def features(doc):                                    # words and word pairs, with the word count
    w = doc.split()
    return Counter(w + [a + " " + b for a, b in zip(w, w[1:])]), len(w)


rng = random.Random(0)
kinds = ["A"] * 800 + ["B"] * 400 + ["menu"] * 300 + ["spam"] * 200 + ["salad"] * 300
rng.shuffle(kinds)
crawl = [(kind, document(rng, kind)) for kind in kinds]
reference = [document(rng, "A") for _ in range(500)]  # the positives: curated pages, all in dialect A
negatives = [doc for _, doc in rng.sample(crawl, 500)]  # the negatives: random pages of the crawl
grams = sorted({g for doc in reference + [d for _, d in crawl] for g in features(doc)[0]})
column = {g: i for i, g in enumerate(grams)}


def vector(doc):
    counts, n = features(doc)
    x = np.zeros(len(grams))
    for g, c in counts.items():
        x[column[g]] = c / n
    return x


X, y = np.array([vector(d) for d in reference + negatives]), np.array([1.0] * 500 + [0.0] * 500)
weights, bias = np.zeros(len(grams)), 0.0
for _ in range(300):                                  # logistic regression by gradient descent
    p = 1 / (1 + np.exp(-(X @ weights + bias)))
    weights -= 5.0 * (X.T @ (p - y) / len(y) + 1e-3 * weights)
    bias -= 5.0 * (p - y).mean()
scores = np.array([vector(d) @ weights + bias for _, d in crawl])


def report(name, keep):
    kept = Counter(kind for (kind, _), k in zip(crawl, keep) if k)
    print(f"{name:21s}{sum(keep):5d} " + "".join(f"{kept[k]:6d}" for k in ("A", "B", "menu", "spam", "salad"))
          + f"{kept['B'] / (kept['A'] + kept['B']):9.1%}")


print("filter                kept      A     B  menu  spam salad  B's share of the prose")
report("none", [True] * len(crawl))
report("rules", [passes_rules(d) for _, d in crawl])
for share in (0.5, 0.3):
    cut = np.sort(scores)[::-1][int(share * len(crawl)) - 1]
    report(f"classifier, top {share:.0%}", scores >= cut)
```
```output
filter                kept      A     B  menu  spam salad  B's share of the prose
none                  2000    800   400   300   200   300    33.3%
rules                 1469    778   395     0     0   296    33.7%
classifier, top 50%   1000    800   200     0     0     0    20.0%
classifier, top 30%    600    583    17     0     0     0     2.8%
```
:::

The rules removed every menu and every spam page, along with 27 short prose pages they took for fragments. But they let 296 of the 300 pages of word salad through: by every statistic they measure, salad looks like prose. The classifier removed all three kinds of junk, because word pairs such as "cat the" never occur among its positives. It also removed much of dialect B. Keeping the top half, it kept every A page but only half of B's, and B's share of the prose fell from a third to a fifth. Keeping the top 30%, only 17 of B's 400 pages survived, 2.8% of the prose. B's pages are as grammatical as A's and differ in three words, but the classifier never saw those words among its positives, so every page that uses them scores lower. The stricter the filter, the larger the shift.
```check
same((800 - 778) + (400 - 395), 27)
same(Rational(200, 800 + 200), Rational(1, 5))
rounds(Rational(17, 583 + 17), "0.028")
```

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s2) follows a real pipeline stage by stage, with the Gopher rules, their thresholds and what each wrongly removes, and model-based filters at scale. [AI Module 1](../ai/module_01_EN.html) introduces logistic regression.

## Exercises {#exercises}

:::: exercise Precision and recall of a rule {#ex-7-1} ★
A crawl sample has 1,000 junk pages among 5,000. A rule removes 900 pages, of which 810 are junk. What are the rule's precision and recall as a junk detector, and how many good pages does it lose?
::: solution
Precision is $810/900=0.9$, the share of removed pages that were junk, and recall is $810/1{,}000=0.81$, the share of junk it removed. It loses $900-810=90$ good pages, 2.25% of the 4,000.
```check
same(Rational(810, 900), Rational(9, 10))
same(Rational(810, 1000), Rational(81, 100))
same(900 - 810, 90)
same(Rational(90, 4000), Rational(225, 10000))
```
:::
::::

:::: exercise A threshold for a keep rate {#ex-7-2} ★★
A classifier's logit scores on a crawl are normally distributed with mean −1 and standard deviation 2. Which logit threshold keeps the top 10% of pages, and what probability does it correspond to?
::: solution
The top 10% of a standard normal lies above $z=1.2816$, so the threshold is $-1+2\times1.2816\approx1.563$, a probability of $1/(1+e^{-1.563})\approx0.827$. Keeping 10% here means keeping only pages the classifier is more than 80% sure of.
```check
z10 = sqrt(2)*erfinv(Rational(8, 10))
rounds(z10, "1.2816")
rounds(-1 + 2*z10, "1.563")
rounds(1/(1 + exp(-(-1 + 2*z10))), "0.827")
```
:::
::::

:::: exercise A filter and a dialect {#ex-7-3} ★★★
Dialect A makes up 80% of a crawl and dialect B 20%, and the pages of both are equally good. A quality classifier was trained on reference text in dialect A, and its scores follow a standard normal distribution for A's pages and a normal distribution with mean −0.5 and standard deviation 1 for B's. Keeping the top 10% of the crawl, what share of each dialect survives, and what share of the kept text is in dialect B?
::: solution
The threshold $t$ solves $0.8\,Q(t)+0.2\,Q(t+0.5)=0.1$, where $Q$ is the upper tail of the standard normal; $t\approx1.206$. Then 11.4% of A's pages and 4.4% of B's survive, and B is $0.2\times0.044/0.1\approx8.8\%$ of the kept text, down from 20%. A shift of half a standard deviation in the scores, from a classifier that has simply never seen dialect B as an example of quality, cuts the dialect's share by more than half.
```check
t_ = symbols("t_", real=True)
Q_ = lambda z_: (1 - erf(z_/sqrt(2)))/2
cut = nsolve(Rational(8, 10)*Q_(t_) + Rational(2, 10)*Q_(t_ + Rational(1, 2)) - Rational(1, 10), t_, 1.2)
rounds(cut, "1.206")
rounds(Q_(cut), "0.114")
rounds(Q_(cut + Rational(1, 2)), "0.044")
rounds(Rational(2, 10)*Q_(cut + Rational(1, 2))/Rational(1, 10), "0.088")
```
:::
::::

## Check yourself {#quiz}

```quiz
? In the toy crawl, which junk did the heuristic rules let through?
- [ ] Menus
- [ ] Repeated spam
- [x] Word salad: real words in random order
> Rules judge form, and word salad has the form of prose; only a model of the text can tell it apart.

? Why did the classifier remove so much of dialect B?
- [ ] B's pages were shorter
- [x] Its positives were all in dialect A, so B's words looked more like the negatives
- [ ] B contained more symbols
> A classifier selects for whatever its positives look like.

? A filter keeps the top 10% of pages by a quality score. What else changes?
- [ ] Nothing: only quality changes
- [x] Every property that correlates with the score, such as topic, style or dialect
- [ ] Only the length of the pages
> Selection on a score is selection on everything the score correlates with.
```
