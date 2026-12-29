---
title: Checking an experiment and revising a conjecture
part: 1
minutes: 75
needs: The Prüfer correspondence and the measurements in Modules 1–2
lead: Independently reproduce the small cases. Then try to break an attractive formula by looking at the first odd diameter where rounding matters.
goals:
  - Compare entire outputs of two small enumerations
  - Locate the first counterexample to a proposed upper bound being attainable
  - Revise a conjecture without overstating the experimental evidence
---

## Make errors visible {#control}

Imagine a generator printing the same tree twice and omitting another. The sum of its counts can still equal $n^{n-2}$. If both trees have the same leaf count and diameter, the table of pairs also survives the mistake.

For a stronger comparison give every labelled tree a common representation. Sort each pair of endpoints and sort the list of edges. Use this tuple as a key and the pair $(f,d)$ as its value. This representation removes irrelevant edge directions and listing order but keeps labels. Two independent calculations should agree on the keys and on every associated value.

::: compute Compare every tree before grouping
The first calculation repeats the decoder and distance method from Module 2. The second tries every edge subset of the right size and computes all distances by a matrix recurrence. At stage $k$ it allows vertex $k$ as one more internal vertex. A shortest path either avoids that vertex internally or splits there into two paths whose internal vertices were already allowed. This proves the update by induction. Infinite distance at the end signals disconnection.
```python
from itertools import product

def decode(n, word):
    degree = [1]*n
    for x in word:
        degree[x] += 1
    edges = []
    for x in word:
        leaf = degree.index(1)
        edges.append((leaf,x))
        degree[leaf] = 0
        degree[x] -= 1
    edges.append(tuple(i for i,d in enumerate(degree) if d == 1))
    return edges

def measure(n, edges):
    adj = [[] for _ in range(n)]
    for x,y in edges:
        adj[x].append(y)
        adj[y].append(x)
    def farthest(s):
        dist = {s: 0}
        queue = [s]
        for u in queue:
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u]+1
                    queue.append(v)
        assert len(dist) == n
        return queue[-1], dist[queue[-1]]
    a, _ = farthest(0)
    _, diameter = farthest(a)
    return sum(len(neighbours) == 1 for neighbours in adj), diameter

from itertools import combinations
from math import inf

def key(edges):
    return tuple(sorted(tuple(sorted(e)) for e in edges))

def matrix_measure(n, edges):
    D = [[0 if i == j else inf for j in range(n)] for i in range(n)]
    for a,b in edges:
        D[a][b] = D[b][a] = 1
    leaves = sum(row.count(1) == 1 for row in D)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                D[i][j] = min(D[i][j], D[i][k] + D[k][j])
    diameter = max(map(max,D))
    return None if diameter == inf else (leaves,diameter)

for n in range(3,7):
    first, second = {}, {}
    for word in product(range(n), repeat=n-2):
        E = decode(n,word)
        assert key(E) not in first
        first[key(E)] = measure(n,E)
    for E in combinations(combinations(range(n),2), n-1):
        stats = matrix_measure(n,E)
        if stats is not None:
            second[key(E)] = stats
    assert first == second
    print(n, len(first), len(set(first.values())))
```
```output
3 3 1
4 16 2
5 125 3
6 1296 4
```
These checks establish agreement on the specified finite range. Both calculations share our conventions about labels and distance in edges. A shared misunderstanding of the question can survive even two different implementations.
:::

## A plausible bound that misses the answer {#guess}

Suppose a tree consists of $f$ equally long arms of length $h$ extending from one centre. Then $d=2h$ and $n-1=fh$. This suggests the candidate maximum

$$
U(f,d)=1+\left\lfloor\frac{fd}{2}\right\rfloor.
$$

The guess is about **attainment**, as well as an upper bound. Examine $d=3$ first. When $f=2$ the guess is four vertices and the three-edge path attains it. When $f=3$ the guess is five vertices, realised by arms of lengths $2,1,1$. At $f=4$ the guess rises to seven. The [seven-vertex table](module_02_EN.html#inverse) has no pair $(4,3)$.

::: example Turn the missing case into a proof nocheck
Take a longest path $a,b,c,e$ of length three. An outside branch can attach only at $b$ or $c$, since either endpoint would allow a longer path. Its height is at most one. Otherwise its tip is at least four steps from the opposite endpoint. Thus all vertices except $b,c$ are leaves, giving $n=f+2$. For four leaves the only possible order is six. Connect two leaves to each end of a single edge to attain six.
:::

## Preserve what survived {#revision}

The counterexample disproves equality with the maximum. It leaves open whether $U$ is an upper bound. Inspect the two middle vertices of the three-edge path. They supply a central edge that gets counted once, while every leaf contributes at most one further edge. For $d=5$ ask whether one central edge plus paths of length at most two gives a similar count.

Write $d=2h+s$ with $s\in\{0,1\}$. The revised guess is $n_{\max}=1+s+fh$. Record two tasks separately. Show that a general tree cannot do better and produce trees attaining the proposed maximum. A further task is to decide whether every integer between the two bounds occurs.

## Exercises {#exercises}

:::: exercise How many comparisons? {#ex-3-1} ★
How many different trees are compared across all four runs?
::: solution
The sum is $3+16+125+1296=1440$. Counting successful cases alone does not account for the disconnected candidates also tested.
```check
same(sum(n**(n-2) for n in range(3,7)),1440)
```
:::
::::

:::: exercise A missed distinction {#ex-3-2} ★★
What could go wrong if you sorted all endpoint labels into one list and used that as a key?
::: solution
This preserves degrees but loses which pairs are adjacent. The paths $0,1,2,3$ and $0,2,1,3$ give identical lists with different edge sets.
```check
same(sorted([0,1,1,2,2,3]),sorted([0,2,2,1,1,3]))
```
:::
::::

:::: exercise A whole family of disagreements {#ex-3-3} ★★★
For odd $d$, by how much does $U$ exceed the revised guess? For which $f\ge2$ do they agree?
::: solution
Substitute $d=2h+1$. Then $U=1+fh+\lfloor f/2\rfloor$. Subtract $2+fh$ to get $\lfloor f/2\rfloor-1$. This is zero exactly for two or three leaves. Testing only these leaf counts would have hidden the discrepancy.
```check
same([f for f in range(2,100) if f//2==1],[2,3])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a sorted edge-list key retain?
- [ ] The order in which edges were generated.
- [x] All labelled adjacencies.
- [ ] Only the degree sequence.
> Sorting discards the arbitrary order while retaining each pair.

? What fails for four leaves and diameter three?
- [x] Seven vertices are attainable.
- [ ] Six vertices are attainable.
- [ ] Seven is an upper bound on the order.
> Every such tree has exactly six vertices.

? Which step remains after constructing an example at a proposed maximum?
- [ ] Relabel the same example repeatedly.
- [ ] Change the definition of diameter.
- [x] Exclude every larger value.
> A feasible example alone gives a lower bound on the maximum.
```
