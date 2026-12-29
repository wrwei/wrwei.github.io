---
title: Certificates, NP and coNP
lead: Exams must fit into three time slots. A timetable is easy to inspect. What evidence would convince you that none can work?
part: 1
minutes: 50
needs: Explicit graph encodings and polynomial time
goals:
  - State both obligations of a verifier
  - Design and test a graph colouring certificate
  - Explain what complementing a decision problem changes
---

## A checkable claim {#witness}

In the exam model, think of each time slot as one of three labels. Each exam uses one label. A listed pair of exams must use different labels. Other pairs may share because the model places no other restrictions on them. This is **3-colourability** of an explicitly given simple undirected graph. A certificate lists a colour in $\{0,1,2\}$ for every vertex.

A language $L$ belongs to **NP** if and only if there exist a polynomial $p$ and a deterministic polynomial-time verifier $V$ such that for every input $x$,

$$
x\in L\iff\exists y\ (|y|\le p(|x|)\ \land\ V(x,y)=1).
$$

**Completeness** requires at least one short certificate to pass for each yes instance. **Soundness** requires every allowed certificate to fail for a no instance. A nondeterministic machine can guess a length and certificate within the bound, then run the verifier. Every branch ends in polynomial time. Conversely the choices of an accepting polynomial run can be written down and replayed, giving the verifier interpretation of nondeterministic polynomial time.

## Check the entire assignment {#verify}

Check length and legal colours first, then verify every edge. With two bits per vertex the certificate fits in linear space. Any valid colouring passes. A passing assignment is a colouring by the two tests. The code assumes a well-formed graph with vertices numbered from zero and checks candidate tuples of integers.

::: compute Separate checking from enumeration
```python
from itertools import combinations, product
def verify(n, edges, colours):
    return (len(colours) == n
            and all(type(c) is int and c in (0,1,2) for c in colours)
            and all(colours[i] != colours[j] for i,j in edges))
def find(n, edges):
    edges = tuple(edges)
    for colours in product(range(3),repeat=n):
        if verify(n, edges, colours):
            return colours
edges = list(combinations(range(4),2))
print(find(4,edges))
print(find(4,edges[:-1]))
assert not verify(4,edges,(0,1,2,3))
assert find(4,iter(edges)) is None
assert find(0,[]) == ()
```
```output
None
(0, 1, 2, 2)
```
:::

Four mutually adjacent vertices require four colours. Removing the edge between 2 and 3 lets them share one colour. The tuple in `find` lets every candidate use the full edge list, even when the caller passes a one-use iterator. Checking one proposal takes at most one pass through all vertices and edges, while the loop in `find` may try $3^n$ proposals.

## Which answer needs evidence? {#complement}

A language belongs to **coNP** when its complement belongs to NP. Four mutually adjacent vertices prove that a graph is not 3-colourable. Yet a five-cycle with an extra vertex adjacent to every cycle vertex needs four colours and has no such four-vertex clique. The odd cycle needs three colours, leaving none for the extra vertex. Rejecting one bad colouring also falls short, because another colouring might work.

Every language in P belongs to both classes. A verifier can ignore the certificate and run the decider, and swapping the answers of a decider decides the complement within the same bound. Exhaustively enumerating polynomial-length certificates also shows every NP language is decidable. The number of candidates may be exponential.

## Exercises {#exercises}

:::: exercise Search size {#ex-2-1} ★
How many assignments does the four-vertex complete graph force `find` to inspect?
::: solution
Each of four vertices has three choices. All $3^4=81$ fail, since two vertices must share a colour and are adjacent.
```check
same(3**4,81)
```
:::
::::

:::: exercise A flawed verifier {#ex-2-2} ★★
Which obligation fails if the colour-range test is removed?
::: solution nocheck
Soundness fails. The tuple `(0,1,2,3)` satisfies every inequality for the complete graph on four vertices, despite using a fourth colour.
:::
::::

:::: exercise Two colours instead {#ex-2-3} ★★★
Give a certificate of failure for every graph that cannot be coloured with two colours.
::: solution nocheck
Use a simple odd cycle. Alternating colours around it is impossible. For existence, colour each breadth-first tree by depth parity. If this fails, a same-parity edge together with the tree path between its endpoints forms an odd cycle. A cycle of at most $n$ vertices can be checked directly.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition is necessary and sufficient for a no instance?
- [ ] One certificate fails.
- [ ] Most certificates fail.
- [x] All allowed certificates fail.
> The quantifier for acceptance is existential.

? What does the N in NP refer to?
- [x] Nondeterministic
- [ ] Negative
- [ ] Nonpolynomial
> Deterministic polynomial algorithms are also allowed.

? If L lies in coNP, where must its complement lie?
- [ ] P
- [x] NP
- [ ] Outside NP
> This is the definition of coNP.
```
