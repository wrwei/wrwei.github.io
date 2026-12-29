---
title: Deduction and soundness
part: 3
minutes: 75
needs: First-order satisfaction and substitution
lead: A proof can move from a universal claim to an individual case. Reversing that move requires a condition on the assumptions. See the condition fail in a two-element structure, then prove why it works.
goals:
  - Separate derivability from semantic consequence
  - Track assumptions through a natural deduction proof
  - Prove soundness for the stated rules and use a countermodel
---

## Two different questions {#consequence}

A **model** of a set of sentences is a structure satisfying every sentence in the set. With free variables present we work with a structure and an assignment together. Write $\Gamma\models\phi$ if every such pair satisfying all formulas in $\Gamma$ satisfies $\phi$. A **countermodel**, with an assignment if needed, refutes consequence by satisfying the premises and falsifying the conclusion.

Write $\Gamma\vdash\phi$ when a finite tree of specified inference rules concludes $\phi$ with all undischarged assumptions in $\Gamma$. This is a question about expressions and rules. Until we prove **soundness**, the existence of a tree alone gives no general guarantee about truth in structures.

::: example A failed implication
Does $\forall x\,\exists y\,E(x,y)$ imply $\exists y\,\forall x\,E(x,y)$? Take the domain $\{0,1\}$ with $E$ interpreted as equality. Each $x$ can use $y=x$. Neither candidate for a common $y$ equals both points. This structure is a countermodel.
```check
pts=[0,1]
same(int(all(any(i==j for j in pts) for i in pts)),1)
same(int(any(all(i==j for i in pts) for j in pts)),0)
```
:::

## A small natural deduction system {#rules}

Here are all the rules we allow in this lesson. They cover a fragment, so some valid formulas will have no proof in this system. In every rule, the surrounding assumptions $\Gamma$ stay available. We write $\Gamma,\phi$ for $\Gamma\cup\{\phi\}$.

1. **Assumption.** If $\phi\in\Gamma$, infer $\Gamma\vdash\phi$.
2. **Conjunction.** From proofs of $\phi$ and $\psi$ under $\Gamma$ infer $\phi\land\psi$ there. From their conjunction infer either conjunct.
3. **Implication elimination.** From $\phi\to\psi$ and $\phi$ under $\Gamma$, infer $\psi$.
4. **Implication introduction.** From $\Gamma,\phi\vdash\psi$, discharge the added assumption to infer $\Gamma\vdash\phi\to\psi$.
5. **Universal elimination.** From $\forall x\,\phi$ infer $\phi[t/x]$ with capture-free substitution.
6. **Universal introduction.** From $\Gamma\vdash\phi$ infer $\Gamma\vdash\forall x\,\phi$ provided $x$ is free in no member of $\Gamma$.
7. **Existential introduction.** From $\phi[t/x]$ infer $\exists x\,\phi$, again using capture-free substitution.

Consider unary predicates $P,Q$. Let $H=\forall x\,(P(x)\to Q(x))$. To derive $H\vdash\forall y\,(P(y)\to Q(y))$, begin with a temporary premise.

| Step | Open assumptions | Conclusion | Rule |
|---|---|---|---|
| 1 | $H,P(y)$ | $H$ | Assumption |
| 2 | $H,P(y)$ | $P(y)\to Q(y)$ | Universal elimination on 1 |
| 3 | $H,P(y)$ | $P(y)$ | Assumption |
| 4 | $H,P(y)$ | $Q(y)$ | Implication elimination on 2 and 3 |
| 5 | $H$ | $P(y)\to Q(y)$ | Discharge 3 using 4 |
| 6 | $H$ | $\forall y\,(P(y)\to Q(y))$ | Universal introduction on 5 |

At step 4 the assumption $P(y)$ is still open. Generalising $Q(y)$ there would be invalid. At step 5 the only open assumption is the sentence $H$, so the restriction is met.

## Why each derivation preserves truth {#soundness}

::: theorem Soundness of these rules
For every $\Gamma,\phi$, if $\Gamma\vdash\phi$ using the rules above, then $\Gamma\models\phi$.
:::

::: proof
Induct on the height of the proof tree. The induction claim covers **every** assumption set, structure and assignment. This scope lets us change the context or assignment inside the proof. At a leaf the formula is an assumption, hence true under any interpretation satisfying all the assumptions.

