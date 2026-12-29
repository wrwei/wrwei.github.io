---
title: Control repetition with BM25
part: 2
minutes: 45
needs: Module 3 and rational functions
lead: Can the third mention of rain count for less than the first? Give each term a budget and see how length changes the trade.
goals:
  - Compute a BM25 score from counts
  - Explain saturation at a fixed length
  - Identify ties the scoring rule cannot break
---

## Hold length fixed {#saturation}

Count each distinct query term once when building the score. For document length $L$ and positive mean length $\bar L$, set $K=k_1(1-b+bL/\bar L)$ with $k_1>0$ and $0\le b\le1$. For each query term multiply its weight by $g(f,L)=(k_1+1)f/(f+K)$ where $f$ counts occurrences in the document. Give absent terms zero. Sum the contributions.

At average length, $K=k_1$. For $k_1=1.2$ the first mention gives a multiplier of one, two mentions give $4.4/3.2=1.375$ and three give $6.6/4.2\approx1.571$. The function stays below 2.2 for positive lengths. At a fixed length you can only replace as many words as the document contains. Appending words changes the length as well.

## Is a repeated term unusual in a long text? {#length}

Set $b=0$ to ignore length. Set $b=1$ and divide numerator and denominator by $L$ to see that the multiplier now depends on the rate $f/L$ for a fixed collection. Try two hypothetical descriptions with the same rate.

::: widget name=ir-rank
Keep the reference mean at four. Start with three occurrences in twelve words and full length adjustment. Predict which bar grows longer when you reduce the weight.
:::

## Score the archive {#scores}

Use the [Lucene BM25 IDF expression](https://lucene.apache.org/core/9_12_3/core/org/apache/lucene/search/similarities/BM25Similarity.html) $w_t=\ln(1+(N-\mathrm{df}_t+0.5)/(\mathrm{df}_t+0.5))$. We use exact token counts and keep the factor $k_1+1$ in the numerator. Compare rankings under this convention. Engine scores can use a different constant scale or encode lengths approximately.

::: compute Break exact score ties by ID
```python
from collections import Counter
from math import log1p

docs = dict(A="owl calls after rain", B="rain rain rain on roof",
            C="owl call in rain", D="barn owl field guide",
            E="rain owl recorder test", F="tawny hoot in drizzle")
freq = {i: Counter(s.split()) for i, s in docs.items()}
N = len(freq)
avg = sum(row.total() for row in freq.values())/N
query = ("rain", "owl")
df = {t: sum(t in row for row in freq.values()) for t in query}
idf = {t: log1p((N-df[t]+0.5)/(df[t]+0.5)) for t in query}

def score(row, k=1.2, b=0.75):
    K = k*(1-b+b*row.total()/avg)
    return sum(idf[t]*(k+1)*row[t]/(row[t]+K) for t in query)

rank = sorted(freq, key=lambda i: (-score(freq[i]), i))
print([(i, round(score(freq[i]), 4)) for i in rank])
assert rank == list("ACEBDF")
```
```output
[('A', 0.8984), ('C', 0.8984), ('E', 0.8984), ('B', 0.6658), ('D', 0.4492), ('F', 0.0)]
```
Now $\bar L=25/6$. For B, $K=1.38$ and the single matching term contributes $\ln(7/4.5)\times6.6/4.38$. Each of A, C and E has length four with both terms once, so their scores tie. E is still a poor result for the producer. The lexical retriever keeps only positive scores, yielding A, C, E, B and D.
:::

## Exercises {#exercises}

:::: exercise Compute the short length factor {#ex-4-1} ★
What is $K$ for A?
::: solution
$1.2(0.25+0.75\times24/25)=1.164$.
```check
same(Rational(6,5)*(Rational(1,4)+Rational(3,4)*Rational(24,25)),Rational(1164,1000))
```
:::
::::

:::: exercise Find the tie in the experiment {#ex-4-2} ★★
With $f=2$ and $L=12$ for Y, which $b$ makes it tie X?
::: solution
Set $g=1$ to get $f=1-b+3b$. Solve $2=1+2b$ for $b=0.5$, or five on the slider.
```check
same(solve(Eq(1+2*Symbol("b"),2),Symbol("b")),[Rational(1,2)])
```
:::
::::

:::: exercise Can tuning separate A and E? {#ex-4-3} ★★★
Vary both parameters globally. Can A ever score strictly more than E?
::: solution
No. They have identical inputs for every contribution. Add evidence such as a field marking equipment tests and check its reliability.
```check
same([(len(d.split()),d.count("rain"),d.count("owl")) for d in ("owl calls after rain","rain owl recorder test")],[(4,1,1)]*2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does the multiplier equal for one occurrence at mean length?
- [ ] 0
- [x] 1
- [ ] 2.2
> The numerator and denominator coincide.

? Which setting ignores length?
- [x] $b=0$
- [ ] $b=1$
- [ ] $b=0.75$
> The length ratio is multiplied by zero.

? Which item needs an additional way into the candidate list?
- [ ] B
- [ ] E
- [x] F
> Its two term counts are both zero.
```
