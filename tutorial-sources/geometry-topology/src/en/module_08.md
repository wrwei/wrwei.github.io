---
title: Surfaces and Euler characteristic
part: 3
minutes: 75
needs: Modules 5–7 and elementary polyhedra
lead: On a globe, every small patch looks like a piece of a plane. Can you tell a sphere from a torus using only the vertices, edges and faces of a map?
goals:
  - Construct coordinate charts on the sphere
  - Count vertices and edges after gluing a square
  - Use Euler characteristic with the correct hypotheses
---

## A flat description nearby {#charts}

A **chart** is a homeomorphism from an open neighbourhood in a space to an open subset of $\R^2$. A surface without boundary has a chart around every point. We use the usual additional requirements that distinct points have disjoint open neighbourhoods (Hausdorff) and that there is a countable family of open sets from which all open sets can be formed by unions (a countable base). Subspaces of $\R^3$ have both properties, using small balls for separation and balls with rational centres and radii for the base, intersected with the subspace.

Consider the unit sphere $S^2=\{(x,y,z):x^2+y^2+z^2=1\}$. On its open upper hemisphere $z>0$, projection onto $(x,y)$ maps bijectively onto the open unit disk. The inverse sends $(x,y)$ to

$$
(x,y,\sqrt{1-x^2-y^2}).
$$

Both maps are continuous. Repeat with each coordinate taking either sign to obtain six charts covering the sphere. A point on the equator, where $z=0$, has some other nonzero coordinate, so another chart reaches it. A **closed surface** here means a compact surface without boundary. The unit sphere is compact by Heine–Borel, since it is a bounded closed subset of $\R^3$.

## Keeping a count through subdivision {#euler}

Break a surface into finitely many vertices, edges and faces. Each open edge is an interval, each face interior an open disk. The edges join at vertices, and each face is attached all the way round its boundary by a specified sequence of edges. An edge or vertex may occur more than once in that sequence. This is a finite polygonal cell decomposition. Count each distinct cell once, after all identifications.

::: theorem Euler characteristic
For a closed surface with such a decomposition, the number

$$
\chi=V-E+F
$$

is independent of the decomposition. Homeomorphic surfaces have equal Euler characteristic. We use this general invariance theorem without proof and verify two important elementary cases below.
:::

Splitting one edge by a new vertex increases $V$ and $E$ by one. Cutting a disk face into two disk faces along a new edge joining existing vertices increases $E$ and $F$ by one. In each case the changes cancel in $V-E+F$. These checks explain why refining a mesh in these ways leaves the count unchanged.

::: example The boundary of a cube
Take the cube $[-1,1]^3$. Each ray from the origin meets its boundary and the unit sphere once. The map $p\mapsto p/\|p\|_2$ on the cube boundary and the inverse $u\mapsto u/\|u\|_\infty$ on the sphere are continuous. Here $\|u\|_\infty$ is the largest absolute coordinate. Thus the cube boundary and sphere are homeomorphic. The cube’s eight vertices, twelve edges and six faces give $\chi(S^2)=8-12+6=2$. Cutting each face along a diagonal gives $8-18+12=2$.
In two dimensions the same radial formulas identify a square outline with a circle. An isometry for the inherited Euclidean distances cannot do this. The midpoint of a side has distance half the side length from each endpoint. In the plane these distances force its image to be the midpoint of the chord joining the endpoint images, by equality in the triangle inequality. The midpoint of a nontrivial chord lies strictly inside the circle.
```check
same(8-12+6,2)
same(8-18+12,2)
```
:::

## Gluing a torus {#torus}

Take the unit square. Match each $(0,y)$ with $(1,y)$ to form a cylinder. Now match $(x,0)$ with $(x,1)$, with no twist. This is the **torus**. Formally the points are equivalence classes of matched points. A set of classes is open when its preimage in the square is relatively open. This is the quotient topology.

