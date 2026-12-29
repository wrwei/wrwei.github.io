---
title: When does an edge count certify a tree?
part: 3
minutes: 70
needs: Modules 3 and 7. No graph theory is assumed.
lead: Find a counterexample, repair the theorem and prove both directions using a growing connected subgraph.
goals:
  - Test whether a numerical condition suffices
  - Prove a construction preserves an invariant
  - Connect an algorithm to both directions of a theorem
---

## Four stations and three tracks {#counterexample}

A planner proposes a quick audit. “There are four stations and three tracks. We must have a connected network with no redundant track.” Draw the stations $A,B,C,D$. Try the edges $AB,BC,CA$. All three tracks are accounted for. Station $D$ is stranded.

::: definition The objects under discussion
A **finite simple undirected graph** consists of a finite vertex set and a set of unordered pairs of distinct vertices called edges. A **path** is a sequence of distinct vertices with successive vertices joined by edges. A path of length zero is allowed. A graph is **connected** if every pair of vertices can be joined by a path.

A **connected component** consists of a vertex and all vertices reachable from it, together with the edges between them. An isolated vertex forms a component on its own.

A **cycle** is a closed route with at least three edges, repeating only its starting vertex at the end. A **tree** is a nonempty connected graph with no cycles.
:::

Our example has both an isolated vertex and a cycle. The count alone hides both problems. Restore one missing hypothesis.

::: theorem
For a finite simple undirected graph with $n\ge1$ vertices, the following are equivalent.

1. The graph is a tree.
2. The graph is connected and has exactly $n-1$ edges.
:::

## Grow a smaller network {#construction}

Both statements give connectedness. Start with a single vertex and no edges. As long as an unchosen vertex remains, take a path in the original graph from a chosen vertex to an unchosen one. Its first edge that leaves the chosen set supplies one new vertex. Add just that edge and vertex.

::: keyidea
After each step the selected graph is connected and has no cycles. Such a property, preserved through successive changes, is called an **invariant**.
:::

The first vertex satisfies the invariant. A new vertex is attached to the connected part, so it can reach all the previous vertices. A new cycle would have to pass through the new vertex. A cycle needs two edges there and we added only one. This proves the step by induction.

The number of unchosen vertices decreases by one each time. After $n-1$ steps we have a **spanning tree** using all vertices and $n-1$ original edges. This includes the case $n=1$, with no steps at all.

## Finish the two implications {#finish}

::: proof
**Tree implies the count.** Suppose an original edge was left over. Its endpoints are joined by a path in the spanning tree. That path must have at least two edges because our graph has no parallel edges. Closing the path with the unused edge produces a cycle in the original graph, contradicting the tree assumption. Thus every edge was used.

**Connectedness and the edge count imply that the graph is a tree.** Our construction already used $n-1$ distinct edges. That is the entire edge set. Hence the original graph is the spanning tree we constructed.
:::

## Try every four-station design {#lab}

::: compute Reachable vertices
The program chooses three of the six possible edges. Starting from station 0, it repeatedly adds vertices reachable by one more edge. A pass with no growth means the reached set has no edge leading out of it. Predict how many designs fail.
```python
from itertools import combinations

def connected(edges):
    seen = {0}
    while True:
        new = {v for edge in edges if seen.intersection(edge)
               for v in edge} - seen
        if not new:
            return len(seen) == 4
        seen.update(new)

edges = list(combinations(range(4), 2))
designs = list(combinations(edges, 3))
print(len(designs), sum(connected(g) for g in designs))
```
```output
20 16
```
There are four failing designs, one for each choice of isolated station. To see that this exhausts them, two components of size two can supply at most two edges. A disconnected design with three edges must put all three on the other three vertices. This explains the count independently of the code.
:::

::: widget name=stations
Change exactly one track in the initial triangle so the total stays at three and D becomes reachable. Blue stations are reachable from A. The display scans AB, BC, AC, AD, BD, CD in order and marks an edge as extra if the earlier kept edges already join its endpoints.
:::

## Write up the result {#project}

Prepare a one-page argument for a colleague who accepts the planner's claim. Begin with the counterexample. State your repaired theorem, prove the invariant and mark the exact place where connectedness enters. Then change one hypothesis and try to extend the theorem. The last exercise gives one direction for investigation.

## Exercises {#exercises}

:::: exercise The smallest case {#ex-8-1} ★
Does one vertex with no edges satisfy both statements?
::: solution nocheck
Yes. A length-zero path connects the vertex to itself. There is no cycle and $0=1-1$.
:::
::::

:::: exercise One more edge {#ex-8-2} ★★
Suppose a connected simple graph has $n\ge1$ vertices and $n$ edges. Prove that at least one edge can be removed without disconnecting it.
::: solution nocheck
The construction selects $n-1$ edges connecting all vertices. Remove the one unselected edge. Every path in the selected tree remains available.
:::
::::

:::: exercise A forest {#ex-8-3} ★★★
A graph on $n$ vertices has no cycles and has $c$ connected components, counting isolated vertices. Show that it has $n-c$ edges.
::: solution nocheck
Each component is a tree. Write $n_i$ for the size of component $i$. Its edge count is $n_i-1$. Summing over the components counts every edge once and gives $\sum_i(n_i-1)=n-c$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which example refutes the count-only test?
- [ ] A path through four vertices
- [x] A triangle and an isolated vertex
- [ ] Four isolated vertices
> The triangle example has three edges and four vertices but is disconnected.

? Why can a new edge always be found before the construction ends?
- [x] A path crosses from the chosen set to an unchosen vertex
- [ ] Every vertex has at least two neighbours
- [ ] Vertex labels are distinct
> Connectedness guarantees the path and hence its first crossing.

? What prevents a new cycle in a construction step?
- [ ] The original graph has an even number of vertices
- [ ] The starting vertex is fixed
- [x] The new vertex has just one selected edge
> A cycle through the new vertex would need two incident edges.
```
