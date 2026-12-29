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

Mirrors, syndicated stories and shared templates repeat text across the web. Repeated passages can consume a large share of a training budget and increase verbatim memorisation. In [Lee and others' C4 experiments (2022, Table 12)](https://arxiv.org/pdf/2107.06499#page=21), deduplication reduced the fraction of generated tokens in memorised substrings by roughly a factor of ten. [Hernandez and others (2022)](https://arxiv.org/abs/2205.10487) found a particularly damaging pattern. Repeating a subset the size of 0.1% of the token budget 100 times occupied 10% of that budget. In their experiment, an 800-million-parameter model performed about as well as one half its size.

For **exact duplicates**, first specify the normalisation. Use hashes to group likely matches and compare the normalised text within each group before keeping one copy. **Near duplicates**, pages that differ in a date, a header or a few edited sentences, need a measure of overlap. Cut each document into **shingles**, its runs of $n$ consecutive words, and compare the sets with the **Jaccard similarity**
$$
J(A,B)=\frac{|A\cap B|}{|A\cup B|},
$$
which is 1 for identical nonempty sets and 0 for disjoint sets with a nonempty union. Two empty sets give an undefined ratio. Handle documents shorter than a shingle separately, for example by exact matching.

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

For a MinHash row, order all shingles uniformly at random, assigning each a distinct rank. Use the same order for both nonempty sets $A$ and $B$. Each shingle in $A\cup B$ is equally likely to be first. The two minimum ranks agree exactly when that first shingle belongs to both sets. Hence
$$
P\big(\min h(A)=\min h(B)\big)=J(A,B).
$$
With $k$ independent hash functions, each document gets a **signature** of $k$ minima, and the fraction of positions where two signatures agree estimates their Jaccard similarity, with standard deviation $\sqrt{J(1-J)/k}$.

Signatures are still compared in pairs. **Banding** turns them into buckets. Split the $k=br$ minima into $b$ bands of $r$ rows, and put each document into one bucket per band, keyed by that band's $r$ values. Documents that share a bucket in any band become **candidates**, and only candidates are compared. Two documents of similarity $s$ agree on a whole band with probability $s^r$, so they become candidates with probability
$$
P(s)=1-\big(1-s^r\big)^b,
$$
assuming independent rows. The curve is S-shaped when $b\ge2$ and $r\ge2$. The usual **threshold** $(1/b)^{1/r}$ marks one expected matching band, since $s^r=1/b$ there. The candidate probability at that point is $P=1-(1-1/b)^b$, approaching $1-1/e\approx0.63$ for large $b$. The steepest point is slightly lower, at $s^r=(r-1)/(rb-1)$. More rows per band move the curve right, more bands move it left, holding the other setting fixed. A single band gives $P(s)=s^r$. One row per band gives $P(s)=1-(1-s)^b$. Neither is S-shaped, and with both settings at one the curve is a straight line.

::: example Twenty bands of five rows
With $b=20$ and $r=5$, 100 hash functions in all, a pair of similarity 0.8 becomes a candidate with probability $1-(1-0.8^5)^{20}\approx0.9996$, a pair at 0.5 with probability 0.470, and a pair at 0.3 with probability 0.0475. Its threshold is $(1/20)^{1/5}\approx0.549$, where a pair becomes a candidate with probability 0.642; the curve is steepest a little lower, at $(4/99)^{1/5}\approx0.526$.
```check
P_ = lambda s_, b_=20, r_=5: 1 - (1 - s_**r_)**b_
rounds(P_(Rational(8, 10)), "0.9996")
rounds(P_(Rational(1, 2)), "0.470")
rounds(P_(Rational(3, 10)), "0.0475")
rounds(Rational(1, 20)**Rational(1, 5), "0.549")
rounds(P_(Rational(1, 20)**Rational(1, 5)), "0.642")
rounds(1 - exp(-1), "0.63")
s_ = symbols("s_", positive=True)
rounds(nsolve(diff(P_(s_), s_, 2), s_, (Rational(1, 2), Rational(55, 100)), solver="bisect"), "0.526")
rounds(Rational(4, 99)**Rational(1, 5), "0.526")
```
:::

::: widget name=minhash
The 19 planted pairs have Jaccard similarities 0.05, 0.10, …, 0.95. The line shows ideal candidate probabilities. The fills show actual hits with $b\times r$ seeded hash functions. Try keeping 20 bands and increasing the rows from 5 to 10. The latter setting catches all pairs at 0.85 or above and none at 0.6 or below in this run. Why might that change with a new seed?
:::

::: compute Deduplicating a small corpus
Write 300 documents of five to eight sentences of the synthetic language. Make 40 variants by copying documents and rewriting each sentence with probability 0, 0.1, 0.25 or 0.5. Then find the pairs with Jaccard similarity of at least 0.5 over 5-token shingles (including sentence-ending periods, allowing cross-sentence windows), using MinHash with 20 bands of 5 rows, and compare with the exact answer from all 57,630 pairs.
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
copies = [q for q in candidates if docs[q[0]] == docs[q[1]]]  # verify the documents themselves
assert all(docs[i] == docs[j] for (i, j), s in jaccard.items() if s == 1)
error = np.mean([abs(estimate[q] - jaccard[q]) for q in candidates if jaccard[q] < 1])
print(f"{len(copies)} candidates are identical copies; on the other {len(candidates) - len(copies)}, MinHash's mean absolute error is {error:.3f}")
print("similarity     pairs  found  S-curve predicts")
for low, high in ((1, 2), (0.5, 1), (0.3, 0.5), (0.1, 0.3)):
    group = [q for q, s in jaccard.items() if low <= s < high]
    predicted = np.mean([1 - (1 - jaccard[q] ** ROWS) ** BANDS for q in group])
    label = "identical " if low == 1 else f"{low:.1f} to {high:.1f}"
    print(f"{label}  {len(group):6d} {sum(q in candidates for q in group):6d} {predicted:12.2f}")
```
```output
340 documents, 57,630 pairs; MinHash with 20 bands of 5 rows
pairs with Jaccard >= 0.5: 26; candidates from LSH: 27
found 25, missed 1, candidates below 0.5: 2
19 candidates are identical copies; on the other 8, MinHash's mean absolute error is 0.044
similarity     pairs  found  S-curve predicts
identical       19     19         1.00
0.5 to 1.0       7      6         0.85
0.3 to 0.5       4      2         0.40
0.1 to 0.3       8      0         0.02
```
:::

The exhaustive pass establishes a reference answer over 57,630 pairs. Banding proposes just 27 candidates and finds 25 of 26 pairs at or above 0.5. Comparing the actual token sequences confirms 19 exact copies, including 9 unchanged by chance. Identical shingle sets by themselves need not imply identical text. Among the remaining 7 true matches the search finds 6. It also finds 2 of the 4 pairs from 0.3 up to, but excluding, 0.5. Exact Jaccard verification rejects those two. The observed fractions are close to the ideal predictions of 0.85 and 0.40, but the groups are tiny.

The mean absolute error of 0.044 describes only the 8 nonidentical candidates. Selection used the same signatures, favouring pairs that happened to agree. The ideal standard deviation $\sqrt{0.6\times0.4/100}\approx0.05$ is for a **fixed pair** at similarity 0.6 before selection. It is a different statistic. Also, the code uses random affine permutations modulo a prime on consecutive shingle IDs. They do not sample all possible orders uniformly. To audit the approximation, select pairs independently of their signatures and repeat with fresh seeds.
```check
same(19 - 10, 9)
same(26 - 19, 7)
same(25 - 19, 6)
rounds(sqrt(Rational(6, 10)*Rational(4, 10)/100), "0.05")
```

## Contamination {#contamination}

If test questions or solutions enter training, a high score may reflect recall. **Decontamination** looks for such overlap before training. The [GPT-3 study (`4 and Appendix C)](https://arxiv.org/abs/2005.14165) also audited overlap after training, generally checking 13-word spans with adjustments for short examples. Boilerplate or a shared reading passage can trigger a flag without exposing an answer. Paraphrases and translations can escape the check. A distinctive **canary string** helps locate copies of benchmark files, but the string itself may circulate elsewhere.

Report the full score and the scores on flagged and unflagged items, with their counts. Unflagged items can still contain missed overlaps, and the two groups may differ in difficulty. Their score gap does not identify the effect of leakage. Neither score is a guaranteed bound on performance on unseen items.

::: example A contaminated score
A test item of 40 words has $40-13+1=28$ 13-grams, and it is flagged if any of them occurs in the training data. Of 1,000 items, 300 are flagged. The model scores 82% on those and 70% on the 700 unflagged ones, so its reported 73.6% is 3.6 points above its score on the unflagged items.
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
With 5 rows per band, how many bands put the threshold $(1/b)^{1/r}$ near similarity 0.7? With that many bands, what is the chance that a pair at exactly 0.7 becomes a candidate?
::: solution
Setting $(1/b)^{1/5}=0.7$ gives $b=(1/0.7)^5\approx5.95$, so 6 bands, with the threshold at $(1/6)^{1/5}\approx0.699$. A pair at 0.7 becomes a candidate with probability $1-(1-0.7^5)^6\approx0.668$: about two in three, not one in two. At the threshold $s^r=1/b$, so $P=1-(1-1/b)^b$, which is 0.665 for $b=6$ and falls towards $1-1/e\approx0.632$ as $b$ grows. The curve is steepest a little lower, where $s^5=4/29$, at about 0.673.
```check
rounds((1/Rational(7, 10))**5, "5.95")
rounds(Rational(1, 6)**Rational(1, 5), "0.699")
rounds(1 - (1 - Rational(7, 10)**5)**6, "0.668")
rounds(1 - (1 - Rational(1, 6))**6, "0.665")
rounds(1 - exp(-1), "0.632")
s_ = symbols("s_", positive=True)
rounds(nsolve(diff(1 - (1 - s_**5)**6, s_, 2), s_, (Rational(65, 100), Rational(69, 100)), solver="bisect"), "0.673")
rounds(Rational(4, 29)**Rational(1, 5), "0.673")
```
:::
::::

:::: exercise Why minima agree {#ex-8-3} ★★★
Prove that, for a hash function that gives the elements of $A\cup B$ distinct values in a uniformly random order, $P\big(\min h(A)=\min h(B)\big)=J(A,B)$.
::: solution
Let $x$ be the element of $A\cup B$ with the smallest hash value. Because the order of the hash values is uniformly random, $x$ is equally likely to be each of the $|A\cup B|$ elements. If $x\in A\cap B$, it is the minimum of both sets, so the minima agree. If $x$ is in only one set, say $A$, then $\min h(A)=h(x)$, while $\min h(B)$ is the hash of some other element and, since the values are distinct, larger. So the minima agree exactly when $x\in A\cap B$, which happens with probability $|A\cap B|/|A\cup B|=J(A,B)$.
```check
import itertools
A3, B3 = {0, 1, 2}, {1, 2, 3, 4}
agree3 = 0
for order3 in itertools.permutations(sorted(A3 | B3)):
    rank3 = {x3: i3 for i3, x3 in enumerate(order3)}
    agree3 += min(A3, key=rank3.get) == min(B3, key=rank3.get)
same(Rational(agree3, factorial(5)), Rational(len(A3 & B3), len(A3 | B3)))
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
> Check whether a shared phrase contains the question or answer. Shared boilerplate can trigger false alarms, while paraphrases can go undetected.
```
