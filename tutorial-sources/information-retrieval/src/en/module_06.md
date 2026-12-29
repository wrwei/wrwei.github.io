---
title: Measure what the listener finds
part: 3
minutes: 45
needs: Module 5 and weighted averages
lead: A producer can audition three clips. A researcher will listen to the entire list. Give them separate answers about the same two systems.
goals:
  - Compute precision and recall at a cutoff
  - Account for unretrieved relevant items in average precision
  - Compare graded gains with a common ideal order
---

## Listen from the top {#cutoff}

The panel judged all six clips. A, C and F meet the need. The lexical system returns `ACEBD` and the fused system returns `CAFE`. Each ID can occur only once. Take the first three positions. For the lexical system two are useful. Precision at three is $2/3$ and recall at three is $2/3$. For fusion both are one. The denominators happen to agree here.

At a cutoff of two, both systems have perfect precision and $2/3$ recall. A precision measure with a cutoff of three would still divide by three for a short list in this tutorial. Empty slots earn nothing. For recall and average precision we report queries with no relevant items separately.

## Credit early hits without forgetting misses {#ap}

At each relevant rank write down precision up to that position. Sum the numbers and divide by the total number of relevant documents in the collection. This is **average precision** (AP) for one query, as in the [Stanford lecture on evaluation (PDF)](https://web.stanford.edu/class/cs276/19handouts/lecture8-evaluation-1per.pdf). A missed item contributes zero. AP for the lexical system is $(1+1+0)/3$. For fusion it is $(1+1+1)/3$.

## Reward a clearer sound {#gain}

The panel adds grades. C is clearest and gets 3, A gets 2, F gets 1. Other clips get 0. Choose gain $2^g-1$ for grade $g$ and divide it by $\log_2(r+1)$ at rank $r$. Sum over the first three places to get discounted cumulative gain (DCG). Divide by the best possible value over the same judged collection to get normalised DCG. Write down the gain convention since linear gains are also used.

::: compute Check all four measures
```python
from math import log2

grade = dict(A=2, B=0, C=3, D=0, E=0, F=1)
ideal = sorted(grade, key=grade.get, reverse=True)

def dcg(order, k):
    return sum((2**grade[i]-1)/log2(r+1)
               for r, i in enumerate(order[:k], 1))

def audit(order, k=3):
    assert k > 0 and len(order) == len(set(order))
    total = sum(g > 0 for g in grade.values())
    hits = sum(grade[i] > 0 for i in order[:k])
    if total == 0:
        return 0, None, None, None
    seen = 0
    s = 0
    for r, i in enumerate(order, 1):
        if grade[i] > 0:
            seen += 1
            s += seen/r
    return hits/k, hits/total, s/total, dcg(order, k)/dcg(ideal, k)

for order in ["ACEBD", "CAFE", "ACFE"]:
    print(order, [round(v, 4) for v in audit(order)])
assert audit("CAFE") == (1, 1, 1, 1)
```
```output
ACEBD [0.6667, 0.6667, 0.6667, 0.7896]
CAFE [1.0, 1.0, 1.0, 1.0]
ACFE [1.0, 1.0, 1.0, 0.8428]
```
In the last two rows every relevant result occupies a top-three spot. Swapping A and C leaves AP intact. It gives the largest gain a smaller discount factor, so the normalised score falls.
:::

## What if the panel saw only the old results? {#pool}

If staff judge only the lexical list, F is unjudged. Treating F as irrelevant would conceal a benefit of fusion. Pool the top results of both systems, remove duplicates, shuffle them and judge without revealing their origin. Report judgement coverage and sample outside the pool before trusting a recall estimate.

## Exercises {#exercises}

:::: exercise Price a late hit {#ex-6-1} ★
What is AP for `EAC`?
::: solution
The hits are second and third. AP is $(1/2+2/3)/3=7/18$. F is still missing.
```check
same((Rational(1,2)+Rational(2,3))/3,Rational(7,18))
```
:::
::::

:::: exercise Check the ideal {#ex-6-2} ★★
What is the denominator for normalised DCG at three?
::: solution
Order C, A, F gives $7+3/\log_2 3+1/2$. Use it even when F was never retrieved.
```check
same(sum((2**g-1)/log(r+1,2) for r,g in enumerate([3,2,1],1)),7+3/log(3,2)+Rational(1,2))
```
:::
::::

:::: exercise Compare two queries {#ex-6-3} ★★★
A second query has two relevant items, ranked first and second by both systems. What is mean AP for each?
::: solution
Give each query one vote. The lexical system gets $(2/3+1)/2=5/6$ and fusion gets one. Record the two individual changes as well.
```check
same((Rational(2,3)+1)/2,Rational(5,6))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which denominator gives recall at two?
- [x] 3
- [ ] 2
- [ ] 6
> There are three relevant clips.

? Which measure here distinguishes C first from A first when both occupy the first two places and the rest are unchanged?
- [ ] Average precision
- [ ] Recall at three
- [x] Normalised DCG at three
> The two grades differ.

? How should an unjudged clip be recorded?
- [ ] Definitely irrelevant
- [x] Unknown
- [ ] Definitely relevant
> Missing evidence leaves the judgement open.
```
