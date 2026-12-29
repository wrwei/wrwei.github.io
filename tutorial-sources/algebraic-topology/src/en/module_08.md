---
title: Triangulated surfaces and Euler characteristic
part: 3
minutes: 95
needs: Simplicial homology, graph connectivity and the torus
lead: Build a sphere from four triangular faces and a torus from a periodic grid. Predict their Betti numbers, verify your predictions with boundary matrices and explain what cutting out a tile changes.
goals:
  - Prove the Euler–Poincaré identity for finite complexes
  - Find the top cycle by tracing adjacent triangular faces
  - Compute homology of sphere and torus triangulations over the two-element field
---

## An alternating sum that cancels the ranks {#euler}

A **triangulation** of a space is a simplicial complex together with a homeomorphism from its geometric realisation onto the space. We use finite complexes. Let $c_k$ count $k$-simplices and $r_k$ be the boundary ranks over $\mathbb F_2$. Write $\chi(K)$ for the **Euler characteristic**.

::: theorem Euler–Poincaré identity
For any finite complex,

$$
\chi(K)=\sum_k(-1)^kc_k=\sum_k(-1)^k\beta_k.
$$
:::
::: proof
Use [Module 7](module_07_EN.html#rank) to write $c_k=\beta_k+r_k+r_{k+1}$. Each internal rank occurs in two consecutive terms of opposite sign. The unused ranks vanish since $r_0=0$ and the chain space above the top dimension is zero. The signs here belong to an equality of ordinary integers even though we computed the ranks over $\mathbb F_2$.
:::

For a two-dimensional complex this reads $V-E+F=\beta_0-\beta_1+\beta_2$. We can recover the middle number if the other two are known.

## A test for the top cycle {#top}

Suppose a nonempty finite two-dimensional complex has exactly two triangles incident with each edge. Also suppose its **face adjacency graph** is connected. The nodes of this graph are triangles, and two nodes are adjacent when their triangles share an edge.

Choose a two-chain by assigning each triangle coefficient zero or one. At any edge the boundary coefficient is the sum of its two adjacent coefficients. It vanishes exactly when those coefficients agree. Therefore a two-cycle has a constant coefficient across the entire face adjacency graph. There are precisely two possibilities, the zero chain and the sum of every triangle.

There are no three-simplices. The all-face cycle is nonzero and cannot bound, so $H_2$ has dimension one. This argument uses the coefficient field essentially. It needs no choice of compatible orientations.

## First model — the sphere {#sphere}

Take the boundary of a tetrahedron containing the origin in its interior. Each ray from zero meets the boundary exactly once by convexity and boundedness. Radial projection onto the unit sphere is a continuous bijection from a compact space to a Hausdorff space, hence a homeomorphism. The complex has four vertices, six edges and four triangular faces. The three-simplex itself is absent.

The vertex graph is connected. Every edge has two incident triangles and any two faces share an edge. Hence $\beta_0=\beta_2=1$. The characteristic $4-6+4=2$ forces $\beta_1=0$. We can also check the ranks. The first boundary rank is three and the second is $4-1=3$. The one-cycles form a three-dimensional subspace of the six-dimensional edge chain space. Triangle boundaries span this subspace.

## Second model — the periodic torus {#torus}

Divide a square into an $n$ by $n$ grid with $n\ge3$. Cut every cell from lower left to upper right. Identify opposite sides without a twist. Label vertices by pairs $(i,j)$ modulo $n$. From each vertex take an edge in each of the three positive directions

$$
(1,0),\qquad(0,1),\qquad(1,1).
$$

For $n\ge3$ these directions and their negatives are all distinct modulo $n$. Thus no edge has coincident endpoints and no two grid edges give the same unordered pair. Each triangle has a unique diagonal, and its two possible third vertices distinguish the two halves. This gives a genuine simplicial complex. The affine maps of its triangles onto the grid tiles agree on identified edges. They induce a continuous bijection to the glued square, hence a homeomorphism by compactness and the [torus model](module_05_EN.html#torus).

The three counts are $V=n^2,E=3n^2,F=2n^2$. Every edge has two incident faces. The two halves of a cell meet along the diagonal, and we can reach all cells by crossing horizontal and vertical edges, so the face adjacency graph is connected. The vertex graph is connected too. Thus $\beta_0=\beta_2=1$ and $\chi=0$ gives $\beta_1=2$.

Which cycles generate $H_1$? Count modulo two the edges of a cycle crossing the horizontal coordinate seam from column $n-1$ to column zero in either direction, including diagonals. Count row crossings separately. A triangle stays inside one grid square. In each coordinate it either misses the seam or has one vertex on one side of it and two on the other. This gives zero or two crossing edges in that coordinate. Both counts therefore vanish on every triangular boundary, and by linearity on every boundary. A whole horizontal row has counts $(1,0)$ and a vertical column has counts $(0,1)$. Their classes are independent and hence form a basis.

These counts record parity. Traversing a full row twice in the positive horizontal direction gives winding pair $(2,0)$ in the fundamental group and zero edge chain over $\mathbb F_2$. The two calculations answer different questions.

## Project — check the matrices {#project}

::: compute Build and reduce two boundary maps
Each input lists triangular faces and includes all their subfaces implicitly. The program assumes every vertex and edge is in at least one listed face. It uses [column cancellation](module_07_EN.html#components) over $\mathbb F_2$.
```python
from itertools import combinations, product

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

def torus(n):
    assert n >= 3
    def label(i, j):
        return (i % n)*n + j % n
    for i, j in product(range(n), repeat=2):
        a, b = label(i, j), label(i+1, j)
        c, d = label(i+1, j+1), label(i, j+1)
        yield a, b, c
        yield a, c, d

def report(tiles):
    faces = {tuple(sorted(t)) for t in tiles}
    columns = [set(combinations(t, 2)) for t in faces]
    edges = set().union(*columns)
    vertices = {v for edge in edges for v in edge}
    v, e, f = len(vertices), len(edges), len(faces)
    a, b = rank2(edges), rank2(columns)
    betti = v-a, e-a-b, f-b
    print((v, e, f), (a, b), betti, v-e+f)

report(combinations(range(4), 3))
for n in (3, 5):
    report(torus(n))
report(list(torus(3))[1:])
```
```output
(4, 6, 4) (3, 3) (1, 0, 1) 2
(9, 27, 18) (8, 17) (1, 2, 1) 0
(25, 75, 50) (24, 49) (1, 2, 1) 0
(9, 27, 17) (8, 17) (1, 2, 0) -1
```
The columns report simplex counts, ranks, Betti numbers and Euler characteristic. Removing the interior of one triangular face retains its edges since each belongs to one other face. Explain the final line in Exercise 2.
:::

We have computed with particular triangulations. The general theorem that homeomorphic finite realisations have isomorphic simplicial homology over the same coefficient field is used here without proof when speaking of the homology of the underlying surfaces. Proving invariance requires more than checking a few refinements.

## Exercises {#exercises}

:::: exercise A denser torus {#ex-8-1} ★
Predict both boundary ranks and all three Betti numbers when $n=4$.
::: solution
The counts are $16,48,32$. Connectedness gives $r_1=16-1=15$. The space of two-cycles has dimension one, so $r_2=32-1=31$. Hence the Betti numbers are $1,48-15-31,1$, or $(1,2,1)$.
```check
same(3*4**2-(4**2-1)-(2*4**2-1),2)
```
:::
::::

:::: exercise One missing tile {#ex-8-2} ★★
Remove one open triangular face from the $n=3$ torus. Determine the new Betti numbers and explain why the boundary rim represents zero in $H_1$.
::: solution
A cycle made from the remaining faces is also a cycle in the original torus, with coefficient zero at the removed face. The only such top cycle is zero. We still have $V=9,E=27$, with $F=17$ and a connected vertex graph. Thus $\beta_2=0,\beta_0=1$ and $\chi=-1$ gives $\beta_1=2$. The sum of all remaining faces has boundary equal to the three rim edges, so that cycle bounds.
```check
same(9-27+17,-1)
same(27-(9-1)-17,2)
```
:::
::::

:::: exercise More than a surface count {#ex-8-3} ★★★
Compare the boundary of a tetrahedron with the complex obtained by adding its solid three-simplex. Which Betti number changes?
::: solution nocheck
The lower boundary maps are the same. The new $\partial_3$ sends its single basis element to the all-face cycle. It is injective with image the entire old top cycle space, so $\beta_2$ drops from one to zero and $\beta_3$ stays zero. The first two numbers remain $\beta_0=1,\beta_1=0$. The characteristic decreases by one, matching the new simplex of odd dimension.
:::
::::

## Check yourself {#quiz}

```quiz

? What is $\beta_2$ for the triangulated sphere over $\mathbb F_2$?
- [ ] $0$
- [x] $1$
- [ ] $2$
> The sum of every face is the unique nonzero top cycle.

? Why require $n\ge3$ for this particular torus construction?
- [ ] Smaller grids cannot describe a quotient space
- [ ] Every torus needs at least nine vertices
- [x] Smaller grids can identify distinct edges with the same unordered vertex pair
> Abstract simplices are determined by their sets of vertices.

? What do two traversals of a row in the positive horizontal direction give?
- [x] Winding pair $(2,0)$ and zero chain over $\mathbb F_2$
- [ ] Both calculations give zero
- [ ] Both calculations distinguish it from zero
> Winding numbers are integers. The chain records each edge with multiplicity modulo two.
```
