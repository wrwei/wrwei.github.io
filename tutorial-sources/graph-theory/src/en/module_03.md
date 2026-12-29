---
title: Cycle and cut spaces
part: 1
minutes: 65
needs: Tree paths, parity, bases and linear independence
lead: How many ways can we select streets so that an even number meet at every junction? Treat each street as a switch and build every valid selection from a spanning tree.
goals:
  - Add edge sets by symmetric difference
  - Construct a basis of fundamental cycles
  - Prove the orthogonality of the cycle and cut spaces
---

## Switch an edge twice and it goes away {#parity}

Take a connected graph $G=(V,E)$ with $n\ge1$ vertices and $m$ edges. Assign one coordinate to each edge. A subset $F$ of edges has entry 1 on each selected edge and 0 elsewhere. Add two such vectors coordinate by coordinate modulo two. In the field $\mathbb F_2$ this means $1+1=0$. The resulting set is the **symmetric difference** $F\mathbin{\triangle}H$, containing edges that occur in exactly one of $F$ and $H$.

Call $F$ **even** if every vertex has even degree in the subgraph with edge set $F$. At a vertex shared edges cancel in pairs under addition, so the degree parity of a sum is the sum of the degree parities. Thus the even sets form a vector subspace of $\mathbb F_2^m$, the **cycle space**. Its elements can include disconnected unions of cycles or the empty set.

::: example Two triangles make a square nocheck
On the square $ABCD$ with diagonal $AC$, add the triangles $ABC$ and $ACD$. The diagonal occurs twice and disappears. The four outside edges remain. Addition can change both the length and the number of connected pieces.
:::

## A spanning tree chooses the free coordinates {#basis}

Fix a spanning tree $T$. Each edge $e$ outside $T$ joins two vertices already linked by a unique tree path. Add $e$ to that path to form the **fundamental cycle** $C_e$. It contains precisely one edge outside the tree, namely $e$.

::: theorem The cycle basis
The fundamental cycles form a basis for the cycle space. Its dimension is $m-n+1$, so exactly $2^{m-n+1}$ edge sets are even.
:::

::: proof
A nonempty sum of distinct fundamental cycles contains each chosen non-tree edge exactly once. It cannot vanish. This proves independence.

Given any even set $F$, add $C_e$ for each non-tree edge $e$ of $F$. The new set is still even but contains only tree edges. A nonempty subset of tree edges is a forest with a component containing an edge. In that component the endpoint of a longest path has degree one. Any additional neighbour would extend the path or create a cycle. This contradicts evenness. Thus the new set is empty and the chosen cycles sum to $F$.

There are $m-(n-1)$ non-tree edges. Every choice of zero or one for their coefficients gives a distinct even set, proving the count.
:::

## What a cut can detect {#cuts}

For $S\subseteq V$ let $\delta(S)$ be the set of edges having exactly one endpoint in $S$. We allow empty cuts. Membership of $uv$ in the cut is the sum modulo two of the membership bits of $u$ and $v$ in $S$. Consequently $\delta(S\triangle R)=\delta(S)\triangle\delta(R)$ and all these cuts form the **cut space**.

The dot product of two edge vectors modulo two records whether their overlap is odd. For an even $F$, sum the degrees in $F$ over vertices of $S$. Internal edges contribute twice and crossing edges once. The total is even. Thus $F$ meets every cut in an even number of edges. Conversely, testing just the cuts $\delta(\{v\})$ checks even degree at every vertex. The cycle space is exactly the orthogonal complement of the cut space.

Each cut is the sum of singleton cuts for the vertices in $S$. Replacing $S$ by its complement preserves the cut, so we can omit any fixed vertex from this generating family. The remaining $n-1$ vectors are independent. A nonempty sum corresponds to a nonempty proper subset of vertices, which must have an edge to its complement by connectedness. This proves the cut dimension directly.

::: compute Exhaust both spaces of a small graph
Here sets contain edge indices. The size of a set intersection counts the edges selected by both vectors. Compare the list of even sets with the two-triangle construction.
```python
from itertools import combinations

vertices = "ABCD"
edges = ["AB", "BC", "CD", "DA", "AC"]
def subsets(items):
    for k in range(len(items)+1):
        yield from combinations(items, k)

def cut(S):
    return frozenset(i for i,(u,v) in enumerate(edges) if (u in S) != (v in S))

cuts = {cut(S) for S in subsets(vertices)}
even = {frozenset(F) for F in subsets(range(len(edges)))
        if all(len(cut({v}).intersection(F)) % 2 == 0 for v in vertices)}
assert all(len(F & H)%2 == 0 for F in even for H in cuts)
def show(space):
    return sorted(" ".join(edges[i] for i in sorted(F)) for F in space)

print("even", show(even))
print("cuts", len(cuts))
print("both", show(even & cuts))
```
```output
even ['', 'AB BC AC', 'AB BC CD DA', 'CD DA AC']
cuts 8
both ['', 'AB BC CD DA']
```
The script also tests whether a nonempty edge set can belong to both spaces. Over the reals a nonzero vector has positive squared length. Over $\mathbb F_2$ a vector with even weight has zero dot product with itself. Orthogonality alone cannot guarantee a trivial intersection.
:::

## Exercises {#exercises}

:::: exercise A count with no enumeration {#ex-3-1} ★
The complete graph on five vertices has ten edges. How many even edge sets and how many cuts does it have, counting the empty set once in each space?
::: solution
The dimensions are $10-5+1=6$ and $5-1=4$. This gives $2^6=64$ even sets and $2^4=16$ cuts. Complementary vertex subsets produce the same cut.
```check
same([2**(10-5+1),2**(5-1)],[64,16])
```
:::
::::

:::: exercise An edge in both descriptions {#ex-3-2} ★★
Find a nonempty set that is both even and a cut in the square with diagonal $AC$. Give the vertex set defining the cut.
::: solution nocheck
Take $S=\{A,C\}$. The diagonal is internal. All four outer edges cross to $\{B,D\}$ and together form a cycle. Their indicator is a nonzero vector in both spaces.
:::
::::

:::: exercise Beyond connected graphs {#ex-3-3} ★★★
If the graph has $c$ components, including isolated vertices, derive the two dimensions.
::: solution nocheck
Choose one spanning tree in each component. The forest has $n-c$ edges, so the non-tree edges give $m-n+c$ independent fundamental cycles and span by the same elimination argument. For cuts omit one singleton per component, obtaining dimension $n-c$. Isolated vertices contribute zero to both dimensions.
:::
::::

## Check yourself {#quiz}

```quiz
? Why are distinct fundamental cycles independent?
- [ ] They never share any tree edge
- [x] Each has a private edge outside the spanning tree
- [ ] They must have different lengths
> Inspecting any selected non-tree coordinate prevents cancellation to zero.

? Which operation adds two edge vectors here?
- [x] Symmetric difference
- [ ] Ordinary union
- [ ] Intersection
> A coordinate equal to one in both sets becomes zero.

? What does the dot product with a singleton cut test?
- [ ] The number of spanning trees
- [ ] The distance to the nearest cycle
- [x] The parity of the selected degree at that vertex
> A singleton cut consists of the incident edges at one vertex.
```
