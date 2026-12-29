---
title: A shortest closed inspection walk
part: 3
minutes: 80
needs: Shortest paths, the handshaking identity and Euler tours
lead: A surveyor must inspect every street and return to the starting junction. Some streets must be repeated. Give a route, calculate its length and prove that no cheaper route exists.
goals:
  - Turn a closed walk into a connected multigraph of even degrees
  - Prove that the minimum extra cost equals a minimum pairing cost
  - Verify a proposed route independently of the search for a lower bound
---

## The streets and the bill {#project}

There are four junctions. Every pair is joined by one two-way street. The table gives the length of one traversal in either direction. Pass through each street at least once and return to $A$. We minimise the total distance. Turning is free.

| Street | $AB$ | $BC$ | $CD$ | $DA$ | $AC$ | $BD$ |
|---|---|---|---|---|---|---|
| Length | 2 | 2 | 1 | 5 | 3 | 4 |

The total street length is 17. Visiting every **vertex** would be a different task. The loop $A,B,C,D,A$ visits all four junctions but misses both diagonal streets. Every vertex has degree three, so [Euler’s criterion](../discrete-mathematics/module_06_EN.html#euler) prevents a closed walk from covering every street exactly once. We need to pay for repetitions.

For a closed walk, replace every traversal by a separate copy of its edge. The resulting **multigraph** can have parallel copies. Every arrival pairs with a departure, including the final arrival and initial departure at $A$, so every degree is even. Conversely any connected choice of edge copies with all degrees even has an Euler tour. The usual proof works because it treats parallel copies as distinct edges.

## What the extra copies must achieve {#pairing}

For a finite connected undirected graph with nonnegative edge lengths, write $O$ for its set of odd-degree vertices. It has even size because the degree sum is twice the edge count. Write $d(u,v)$ for the shortest **weighted** distance, computed by adding edge lengths along paths. A **pairing** of $O$ partitions it into unordered pairs. Its cost is the sum of $d(u,v)$ over those pairs. Pairing the empty set costs zero.

::: theorem The route inspection formula
The minimum length of a closed walk traversing every edge is the total original edge length plus the minimum pairing cost of $O$.
:::

::: proof
**Construct an upper bound.** If the graph has only one vertex and no edges, the walk of length zero already attains the formula. Otherwise choose any pairing. Duplicate the edges along one shortest path for each pair. Each path adds one to the degrees of its endpoints and two to each internal degree. Overlaps cause no problem because we keep all copies. The odd degrees become even, every other degree remains even and the original connected graph remains present. An Euler tour now gives a closed walk with the claimed added cost.

**Prove a lower bound.** Begin with any successful closed walk. Keep one traversal of each street in the base graph and put all additional traversals into a second multigraph $H$. At each vertex the sum of the two degrees is even. Thus the odd vertices of $H$ are exactly $O$.

Each component of $H$ contains an even number of odd vertices. For each component having any, add a temporary hub joined by one temporary edge to each odd vertex in that component. Every degree is now even, including the hub degree. Take an Euler tour starting at the hub. Split it at every return to the hub and discard the temporary edges. The remaining trails pair up the odd vertices, each used as an endpoint once because it had one temporary edge. A trail may pass through another odd vertex internally. This does not change the pairing.

Every such trail costs at least the shortest distance between its endpoints. Components without odd vertices contribute nonnegative additional cost. Therefore the total extra cost is at least the cost of some pairing, hence at least the minimum. The upper construction attains it.
:::

## Resolve the four-junction case {#route}

All four vertices are odd. Check shortest distances before pairing. The 5-unit street from $A$ to $D$ can be bypassed for an **extra** trip by taking $A,C,D$ at cost 4. Likewise $B,C,D$ costs 3 instead of 4. Both long streets still require one traversal for inspection. The three pairing costs are

$$
\begin{aligned}
d(A,B)+d(C,D)&=2+1=3,\\
d(A,C)+d(B,D)&=3+3=6,\\
d(A,D)+d(B,C)&=4+2=6.
\end{aligned}
$$

Duplicate $AB$ and $CD$. One closed walk of total length $17+3=20$ is

$$
A,B,C,D,B,A,C,D,A.
$$

::: compute Check every street and every pairing
The distance update allows one extra intermediate vertex at a time. After processing $k$, the shortest route using only processed intermediate vertices either skips $k$ or splits there into two previously allowed routes. With nonnegative lengths a shortest path needs no repeated vertex. The final check uses the original street lengths for the actual walk.
```python
from collections import Counter
from itertools import pairwise
from math import inf

V = "ABCD"
length = {"AB":2, "BC":2, "CD":1, "AD":5, "AC":3, "BD":4}
def street(a,b):
    return "".join(sorted((a,b)))

def pairing_costs(weights):
    d = {(a,b): 0 if a==b else weights.get(street(a,b),inf)
         for a in V for b in V}
    for k in V:
        for a in V:
            for b in V:
                d[a,b] = min(d[a,b], d[a,k]+d[k,b])
    return [d["A","B"]+d["C","D"], d["A","C"]+d["B","D"],
            d["A","D"]+d["B","C"]]

def verify(walk, weights):
    assert walk[0] == walk[-1] == "A"
    used = Counter(street(a,b) for a,b in pairwise(walk))
    assert set(used) == set(weights)
    total = sum(count*weights[e] for e,count in used.items())
    costs = pairing_costs(weights)
    assert total == sum(weights.values()) + min(costs)
    print("pairings", costs, "total", total)
    print("repeated", sorted(e for e in used if used[e] > 1))

verify("ABCDBACDA",length)
```
```output
pairings [3, 6, 6] total 20
repeated ['AB', 'CD']
```
The enumeration works well for four odd vertices. For $2k$ odd vertices there are $(2k-1)(2k-3)\cdots1$ pairings, since the first remaining vertex can be paired with any other. A larger instance calls for a minimum-weight perfect matching algorithm on the odd vertices with the computed distances as weights.
:::

::: widget name=inspection
Choose a pairing. The drawing highlights the shortest paths used to connect its pairs. An edge label such as $3\times2$ means length 3, used twice in total. Try changing $AB$ from 2 to 7. One shortest route is shown if several tie.
:::

## What to submit {#report}

Change the length of $AB$ to 7. Recompute the shortest distances, list the three pairings, and give a route with matching upper and lower bounds. A reviewer should be able to check your route by tallying the actual streets alone. For your proof, label any repeated path separately from the mandatory inspection of its endpoints' direct street. Compare your answer with Exercise 3.

## Exercises {#exercises}

:::: exercise A graph with two odd vertices {#ex-8-1} ★
A path has consecutive street lengths 2, 5 and 1. How long is the shortest closed inspection walk?
::: solution
Only the endpoints are odd. The unique path between them costs 8, equal to the original length. The minimum is 16. Every edge is a bridge and must be crossed in both directions.
```check
same(2*sum([2,5,1]),16)
```
:::
::::

:::: exercise A different finish {#ex-8-2} ★★
For the original four-junction map, require an inspection walk that starts at $A$ and finishes at $B$. It may revisit either junction along the way. Which vertices must have odd degree in the multigraph of extra copies? What is the minimum total length?
::: solution
The completed multigraph must have odd vertices $A,B$ only. The extra copies must therefore have odd vertices $C,D$. Their shortest connection costs 1. Duplicating $CD$ gives length 18, attained by $A,C,D,A,B,C,D,B$. The lower bound follows from the same pairing proof with the required extra parities.
```check
same(sum([3,1,5,2,2,1,4]),18)
```
:::
::::

:::: exercise A street becomes longer {#ex-8-3} ★★★
Complete the project after changing $AB$ from 2 to 7. Does the original walk remain optimal?
::: solution
The new base length is 22. The shortest $A$–$B$ path goes through $C$ at cost 5. The other distances remain $d(C,D)=1$, $d(A,C)=3$, $d(B,D)=3$, $d(A,D)=4$, $d(B,C)=2$. Every pairing costs 6. Use the original walk but replace its extra $B,A$ by $B,C,A$. The resulting $A,B,C,D,B,C,A,C,D,A$ costs 28. The original walk costs 30, so it is no longer optimal.
```check
same(sum([7,2,1,4,2,3,3,1,5]),28)
same(sum([7,2,1,4,7,3,1,5]),30)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the parity of a vertex’s degree in the extra copies of a closed inspection walk?
- [ ] It is always odd
- [x] It matches its original degree parity
- [ ] It is always even
> The original and added degrees must sum to an even number.

? What cost should be used for pairing two odd vertices?
- [x] Their weighted shortest-path distance
- [ ] Only the length of their direct edge
- [ ] Their combined degrees
> Repeated trips may pass through intermediate vertices.

? What must a walk of claimed optimal cost still demonstrate?
- [ ] It visits each vertex exactly once
- [ ] It avoids every repeated edge
- [x] It returns to the start and covers every required edge
> Matching a cost bound only certifies optimality after feasibility has been checked.
```
