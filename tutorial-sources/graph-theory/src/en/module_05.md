---
title: Plane drawings and Euler’s formula
part: 2
minutes: 65
needs: Trees, cycles, degree sums and elementary plane geometry
lead: Adding a street can split a region or join two disconnected pieces. Use that distinction to count faces and prove that some graphs cannot be drawn without crossings.
goals:
  - Distinguish a planar graph from a particular drawing
  - Count faces and boundary lengths in the presence of bridges
  - Use Euler’s formula to find two obstructions to planarity
---

## A graph and a drawing answer different questions {#faces}

A graph is **planar** when there exists a drawing in the plane in which distinct vertices are distinct points and edges meet only at common endpoints. An edge is a simple arc with no other vertices in its interior. Use polygonal arcs here so that each drawing is made of finitely many straight segments. A **plane graph** includes a specific crossing-free drawing. Its **faces** are the connected regions left after removing the drawing from the plane. Count the unbounded region too.

Draw $K_4$, the complete graph on four vertices, as a square with both diagonals. You will see a crossing. Now put one vertex inside a triangle and connect it to the three corners. This is the same graph with four faces and no crossing. A crossing in one drawing cannot prove that every drawing has one.

We use one geometric result without proof. A simple closed polygonal curve separates the plane into a bounded and an unbounded component, and a path from one side to the other must meet the curve. This is the polygonal case of the Jordan curve theorem. In particular, the two local sides of an edge on a cycle belong to different faces. The rest of the drawing cannot provide a passage through the cycle.

## Delete an edge, keep the invariant {#euler}

::: theorem Euler’s formula
A nonempty connected plane graph with $n$ vertices, $m$ edges and $f$ faces satisfies $n-m+f=2$. With $c$ connected components the formula becomes $n-m+f=1+c$.
:::

::: proof
As long as there is a cycle, remove one of its edges, keeping its endpoints. The rest of the cycle still connects the endpoints, so the number of components is unchanged. The two faces on opposite sides of the removed edge merge through the gap. Only those faces can merge, since the endpoints are still present and the interior of the edge met no other part of the drawing. Thus both $m$ and $f$ drop by one.

At the end we have a forest with $n-c$ edges and one face. To see the face count, begin with the isolated roots of the trees and add a leaf and its incident edge at a time, using the given drawing. Such a branch does not disconnect a region. A route crossing the new branch can detour closely along it, around its free tip and back along the other side. With finitely many nonintersecting segments this detour can stay clear of the old drawing. Isolated points alone do not separate the plane either.

Hence $n-m+f=n-(n-c)+1=1+c$ at the end, and the deletions preserved the expression throughout.
:::

For a connected plane graph, $f-1=m-n+1$ also counts the dimension of the [cycle space](module_03_EN.html#basis). Start from a spanning tree and add the remaining edges back. Each creates one new independent cycle and splits one face.

## Count sides rather than distinct edges {#bounds}

An edge is a **bridge** when deleting it increases the number of components. Its two sides belong to the same face in a plane drawing. Indeed deleting it reduces $m$ by one and increases $c$ by one. Euler’s formula leaves $f$ unchanged, so no two different faces merged. When tracing a face boundary count both sides even if this means walking an edge twice. Every edge contributes two sides, giving $\sum_F \ell(F)=2m$.

Suppose the graph is connected, simple and has at least three vertices. A face boundary of length one would need a loop. Length two would need parallel edges or one bridge traversed out and back with no other boundary steps. In the latter case both endpoints would have degree one, making the connected graph just a single edge. Thus every face boundary has length at least three.

For such a graph, $3f\le2m$. Substitute $f=2-n+m$ and rearrange. If the graph is bipartite every closed walk has even length, so the analogous inequality uses $4f\le2m$. We obtain

$$
m\le3n-6,\qquad
m\le2n-4\quad\text{in the bipartite case}.
$$

The graph $K_5$ has ten edges on five vertices, exceeding nine. The complete bipartite graph $K_{3,3}$ joins each of three vertices to each of three others, giving nine edges on six vertices, exceeding eight. Neither graph is planar. Notice that the first test alone would have missed $K_{3,3}$.

::: compute Trace the faces of a drawing
Take a square $ABCD$ with $A$ at the lower left and $B$ at the lower right, diagonal $AC$ and a leaf $E$ directly left of $A$. Give each vertex's neighbours in counterclockwise order. On arriving along $uv$, find $u$ in the cyclic order at $v$ and leave along the preceding entry. This keeps the same face on the left. Each direction of each edge is used once.
```python
around = {"A":"BCDE", "B":"CA", "C":"DAB", "D":"AC", "E":"A"}
unused = {(v,w) for v,neighbours in around.items() for w in neighbours}
m = len(unused)//2
faces = []
while unused:
    start = u,v = min(unused)
    walk = []
    while True:
        unused.remove((u,v))
        walk.append(u)
        order = around[v]
        u,v = v,order[order.index(u)-1]
        if (u,v) == start:
            break
    faces.append("".join(walk))
print("faces", faces)
print("lengths", sorted(map(len,faces)))
assert sum(map(len,faces)) == 2*m
assert len(around)-m+len(faces) == 2
```
```output
faces ['ABC', 'ACD', 'ADCBAE']
lengths [3, 3, 6]
```
The long boundary includes the bridge twice. This procedure uses the cyclic orders of a **given connected plane drawing**. An arbitrary list of neighbours may describe a different surface and cannot be assumed to give a drawing in the plane.
:::

## Exercises {#exercises}

:::: exercise A grid of faces {#ex-5-1} ★
A rectangular grid has 4 rows of vertices and 6 columns. Count vertices, edges and faces including the unbounded face.
::: solution
There are 24 vertices and $4(5)+6(3)=38$ edges. Euler gives $f=2-24+38=16$, the 15 rectangular cells plus the unbounded face.
```check
same(2-4*6+4*5+6*3,16)
```
:::
::::

:::: exercise Two nested triangles {#ex-5-2} ★★
One triangle is drawn strictly inside another with no joining edges. How many faces are there? What changes when a bridge joins the two across the region between them?
::: solution
Initially $n=m=6$ and $c=2$, so $f=3$. Adding the bridge gives $m=7$ and $c=1$, leaving $f=3$. The region between the triangles originally had two boundary components.
```check
same([1+2-6+6,1+1-6+7],[3,3])
```
:::
::::

:::: exercise A numerical test that can pass a nonplanar graph {#ex-5-3} ★★★
Replace one edge of $K_5$ by a two-edge path through a new vertex. Check the simple planar edge bound and explain why the graph still cannot be drawn in the plane without crossings.
::: solution
Now $n=6$, $m=11$ and $11\le12$. If a crossing-free drawing existed, erase the degree-two vertex as a marked point and follow its two incident arcs as a single polygonal edge. This would draw $K_5$ without crossings, which we ruled out. The bound is necessary but insufficient.
```check
same(3*6-6,12)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which edges can be deleted one at a time in the Euler proof without changing connectivity?
- [x] Edges on a current cycle
- [ ] All bridges
- [ ] Every edge incident to a leaf
> The remainder of that cycle still connects the endpoints.

? How many times does a bridge contribute to the total boundary length?
- [ ] Once
- [ ] Never
- [x] Twice
> Both sides belong to one face and must both be counted.

? Why is the bipartite edge bound stronger?
- [ ] A bipartite graph is always a tree
- [x] Every closed walk has even length, excluding triangular faces
- [ ] The outer face is omitted
> For a connected simple plane graph with at least three vertices, the shortest possible boundary length rises from three to four.
```
