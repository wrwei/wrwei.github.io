---
title: Degrees, walks and Euler tours
part: 3
minutes: 50
needs: Module 1 and the ideas of a vertex and an edge
lead: Use the ends of edges to test whether a street inspector can travel every street once and return home.
goals:
  - Derive the handshaking identity by double counting
  - Explain the even-degree obstruction
  - Construct a tour by splicing closed trails
---

## Counting incidences {#handshake}

A town has junctions $A,B,C,D,E$. Streets join $AB,BC,CA,AD,DE,EA$. This is a finite undirected graph with two triangles meeting at $A$. The **degree** of a vertex counts the edges incident with it. The five degrees here are $4,2,2,2,2$.

Count pairs $(v,e)$ where $v$ is an endpoint of $e$. Counting at each vertex and then at each edge gives the handshaking identity for graphs without loops.

$$
\sum_{v\in V}\deg(v)=2|E|.
$$

The degree sum is even. Removing every even summand leaves an even sum of odd integers, so an even number of vertices must have odd degree. This conclusion does not require connectedness.

## A route using each street once {#euler}

A **walk** follows consecutive edges. A **trail** never repeats an edge, though vertices may repeat. An **Euler tour** is a closed trail using every edge. From now on assume a finite connected undirected graph with at least one edge and no loops.

::: theorem
An Euler tour exists exactly when every vertex has even degree.
:::

::: proof
In a tour, pair each arrival with the next departure, including the final arrival with the first departure. The incident edges at every vertex are paired, giving even degree.

Conversely suppose all degrees are even. Start anywhere and keep taking unused edges until stuck. At any vertex other than the start, an unpaired arrival leaves at least one departure available. Thus the trail can end only back at its start. Deleting the used edges leaves every remaining degree even.

If an edge remains, some vertex on the trail is incident with an unused edge. Otherwise the vertices on the trail would be separated from every unused edge, contradicting connectedness of the original graph. Start another closed trail there and insert it into the first one. Each insertion uses more edges, so finitely many insertions finish the tour.
:::

::: example Two triangles nocheck
Starting at $B$, we might close $B,C,A,B$ before exploring the second triangle. Insert $A,D,E,A$ at the visit to $A$. The route becomes $B,C,A,D,E,A,B$. Returning to the starting point early need not be a mistake.
:::

::: compute Check a proposed route
Sort the endpoints of each edge to forget direction. A multiset comparison checks that every required street appears with the right multiplicity. A set comparison alone could miss a repeated street.
```python
from collections import Counter
from itertools import pairwise

streets = ["AB", "BC", "CA", "AD", "DE", "EA"]
def edges(pairs):
    return Counter(tuple(sorted(e)) for e in pairs)

def tour(route):
    return (route[0] == route[-1]
            and edges(pairwise(route)) == edges(streets))

print(tour("BCADEAB"))
print(tour("BCADEABCADEAB"))
```
```output
True
False
```
Try following the same tour twice, recording the shared endpoint only once at the join. The set of streets still matches, but every multiplicity doubles.
:::

## Exercises {#exercises}

:::: exercise Check a degree list {#ex-6-1} ★
Can a graph have degrees $3,3,2,2,1$?
::: solution
No. Their sum is 11, which cannot equal twice an integer edge count.
```check
same(sum([3,3,2,2,1]),11)
```
:::
::::

:::: exercise Why connectivity? {#ex-6-2} ★★
Give a graph with all degrees even and no Euler tour.
::: solution nocheck
Take two disjoint triangles. Every degree is 2. A single walk cannot move between the two components.
:::
::::

:::: exercise An open route {#ex-6-3} ★★★
Suppose exactly two vertices of a connected graph have odd degree. Prove there is a trail using every edge from one odd vertex to the other.
::: solution nocheck
Join the odd vertices by a two-edge path through a new vertex. All degrees are now even. In a tour the two new edges occur consecutively in cyclic order since the new vertex has degree 2. Remove those edges and read the remaining trail from one endpoint of the gap to the other.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the degree sum for seven undirected edges?
- [ ] 7
- [ ] 28
- [x] 14
> Each edge contributes two ends.

? What may an Euler tour revisit?
- [ ] Edges
- [x] Vertices
- [ ] Neither vertices nor edges
> A trail uses each edge at most once but may repeat vertices.

? Which fact permits splicing another closed trail?
- [x] The remaining degrees are even
- [ ] The graph has no cycles
- [ ] All unused edges touch the original start
> Removing a closed trail removes pairs of incident edges at each visited vertex.
```
