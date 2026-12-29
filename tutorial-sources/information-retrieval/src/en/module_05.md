---
title: Retrieve by meaning and combine the lists
part: 2
minutes: 45
needs: Modules 3–4 and sorting
lead: F has the right sound and none of the query words. Give it a second way to enter the results, then work out which clip loses a place.
goals:
  - Use a shared vector space to generate candidates
  - Fuse rankings with reciprocal ranks
  - Locate a failure before or after candidate selection
---

## Make a second representation {#space}

Imagine a catalogue team has assigned two numbers to each description after interpreting its meaning. The axes express evidence for owl sounds and wet weather. These are invented inputs to study ranking. A learned text encoder might supply hundreds of coordinates whose individual meanings are harder to name. Whichever method you use, the query and document vectors must be comparable.

Use $q=(1,1)$ and the vectors below. The cosine for F is $7/(5\sqrt{2})\approx0.990$. For A it is $5/\sqrt{26}\approx0.981$. Even a vector with much smaller coordinates could win by having the same direction as the query. E has no usable vector, so this branch skips it. The lexical branch can still find it.

| Clip | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| Vector | (3,2) | (0,3) | (2,2) | (1,0) | (0,0) | (4,3) |

## Compare positions on the same scale {#fusion}

A cosine and a BM25 score have different scales. Use [reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion) to combine **positions**. Keep three results per branch. In each list where a document appears at rank $r$, starting at one, add $1/(k+r)$ to its total. Missing entries contribute zero. Choose $k=2$ for hand calculation.

::: compute Reproduce both candidate windows and their union
```python
from fractions import Fraction
from math import hypot

vectors = dict(A=(3,2), B=(0,3), C=(2,2), D=(1,0), E=(0,0), F=(4,3))
cos = {i: (x+y)/(hypot(x,y)*hypot(1,1))
       for i, (x,y) in vectors.items() if x or y}
dense = sorted(cos, key=lambda i: (-cos[i], i))
lexical = list("ACEBD")

def combine(lists, depth, k=2):
    scores = {}
    for ranking in lists:
        assert len(set(ranking)) == len(ranking)
        for r, i in enumerate(ranking[:depth], 1):
            scores[i] = scores.get(i, 0) + Fraction(1, k+r)
    return sorted(scores, key=lambda i: (-scores[i], i)), scores

order, scores = combine([lexical, dense], 3)
print(lexical[:3], dense[:3])
print([(i, str(scores[i])) for i in order])
assert order == list("CAFE")
```
```output
['A', 'C', 'E'] ['C', 'F', 'A']
[('C', '7/12'), ('A', '8/15'), ('F', '1/4'), ('E', '1/5')]
```
C earns $1/4+1/3=7/12$. A earns $1/3+1/5=8/15$. F's single second place beats E’s single third place. Those fractions express agreement and position. They do not estimate the probability of relevance.
:::

## Separate candidate errors from ordering errors {#window}

Reduce the depth to one. The union now contains A and C only, so a perfect reranker would still miss F. At depth three, inspect the union before tuning fusion. If F enters but appears too late, the second stage has a chance to fix it. If a faster approximate vector search drops F, compare that search with exact cosine on a sample first. Nearest-neighbour agreement measures approximation error. Listening judgements measure usefulness.

## Exercises {#exercises}

:::: exercise Scale a vector {#ex-5-1} ★
Replace F by $(8,6)$. Does it overtake C?
::: solution
No. Both numerator and norm double. C remains aligned with the query.
```check
same(14/(10*sqrt(2)),7/(5*sqrt(2)))
```
:::
::::

:::: exercise Change the depth {#ex-5-2} ★★
At depth two, what does A lose and where does it finish?
::: solution
It loses $1/5$ from the vector list. Its $1/3$ still beats F's $1/4$ and trails C's $7/12$. It stays second.
```check
same(Rational(8,15)-Rational(1,5),Rational(1,3))
```
:::
::::

:::: exercise Tune the constant {#ex-5-3} ★★★
Can any positive $k$ put F ahead of A at depth three?
::: solution
No. A's first-place contribution alone exceeds F's only contribution, and A receives a further positive term.
```check
same((1/(Symbol("k",positive=True)+1)-1/(Symbol("k",positive=True)+2)).simplify().is_positive,True)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why might F be retrieved by a vector search?
- [ ] It has the longest description.
- [ ] Its literal term count is highest.
- [x] Its direction is close to the query.
> The two representations capture different evidence.

? What does a missing branch contribute?
- [ ] 1
- [x] 0
- [ ] $1/k$
> Only observed ranks contribute.

? Which measure checks whether a reranker even saw the relevant items?
- [x] Recall of the candidate union
- [ ] The biggest cosine
- [ ] Average vector length
> Count relevant items available before reranking.
```
