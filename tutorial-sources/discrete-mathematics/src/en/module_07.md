---
title: Matching people to places
part: 3
minutes: 60
needs: Modules 3 and 6
lead: Rescue a failed greedy assignment and prove Hall’s criterion by tracing where a free applicant can move.
goals:
  - Model choices with a bipartite graph
  - Increase a matching along an alternating path
  - Prove that a failed search exposes a shortage
---

## A greedy choice leaves Bo without a shift {#choices}

Three people need separate shifts. Ana can take shifts 1 or 2, Bo only 1, and Chi either 2 or 3. Giving Ana the first available shift leaves Bo stranded. Move Ana to shift 2 and give Bo shift 1. Chi can then take shift 3.

A **bipartite graph** separates vertices into left and right sets $L,R$ with edges running only between the two sets. Applicants form $L$ and shifts form $R$. An edge represents an acceptable choice. A **matching** is a set of edges sharing no endpoints. We want one incident matching edge at every left vertex.

## A necessary count {#hall}

For $S\subseteq L$ let $N(S)$ be all shifts acceptable to at least one applicant in $S$. Each person in $S$ must occupy a different shift there. This gives the necessity half of the following theorem.

::: theorem Hall’s marriage theorem
In a finite bipartite graph a matching covering $L$ exists if and only if

$$
|N(S)|\ge |S|\quad\text{for every }S\subseteq L.
$$
:::

Checking only $S=L$ misses local shortages. If Ana and Bo can each take only shift 1, and Chi can take any shift, all three shifts still appear. The pair Ana and Bo has only one neighbour.

## Following the chain {#augment}

Start at an unmatched applicant $u$. Travel from left to right along edges **outside** the matching and from right to left along **matched** edges. Record the first route to each visited vertex. If you reach an unused shift, the resulting simple path starts and ends with an unmatched edge. Exchange matched and unmatched edges along this path.

Each internal vertex gives up one partner and gains one. The two endpoints gain a partner each. The result is a matching with one more edge. In the opening example the path is Bo, 1, Ana, 2. This is an **augmenting path**.

::: proof Sufficiency
Choose a matching of largest possible size, which exists because the graph is finite. If an applicant $u$ is unmatched, search from $u$ as above. No unused shift can be reached, since that would increase the matching.

Let $S$ be the reached applicants and $T$ the reached shifts. Every shift in $T$ has its matched partner in $S$. Every applicant in $S$ except $u$ arrived by that partner edge. Thus $|S|=|T|+1$.

Also $T=N(S)$. From a reached applicant all unmatched edges are available, and their matched edge, if present, leads to a shift already visited. Conversely all reached shifts came from reached applicants. Hence $|N(S)|=|S|-1$, contradicting Hall’s condition. All applicants must be matched.
:::

::: compute Find a small certificate of failure
Enumerate subsets in increasing order of size. For small problems the first failed inequality gives a short explanation. For $m$ applicants there are $2^m$ subsets. The next lesson uses paths to avoid enumerating them.
```python
from itertools import combinations

def shortage(choices):
    for size in range(1, len(choices)+1):
        for group in combinations(choices, size):
            slots = set().union(*(choices[p] for p in group))
            if len(slots) < size:
                return group, sorted(slots)
    return None

print(shortage({"Ana":{1, 2}, "Bo":{1}, "Chi":{2, 3}}))
print(shortage({"Ana":{1}, "Bo":{1}, "Chi":{1, 2, 3}}))
```
```output
None
(('Ana', 'Bo'), [1])
```
None means that all the inequalities passed. Hall’s theorem then guarantees a full assignment even though this program never constructed one.
:::

## Exercises {#exercises}

:::: exercise Distinct slots {#ex-7-1} ★
Two people each accept shifts 1 and 2. How many assignments cover both?
::: solution
There are two choices for the first person and one remaining for the second, giving two assignments.
```check
same(2*1,2)
```
:::
::::

:::: exercise A hidden shortage {#ex-7-2} ★★
Four people list $\{1,2\},\{1,2\},\{1,2\},\{3,4\}$ respectively. Why can no matching cover all four?
::: solution nocheck
The first three have only two distinct neighbours, so their set violates Hall’s condition. Two of the first three and the fourth can be matched, so the best size is three.
:::
::::

:::: exercise Regular bipartite graphs {#ex-7-3} ★★★
Suppose every vertex in a finite bipartite graph has degree $d>0$. Prove that some matching covers every vertex.
::: solution nocheck
Counting edges from each side gives $d|L|=d|R|$. For $S\subseteq L$, the $d|S|$ incident edges end in $N(S)$, whose total degree is $d|N(S)|$. Thus $|S|\le|N(S)|$. Hall gives a matching covering $L$, and equal side sizes force it to cover $R$.
:::
::::

## Check yourself {#quiz}

```quiz
? What is forbidden within a matching?
- [x] Two edges with a common endpoint
- [ ] Two edges with distinct endpoints
- [ ] Unused vertices
> A vertex may have at most one partner.

? What does flipping an augmenting path do to the size?
- [ ] Doubles it
- [ ] Leaves it unchanged
- [x] Increases it by one
> The path has one more unmatched edge than matched edges.

? Which subsets are tested by Hall’s condition?
- [ ] Only singletons
- [x] Every subset of the left side
- [ ] Only the full left side
> An intermediate group can be short of choices even when the whole side has enough.
```
