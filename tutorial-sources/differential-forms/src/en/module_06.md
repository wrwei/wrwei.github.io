---
title: Edge data and discrete cochains
part: 3
minutes: 85
needs: Modules 3 and 5, graph paths and matrix rank
lead: Suppose only edge integrals survive an experiment. Test whether a potential explains them, and count how many independent loop measurements a local test might miss.
goals:
  - Build a discrete derivative from signed incidence numbers
  - Prove that integrating a differential form commutes with this derivative
  - Classify closed edge data on a square grid with a missing face
---

## Numbers on oriented pieces {#cochain}

Consider a finite mesh of straight edges and planar triangles or squares. Any two faces meet only in complete shared edges, shared vertices or the empty set. Give each edge one reference direction and each face the counterclockwise orientation. Formal real combinations of oriented vertices, edges and faces are chains. Reversing an oriented edge or face negates the corresponding basis element. For an edge $[a,b]$ and a triangle $[a,b,c]$,
$$
\partial[a,b]=[b]-[a],\qquad
\partial[a,b,c]=[a,b]+[b,c]+[c,a].
$$
For a square take its four consecutive edges in boundary order. Every vertex in a face boundary occurs once as a head and once as a tail, giving $\partial^2=0$. We keep the signs because our data are real. The [two-element field](../algebraic-topology/module_06_EN.html#chains) treats the two signs alike.

A **$k$-cochain** is a linear functional on $k$-chains. It is specified by one real number per oriented basis element. A zero-cochain gives vertex values $f_a$. A one-cochain gives edge values $A_{ab}$ with $A_{ba}=-A_{ab}$. Think of $A_{ab}$ as accumulated work, already including the edge length.

## A derivative made of signs {#coboundary}

Define the **coboundary** $\delta A$ by $(\delta A)(C)=A(\partial C)$ on chains one degree higher. Thus
$$
(\delta_0 f)_{ab}=f_b-f_a,\qquad
(\delta_1 A)_{abc}=A_{ab}+A_{bc}+A_{ca}.
$$
The index indicates input degree. If $B_k$ has one column per $k$-cell containing the coefficients of its boundary, the matrix of $\delta_{k-1}$ on column data is $B_k^\top$. Since $\partial^2=0$, $\delta_1\delta_0=0$. A vertex difference has zero sum around every face.

For a smooth form $\omega$ on a neighbourhood of the mesh let $(I_k\omega)(C)=\int_C\omega$, with vertex evaluation in degree zero. Module 3 proves the exact relation
$$
\delta_k I_k\omega=I_{k+1}d\omega ,
$$
since both sides integrate to the same number on each oriented cell by Stokes. A numerical quadrature rule can break this identity. Changing the metric leaves the signed incidence matrices unchanged, although lengths, areas and Hodge stars may change.

## Recover a potential from paths {#paths}

On a connected graph choose a root and assign it value zero. Choose a spanning tree, a connected acyclic subgraph containing every vertex. Sum $A$ along the unique tree path from the root to each vertex to define $f$. Then every tree edge satisfies $A_{ab}=f_b-f_a$. Each remaining edge gives a test. Its residual
$$
A_{ab}-(f_b-f_a)
$$
is the sum around the loop from the root to $a$, across $[a,b]$, then back from $b$. Thus $A$ is **exact** if and only if all these residuals vanish. The potential is unique up to one common additive constant. A **closed** one-cochain only requires $\delta_1 A=0$, a condition on the included faces.

For a concrete triangle with edge values $A_{01}=2,A_{12}=-1,A_{20}=4$, choose the first two edges as the tree. The potential is $(0,2,1)$, so edge $20$ has residual $4-(0-1)=5$. A filled triangular face detects it directly. Removing the face leaves the same loop but no face test.

## Count the missing information {#hole}

Take an $m$ by $n$ rectangular grid of unit squares with every vertex and edge present. It has $V=(m+1)(n+1)$ vertices and $E=m(n+1)+n(m+1)$ edges. Connectivity gives $\operatorname{rank}\delta_0=V-1$ since only constants have zero difference.

The boundary rows in $\delta_1$ are independent, even if some faces are omitted. In a nonzero linear combination choose a topmost face with nonzero coefficient. Its upper edge is shared with no other face having a nonzero coefficient, so that edge component cannot cancel. Thus for $F$ retained faces,
$$
\dim(\ker\delta_1/\operatorname{im}\delta_0)
=E-F-(V-1)=mn-F .
$$
On the full grid every closed one-cochain is exact. Omit one interior face while retaining its edges and the quotient has dimension one. For a closed one-cochain, the counterclockwise sum around the missing face is the only remaining test for exactness. If that sum also vanishes, restoring the face produces a closed one-cochain on the full grid. This is the discrete counterpart of the period calculation in Module 5.

::: compute Send a unit circulation through a cut
In a three by three grid omit the central face. Give vertical edges on the row of that face value one from its right side eastward, using upward orientation. Give all other edges zero. Compute the boundary sums on the full grid first.
```python
def vertical(i,j):
    return int(j==1 and i>=2)

totals = {}
for j in range(3):
    for i in range(3):
        totals[i,j] = vertical(i+1,j)-vertical(i,j)
print("all", sorted(totals.values()))
missing = totals.pop((1,1))
print("remaining", max(map(abs,totals.values())))
print("hole", missing, "outer", sum(vertical(3,j) for j in range(3)))
```
```output
all [0, 0, 0, 0, 0, 0, 0, 0, 1]
remaining 0
hole 1 outer 1
```
All retained face tests pass. The hole and outer boundary each have counterclockwise period one. In the boundary of the retained region the inner loop is traversed clockwise, so the total is zero.
:::

## Exercises {#exercises}

:::: exercise A square of measurements {#ex-6-1} ★
Take consecutive counterclockwise edge values $3,-1,4,-6$ on one square. Recover a potential starting at zero.
::: solution
Cumulative sums give $0,3,2,6$ on the four vertices. The final edge returns to zero.
```check
D=Matrix([[-1,1,0,0],[0,-1,1,0],[0,0,-1,1],[1,0,0,-1]])
same(D*Matrix([0,3,2,6]),Matrix([3,-1,4,-6]))
same(ones(1,4)*D,zeros(1,4))
```
:::
::::

:::: exercise Reverse one edge {#ex-6-2} ★★
When a reference edge is reversed, what must change to keep all physical face sums fixed?
::: solution nocheck
Negate its data value, its row of $\delta_0$ and its column of $\delta_1$. In each face sum the two signs cancel. The same two sign changes preserve the zero matrix $\delta_1\delta_0$.
:::
::::

:::: exercise Two adjacent missing faces {#ex-6-3} ★★★
Omit two adjacent interior faces while retaining every edge. Does the total period around their union suffice to test exactness of closed data?
::: solution nocheck
No. The shared edge remains. Give it value one and set all other edges to zero. No retained face sees that edge. The two missing periods are opposite and the total period vanishes, but either individual period obstructs a potential. The dimension formula gives two independent conditions.
:::
::::

## Check yourself {#quiz}

```quiz
? Which matrix takes vertex values to edge differences?
- [ ] $B_1$
- [x] $B_1^\top$
- [ ] $B_2^\top$
> Each oriented edge column of the boundary matrix supplies one row of differences.

? What does a nonzero residual on a non-tree edge detect?
- [x] A loop with nonzero edge sum
- [ ] A disconnected graph in every case
- [ ] An invalid choice of the root value
> Adding a constant to every potential changes no edge difference.

? How many independent periods remain on the full rectangular grid after closedness is imposed?
- [ ] One per vertex
- [ ] One per edge
- [x] Zero
> The dimension of closed data equals the rank of vertex differences.
```
