---
title: Duplicates and contamination
part: 3
minutes: 85
needs: Module 7
lead: Find near-duplicates at scale with MinHash, and keep test sets out of the training data.
goals:
  - Estimate Jaccard similarity with MinHash signatures
  - Tune locality-sensitive hashing by its bands and rows, and predict which pairs it finds
  - Detect test-set contamination with n-gram overlap, and read a contaminated score
---

## Exact and near duplicates {#duplicates}

The web repeats itself. Pages are mirrored, syndicated, templated and copied, and the same licence text or news story can appear thousands of times. Duplicates waste compute, tilt the mixture towards whatever was copied most, and make a model memorise. Lee and others (2022) found that models trained on a deduplicated version of the C4 corpus emitted memorised text about ten times less often, and reached the same or better accuracy in fewer steps. Hernandez and others (2022) found that repeating 0.1% of the data 100 times degraded an 800-million-parameter model to the performance of one half its size.

**Exact duplicates** are easy: normalise each document, hash it, and keep one document per hash. **Near duplicates**, pages that differ in a date, a header or a few edited sentences, need a measure of overlap. Cut each document into **shingles**, its runs of $n$ consecutive words, and compare the sets with the **Jaccard similarity**
$$
J(A,B)=\frac{|A\cap B|}{|A\cup B|},
$$
which is 1 for identical sets and 0 for disjoint ones.

::: example Shingles of two sentences
"the small cat sees a red bird" and "the small cat sees a big bird" each have five 3-word shingles. They share three, "the small cat", "small cat sees" and "cat sees a", and there are seven different shingles in all, so $J=3/7\approx0.429$. Changing one word of seven removed two shingles of five from what they share.
```check
def shingles_(text, n_=3):
    ws = text.split()
    return {tuple(ws[i:i + n_]) for i in range(len(ws) - n_ + 1)}
A_, B_ = shingles_("the small cat sees a red bird"), shingles_("the small cat sees a big bird")
same((len(A_), len(B_), len(A_ & B_), len(A_ | B_)), (5, 5, 3, 7))
rounds(Rational(len(A_ & B_), len(A_ | B_)), "0.429")
```
:::

## MinHash and locality-sensitive hashing {#minhash}

Comparing every pair of $N$ documents takes $N(N-1)/2$ comparisons, impossible for billions of pages. **MinHash** makes each comparison cheap, and **locality-sensitive hashing** avoids most of them.

Give every shingle a random hash value and keep the smallest over the document's set. For two sets $A$ and $B$, the shingle with the smallest hash in $A\cup B$ is equally likely to be any of its elements, and the two minima agree exactly when that shingle is in both sets. So
$$
P\big(\min h(A)=\min h(B)\big)=J(A,B).
$$
With $k$ independent hash functions, each document gets a **signature** of $k$ minima, and the fraction of positions where two signatures agree estimates their Jaccard similarity, with standard deviation $\sqrt{J(1-J)/k}$.

Signatures are still compared in pairs. **Banding** turns them into buckets. Split the $k=br$ minima into $b$ bands of $r$ rows, and put each document into one bucket per band, keyed by that band's $r$ values. Documents that share a bucket in any band become **candidates**, and only candidates are compared. Two documents of similarity $s$ agree on a whole band with probability $s^r$, so they become candidates with probability
$$
P(s)=1-\big(1-s^r\big)^b,
$$
an S-shaped curve that rises most steeply near $s\approx(1/b)^{1/r}$. More rows per band push the curve right and make it steeper; more bands push it left.

::: example Twenty bands of five rows
With $b=20$ and $r=5$, 100 hash functions in all, a pair of similarity 0.8 becomes a candidate with probability $1-(1-0.8^5)^{20}\approx0.9996$, a pair at 0.5 with probability 0.470, and a pair at 0.3 with probability 0.0475. The curve is steepest near $(1/20)^{1/5}\approx0.549$.
```check
P_ = lambda s_, b_=20, r_=5: 1 - (1 - s_**r_)**b_
rounds(P_(Rational(8, 10)), "0.9996")
rounds(P_(Rational(1, 2)), "0.470")
rounds(P_(Rational(3, 10)), "0.0475")
rounds(Rational(1, 20)**Rational(1, 5), "0.549")
```
:::

::: widget name=minhash
Nineteen planted pairs of documents, with Jaccard similarities 0.05, 0.10, …, 0.95, are hashed with $b\times r$ hash functions. Change the bands and rows and watch the S-curve move, and see which pairs the banding finds. Then find settings that catch every pair above 0.7 and none below 0.4.
:::

