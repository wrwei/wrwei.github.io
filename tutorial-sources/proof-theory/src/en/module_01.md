---
title: Proof trees and open assumptions
part: 1
minutes: 60
needs: Implication, conjunction and structural induction
lead: Two proofs may end in the same formula while relying on different assumptions. Give each use of an assumption a name and trace where that name goes out of scope.
goals:
  - Read a natural deduction judgement as a claim about a proof tree
  - Build a proof by composing introductions and eliminations
  - Prove weakening by induction on derivations
---

## What has actually been proved? {#judgements}

Suppose you have a proof of $Q$ assuming $P$ and $P\to Q$. Closing the assumption $P$ gives a proof of $P\to Q$ that may still rely on $P\to Q$. It does little to settle whether $P\to Q$ follows without assumptions. A proof needs a record of its dependencies.

Begin with atoms $P,Q,R,\ldots$ and build formulas using $\land$ and $\to$. Implication associates to the right. A **context** $\Gamma$ is a finite list of distinct names each assigned a formula. The same formula may have several names. Their order is immaterial. The judgement

$$
\Gamma\vdash t:A
$$

says that the proof expression $t$ derives formula $A$ using only names available in $\Gamma$ as open assumptions. Some names in $\Gamma$ might be unused. A **closed proof** has no open assumptions. The colon associates a proof with the formula it establishes.

## Build a small calculus {#rules}

Each row below specifies a rule. A derivation is a finite tree whose nodes are applications of these rules. Each immediate subtree of a conclusion node is a derivation of one premise. Write $\Gamma,x:A$ for adding a fresh name $x$.

| Rule | Premises or condition | Conclusion |
| --- | --- | --- |
| Assumption | $x:A$ in $\Gamma$ | $\Gamma\vdash x:A$ |
| $\land I$ | $\Gamma\vdash s:A$ and $\Gamma\vdash t:B$ | $\Gamma\vdash\langle s,t\rangle:A\land B$ |
| $\land E_i$ | $\Gamma\vdash p:A_1\land A_2$, $i=1,2$ | $\Gamma\vdash\pi_i p:A_i$ |
| $\to I$ | $\Gamma,x:A\vdash t:B$ | $\Gamma\vdash\lambda x^A.t:A\to B$ |
| $\to E$ | $\Gamma\vdash f:A\to B$ and $\Gamma\vdash s:A$ | $\Gamma\vdash f\,s:B$ |

An **introduction** builds a proof of a compound formula. An **elimination** uses such a proof. The binder $\lambda x^A$ discharges all uses of the temporary assumption named $x$ in its body. It can bind zero uses. Pairing collects proofs and $\pi_i$ projects one of them. This notation makes the connection to typed functions explicit.

::: example From a pair to the reversed pair nocheck
Assume $z:P\land Q$. The two projections give $\pi_2 z:Q$ and $\pi_1 z:P$. Pair them, using the same assumption twice. Now discharge $z$ and obtain

$$
\vdash \lambda z^{P\land Q}.\langle\pi_2 z,\pi_1 z\rangle:
(P\land Q)\to(Q\land P).
$$

Replacing the second projection by a proof $y:P$ with a different open name would leave $y$ open after discharging $z$. The displayed closed judgement would then be unjustified.
:::

## Why unused assumptions are harmless {#weakening}

::: theorem Weakening
If $\Gamma\vdash t:A$ and $\Delta$ extends $\Gamma$ with fresh names, then $\Delta\vdash t:A$ up to renaming bound names.
:::

::: proof
First rename any bound names that clash with the added names. Uniformly changing a temporary name and precisely its bound uses to a completely fresh name leaves each rule instance valid. Now induct on the proof tree. An assumption remains present. Pairing, either projection and application all follow by applying the same rule to the extended premises. At a binder, $\Delta,x:B$ extends $\Gamma,x:B$. Apply the induction hypothesis to the body, then discharge the same $x$. These cases cover the grammar.
:::

::: compute Which names still need a context?
A string represents an assumption. Tuples record a binder, a projection, a pair or an application. This calculation tracks open names only. A candidate expression can have no open names and still use an invalid rule.
```python
def free(t):
    if isinstance(t, str):
        return {t}
    tag, *args = t
    if tag == 'lam':
        x, body = args
        return free(body) - {x}
    if tag in ('fst', 'snd'):
        return free(args[0])
    assert tag in ('pair', 'app')
    return free(args[0]) | free(args[1])

swap = ('lam', 'z', ('pair', ('snd', 'z'), ('fst', 'z')))
uses_y = ('lam', 'z', ('pair', ('snd', 'z'), 'y'))
for proof in [swap, uses_y, ('app', 'f', ('app', 'f', 'x'))]:
    print(sorted(free(proof)))
```
```output
[]
['y']
['f', 'x']
```
To see the limitation, try to project a component from a proof of an atom. The name calculation only knows whether the name is bound. It cannot decide whether the projection has a conjunction to work on.
:::

## Exercises {#exercises}

:::: exercise Two names for one formula {#ex-1-1} ★
In context $x:P,y:P$ form $\langle x,y\rangle$. What remains after discharging only $x$?
::: solution
$y:P\vdash\lambda x^P.\langle x,y\rangle:P\to(P\land P)$. There are two assumption occurrences but only one is bound by this binder.
```check
same(len({'x','y'}-{'x'}),1)
```
:::
::::

:::: exercise Composition {#ex-1-2} ★★
Give a closed proof of $(P\to Q)\to(Q\to R)\to P\to R$.
::: solution nocheck
Use $\lambda f^{P\to Q}.\lambda g^{Q\to R}.\lambda x^P.g\,(f\,x)$. Apply $f$ to $x$, apply $g$ to the result, then discharge $x,g,f$ in that order.
:::
::::

:::: exercise An unused argument {#ex-1-3} ★★★
Construct a closed proof of $P\to Q\to P$. At which step is weakening useful?
::: solution nocheck
From $x:P\vdash x:P$ weaken to $x:P,y:Q\vdash x:P$. Discharge the unused $y$, then $x$. The proof is $\lambda x^P.\lambda y^Q.x$. The assumption rule in the larger context also gives the required premise directly.
:::
::::

## Check yourself {#quiz}

```quiz
? Which rule discharges a named temporary assumption here?
- [ ] $\land I$
- [x] $\to I$
- [ ] $\to E$
> The binder belongs to implication introduction.

? What is the open name set of the expression formed by pairing x with x?
- [x] $\{x\}$
- [ ] $\varnothing$
- [ ] $\{x,y\}$
> Two occurrences may use one name.

? Which expression would need a conjunction as its premise?
- [ ] $\lambda x^P.x$
- [ ] $\langle x,y\rangle$
- [x] $\pi_1 z$
> A projection selects one component of a conjunction.
```
