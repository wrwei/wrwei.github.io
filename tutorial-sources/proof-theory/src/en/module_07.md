---
title: Quantifiers and fresh parameters
part: 3
minutes: 80
needs: First-order satisfaction, variable assignments and substitution
lead: A witness picked after seeing the input may depend on it. Track this dependency through a proof and locate the exact inference that would incorrectly turn it into a uniform witness.
goals:
  - Apply four quantifier rules in a classical sequent calculus
  - Prove soundness of the rules that need fresh parameters
  - Check one order of quantifiers by proof and the other by countermodel
---

## Return to classical sequents {#scope}

Use the classical sequents of [Module 3](module_03_EN.html#meaning) in first-order logic with nonempty domains. A refutation now consists of a structure and an assignment to free variables, with the same left-true and right-false requirements. Review [first-order semantics](../set-theory-logic/module_06_EN.html#semantics) and [capture-free substitution](../set-theory-logic/module_06_EN.html#substitution).

Write $A(t)$ for the result of substituting a term $t$ for free occurrences of a designated variable $x$ in $A(x)$. A **fresh parameter** $a$ here is a new variable absent from the entire conclusion of the rule, including the background. Choose all such names distinct when constructing a proof. It is treated as free in the premise.

## Which side gets to choose? {#rules}

Each row gives one permitted inference from premise to goal. For this lesson allow weakening and contraction on either side as explicit rules. Both preserve first-order validity by the same refutation argument as in [Module 5](module_05_EN.html#admissible).

| Goal | Premise | Requirement |
| --- | --- | --- |
| $\Gamma,\forall x\,A(x)\Rightarrow\Delta$ | $\Gamma,A(t)\Rightarrow\Delta$ | Any term $t$ |
| $\Gamma\Rightarrow\Delta,\exists x\,A(x)$ | $\Gamma\Rightarrow\Delta,A(t)$ | Any term $t$ |
| $\Gamma\Rightarrow\Delta,\forall x\,A(x)$ | $\Gamma\Rightarrow\Delta,A(a)$ | Fresh $a$ |
| $\Gamma,\exists x\,A(x)\Rightarrow\Delta$ | $\Gamma,A(a)\Rightarrow\Delta$ | Fresh $a$ |

::: theorem All four rules preserve validity
If the premise is valid, so is the goal.
:::

::: proof
Argue by contraposition. Take a refutation of the goal. Extend its assignment to any extra variables of $t$ by choosing arbitrary domain values. This is possible because the domain is nonempty, and the truth of the goal is unchanged. A true universal on the left has every instance true, including the one at the value of $t$. A false existential on the right has every instance false. By substitution the same structure and assignment refute the chosen premise in either case.

A false universal on the right has a domain element $d$ where $A$ fails. Change only the value of $a$ to $d$. This leaves the background unchanged and makes $A(a)$ false. Similarly a true existential on the left has a witness $d$. Assigning it to $a$ makes $A(a)$ true without disturbing anything else. Freshness guarantees that the change affects none of the other variable occurrences relevant to the argument.
:::

Without freshness the initial sequent $P(a)\Rightarrow P(a)$ could yield $P(a)\Rightarrow\forall x\,P(x)$. In a two-element domain with $P$ true only at the assigned value of $a$, that conclusion fails. The very change of assignment needed by the soundness proof would destroy the left premise.

## A uniform witness gives individual witnesses {#witness}

Prove the following by working backwards.

$$
\exists y\,\forall x\,R(x,y)
\Rightarrow\forall x\,\exists y\,R(x,y).
$$

1. Use the existential on the left with fresh $a$ to obtain $\forall x\,R(x,a)\Rightarrow\forall x\,\exists y\,R(x,y)$.
2. Use the universal on the right with fresh $b$ to obtain $\forall x\,R(x,a)\Rightarrow\exists y\,R(b,y)$.
3. Instantiate the universal on the left with $b$. Choose $a$ for the existential on the right. We arrive at the initial sequent $R(b,a)\Rightarrow R(b,a)$.

::: compute Turn the arrow around
Enumerate every binary relation on a two-point domain. For the reversed claim a refutation needs a nonempty row for each input and no column filled everywhere. A relation can have these properties already on the smallest domain with distinct elements.
```python
from itertools import product

D = range(2)
different = []
for bits in product([0,1], repeat=4):
    R = {(x,y) for x in D for y in D if bits[2*x+y]}
    individual = all(any((x,y) in R for y in D) for x in D)
    uniform = any(all((x,y) in R for x in D) for y in D)
    assert not uniform or individual
    if individual and not uniform:
        different.append(sorted(R))
print(len(different))
for relation in different:
    print(relation)
```
```output
2
[(0, 1), (1, 0)]
[(0, 0), (1, 1)]
```
:::

## Why finite propositional search stops working here {#limits}

In a language with constant $c$ and unary function $f$, one left universal admits instances at $c,f(c),f(f(c)),\ldots$. Even a valid goal may require using the same universal more than once. Backward contraction can make a copy, increasing weight. The finite branching and strict decrease arguments of Module 4 no longer apply to unrestricted choices of terms and repetitions. This observation alone does not prove undecidability.

## Exercises {#exercises}

:::: exercise Count the countermodels {#ex-7-1} ★
Without enumerating, prove the count in the experiment.
::: solution
The two row supports are nonempty and disjoint, since their intersection would give a shared column. In a set of size two they must be opposite singletons. Either singleton may be the first row, giving two choices.
```check
from itertools import product
same(sum(bool(a or b) and bool(c or d) and not (a and c or b and d) for a,b,c,d in product([0,1],repeat=4)),2)
```
:::
::::

:::: exercise A missing restriction {#ex-7-2} ★★
Why is $\exists x\,P(x)\Rightarrow P(a)$ not justified by the initial premise $P(a)\Rightarrow P(a)$?
::: solution nocheck
The proposed fresh parameter already occurs on the right in the conclusion. In a two-element domain let only the other element satisfy $P$. The existential is true and $P(a)$ is false.
:::
::::

:::: exercise Use the same law twice {#ex-7-3} ★★★
Derive $P(c),\forall x\,(P(x)\to P(f(x)))\Rightarrow P(f(f(c)))$.
::: solution nocheck
Read contraction backwards and instantiate the two copies at $c$ and $f(c)$. Write $A=P(c),B=P(f(c)),C=P(f(f(c)))$. In $A,A\to B,B\to C\Rightarrow C$ split the left $B\to C$. The branch with $C$ on the left is initial. The other branch is $A,A\to B\Rightarrow C,B$. Splitting $A\to B$ gives initial sequents with shared $A$ and shared $B$ respectively.
:::
::::

## Check yourself {#quiz}

```quiz
? Where is a fresh parameter required?
- [x] Introducing a universal on the right.
- [ ] Introducing an existential on the right.
- [ ] Instantiating a universal on the left.
> A false universal may have a counterexample at an arbitrary domain element.

? Why can a term be used for a left universal?
- [ ] Every term is a fresh parameter.
- [ ] Every element must have a constant name.
- [x] Truth of the universal gives truth at the term's value.
> The argument only needs the value of the chosen term.

? What does the identity relation on two elements show?
- [ ] Quantifiers always commute.
- [x] Individual witnesses need not give a uniform witness.
- [ ] Existential statements are never true.
> Each row contains its own diagonal entry, with no common column.
```