For conjunction, the truth table says the conjunction is true exactly when both parts are. Implication elimination is valid because a true implication with true antecedent has true consequent. In each case apply the induction hypothesis to the shorter proofs of the premises.

For implication introduction fix $\mathcal M,v$ satisfying $\Gamma$. If $\phi$ is false the implication is true. Otherwise $\mathcal M,v$ satisfies the larger context $\Gamma,\phi$. By induction the subproof gives $\psi$ there, so the implication holds either way.

For universal elimination, induction gives the universal premise. Use the value of $t$ as the candidate for $x$. The substitution theorem in Module 6 gives the claimed instance. For existential introduction, induction gives a true instance. The substitution theorem then shows that the value of $t$ witnesses the existential formula.

For universal introduction fix $\mathcal M,v$ satisfying $\Gamma$ and any $d$ in the domain. Since $x$ is free in no assumption, $v[x:=d]$ still satisfies every assumption in this structure. Induction now gives $\phi$ under that modified assignment. The value $d$ was arbitrary, so $\forall x\,\phi$ holds under the original assignment. This exhausts the rules.
:::

The converse property, that every semantic consequence admits a derivation, is **completeness**. The proof above establishes just one direction. In our system we can even see a limitation by temporarily interpreting equality as an empty binary relation. All the listed rules remain sound under that altered reading because none uses a special property of equality. But $c=c$ is false under that reading. Hence there can be no proof of $c=c$ from no premises here, despite its validity under the intended equality semantics.

::: compute A forbidden generalisation
Let $P$ be any subset of a two-element domain. Find all cases where $P(x)$ holds under the assignment but $\forall x\,P(x)$ fails.
```python
from itertools import product

for values in product([False, True], repeat=2):
    for x in range(2):
        if values[x] and not all(values):
            print(values, x)
```
```output
(False, True) 1
(True, False) 0
```
A counterexample on two points rules out the unrestricted rule on all structures. Searching two points and finding nothing would not prove general validity.
:::

## Exercises {#exercises}

:::: exercise A countermodel for a converse {#ex-7-1} ★
Over a one-element domain, how many choices of $P,Q$ satisfy $\forall x\,(P(x)\to Q(x))$ but falsify $\forall x\,(Q(x)\to P(x))$?
::: solution
The second implication fails only when the sole point belongs to $Q$ and not to $P$. That makes the first implication true. There is exactly one choice.
```check
from itertools import product
same([(i,j) for i,j in product([0,1],repeat=2) if (not i or j) and not (not j or i)],[(0,1)])
```
:::
::::

:::: exercise Prove an implication {#ex-7-2} ★★
Derive $(P(c)\land Q(c))\to\exists x\,Q(x)$ without premises.
::: solution nocheck
Assume $P(c)\land Q(c)$. Eliminate conjunction to infer $Q(c)$. Introduce the existential quantifier using $c$ as the witness term. Implication introduction discharges the only assumption, yielding the requested sentence.
:::
::::

:::: exercise An open premise {#ex-7-3} ★★★
From $\Gamma=\{P(x),\forall z\,(P(z)\to Q(z))\}$ derive $Q(x)$. Can $\forall x\,Q(x)$ be derived from the same assumptions?
::: solution nocheck
Instantiate the second assumption at $x$ and use implication elimination with the first. Generalisation is blocked because $x$ occurs free in $P(x)$. To exclude every possible derivation, take domain $\{0,1\}$ with $P=Q=\{0\}$ and $v(x)=0$. Both premises hold but $\forall x\,Q(x)$ fails at one. Soundness now rules out a derivation.
:::
::::

## Check yourself {#quiz}

```quiz

? What does $\Gamma\models\phi$ quantify over here?
- [ ] Only proofs from $\Gamma$
- [x] All structures and assignments satisfying $\Gamma$
- [ ] Only finite structures
> Consequence is a semantic condition.

? When can we introduce $\forall x$ directly from a derivation of $\phi$?
- [ ] Whenever $x$ is absent from the conclusion
- [ ] Whenever the domain has two elements
- [x] When $x$ is free in no open assumption
> Changing the value of $x$ must preserve the assumptions used by the proof.

? A countermodel has been found. What follows by soundness?
- [x] No derivation exists in the stated system
- [ ] The premises have no models
- [ ] The conclusion is false in every model
> A derivation would force the conclusion even in this countermodel.
```
