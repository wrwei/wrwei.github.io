---
title: Products, coproducts and universal properties
part: 2
minutes: 65
needs: Modules 1–3, ordered pairs and set operations
lead: Combine two data fields without losing either value. Then combine two catalogues without accidentally identifying entries. The direction of the arrows decides which problem you are solving.
goals:
  - Write the existence and uniqueness clauses of a product
  - Derive the dual property for a coproduct
  - Interpret both constructions in finite sets and partial orders
---

## Two fields on a record {#product}

Suppose specimens have both a colour and a material. Let $A$ be the set of colours and $B$ the set of materials. The actual assignments on a set $X$ of specimens are $f:X\to A$ and $g:X\to B$. Can we store both assignments as a single field and recover them exactly?

Let $P=A\times B$ be all ordered pairs. Its **projections** $p:P\to A$ and $q:P\to B$ read the two coordinates. Set $u(x)=(f(x),g(x))$. Then $p\circ u=f$ and $q\circ u=g$. Any map satisfying these equations must have those same two coordinates at each input. There is exactly one such map. This argument works for every choice of $X,f,g$.

::: definition Product
In a category a **product** of $A,B$ is an object $P$ with arrows $p:P\to A$, $q:P\to B$ such that for every $X$ and arrows $f:X\to A$, $g:X\to B$, there is a unique $u:X\to P$ satisfying

$$
p\circ u=f,\qquad q\circ u=g.
$$

Write $u=\langle f,g\rangle$. The two equations and the unique factorisation are the **universal property**. They refer only to arrows and their composites.
:::

What goes wrong if $P$ contains just the combinations present in one catalogue? If a red wooden specimen is missing from that catalogue, maps from a singleton picking red and wood have no lift. Conversely if two different entries in $P$ encode the same pair, a singleton picking that pair has two lifts. Existence excludes missing combinations and uniqueness excludes duplicates.

::: compute Count the lifts
Use two colours and two materials, each encoded as 0 or 1. Treat each row number as a separate element of a proposed product. Count the choices of a row for every pair of values.
```python
from itertools import product

pairs = list(product(range(2), repeat=2))
tables = [pairs, pairs[::-1], pairs[:-1]+[(0, 0)]]
for table in tables:
    counts = [table.count(pair) for pair in pairs]
    print(counts, all(n == 1 for n in counts))
```
```output
[1, 1, 1, 1] True
[1, 1, 1, 1] True
[2, 1, 1, 0] False
```
All three tables have four rows. Only two pass. A permutation of row identifiers is harmless when it preserves both projections under the comparison. To see why testing singleton sources suffices in sets, choose the unique row for each pair $(f(x),g(x))$ separately.
:::

## What does uniqueness buy us? {#unique}

::: theorem
Any two products of $A,B$ have a unique isomorphism **preserving the projections**.
:::

::: proof
Let $(P,p,q)$ and $(P',p',q')$ be products. By the property of $P'$, there is a unique $u:P\to P'$ with $p'u=p$ and $q'u=q$, writing juxtaposition for composition. In the reverse direction obtain $v:P'\to P$ with $pv=p'$ and $qv=q'$. Then

$$
p(vu)=(pv)u=p'u=p,\qquad q(vu)=q.
$$

Both $vu$ and $1_P$ solve the same problem with source $P$ and prescribed pair $p,q$. Uniqueness gives $vu=1_P$. Likewise $uv=1_{P'}$. Thus $u$ is invertible, and the first application already proved uniqueness among projection-preserving arrows.
:::

A set with four entries has many permutations. Only one preserves both readings of a given product with its fixed projections. In proofs the useful general rule is that two arrows into a product agree once their composites with **each** projection agree.

## Two catalogues, one interface {#coproduct}

A fossil collection $A$ and a mineral collection $B$ both have an item numbered 17. An ordinary union of identifier sets would collapse these two items. Use the **disjoint union** $A\sqcup B$ of tagged elements $(0,a)$ and $(1,b)$. Write $i:A\to A\sqcup B$, $j:B\to A\sqcup B$ for the maps adding tags.

To describe any processing step on the combined collection, specify one function $f:A\to X$ and another $g:B\to X$. Branch on the tag. Send $(0,a)$ to $f(a)$ and $(1,b)$ to $g(b)$. This defines the only possible function compatible with the two original steps.

::: definition Coproduct
A **coproduct** consists of $Q$ with arrows $i:A\to Q$, $j:B\to Q$. For every $f:A\to X$, $g:B\to X$ there is a unique $u:Q\to X$ with $ui=f$ and $uj=g$. This is the product property in the opposite category.
:::

## Products and coproducts in an order {#order}

In a poset a pair of arrows out of $P$ to $A,B$ makes $P$ a lower bound. Asking for an arrow $X\to P$ from every other lower bound means $X\le P$. There is never more than one such arrow. Thus a product is a **greatest lower bound**, or meet. Dually a coproduct is a **least upper bound**, or join. In the power set of a fixed set ordered by inclusion, these are intersection and union. The union works here even with overlap because the arrows record inclusion only.

Existence depends on the category. Take a discrete category on two different objects, meaning only the two identity arrows exist. No object maps to both, so their product cannot exist. This is why a universal property is a test that a proposed construction must pass.

## Exercises {#exercises}

:::: exercise Same number of objects? {#ex-4-1} ★
In sets take $A=\{1,2\}$ and $B=\{2,3,4\}$. Count elements of $A\times B$, $A\sqcup B$ and $A\cup B$.
::: solution
There are $2\cdot3=6$ ordered pairs and $2+3=5$ tagged elements. The ordinary union has 4 elements since the two occurrences of 2 coincide.
```check
same([2*3,2+3,2+3-1],[6,5,4])
```
:::
::::

:::: exercise The diagonal {#ex-4-2} ★★
If $A\times A$ exists with projections $p,q$, construct the arrow $\Delta:A\to A\times A$ that duplicates its input. Prove it is monic without using elements.
::: solution nocheck
Put $\Delta=\langle1_A,1_A\rangle$. Then $p\Delta=1_A$. Thus $p$ is a left inverse and $\Delta$ is monic by Module 2.
:::
::::

:::: exercise A product with a terminal object {#ex-4-3} ★★★
Let $T$ be terminal. Prove $A$ itself can serve as $A\times T$.
::: solution nocheck
Take projections $1_A$ and the unique $t:A\to T$. Given $f:X\to A$ and $g:X\to T$, the only possible factor is $f$ since $1_Au=f$ forces $u=f$. It works because $tf$ and $g$ are both arrows from $X$ to the terminal object.
:::
::::

## Check yourself {#quiz}

```quiz
? Which arrows belong to a product of $A,B$?
- [ ] $A\to P$ and $B\to P$
- [ ] Only $A\to B$
- [x] $P\to A$ and $P\to B$
> Projections read information from the product.

? In a power set ordered by inclusion, what is the product of two subsets?
- [ ] Tagged disjoint union
- [x] Intersection
- [ ] Union
> The intersection is the greatest common lower bound.

? Two rows of a proposed set product encode the same pair. Which clause fails?
- [x] Uniqueness
- [ ] Associativity of composition
- [ ] The identity laws of the category
> A singleton can select either row and still give both required values.
```