::: compute Deduplicating a small corpus
Write 300 documents of five to eight sentences of the synthetic language. Plant 40 near-duplicates by copying documents and rewriting none, 10%, 25% or 50% of their sentences. Then find the pairs with Jaccard similarity of at least 0.5 over 5-word shingles, using MinHash with 20 bands of 5 rows, and compare with the exact answer from all 57,630 pairs.
```python
import itertools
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
docs = [[sentence(rng) for _ in range(rng.randint(5, 8))] for _ in range(300)]
for i in range(40):                                   # plant near-duplicates: copy, then rewrite some sentences
    rate = (0.0, 0.1, 0.25, 0.5)[i % 4]
    docs.append([s if rng.random() >= rate else sentence(rng) for s in docs[i]])
shingle_id = {}


def shingles(doc, n=5):                               # the document's 5-word shingles, as integers
    words = [w for s in doc for w in s]
    return {shingle_id.setdefault(tuple(words[i:i + n]), len(shingle_id)) for i in range(len(words) - n + 1)}


sets = [shingles(d) for d in docs]
jaccard = {(i, j): len(sets[i] & sets[j]) / len(sets[i] | sets[j]) for i, j in itertools.combinations(range(len(docs)), 2)}
truth = {pair for pair, s in jaccard.items() if s >= 0.5}

BANDS, ROWS, PRIME = 20, 5, 2 ** 31 - 1
gen = np.random.default_rng(0)
a, c = gen.integers(1, PRIME, BANDS * ROWS), gen.integers(0, PRIME, BANDS * ROWS)
signatures = np.array([((a[:, None] * np.array(sorted(s))[None, :] + c[:, None]) % PRIME).min(1) for s in sets])
candidates = set()
for band in range(BANDS):                             # documents that agree on every row of a band
    buckets = {}
    for i, sig in enumerate(signatures[:, band * ROWS:(band + 1) * ROWS]):
        buckets.setdefault(tuple(sig), []).append(i)
    for group in buckets.values():
        candidates.update(itertools.combinations(group, 2))

print(f"{len(docs)} documents, {len(jaccard):,} pairs; MinHash with {BANDS} bands of {ROWS} rows")
print(f"pairs with Jaccard >= 0.5: {len(truth)}; candidates from LSH: {len(candidates)}")
print(f"found {len(truth & candidates)}, missed {len(truth - candidates)}, candidates below 0.5: {len(candidates - truth)}")
estimate = {pair: np.mean(signatures[pair[0]] == signatures[pair[1]]) for pair in candidates}
error = np.mean([abs(estimate[q] - jaccard[q]) for q in candidates])
print(f"MinHash estimate against the true Jaccard on the candidates: mean error {error:.3f}")
print("similarity     pairs  found  S-curve predicts")
for low, high in ((0.8, 1.01), (0.5, 0.8), (0.3, 0.5), (0.1, 0.3)):
    group = [q for q, s in jaccard.items() if low <= s < high]
    predicted = np.mean([1 - (1 - jaccard[q] ** ROWS) ** BANDS for q in group])
    print(f"{low:.1f} to {min(high, 1):.1f}  {len(group):6d} {sum(q in candidates for q in group):6d} {predicted:12.2f}")
```
```output
340 documents, 57,630 pairs; MinHash with 20 bands of 5 rows
pairs with Jaccard >= 0.5: 26; candidates from LSH: 27
found 25, missed 1, candidates below 0.5: 2
MinHash estimate against the true Jaccard on the candidates: mean error 0.013
similarity     pairs  found  S-curve predicts
0.8 to 1.0      19     19         1.00
0.5 to 0.8       7      6         0.85
0.3 to 0.5       4      2         0.40
0.1 to 0.3       8      0         0.02
```
:::

Banding turned 57,630 possible comparisons into 27 candidates, and found 25 of the 26 pairs with similarity of at least 0.5. Two candidates fell below 0.5 and are dropped once their similarity is checked. The misses and the extra candidates follow the S-curve: in each range of similarity, the share of pairs found is close to its prediction. On the candidates, the signatures estimate the Jaccard similarity to within 0.013 on average. Random pairs of documents share almost no 5-word shingles, so nearly every pair above 0.1 here is a planted copy.

## Contamination {#contamination}

A benchmark measures nothing once its test items are in the training data, because a model can recall answers instead of working them out. Test sets leak onto the web: they are posted, quoted, discussed and copied. **Decontamination** removes training documents that share long n-grams with any evaluation set that will be reported. GPT-3 used 13-gram overlap, long enough that a match is rarely chance. It misses test items that were paraphrased or translated, so a score on a public benchmark that was not decontaminated should be read as an upper bound. Some benchmarks embed a **canary string**, a unique random string. A model that can reproduce the canary has seen the benchmark's files.

