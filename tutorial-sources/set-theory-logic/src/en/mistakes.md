---
title: Common mistakes
lead: Test a tempting claim on a small example. Keep the failed step visible when repairing it.
---

## Sets, sizes and choices {#sets}

### An empty family and a family containing the empty set

For $U=\{1,2\}$, intersecting no restrictions leaves all of $U$. Intersecting the single restriction $\varnothing$ leaves nothing. [Write the universal membership test](module_01_EN.html#families) before simplifying.

### Assuming every rule descends to a quotient

If $a\sim b$ when the integers have the same parity, the proposed rule $[a]\mapsto a$ sends $[1]=[3]$ to two different integers. The repair $[a]\mapsto(-1)^a$ is [independent of representatives](module_02_EN.html#quotient).

### Listing an infinite array one row at a time

The second row is never reached if the first is infinite. Instead [visit finite diagonals](module_03_EN.html#countable). A cell with coordinates $(i,j)$ appears on diagonal $i+j$.

### Reversing an injection everywhere

For $g(n)=n+1$ on the naturals, $g^{-1}(0)$ is undefined. Even after handling zero, another branch may reuse its partner. [Cantor–Bernstein](module_04_EN.html#reach) propagates the forced matches before reversing any remaining arrows.

### Forgetting where an upper bound must live

Finite initial segments have union $\mathbb N$. This union is outside the partially ordered set of **finite** subsets. [Zorn’s lemma](module_05_EN.html#zorn) requires upper bounds inside the specified partially ordered set.

## Logic and models {#logic}

### Substitution by text replacement

Replacing $x$ by $y$ in $\exists y\,E(x,y)$ requires renaming the binder first. The [capture-free result](module_06_EN.html#substitution) is $\exists z\,E(y,z)$. A graph without loops can still satisfy this formula.

### Generalising from an open assumption

From $P(x)$ as an assumption one can derive $P(x)$ immediately. In a two-element domain $P$ may hold only at the assigned point. [Universal introduction](module_07_EN.html#rules) checks every open assumption for a free occurrence of the variable.

### Treating one failed proof attempt as a countermodel

A blocked inference only rules out that step. To rule out all proofs using [soundness](module_07_EN.html#soundness), give a structure and assignment satisfying every premise while falsifying the conclusion.

### Letting the number of colours grow

Every finite clique can use one fresh colour per vertex. An infinite clique still has no finite colouring. The [project theorem](module_08_EN.html#colouring) requires one fixed palette that works for every finite induced subgraph.
