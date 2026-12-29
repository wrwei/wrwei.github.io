---
title: Can we trust a grouping without labels?
part: 3
minutes: 50
needs: Means, sets and pairwise distances
lead: A revised grouping moves one ride into another group. Measure the damage without treating a cluster number as a permanent name.
goals:
  - Compute a silhouette for a boundary ride
  - Compare two partitions by pairs of records
  - Design a stability check and a separate usefulness test
---

## Look from the ride's position {#silhouette}

For a ride in a non-singleton group, let $a$ be its mean distance to **other** members. For every other group calculate its mean distance from the ride. The smallest such mean is $b$. The silhouette $s=(b-a)/\max(a,b)$ lies between $-1$ and 1. A negative value flags a ride closer on average to another group. Here we use ordinary Euclidean distance and set $s=0$ for a singleton or when both distances vanish. Require at least two groups and fewer groups than rows.

Split 1, 2, 3 and 9, 10, 11 km into two trios. At 3, $a=(2+1)/2=1.5$ and $b=(6+7+8)/3=7$. The silhouette is $11/14$. If 3 moves to the right group while the readings stay fixed, the means exchange roles and the score changes sign.

::: compute Hold the evaluation metric fixed
```python
from statistics import mean
from itertools import combinations

xs = [1, 2, 3, 9, 10, 11]

def silhouette(labels, i):
    def distances(group):
        return [abs(xs[i]-x) for j, x in enumerate(xs) if j != i and labels[j] == group]
    own = distances(labels[i])
    if not own:
        return 0
    a = mean(own)
    b = min(mean(distances(g)) for g in set(labels) - {labels[i]})
    return (b-a)/max(a,b) if max(a,b) else 0

def pairs(labels):
    return {(i,j) for i,j in combinations(range(len(xs)), 2) if labels[i] == labels[j]}

left, right = 'aaabbb', 'aabbbb'
for labels in (left, right):
    scores = [silhouette(labels, i) for i in range(len(xs))]
    print(labels, round(scores[2], 3), round(mean(scores), 3))
p, q = pairs(left), pairs(right)
print(len(p & q), len(p | q))
assert p == pairs('bbbaaa') and len(p | q) == 9
```
```output
aaabbb 0.786 0.831
aabbbb -0.786 0.463
4 9
```
The first partition scores 0.831 on average against 0.463 for the second. These scores reward separation in this metric. A long curved cluster can have distant members along its length, so a compact subdivision can win even if a continuous route matters to the mechanic.
:::

## Compare co-membership {#pairs}

Record the unordered pairs of distinct ride IDs assigned together. For pair sets $P,Q$, the Jaccard similarity is $\lvert P\cap Q\rvert/\lvert P\cup Q\rvert$ when the union is non-empty. Here 6 pairs become 7. Four persist, so agreement is $4/(6+7-4)=4/9$. Renaming every group preserves this result. If both sets are empty, report that there is no positive pair evidence to compare.

## Three separate tests {#protocol}

Change seeds first, holding rows and scales fixed. Then remove a collection day at a time, refit the transformation and groups, and compare only shared IDs. Finally freeze a candidate and evaluate how many future rides its test slots cover. Report the number compared and any noise exclusions. A stable division caused entirely by two firmware versions may tell the team more about data collection than about cycling.

## Exercises {#exercises}

:::: exercise An interior ride {#ex-6-1} ★
For the first partition compute the silhouette of 2.
::: solution
Both neighbours are one unit away. The other group's mean distance is 8. The score is $7/8=0.875$.
```check
same((8-1)/8,0.875)
```
:::
::::

:::: exercise Count the disruption {#ex-6-2} ★★
List the co-memberships lost and gained by moving 3. What fraction of all possible pairs changes?
::: solution
Pairs with 1 and 2 disappear. Pairs with 9, 10 and 11 appear. Five of 15 possible pairs change, giving $1/3$. This denominator also includes pairs separated in both runs.
```check
same(Rational(5,15),Rational(1,3))
```
:::
::::

:::: exercise Audit a selective score {#ex-6-3} ★★★
One setting reports 0.90 over six of ten rides after dropping noise. Another reports 0.80 on all ten. Design a comparison that exposes the trade-off.
::: solution nocheck
Publish coverage of 60% and 100% and the four omitted IDs. Compare the partitions on the shared six using a common distance, recomputing the means if both restricted partitions remain eligible. Separately count uncovered future rides for each plan. A higher score on a selected subset cannot resolve the cost of four exclusions.
:::
::::

## Check yourself {#quiz}

```quiz
? What is $b$ in a three-group problem?
- [ ] Nearest point in another group
- [ ] Distance to the overall mean
- [x] Smaller of the two other-group mean distances
> Average within each candidate group before minimising.

? A rerun swaps labels A and B everywhere. What is the non-empty pair-set similarity?
- [ ] Zero
- [x] One
- [ ] One half
> All co-memberships are preserved.

? Which test measures operational usefulness directly?
- [x] Future rides covered by the fixed replay list
- [ ] Number of optimiser iterations
- [ ] Colour contrast on the chart
> Coverage can be tied to a declared test tolerance.
```
