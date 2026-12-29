---
title: Project — choose two journeys to replay
part: 3
minutes: 70
needs: Scaled distances, grouping and evaluation on new data
lead: The workshop can replay exactly two recorded journeys. Choose them before opening the next batch, then decide whether to start a wider trial.
goals:
  - Turn a coverage requirement into an optimisation problem
  - Search all pairs without using future records
  - Report sensitivity and a defensible trial decision
---

## Write the decision rule first {#brief}

Deliver a one-page note to the workshop. Choose **two different recorded loans** from the reference period. Minimise the largest distance from any reference loan to its nearer replay. Break ties by alphabetical pair order. Duration is measured in ten-minute units, distance in kilometres. A later ride counts as covered within a radius of 2, including the boundary. The team requires all four later rides to be covered before expanding. This small trial cannot establish coverage for the wider population.

| Loan | Minutes | Kilometres |
| --- | --- | --- |
| A | 10 | 1 |
| B | 20 | 1 |
| C | 10 | 2 |
| D | 50 | 5 |
| E | 40 | 5 |
| F | 50 | 4 |

## Lock the pair {#fit}

This discrete two-centre problem has $\binom62=15$ possible pairs. Enumerate them. For each candidate $P$ calculate $R(P)=\max_i\min_{p\in P}d(x_i,x_p)$. A and D each cover two other reference rides at distance 1 and themselves at zero. No radius below 1 works because distinct rides are at least one unit apart. This proves the optimal radius before running any code.

Write down the selected IDs, scales, tie rule and radius. A mean-based fit could supply fictional journeys. Optimising average distance could sacrifice one rare ride. Minimising the worst distance from a reference ride to its nearest recorded representative directly captures the workshop's request.

## Open a later batch {#audit}

G, H, I and J arrive in that order. Keep the chosen pair fixed. Assign each to the nearest replay, retaining the distance and any exact tie. Repeat the audit with five and twenty minutes per time unit as stress tests. Only the predeclared ten-minute scale determines this trial's verdict.

::: compute Select, freeze and audit
```python
from itertools import combinations
from math import dist

reference = dict(A=(10,1), B=(20,1), C=(10,2), D=(50,5), E=(40,5), F=(50,4))

def nearest(row, pair, scale):
    def point(x):
        return x[0]/scale, x[1]
    ranked = sorted((dist(point(row), point(reference[k])), k) for k in pair)
    best = ranked[0][0]
    return best, ''.join(k for d,k in ranked if d == best)

def radius(pair):
    return max(nearest(row, pair, 10)[0] for row in reference.values())

r, pair = min((radius(p), p) for p in combinations(sorted(reference), 2))
print(pair, r)
assert pair == ('A', 'D') and r == 1

later = dict(G=(20,4), H=(20,2), I=(40,4), J=(10,3))
for scale in (10, 5, 20):
    audit = {k: nearest(row, pair, scale) for k, row in later.items()}
    count = sum(d <= 2 for d, ids in audit.values())
    print(scale, count, [(k, ids, round(d, 3)) for k, (d, ids) in audit.items()])
    if scale == 10:
        assert count == 3 and audit['G'][1] == 'AD'
```
```output
('A', 'D') 1.0
10 3 [('G', 'AD', 3.162), ('H', 'A', 1.414), ('I', 'D', 1.414), ('J', 'A', 2.0)]
5 1 [('G', 'A', 3.606), ('H', 'A', 2.236), ('I', 'D', 2.236), ('J', 'A', 2.0)]
20 4 [('G', 'D', 1.803), ('H', 'A', 1.118), ('I', 'D', 1.118), ('J', 'A', 2.0)]
```
G takes 20 minutes over 4 km. It is equally far from both replays at the declared scale, with squared gaps $1+9=9+1=10$. H and I are each $\sqrt2$ from their replay, and J is exactly 2 away. The count is three out of four, so defer expansion. At twenty minutes per unit G would pass. Choosing that setting after seeing the misses would turn the audit into tuning.
:::

## Hand over the evidence {#memo}

Include the reference table, selected IDs, worst reference distance, four audit distances and decision in the note. Add one limitation and one follow-up. A useful follow-up is to request another independent collection window containing fast, longer rides. Ask whether matching time and distance actually matches bench load. Until that is checked, describe the result as feature coverage. Store the original audit as development evidence if G informs the next design.

A concise decision paragraph could read as follows.

> Keep the trial at its present size. A and D cover the reference rides within one unit. At the agreed scale, three of four later rides pass. G lies 3.162 units from both replays. Doubling the time unit would raise coverage to four, while halving it would leave only J covered. Retain the original scale until the workshop checks the trade-off on the stand.

## Exercises {#exercises}

:::: exercise A strict tolerance {#ex-7-1} ★
How does replacing “at most 2” with “below 2” change the original verdict and coverage?
::: solution
J no longer passes. Only H and I remain, giving 50% instead of 75%. Expansion is still deferred.
```check
same(Rational(2,4)*100,50)
```
:::
::::

:::: exercise Find G's threshold {#ex-7-2} ★★
For $u\ge10$ minutes per unit, find the smallest $u$ at which the fixed pair covers G.
::: solution
A differs by 3 km, already too much. D differs by 30 minutes and 1 km. Solve $(30/u)^2+1\le4$ to get $u\ge10\sqrt3$. The threshold measures sensitivity. The team still needs a practical reason to change the scale.
```check
same((30/(10*sqrt(3)))**2+1,4)
```
:::
::::

:::: exercise Would more old slots help? {#ex-7-3} ★★★
At the declared scale can any number of replays chosen from the six reference records cover G? Propose a new test if the answer is negative.
::: solution
The squared distances in alphabetical order are 10, 9, 5, 10, 5 and 9. Even the nearest exceeds the squared tolerance 4. Request new candidate rides near G and reselect under an agreed slot budget. Use a later untouched batch for evaluation.
```check
same([(2-x)**2+(4-y)**2 for x,y in [(1,1),(2,1),(1,2),(5,5),(4,5),(5,4)]],[10,9,5,10,5,9])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which constraint forces real replays?
- [ ] The scale of ten minutes
- [x] Select centres from recorded IDs
- [ ] A Euclidean distance
> The candidate set contains only recorded loans.

? Why keep G in the denominator?
- [ ] It is nearest to A alone
- [ ] Ties always pass
- [x] The trial evaluates every later ride, including ties
> An ambiguous nearest ID does not erase a measured distance.

? Which statement belongs in the note?
- [x] Three of four later rides met the fixed tolerance
- [ ] All future loads are covered
- [ ] The workshop has exactly two natural ride types
> The result describes this batch under a specific metric.
```