To picture the neighbourhood of a seam point, join the two half disks at corresponding edges. At the corner join four quarter disks. These neighbourhoods are open disks, so the seams create no boundary. The square maps continuously onto this space by definition, making it compact. One can also realise it as $S^1\times S^1$ by turning each coordinate $t$ into $(\cos 2\pi t,\sin 2\pi t)$. Two points of the square have the same image precisely when they are identified, since the only distinct parameters in $[0,1]$ with identical circle coordinates are $0$ and $1$. Thus the map induces a bijection. The preimage of an open set under this bijection pulls back to an open set of the square, so it is open by the quotient topology. The target is a subspace of $\R^4$, hence metric, Hausdorff and second countable by the same rational-ball argument as in $\R^3$. The continuous bijection is a homeomorphism by [Module 6](module_06_EN.html#ex-6-3).

All four corners become one vertex. Opposite edges pair up, leaving one horizontal edge and one vertical edge. The interior gives one face. Thus $\chi=1-2+1=0$. The sphere and torus cannot be homeomorphic. Equal counts alone do not establish a homeomorphism for arbitrary surfaces.

::: compute Build a periodic grid
Divide each side into $n$ steps and wrap indices at $n$. Count edges by their starting vertex and positive direction. This keeps distinct edges even when they share endpoints.
```python
for n in (1, 2, 4, 8):
    grid = range(n+1)
    vertices = {(i % n, j % n) for i in grid for j in grid}
    edges = {(v, axis) for v in vertices for axis in (0, 1)}
    faces = n*n
    v, e = len(vertices), len(edges)
    print(n, v, e, faces, v-e+faces)
```
```output
1 1 2 1 0
2 4 8 4 0
4 16 32 16 0
8 64 128 64 0
```
Each refinement gives $n^2$ vertices, $2n^2$ edges and $n^2$ faces. Try cutting each square along one diagonal and predict the new edge and face counts.
:::

## Exercises {#exercises}

:::: exercise Which chart? {#ex-8-1} ★
Find a chart from the six above containing $(3/5,4/5,0)$ on the sphere. Give its coordinates and reconstruct the point.
::: solution
Use the hemisphere $y>0$ and coordinates $(x,z)=(3/5,0)$. The missing coordinate is $\sqrt{1-9/25}=4/5$. Choosing the positive sign is essential because both hemispheres project onto the same disk.
```check
same(sqrt(1-Rational(9,25)),Rational(4,5))
```
:::
::::

:::: exercise Triangulate a sphere {#ex-8-2} ★★
A triangulated sphere has 20 triangular faces. Each edge belongs to exactly two triangles. Find $E$ and $V$.
::: solution
Counting face-edge incidences gives $3F=2E$. Thus $E=30$ and $V=2+E-F=12$ by the sphere's Euler characteristic.
```check
same(3*20,2*30)
same(12-30+20,2)
```
:::
::::

:::: exercise Double a polygon {#ex-8-3} ★★★
Glue two copies of a regular $m$-gon, $m\ge3$, along corresponding boundary points. Compute $\chi$ and justify directly that the result is a sphere.
::: solution
There are $m$ boundary vertices, $m$ boundary edges and two faces, so $\chi=m-m+2=2$. For a direct argument, map each polygon to the closed unit disk by scaling each ray from the centre by the reciprocal of its distance to the boundary along that ray. To verify continuity, centre the polygon at zero, write $\rho>0$ for the perpendicular distance to its sides and let $n_j$ be the outward unit normals. Its inequalities are $n_j\cdot p\le\rho$. Along a unit direction $u$ the boundary distance is $\rho/\max_j(n_j\cdot u)$. The maximum is positive by boundedness and continuous as a finite maximum. The distance is at least $\rho$, so the scaled map is continuous at the centre as well. Send the two disks to the two hemispheres using the positive and negative square roots for $z$. The maps agree on the boundary and give a continuous bijection after gluing. Compactness of the glued space, a continuous image of two compact polygons taken together, and the metric on the sphere make this a homeomorphism.
```check
same(m-m+2,2)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Why does the upper hemisphere chart miss the equator?
- [x] Its domain requires $z>0$
- [ ] The equator has no neighbourhoods
- [ ] The sphere is disconnected
> Another coordinate is nonzero at each equator point and supplies a chart there.

? How many vertices remain after the untwisted torus identifications of a single square?
- [ ] Four
- [ ] Two
- [x] One
> Following the two edge pairings identifies all four corners.

? What follows from different Euler characteristics for two closed surfaces?
- [ ] Their charts have different dimensions
- [x] They cannot be homeomorphic
- [ ] One is noncompact
> Homeomorphisms preserve Euler characteristic.
```