When contamination is found after training, split the test set. Score the items that overlap the training data and the clean items separately; the clean score is the honest estimate, and the gap measures the inflation.

::: example A contaminated score
A test item of 40 tokens has $40-13+1=28$ 13-grams, and it is flagged if any of them occurs in the training data. Of 1,000 items, 300 are flagged. The model scores 82% on those and 70% on the 700 clean ones, so its reported 73.6% is 3.6 points above the honest estimate.
```check
same(40 - 13 + 1, 28)
overall = (Rational(82, 100)*300 + Rational(70, 100)*700)/1000
same(overall, Rational(736, 1000))
rounds((overall - Rational(70, 100))*100, "3.6")
```
:::

## Elsewhere on this site {#elsewhere}

[AI Module 8](../ai/module_08_EN.html#s3) derives MinHash and LSH banding in more depth, covers exact deduplication with suffix arrays and the costs at scale, and lists what published pipelines chose. [AI Module 7](../ai/module_07_EN.html#s12) shows how to read a claim that may be contaminated.

## Exercises {#exercises}

:::: exercise Two shingle sets {#ex-8-1} ★
One document has the shingles {a, b, c, d, e} and another {c, d, e, f}. What is their Jaccard similarity? What fraction of 100 MinHash values would you expect the two signatures to share?
::: solution
They share $\{c,d,e\}$, 3 shingles, of 6 in all, so $J=3/6=0.5$, and about 50 of the 100 values should agree, give or take $100\times\sqrt{0.5\times0.5/100}=5$.
```check
S1, S2 = set("abcde"), set("cdef")
same(Rational(len(S1 & S2), len(S1 | S2)), Rational(1, 2))
same(100*sqrt(Rational(1, 2)*Rational(1, 2)/100), 5)
```
:::
::::

:::: exercise Bands for a threshold {#ex-8-2} ★★
With 5 rows per band, how many bands put the steepest part of the S-curve near similarity 0.7? With that many bands, what is the chance that a pair at exactly 0.7 becomes a candidate?
::: solution
The curve is steepest near $(1/b)^{1/5}$; setting it to 0.7 gives $b=(1/0.7)^5\approx5.95$, so 6 bands, with the steepest point at $(1/6)^{1/5}\approx0.699$. A pair at 0.7 becomes a candidate with probability $1-(1-0.7^5)^6\approx0.668$: about two in three, not one in two, because the curve is not symmetric about its steepest point.
```check
rounds((1/Rational(7, 10))**5, "5.95")
rounds(Rational(1, 6)**Rational(1, 5), "0.699")
rounds(1 - (1 - Rational(7, 10)**5)**6, "0.668")
```
:::
::::

:::: exercise Why minima agree {#ex-8-3} ★★★
Prove that, for a hash function that gives the elements of $A\cup B$ distinct values in a uniformly random order, $P\big(\min h(A)=\min h(B)\big)=J(A,B)$.
::: solution
Let $x$ be the element of $A\cup B$ with the smallest hash value. Because the order of the hash values is uniformly random, $x$ is equally likely to be each of the $|A\cup B|$ elements. If $x\in A\cap B$, it is the minimum of both sets, so the minima agree. If $x$ is in only one set, say $A$, then $\min h(A)=h(x)$, while $\min h(B)$ is the hash of some other element and, since the values are distinct, larger. So the minima agree exactly when $x\in A\cap B$, which happens with probability $|A\cap B|/|A\cup B|=J(A,B)$.
```check
same(Rational(3, 6), Rational(1, 2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Two documents have Jaccard similarity 0.5. With 20 bands of 5 rows, how likely are they to become candidates?
- [ ] 0.5
- [x] About 0.47
- [ ] About 0.9996
> $1-(1-0.5^5)^{20}\approx0.470$.

? How does banding avoid comparing every pair of documents?
- [x] Only documents that share a bucket in some band are compared
- [ ] It compares only the first band of each signature
- [ ] It samples a random subset of pairs
> Documents land in a bucket keyed by each band's values; most pairs never share one.

? What does 13-gram overlap between a test item and the training data suggest?
- [ ] The item is too easy
- [x] The item's text may have been seen in training, so its score may be inflated
- [ ] The tokenizer splits the item badly
> A shared 13-gram is rarely chance; paraphrased or translated copies escape the check.
```
