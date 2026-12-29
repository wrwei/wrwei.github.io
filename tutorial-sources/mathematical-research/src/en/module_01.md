---
title: From an observation to a research question
part: 1
minutes: 55
needs: Finite trees and paths, the degree sum formula and induction
lead: A path and a star can have the same number of edges and wildly different travel distances. Decide what else to measure, and make a question precise enough that two people can test it independently.
goals:
  - Separate a description from a universal or an existence claim
  - Specify a family of objects, a statistic and its feasible range
  - Record small cases and the first proof obligations
---

## Two drawings are enough to get started {#observation}

In the [network project](../mathematical-proof/module_08_EN.html#project) a connected network on $n$ stations with $n-1$ tracks was a tree. Draw two trees on seven stations. Join them in a single path in one drawing. Connect six outer stations directly to the same hub in the other. Both drawings have six tracks. The longest shortest journey takes six steps in the path and two in the star.

Count the dead ends. There are two in the path and six in the star. A tentative sentence for a notebook might be “more dead ends make journeys shorter”. The two drawings suggest a direction to explore. They do not tell us whether we should compare every pair of trees, the best possible designs or an average under some probability model.

## Specify the objects and the measurements {#scope}

Throughout the investigation a tree is a finite connected simple undirected graph without cycles. Edges have unit length. Unless stated otherwise $n\ge3$. A **leaf** has degree one, even if we draw the tree with a designated top vertex. We measure distances in edges and use these quantities.

| Symbol | Measurement |
| --- | --- |
| $n$ | Number of vertices |
| $f(T)$ | Number of leaves of tree $T$ |
| $d(T)$ | Diameter, the maximum distance between vertices |

Compare a universal conjecture with an existence question. For a fixed $n$ we could ask if $f(S)>f(T)$ always implies $d(S)<d(T)$. A different question, and the one we will pursue, is which pairs of integers $(f,d)$ occur together in **at least one** tree on $n$ vertices. A counterexample to the first can be useful evidence for the second.

::: compute Give the same diameter to different designs
A collection of paths of positive lengths meeting only at their common first vertex forms a tree. Use at least two such arms. Its leaf count is the number of arms and its diameter is the sum of the two largest lengths. A path joining the two longest tips attains that sum. Every other path uses at most two arms.
```python
def record(arms):
    assert len(arms) >= 2 and min(arms) >= 1
    a, b = sorted(arms, reverse=True)[:2]
    return 1 + sum(arms), len(arms), a + b

for arms in [(3,3), (2,2,2), (3,2,1), (2,2,1,1), (1,)*6]:
    print(arms, record(arms))
```
```output
(3, 3) (7, 2, 6)
(2, 2, 2) (7, 3, 4)
(3, 2, 1) (7, 3, 5)
(2, 2, 1, 1) (7, 4, 4)
(1, 1, 1, 1, 1, 1) (7, 6, 2)
```
The designs with arms $(2,2,2)$ and $(2,2,1,1)$ have different leaf counts and the same diameter. The strict comparison is already false. The designs $(2,2,2)$ and $(3,2,1)$ also show that $n$ and $f$ together need not determine $d$.
:::

## Get the boundary cases onto paper {#boundary}

Each endpoint of a longest path is a leaf. Otherwise an extra neighbour would either extend the path or close a cycle. At least one vertex has degree at least two because the connected tree has at least three vertices. Hence $2\le f\le n-1$. Likewise $2\le d\le n-1$. These bounds restrict the search, but they allow the impossible pair $(n-1,n-1)$ when $n>3$.

The $d-1$ internal vertices of a diameter path are distinct nonleaves. Together with all $f$ leaves this gives the first joint constraint

$$
n\ge d+f-1.
$$

Can $n$ be arbitrarily large if $d$ and $f$ stay fixed? This is a useful next question because a positive or negative answer will tell us what kind of proof to look for.

## Start a research notebook {#notebook}

On one page record your conventions, the existence question, two drawings that force different answers to an earlier conjecture, one proved inequality and a still unresolved case. Label each entry as a question, computation, conjecture or proof. Leave the rejected conjecture visible. It records why the current question has the quantifier it does.

## Exercises {#exercises}

:::: exercise Count edges or vertices? {#ex-1-1} ★
A path is described by a list of eight consecutive vertices. What are its values of $(n,f,d)$?
::: solution
$(8,2,7)$. The endpoints are the only leaves. There are seven steps between them, one fewer than the number of listed vertices.
```check
same(8-1,7)
```
:::
::::

:::: exercise Stronger counterevidence {#ex-1-2} ★★
Can a tree with strictly more leaves also have strictly greater diameter than another tree of the same order? Try nine vertices.
::: solution
Use arms $(2,2,2,2)$ and $(4,1,1,1,1)$. Both have nine vertices. The first has four leaves and diameter four, the second five leaves and diameter five. Even the non-strict monotonicity guess fails.
```check
for lengths, count in [([2,2,2,2],4),([4,1,1,1,1],5)]:
    same(1+sum(lengths),9)
    same(sum(lengths[:2]),count)
    same(len(lengths),count)
```
:::
::::

:::: exercise Tightness of the first constraint {#ex-1-3} ★★★
Show that for every $f,d\ge2$ some tree has exactly $d+f-1$ vertices, $f$ leaves and diameter $d$.
::: solution
Start with a path of length $d$. Attach $f-2$ new leaves directly to any one internal vertex. Each new leaf is at most $1+(d-1)=d$ steps from a path vertex and at most two from another new leaf. The original endpoints stay leaves. The order is $(d+1)+(f-2)=d+f-1$.
```check
for d in range(2,10):
    for f in range(2,10):
        same(d+1+f-2,d+f-1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which statement settles a proposed feasible triple?
- [ ] Three unrelated trees, one for each measurement.
- [x] One tree with all three required measurements.
- [ ] The measurements separately satisfy their obvious bounds.
> The same witness must realise every measurement.

? What is fixed when testing the monotonicity conjecture?
- [x] The number of vertices.
- [ ] The diameter of each tree.
- [ ] The number of leaves.
> The conjecture compares trees of the same order.

? Which vertices were counted to prove the lower bound on n?
- [ ] All leaves and every vertex of that path, counting each endpoint twice.
- [ ] Only vertices of degree two.
- [x] All leaves and the internal vertices of one longest path.
> The two counted sets are disjoint.
```
