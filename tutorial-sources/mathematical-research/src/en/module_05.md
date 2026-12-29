---
title: From a diagram to a general bound
part: 2
minutes: 75
needs: The centre of a tree, degree and the revised conjecture
lead: Paths leading to different leaves may share edges. Use that overlap to prove an inequality, then ask when equality forces the tree to have a particular shape.
goals:
  - Identify the correct centre for each parity of the diameter
  - Bound the size of a union with overlaps
  - Determine what equality at every step requires
---

## Test the most convenient drawing {#failure}

It is easy to count a tree with separate arms radiating from a centre. In a general tree, two routes from that centre may coincide for a while before diverging. Here is a flawed proof to diagnose.

> Every edge belongs to exactly one path from the centre to a leaf. Add the lengths of the paths to get the number of edges.

Take a centre $c$ with two neighbours $a,b$. Attach two leaves at $a$ and one at $b$. The diameter is four, and the three centre-to-leaf paths each have length two. Their lengths sum to six while the tree has five edges. The edge $ca$ was counted twice. A single extra count ruins the equality, but the inequality points exactly the way we need.

## Put the middle in the right place {#centre}

Choose a diameter path $p_0,\ldots,p_d$. Write $d=2h+s$ with $h\ge1$ and $s$ equal to zero or one. For a vertex $v$ let $p_j$ be its point of attachment to that path and let $t$ be its distance from the attachment. The paths to the two endpoints have lengths $j+t$ and $d-j+t$. Both are at most $d$, so $t\le\min(j,d-j)$. Review [the attachment argument](../graph-theory/module_02_EN.html#diameter) if needed.

- **Even diameter.** Use $p_h$ as the root. A vertex attaching at $j\le h$ has distance $h-j+t\le h$ from the root. For $j\ge h$, use $t\le 2h-j$ to get the same bound.
- **Odd diameter.** Remove the middle edge $p_hp_{h+1}$. Root each component at its endpoint of that edge. For $j\le h$ use the preceding calculation. For $j\ge h+1$ the distance to the second root is $j-(h+1)+t\le h$ using $t\le 2h+1-j$.

The odd case needs the edge removal. A single one of the two middle vertices is at distance $h+1$ from one of the endpoints. Using it as a common root would lose the sharper bound.

## Count once, then count with multiplicity {#bound}

::: theorem Covering bound
A tree with $n\ge3$ vertices, $f$ leaves and diameter $2h+s$ satisfies $n\le1+s+fh$.
:::

::: proof
Keep the rooted component or components just described. Each root has at least one child along the original diameter path. Every nonroot vertex without children is an original leaf, and every original leaf is such a vertex. The original leaves still give exactly $f$ terminal paths, even when a root now has degree one in its component.

For each original leaf $\ell$ let $E_\ell$ be the edges on the path from its component root. Any retained edge has a side farther from the root. Follow children on that side until there are none. Finiteness guarantees a leaf, so that edge belongs to some $E_\ell$. We removed $s$ central edges and each path has length at most $h$. Therefore

$$
n-1-s=\left|\bigcup_\ell E_\ell\right|
\le\sum_\ell |E_\ell|\le fh.
$$

Adding $1+s$ proves the claim.
:::

This derives the bound corresponding to [the published minimum in Module 4](module_04_EN.html#translate). We used only the covering property. No rearrangement of a general tree into independent arms was assumed.

::: compute Account for every unit of slack
For each edge outside the centre, let $m_e$ be the number of leaf paths using it. The gap $fh-(n-1-s)$ splits into missing length on the paths and extra counts on shared edges. The script uses a tree containing both effects.
```python
from collections import Counter

paths = [('c','a','x'), ('c','a','y'), ('c','b','z'), ('c','w')]
h = 2
edges = Counter(edge for p in paths for edge in zip(p,p[1:]))
n = len({v for p in paths for v in p})
short = sum(h-(len(p)-1) for p in paths)
shared = sum(m-1 for m in edges.values())
print('vertices', n, 'leaves', len(paths))
print('short', short, 'shared', shared)
print('repeated', [edge for edge,m in edges.items() if m > 1])
assert len(edges) == n-1
assert h*len(paths)-(n-1) == short + shared
```
```output
vertices 7 leaves 4
short 1 shared 1
repeated [('c', 'a')]
```
:::

## Inspect equality twice {#equality}

Equality requires every path to have length $h$ and every retained edge to appear once. Otherwise the corresponding inequality is strict. Conversely these two conditions suffice. A nonroot branching vertex would put its incoming edge on at least two leaf paths. Thus each rooted component must consist of separate length-$h$ arms. In the odd case both roots must have at least one arm. Several different allocations between the two sides can attain equality.

## Exercises {#exercises}

:::: exercise One short arm {#ex-5-1} ★
In the code why is $h=2$ the correct value despite a path of length one?
::: solution
The leaves $x,z$ are four edges apart through $c$. Every vertex is within two edges of $c$, so no distance exceeds four. Thus $d=4$ and $h=2$.
```check
same(2+2,4)
```
:::
::::

:::: exercise Two extreme designs {#ex-5-2} ★★
Construct two nonisomorphic trees attaining the upper bound with $d=5,f=4$.
::: solution
Start with one central edge. Attach four length-two arms split as one and three, then as two and two. Each tree has $2+4\cdot2=10$ vertices and diameter five. The first has maximum degree four and the second three. This difference precludes an isomorphism.
```check
same(2+4*2,10)
same([1+max(i,4-i) for i in (1,2)],[4,3])
```
:::
::::

:::: exercise A smaller equality case {#ex-5-3} ★★★
When does the lower bound from Module 1 coincide with the upper bound proved here?
::: solution
Subtract $d+f-1$ from $1+s+fh$. With $d=2h+s$ the difference is $(f-2)(h-1)$. It vanishes exactly for $f=2$ or $h=1$, the latter meaning $d=2$ or $3$.
```check
for f in range(2,9):
    for h in range(1,7):
        same(1+f*h-(2*h+f-1),(f-2)*(h-1))
```
:::
::::

## Check yourself {#quiz}

```quiz
? How many central edges are removed at diameter seven?
- [x] One.
- [ ] None.
- [ ] Two.
> An odd diameter has two middle vertices joined by one edge.

? What does a shared edge do to the sum of path lengths?
- [ ] It contributes nothing.
- [ ] It shortens every path to length one.
- [x] It contributes once per path using it.
> Counting with multiplicity gives an upper bound on the size of the union.

? Can a tree attain the upper bound with a short leaf path?
- [ ] Yes, by sharing more edges.
- [x] No, the final sum is then strictly below the bound.
- [ ] Yes, whenever the diameter is odd.
> Overlap can only increase the slack.
```
