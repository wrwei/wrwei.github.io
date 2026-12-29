---
title: Minimum spanning trees and disjoint sets
lead: Connect four field stations by cable. Each link is paid for once, no matter how many messages cross it.
part: 2
minutes: 55
needs: Undirected graphs, trees and sorting
goals:
  - Distinguish a connection budget from a path budget
  - Justify Kruskal’s greedy choice by an exchange
  - Bound the cost of finding a component representative
---

## Which total are we minimising? {#objective}

For a connected undirected graph a **spanning tree** joins every vertex and has no cycle. With $n$ vertices it uses $n-1$ edges. Indeed, starting from $n$ isolated components, every added tree edge merges two components and the final count is one. If installation costs are nonnegative, removing a cycle edge cannot raise the total and preserves connectivity. Some cheapest connected network is therefore a tree.

Take a triangle with $AB=2, BC=2, AC=3$. Use these numbers for both installation cost and travel time. A cheapest tree costs 4, using AB and BC. The fastest paths from A use AB and AC, costing 5 to install. A shorter A–C trip may require a larger installation budget.

## Why the cheapest crossing works {#exchange}

Kruskal’s algorithm scans edges in nondecreasing order, keeping an edge exactly when it joins different components. Suppose some minimum tree contains the edges already kept. Let $e$ be the next accepted edge and $S$ the current component of one endpoint. No cheaper edge crosses from $S$ to its complement. By the time a cheaper edge was processed, its endpoints either already shared a component or were merged by that edge. Components never split.

If the tree omits $e$, adding it creates a cycle. On the old path between its endpoints some edge $f$ crosses this same cut. No previously kept edge does. Remove $f$ to recover a tree containing all choices, with no cost increase. This preserves the induction hypothesis even under ties.

## A forest behind the forest {#components}

Represent each disjoint set by parent pointers leading to a root. Join roots by attaching the smaller tree to the larger. Whenever a node gains a level, its component at least doubles in size. Its depth is therefore at most $\lfloor\log_2 n\rfloor$. The pointer edges serve bookkeeping and need not be physical cables.

::: compute Try the triangle before connecting the fourth station
```python
edges = [(3,'A','C'), (2,'A','B'), (2,'B','C'),
         (5,'A','D'), (4,'C','D')]
parent = {v:v for v in 'ABCD'}
size = dict.fromkeys(parent, 1)
def find(u):
    while parent[u] != u:
        u = parent[u]
    return u
chosen = []
for w, u, v in sorted(edges):
    a, b = find(u), find(v)
    if a == b:
        print('skip', u+v)
        continue
    if size[a] < size[b]:
        a, b = b, a
    parent[b] = a
    size[a] += size[b]
    chosen.append((w,u,v))
print(chosen, sum(w for w,u,v in chosen))
assert len(chosen) == len(parent)-1
```
```output
skip AC
skip AD
[(2, 'A', 'B'), (2, 'B', 'C'), (4, 'C', 'D')] 8
```
:::

The scan refuses AC because A and C already share a root. On a disconnected graph the scan returns a minimum spanning forest, and the final assertion for a single tree fails. Sorting $m$ edges and doing two finds per edge costs $O(n+m\log(m+1)+m\log(n+1))$ including initialisation, assuming constant-time dictionary operations and comparisons.

## Exercises {#exercises}

:::: exercise A cheaper cable {#ex-5-1} ★
Reduce AD to 1. Find the new tree.
::: solution
AD, AB and BC join all stations without a cycle at cost $1+2+2=5$.
```check
cost = {'AC':3, 'AB':2, 'BC':2, 'AD':1, 'CD':4}
same(sum(cost[e] for e in ('AD', 'AB', 'BC')), 5)
```
:::
::::

:::: exercise Equal weights {#ex-5-2} ★★
Consider just A, B and C. Which trees minimise cost if all three links cost 2?
::: solution nocheck
Any two form a tree of cost 4. A different tie order may change the chosen links without changing the optimum.
:::
::::

:::: exercise A certificate of non-optimality {#ex-5-3} ★★★
An edge outside a proposed spanning tree is lighter than the heaviest edge on the tree path between its endpoints. What follows?
::: solution nocheck
Adding the missing edge creates a cycle containing that heavier edge. Deleting the latter yields a strictly cheaper spanning tree. The two edges and the path certify failure.
:::
::::

## Check yourself {#quiz}

```quiz
? What makes Kruskal skip an edge?
- [ ] Equal weights
- [x] Equal representatives
- [ ] A large vertex degree
> The endpoints are already connected.

? Which count drops upon each accepted edge?
- [ ] Vertices
- [ ] Chosen edges
- [x] Components
> Exactly two components become one.

? What justifies the depth bound?
- [x] Size doubling when depth grows
- [ ] Distinct weights
- [ ] Distances from A
> Each smaller component joins one at least as large.
```
