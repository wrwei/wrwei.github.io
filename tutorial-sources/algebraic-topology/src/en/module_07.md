---
title: Homology over the two-element field
part: 3
minutes: 85
needs: Chain boundaries, kernels, ranks and quotients
lead: A triangular loop can survive as a cycle even when a tile fills its interior. Pass to a quotient to count the independent cycles that remain after all fillings are allowed.
goals:
  - Construct homology as a quotient and interpret its zero class
  - Compute Betti numbers by ranks over the correct field
  - Prove the component formula and find a graph cycle basis
---

## Which cycles count as the same? {#quotient}

For a finite simplicial complex $K$ and coefficients in $\mathbb F_2$, put

$$
Z_k=\ker\partial_k,\qquad B_k=\operatorname{im}\partial_{k+1}.
$$

The [boundary identity](module_06_EN.html#boundary) gives $B_k\subseteq Z_k$. We can therefore take the quotient vector space called the **simplicial homology** in degree $k$.

$$
H_k(K;\mathbb F_2)=Z_k/B_k.
$$

An element is a coset $z+B_k$ with $z$ a cycle. The class of $z$ is zero exactly when $z$ is a boundary. Two cycles $z,z'$ give the same class exactly when $z+z'$ bounds, since subtraction equals addition. Replacing representatives by adding boundaries changes their sum by another boundary. Thus addition of classes is well defined.

For the triangular outline, $ab+bc+ac$ is a nonzero cycle. There are no two-simplices, so it cannot be a boundary. Once we fill the triangle it becomes $\partial_2(abc)$. The chain is unchanged, but its class now vanishes.

## From boundary ranks to Betti numbers {#rank}

Let $c_k$ be the number of $k$-simplices and $r_k$ the rank of $\partial_k$ over $\mathbb F_2$. Use zero for absent dimensions and set $r_0=0$. The **Betti number** for this coefficient field is $\beta_k=\dim H_k(K;\mathbb F_2)$.

$$
\beta_k=c_k-r_k-r_{k+1}.
$$

Rank–nullity gives $\dim Z_k=c_k-r_k$. To see why the quotient removes $r_{k+1}$ dimensions, extend a basis of $B_k$ to one of $Z_k$. The added vectors give a basis of classes. They span since the old basis vanishes in the quotient. Any relation among their classes would express a combination of added vectors in terms of the old basis, contradicting independence unless all coefficients vanish.

::: example A square with two possible fillings
Use four vertices and the edges $ab,bc,cd,ad,ac$. The first four form the outer square. The boundary matrix on edges has rank three, proved below. The graph alone has $\beta_1=5-3=2$. Adding triangle $abc$ makes $r_2=1$, so $\beta_1=1$. Adding $acd$ as well makes $r_2=2$, since each triangle has an exterior edge unique to it. Now $\beta_1=\beta_2=0$.
```check
same(5-3,2)
same(5-3-1,1)
same(5-3-2,0)
```
:::

::: widget name=square-cycles
Choose the filled faces and two cycles $A,B$ on the same five edges. Predict whether their classes agree before adding a face. Shading marks available faces and thick lines mark selected edges. The third picture adds the two chains over $\mathbb F_2$.
:::

Start with $A$ the outer square and $B$ the outline of $acd$. The edges $ad,cd$ cancel, so $A+B=ab+bc+ac$. Filling $abc$ makes this sum a boundary, even though neither $A$ nor $B$ bounds, since no available face uses $ad$. Filling both faces makes both classes zero. Compare with $B=0$ to test whether $A$ itself bounds.

## Degree zero counts components {#components}

::: theorem Components and cycles
Let the graph of vertices and edges of $K$ have $V$ vertices and $c$ connected components, including isolated vertices. Then $r_1=V-c$ and $\beta_0=c$. For a graph with $E$ edges and no higher simplices, $\beta_1=E-V+c$.
:::
::: proof
Map a zero-chain to the list of its coefficient sums in each component. This map to $\mathbb F_2^c$ is onto by choosing one vertex per component. Every edge boundary maps to zero because its two ends lie in the same component.

Conversely, a zero-chain in the kernel has an even number of selected vertices in each component. Pair them within each component. Join each pair by an edge path, add the corresponding one-chains and take the boundary. Interior vertices cancel, leaving exactly the selected vertices. Thus the kernel equals $B_0$. Rank–nullity gives $\dim B_0=V-c$ and the formulas follow.
:::

A straight segment inside a simplex joins any point of the simplex to any of its vertices. The simplices for different graph components form disjoint closed subcomplexes and there are only finitely many, so each is also open in $|K|$. Thus the graph components give precisely the path components of the realisation.

In each graph component, begin at a vertex and add one edge to a new vertex at a time. If any vertex is missing, a path to it supplies an edge leaving the current set. Each step attaches a new vertex without creating a cycle, so we finish with a connected acyclic subgraph containing every vertex, a spanning tree. Two vertices have exactly one simple path in this tree, since two different simple paths would contain a cycle. Each extra edge closes the corresponding tree path to make a cycle. These cycles are independent, because each has its own extra edge. The construction added one edge per vertex after the first, giving $v-1$ edges for a tree on $v$ vertices. Thus there are $E-V+c$ cycles in the list. They form a basis of $Z_1$ since $\dim Z_1=E-r_1=E-V+c$. For a graph with no filled triangles, $B_1=0$ and their classes also form a basis of $H_1$. In a complex with triangles we must still quotient by the triangle boundaries.

::: compute Eliminate boundary columns by cancellation
Store each column as the set of rows containing one. Choose its greatest row label as pivot. If another column already has that pivot, add it using symmetric difference. This removes the pivot, leaving only smaller labels. Each retained column adds one independent direction.
```python
from itertools import combinations

def rank2(columns):
    pivots = {}
    for col in columns:
        v = set(col)
        while v:
            lead = max(v)
            if lead not in pivots:
                pivots[lead] = v
                break
            v ^= pivots[lead]
    return len(pivots)

edges = ["ab", "bc", "cd", "ad", "ac"]
r1 = rank2(edges)
for faces in ([], ["abc"], ["abc", "acd"]):
    r2 = rank2(combinations(f, 2) for f in faces)
    print(faces, 4-r1, 5-r1-r2, len(faces)-r2)
```
```output
[] 1 2 0
['abc'] 1 1 0
['abc', 'acd'] 1 0 0
```
The three final entries of each row are $\beta_0,\beta_1,\beta_2$. Row labels for the second boundary are pairs of vertices. Using the same order of labels across its columns is essential.
:::

## Exercises {#exercises}

:::: exercise Two components {#ex-7-1} ★
Take the disjoint union of a triangular outline and an isolated vertex. Find $\beta_0,\beta_1$.
::: solution
There are four vertices, three edges and two components. Hence $\beta_0=2$ and $\beta_1=3-4+2=1$.
```check
same(3-4+2,1)
```
:::
::::

:::: exercise Two representatives {#ex-7-2} ★★
In the square example with only $abc$ filled, show that the outer square and the outline of $acd$ represent the same nonzero class.
::: solution nocheck
Both are cycles. Their sum cancels $ad,cd$ and leaves $ab+bc+ac$, the boundary of $abc$. Neither original cycle is a boundary since each contains $ad$, which occurs in no filled triangle.
:::
::::

:::: exercise Four vertices, every edge {#ex-7-3} ★★★
For the complete graph on four vertices with no triangles filled, choose a spanning tree and list a basis for $H_1$.
::: solution
Take the star $ab,ac,ad$. The other edges $bc,bd,cd$ give the three outlines of $abc,abd,acd$ respectively. They are independent by the extra edges. The dimension is $6-4+1=3$, so they span.
```check
same(binomial(4,2)-4+1,3)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What makes the quotient $Z_k/B_k$ possible?
- [ ] $Z_k$ is always zero
- [x] $B_k$ is a subspace of $Z_k$
- [ ] Both have the same dimension
> The boundary of any boundary is zero.

? For a connected graph with seven vertices and nine edges, what is $\beta_1$?
- [x] $3$
- [ ] $2$
- [ ] $7$
> Use $9-7+1$.

? What makes a cycle represent zero in homology?
- [ ] It visits every vertex
- [ ] It has zero boundary
- [x] It is the boundary of a chain one dimension higher
> Having zero boundary only qualifies it as a cycle.
```
