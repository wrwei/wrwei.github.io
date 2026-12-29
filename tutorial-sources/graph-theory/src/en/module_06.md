---
title: Greedy colouring and the five-colour theorem
part: 2
minutes: 75
needs: Bipartite graphs, induction and the planar edge bound of Module 5
lead: A greedy algorithm can spend six colours on a graph that needs only two. Find a better ordering, then prove that five colours always suffice for a planar graph by changing a colouring already in place.
goals:
  - Separate the number of colours used from the minimum needed
  - Convert a bound on minimum degree into a colouring algorithm
  - Use a two-colour component swap in a planar proof
---

## Order matters {#greedy}

A **proper colouring** assigns a colour to every vertex with different colours at the two ends of each edge. The **chromatic number** $\chi(G)$ is the fewest colours in such a colouring. A working schedule gives an upper bound. Any set of $k$ pairwise adjacent vertices, a **clique**, gives a lower bound of $k$. These bounds can differ. A five-cycle contains no triangle, yet [odd parity](module_01_EN.html#odd) forces at least three colours.

Fix an order. At each vertex use the smallest positive integer not used by any already coloured neighbour. With maximum degree $\Delta$, this **greedy** rule never needs more than $\Delta+1$ colours. It can use all of them even if a much better colouring exists.

::: example A crown graph nocheck
Use vertices $a_1,\ldots,a_k$ and $b_1,\ldots,b_k$. Join $a_i$ to $b_j$ exactly when $i\ne j$. For $k\ge2$ the graph has an edge and is bipartite, so its chromatic number is two. Process $a_1,b_1,a_2,b_2,\ldots$ instead. The first pair are nonadjacent and both receive colour 1. When pair $i$ arrives, each member sees the opposite member of every earlier pair. By induction these earlier neighbours display all colours $1,\ldots,i-1$. Members of pair $i$ are nonadjacent, so both take colour $i$.
:::

::: compute Same graph, different schedules
```python
k = 6
left = [f"a{i}" for i in range(k)]
right = [f"b{i}" for i in range(k)]
edges = [(left[i],right[j]) for i in range(k) for j in range(k) if i != j]
adj = {v:set() for v in left+right}
for u,v in edges:
    adj[u].add(v)
    adj[v].add(u)

def greedy(order):
    colour = {}
    for v in order:
        used = {colour[w] for w in adj[v] if w in colour}
        c = 1
        while c in used:
            c += 1
        colour[v] = c
    assert all(colour[u] != colour[v] for u,v in edges)
    return colour

for order in [[v for pair in zip(left,right) for v in pair], left+right]:
    result = greedy(order)
    print(max(result.values()), [result[v] for v in order])
```
```output
6 [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]
2 [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2]
```
A verified colouring with six colours shows only that six suffice. The second ordering and the presence of an edge settle the actual minimum.
:::

## Choose the last vertex first {#degeneracy}

Suppose every nonempty subgraph of $G$ contains a vertex of degree at most $d$ within that subgraph. Such a graph is called **$d$-degenerate**. Repeatedly remove a vertex of current degree at most $d$. Now colour in reverse removal order. At the moment a vertex is put back, its already coloured neighbours were precisely its remaining neighbours when it was removed. Thus at most $d$ colours are forbidden and $d+1$ suffice.

Every nonempty planar simple graph has a vertex of degree at most five. Take any connected component. If it has fewer than three vertices this is immediate. Otherwise the [planar bound](module_05_EN.html#bounds) gives average degree $2m/n\le6-12/n<6$ within it. The same argument works for every subgraph because erasing vertices or edges preserves planarity. This proves a six-colour bound and gives a way to find the colouring.

## Exchange two colours on one component {#swap}

In any proper colouring, keep just the vertices coloured $i$ or $j$ and all edges between them. Pick one connected component of this induced subgraph and exchange the two colours on the whole component. Every internal edge still has different colours. An edge from that component to a vertex outside it cannot end at colour $i$ or $j$, since then that vertex would belong to the component. The exchange preserves properness. Such a two-colour component is called a **Kempe chain**, even if it branches.

::: theorem Five-colour theorem
Every finite simple planar graph admits a proper colouring with at most five colours.
:::

::: proof
Induct on the vertex count, beginning with the empty graph. Choose a vertex $v$ of degree at most five and colour $G-v$ with five available colours by induction. If any colour is missing among the neighbours of $v$, give it to $v$. The only remaining case has five neighbours with five different colours.

Fix a plane drawing of $G$ and list those neighbours in cyclic order around $v$ as $v_1,\ldots,v_5$. Rename colours so that $v_i$ has colour $i$. In the colouring of $G-v$, are $v_1$ and $v_3$ connected using only colours 1 and 3? If they are in different components, exchange 1 and 3 in the component containing $v_1$. Now neither neighbour uses 1 and no other neighbour changed. Assign 1 to $v$.

Otherwise choose a simple path of colours 1 and 3 from $v_1$ to $v_3$. Add the two edges through the still uncoloured $v$. This forms a simple closed curve. The edges from $v$ towards $v_2$ and $v_4$ leave on opposite sides by the cyclic order. They cannot cross the curve again, so $v_2$ and $v_4$ lie on opposite sides.

A path using only colours 2 and 4 in $G-v$ cannot meet any vertex of the curve, and the plane drawing forbids an edge crossing. By the [separation property](module_05_EN.html#faces) no such path joins $v_2$ to $v_4$. Exchange 2 and 4 in the component containing $v_2$ and use the newly available colour 2 for $v$. This completes the induction.
:::

The proof gives an upper bound. It does not exhibit a graph that needs five colours. The sharper four-colour theorem requires a different proof. The key here was making one exchange, after locating two neighbours in separate components in the **current** colouring.

## Exercises {#exercises}

:::: exercise An ordering for forests {#ex-6-1} ★
Prove the greedy rule uses at most two colours on a forest if each parent comes before its children.
::: solution nocheck
Root every tree. A nonroot vertex has only its parent as a possible earlier neighbour because every tree edge joins a parent to a child. At most one colour is forbidden. Roots have no earlier neighbour.
:::
::::

:::: exercise The cost of a poor order {#ex-6-2} ★★
In a crown graph with $k=8$ pairs, how many edges and colours does the interleaved example give? Can this graph be planar?
::: solution
There are $8(7)=56$ edges on 16 vertices. The order uses eight colours, although two suffice. This graph is connected since any two vertices on one side have a common neighbour and all vertices have neighbours. A planar bipartite graph here would have at most $2(16)-4=28$ edges. Hence this one is nonplanar.
```check
same([8*7,2*16-4],[56,28])
```
:::
::::

:::: exercise Why exchange the entire component? {#ex-6-3} ★★★
On a path with vertex colours $1,3,1,2$ in order, try exchanging colours 1 and 3 at just the first two vertices. Which vertices must be swapped to exchange colours 1 and 3 on the whole component containing the first vertex?
::: solution nocheck
The partial swap yields $3,1,1,2$, with equal colours on the middle edge. The first three vertices form the 1–3 component. Exchanging throughout it gives $3,1,3,2$, which is proper.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a proper colouring with seven colours prove?
- [ ] $\chi(G)=7$
- [ ] $\chi(G)\ge7$
- [x] $\chi(G)\le7$
> An explicit solution bounds the minimum from above.

? Why reverse the removal order?
- [ ] Every vertex originally had degree at most five
- [x] The neighbours remaining at deletion are the ones already coloured at reinsertion
- [ ] The graph becomes bipartite
> The degree bound applies to the smaller graph at each step.

? What blocks the path of colours 2 and 4 in the last case?
- [x] A separating cycle whose vertices are unavailable to that path
- [ ] The absence of all vertices of colour 4
- [ ] The number of faces being odd
> The cyclic order puts the two endpoints on opposite sides of the simple closed curve.
```
