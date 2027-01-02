---
title: Where pretraining data comes from
part: 3
minutes: 80
needs: Module 1; logistic regression helps ([AI Module 1](../ai/module_01_EN.html))
lead: Follow web text from a crawl to a training set, and see what each filter changes.
goals:
  - Describe extraction, language identification and heuristic filters
  - Explain classifier-based quality filters, such as those of FineWeb-Edu and DCLM, and what they select for
  - Measure how filtering changes the distribution of what remains
---

## From crawl to text {#crawl}

Many open pretraining corpora start with web pages collected by [Common Crawl](https://commoncrawl.org/get-started). A crawl can cover billions of pages. Its WARC files store raw responses, including HTML, while WET files contain extracted plain text. Starting with HTML lets a team choose how to extract the main text. Here is one possible pipeline.

1. **Extraction.** A page is mostly not prose: navigation, cookie banners, footers. Purpose-built extractors find the main text in the HTML, and the FineWeb authors found that running one on the raw HTML beat Common Crawl's own text extraction.
2. **Language identification.** A classifier such as fastText scores languages for each page. A pipeline targeting English might require English to rank first and its score to exceed a threshold. Short or multilingual pages deserve separate checks.
3. **Heuristic rules.** Cheap statistics remove pages that do not look like prose: too short, too many symbols, too few words with letters, too many repeated lines. AI Module 8 lists the Gopher rules and runs three pages through them.
4. **Deduplication,** the subject of Module 8.
5. **Model-based filters,** which score what is left with a classifier and keep high-scoring pages.

Each selection stage can also remove useful text. Judged as a junk detector, a filter has a **precision**, the share of what it removes that is junk, and a **recall**, the share of the junk that it removes. The end product is far smaller than the crawl. FineWeb, built from 96 Common Crawl snapshots, had about 15 trillion tokens of English when it was released in 2024 (later versions add newer snapshots); filtering it for educational content left FineWeb-Edu, about 1.3 trillion.

::: example How much is enough
FineWeb-Edu keeps $1.3/15\approx8.7\%$ of FineWeb's tokens. A model of 7 billion parameters trained compute-optimally, at about 20 tokens per parameter (Module 10), needs 140 billion tokens, so FineWeb-Edu holds about 9.3 times that. By contrast, the [Llama 3 report](https://arxiv.org/abs/2407.21783) describes training the 8B model on over 15 trillion tokens. Even 15 trillion is about 11.5 times the size of this FineWeb-Edu release. Tokenizers differ, so this is an order-of-magnitude comparison. At that scale, this subset alone would require repeated passes or additional sources.
```check
rounds(Rational(13, 150), "0.087")
same(20*7*10**9, 140*10**9)
rounds(Rational(13, 10)*10**12/(140*10**9), "9.3")
rounds(15/Rational(13, 10), "11.5")
```
:::

## Rules and classifiers {#filters}

Rules judge form. They catch menus, keyword spam and tables of numbers, but random sequences of real words can pass such tests. For content, pipelines train a classifier, either to tell **reference text**, a sample of what the builders want more of, from random web pages, or to reproduce a large model's ratings of random pages, and keep what scores high.

- [GPT-3 (Brown and others, 2020)](https://arxiv.org/abs/2005.14165) used a logistic classifier with WebText, Wikipedia and books as its positives and raw Common Crawl as its negatives. It kept pages at random, with a probability that rose with their score.
- [FineWeb-Edu (Penedo and others, 2024, `4)](https://arxiv.org/pdf/2406.17557#page=8) used Llama-3-70B-Instruct to rate 460,000 pages for educational value on a scale from 0 to 5. The team trained a linear regressor on frozen embeddings for 410,000 pages and held out 50,000 for validation. They scored the corpus and kept pages whose **rounded** score was at least 3.
- [DCLM (Li and others, 2024)](https://arxiv.org/pdf/2406.11794#page=9) trained a fastText classifier using OpenHermes 2.5 and r/ExplainLikeImFive as positive sources and web samples as negatives. DCLM-Baseline kept the top 10% of documents by score.

A classifier can pick up style and topic as well as the intended property. FineWeb-Edu improved scores on MMLU and ARC in the paper's training comparisons. These scores alone cannot separate the benefit of learning relevant facts from that of seeing more exam-like text.

::: example Lowering the threshold
At a rounded score of 3 or higher, FineWeb-Edu kept about 1.3 trillion tokens. The [score-2 release](https://huggingface.co/datasets/HuggingFaceFW/fineweb-edu-score-2) kept about 5.4 trillion, 4.2 times as many. Lowering the threshold lowers the average rating. Its effect on downstream tasks needs a separate test.
```check
rounds(Rational(54, 10)/Rational(13, 10), "4.2")
```
:::

## What filters do to the data {#shift}

A filter changes the mix whenever groups have different retention rates. Those groups can differ in topic, style, dialect or language. In an audit of C4, [Dodge and others (2021)](https://arxiv.org/abs/2104.08758) found that a word blocklist disproportionately removed documents classified as African American English or Hispanic-aligned English. It also affected text mentioning LGBTQ+ identities. Such gaps can carry over to downstream models (Module 2).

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

The rules rejected every menu and spam page and 27 short prose pages, yet 296 of 300 random word sequences passed. These rules check length, letters and repeated lines, never word order within a line. The classifier also uses adjacent words. For instance, "cat the" never occurs in its positives. Here both classifier cutoffs remove all three kinds of junk. The top half keeps all 800 A pages and 200 B pages, so B's share of prose falls from a third to a fifth. The top 30% keeps only 17 B pages, or 2.8% of retained prose. Both dialects follow the same grammar, but B's distinctive vocabulary occurs only in the negative training examples.

The 500 negative examples came from the very crawl we scored. This measures the composition of the selected data. To test generalisation, fit the vocabulary and classifier on separate training pages, ignore unseen features when scoring, and evaluate on a new crawl.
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
The top 10% of a standard normal lies above $z=1.2816$, so the threshold is $-1+2\times1.2816\approx1.563$, a probability of $1/(1+e^{-1.563})\approx0.827$. This sigmoid score need not equal the probability of a page being good. Check calibration against labelled pages first.
```check
z10 = sqrt(2)*erfinv(Rational(8, 10))
rounds(z10, "1.2816")
rounds(-1 + 2*z10, "1.563")
rounds(1/(1 + exp(-(-1 + 2*z10))), "0.827")
```
:::
::::

:::: exercise A filter and a dialect {#ex-7-3} ★★★
Dialect A makes up 80% of a crawl and dialect B 20%, and the pages of both are equally good. A quality classifier was trained on reference text in dialect A, and its scores follow a standard normal distribution for A's pages and a normal distribution with mean −0.5 and standard deviation 1 for B's. Keeping the top 10% of the crawl, what share of each dialect survives, and what share of the kept pages is in dialect B?
::: solution
The threshold $t$ solves $0.8\,Q(t)+0.2\,Q(t+0.5)=0.1$, where $Q$ is the upper tail of the standard normal; $t\approx1.206$. Then 11.4% of A's pages and 4.4% of B's survive, and B is $0.2\times0.044/0.1\approx8.8\%$ of the kept pages, down from 20%. A shift of half a standard deviation in the scores, from a classifier that has simply never seen dialect B as an example of quality, cuts the dialect's share by more than half.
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
> Random word sequences can satisfy the three rules. A rule that checks word order could reject some too.

? Why did the classifier remove so much of dialect B?
- [ ] B's pages were shorter
- [x] Its positives were all in dialect A, so B's words looked more like the negatives
- [ ] B contained more symbols
> A classifier selects for whatever its positives look like.

? A filter keeps the top 10% by score. What else can change?
- [ ] Nothing: only quality changes
- [x] The mix of topics, styles or dialects if retention rates differ
- [ ] Only the length of the pages
> Compare each group's share before and after filtering. Correlation with scores alone does not determine retention at a particular cutoff.
```
