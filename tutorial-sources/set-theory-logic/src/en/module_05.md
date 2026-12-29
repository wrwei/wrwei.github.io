---
title: Orders, maximality and choice
part: 2
minutes: 70
needs: Functions, partitions and induction
lead: A committee wants as many mutually compatible members as possible. A committee that cannot be enlarged may still be smaller than another. See which existence question an order argument can answer.
goals:
  - Distinguish a maximal element from a greatest element
  - Express a choice function as a right inverse
  - Verify a chain upper bound and apply Zorn’s lemma
---

## Which order? {#orders}

A **partial order** $\le$ on $P$ is reflexive, antisymmetric and transitive. Antisymmetry says that $a\le b$ and $b\le a$ together imply $a=b$. A **chain** is a subset in which each pair is comparable. An upper bound for a chain is a point of $P$ above or equal to each member. It need not belong to the chain.

An element $m\in P$ is **maximal** if $m\le p$ implies $p=m$. It is **greatest** if $p\le m$ for all $p\in P$. A greatest element is maximal by antisymmetry, and two greatest elements would each lie above the other, hence agree. Reverse the order to define minimal and least.

::: example Committees on a path
Draw the graph $0$–$1$–$2$, with an edge meaning a conflict. An **independent set** contains no adjacent pair. Under inclusion the two maximal independent sets are $\{1\}$ and $\{0,2\}$. The first blocks both other vertices but has smaller cardinality. There is no greatest element because it would have to contain both sets, including a conflict.
```check
from itertools import combinations
sets3=[set(c) for k in range(4) for c in combinations(range(3),k)]
indep3=[s for s in sets3 if not ({0,1}<=s or {1,2}<=s)]
same([sorted(s) for s in indep3 if not any(s<t for t in indep3)],[[1],[0,2]])
```
:::

A **well-order** is a total order in which every nonempty subset has a least element. The usual order on $\mathbb N$ is a well-order. On $\mathbb Z$ it is total but fails this extra requirement, since the whole set has no least member.

## Making many selections {#choice}

Given a family $(A_i)_{i\in I}$ in which every $A_i$ is nonempty, a **choice function** selects $c(i)\in A_i$ for every index. For a finite family its existence follows by induction, extending a selection by one more element. Even for infinitely many subsets of a fixed well-ordered set there is an explicit rule, namely to take the least member.

The **axiom of choice** asserts that a choice function exists for every set-indexed family of nonempty sets. It supplies existence even without a specified selection method. We will say explicitly when using it. Requiring the sets to be nonempty is essential. An empty index set, however, has the empty choice function.

::: theorem Choice and right inverses
The axiom of choice is equivalent to the assertion that every surjection $p:X\to I$ admits a function $s:I\to X$ with $p\circ s=\operatorname{id}_I$.
:::

::: proof
Assume choice. Each fibre of a surjection is nonempty, so choose $s(i)$ from the fibre over $i$. Then $p(s(i))=i$.

Conversely, given the family, form the tagged union $X=\{(i,a):i\in I,\ a\in A_i\}$. Its projection $p(i,a)=i$ is onto. By the right-inverse assumption there is $s$ with $s(i)=(i,a_i)$ for some $a_i\in A_i$. Taking the second coordinate gives the choice function. Tags keep overlapping sets separate.
:::

## Maximal independent sets beyond finite graphs {#zorn}

We now **invoke Zorn’s lemma**, assuming choice. Over the Zermelo–Fraenkel axioms of set theory (ZF), this lemma is equivalent to the axiom of choice. We use the equivalence without proof. The lemma says that a nonempty partially ordered set in which every chain has an upper bound in that set has a maximal element.

Let $G$ be an undirected graph with a set of vertices and no loops. Fix an independent set $S$, possibly empty. Order all independent sets containing $S$ by inclusion. There is at least one such set, $S$ itself.

For a nonempty chain take its union $T$. It contains $S$. If two adjacent vertices belonged to $T$, each would occur in some member of the chain. Of those two members one contains the other, so one independent set would contain both endpoints of an edge. This is impossible. Thus $T$ is an upper bound in our ordered set. For the empty chain use $S$ itself. Zorn’s lemma supplies a maximal independent set extending $S$.

::: compute Different greedy outcomes
```python
def committee(order):
    chosen = []
    for v in order:
        if all(abs(v-u) != 1 for u in chosen):
            chosen.append(v)
    return sorted(chosen)

for order in [(1, 0, 2), (0, 1, 2)]:
    print(committee(order))
```
```output
[1]
[0, 2]
```
Each rejected vertex has a conflict with a vertex that stays in the result. This proves maximality after all vertices have been visited. The two outcomes show why maximality does not settle an optimisation problem.
:::

## Exercises {#exercises}

:::: exercise Divisibility order {#ex-5-1} ★
Order $\{1,2,3,4,6\}$ by divisibility. Find the least, all maximal elements and any greatest element.
::: solution
One divides every element. The elements four and six have no distinct multiples in the set, while two and three both divide six. Thus the maximal elements are four and six. They are incomparable, so there is no greatest element.
```check
ds=[1,2,3,4,6]
same([i for i in ds if all(j==i or j%i for j in ds)],[4,6])
same([i for i in ds if all(j%i==0 for j in ds)],[1])
```
:::
::::

:::: exercise A missing upper bound {#ex-5-2} ★★
Why can Zorn’s lemma not be applied to the finite subsets of $\mathbb N$ ordered by inclusion?
::: solution nocheck
The finite initial segments $\{0,\ldots,n\}$ form a chain. An upper bound must contain every natural number and therefore cannot be finite. In fact each finite set can be enlarged by adding a missing number, so no maximal element exists.
:::
::::

:::: exercise A direct construction for a listed graph {#ex-5-3} ★★★
Suppose the vertices of an undirected graph without loops are listed as $v_0,v_1,\ldots$. Construct a maximal independent set without appealing to Zorn’s lemma.
::: solution nocheck
Start empty. At stage $n$ include $v_n$ exactly when it has no selected neighbour. Take the union of all stages. Any two selected vertices occur together at some finite stage, so cannot be adjacent. Every omitted vertex was rejected at its visit because of an earlier selected neighbour, which remains in the union. Hence none can be added.
:::
::::

## Check yourself {#quiz}

```quiz

? In a total order, what follows from maximality of $m$?
- [ ] $m$ is least
- [x] $m$ is greatest
- [ ] The set is finite
> Every element is comparable to $m$, and none can be strictly larger.

? Why does the union argument use a chain?
- [ ] Every chain is finite
- [ ] The union is always a member of the chain
- [x] One of two members contains the other
> This places both proposed endpoints inside one independent set.

? What does a right inverse of $p$ select?
- [x] One preimage of each output in the codomain
- [ ] All preimages of each output
- [ ] A greatest element of each fibre
> The equation $p(s(i))=i$ puts $s(i)$ in the appropriate fibre.
```
