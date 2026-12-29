---
title: Intuitionistic deduction and growing information
part: 3
minutes: 75
needs: Natural deduction, partial orders and induction on formulas
lead: A lamp will be inspected tomorrow. Today neither its working condition nor its failure has been established. Can we already prove a disjunction asserting one of them?
goals:
  - State the rules of intuitionistic propositional deduction
  - Prove persistence and soundness in ordered models
  - Separate excluded middle from double negation of excluded middle
---

## Proof by cases without a classical assumption {#rules}

Return to the single-conclusion natural deduction of [Module 1](module_01_EN.html#rules), now writing $\Gamma\vdash A$ when a proof exists and omitting its expression. Add the following rules. As in Module 3, $\neg A$ abbreviates $A\to\bot$.

- Given a proof of either $A$ or $B$, infer $A\lor B$ under the same assumptions.
- Given $\Gamma\vdash A\lor B$, $\Gamma,A\vdash C$ and $\Gamma,B\vdash C$, infer $\Gamma\vdash C$, discharging the two temporary case assumptions in their respective branches.
- From $\Gamma\vdash\bot$ infer $\Gamma\vdash C$ for any formula $C$.

These rules define the intuitionistic propositional system used here. There is no rule granting $\neg\neg A\vdash A$ for arbitrary $A$. To show that a proof is impossible we need evidence stronger than a failed attempt.

## An ordered model of information {#forcing}

A **Kripke model** here consists of a nonempty partially ordered set of worlds and a set of worlds for each atom, upward closed under the order. Write $u\le v$ when $v$ extends the information at $u$. Write $u\Vdash A$ for “$u$ forces $A$”. Use these clauses.

1. An atom is forced at the worlds assigned to it. No world forces $\bot$.
2. Conjunction requires both parts at the current world. Disjunction requires at least one part at the current world.
3. $u\Vdash A\to B$ if for **every** $v\ge u$, including $u$ itself, $v\Vdash A$ implies $v\Vdash B$.

In particular $u\Vdash\neg A$ means no extension forces $A$. Failure to force $A$ at $u$ alone does not establish that claim.

**Persistence.** If $u\Vdash A$ and $u\le v$, then $v\Vdash A$. Induct on the formula. Atoms use upward closure and falsity is vacuous. For a conjunction, apply the induction hypothesis to both parts. For a disjunction, apply it to whichever part is already forced. For an implication every extension of $v$ also extends $u$ by transitivity, so the required universal condition still holds.

::: theorem Soundness for forcing
If $\Gamma\vdash A$, every world forcing all of $\Gamma$ forces $A$.
:::

::: proof
Induct on the derivation. Assumption, pairing and projection follow directly from the clauses. Application uses the implication at the present world by reflexivity. For implication introduction take an arbitrary extension forcing the temporary assumption. All background assumptions persist there. The premise of the rule and the induction hypothesis give the required consequent in that extension.

Disjunction introduction supplies a forced part. For elimination, a forced disjunction supplies at least one case at the current world. Apply the induction hypothesis to the corresponding branch. Elimination of $\bot$ is sound because the induction hypothesis for its premise would require an impossible world forcing $\bot$.
:::

## Two worlds suffice {#excluded}

Take $0<1$ and force $P$ only at 1. World 0 does not force $P$, but its extension 1 does. Thus 0 forces neither $P$ nor $\neg P$. It cannot force $P\lor\neg P$. Soundness rules out a closed proof of that formula in this system. Compare the classical proof in [Module 3](module_03_EN.html#exercises).

::: compute Two possible inspection results
World 0 now has two incomparable extensions. Write $E=P\lor\neg P$ for excluded middle. Only world 1 forces $P$. World 2 is terminal and does not force $P$, so it forces $\neg P$. The entries list every extension including the world itself.
```python
future = {0: {0,1,2}, 1: {1}, 2: {2}}
P = {1}

def neg(forced):
    return {u for u, later in future.items() if not later & forced}

for label, worlds in [('P', P), ('not P', neg(P)), ('not not P', neg(neg(P))),
                      ('E', P | neg(P)), ('not not E', neg(neg(P | neg(P))))]:
    print(label, sorted(worlds))
```
```output
P [1]
not P [2]
not not P [1]
E [1, 2]
not not E [0, 1, 2]
```
:::

::: widget name=kripke
Try forcing $P$ at both later worlds while leaving it undecided at world 0. Does 0 now force $\neg\neg P$? Compare that answer with the result for $P$ itself. The options list all upward-closed choices for $P$ on this frame.
:::

::: example A proof of the double negation nocheck
Put $E=P\lor\neg P$. Assume $h:\neg E$. Under a further assumption $p:P$, infer $E$ by the left disjunct and derive $\bot$ using $h$. Discharge $p$ to get $\neg P$. Now use the right disjunct to obtain $E$ and apply $h$ again to get $\bot$. Discharge $h$ to conclude $\neg\neg E$.
:::

## Exercises {#exercises}

:::: exercise Compare the two frames {#ex-6-1} ★
In the two-world chain where only 1 forces $P$, where is $\neg\neg P$ forced? What changes when the terminal world 2 is added as in the code?
::: solution
On the chain no world forces $\neg P$, so both worlds force $\neg\neg P$. On the fork, 2 forces $\neg P$, which prevents both 2 and 0 from forcing $\neg\neg P$. Only 1 remains.
```check
for future, answer in [([{0,1},{1}],[0,1]),([{0,1,2},{1},{2}],[1])]:
    def neg(s):
        return {i for i,f in enumerate(future) if not f&s}
    same(sorted(neg(neg({1}))),answer)
```
:::
::::

:::: exercise Implication from contradiction {#ex-6-2} ★★
Construct a proof of $\neg P\to(P\to Q)$.
::: solution nocheck
Assume $\neg P$ and then $P$. Application gives $\bot$. Eliminate $\bot$ to obtain $Q$, then discharge $P$ followed by $\neg P$.
:::
::::

:::: exercise A second separation {#ex-6-3} ★★★
In the fork force $P$ only at 1 and $Q$ only at 2. Does 0 force $(P\to Q)\lor(Q\to P)$? Is this a classical tautology?
::: solution
World 1 rules out the first implication at 0 and world 2 rules out the second, so 0 does not force the disjunction. Classically both implications cannot be false together. One would require $P$ true and $Q$ false, the other the reverse.
```check
same(sum((not p or q) or (not q or p) for p in [False,True] for q in [False,True]),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which worlds matter when testing an implication at u?
- [ ] Only strict extensions of u.
- [ ] Only u, even if later worlds exist.
- [x] All extensions of u, including u.
> The order is reflexive.

? What does persistence say about a forced atom?
- [ ] It was already forced at every earlier world.
- [x] It remains forced in every extension.
- [ ] Every other atom is forced as well.
> The forcing set is upward closed.

? Which principle was used to rule out a closed proof of excluded middle?
- [x] Soundness for the ordered models.
- [ ] Classical completeness alone.
- [ ] Counting the number of failed proof attempts.
> One countermodel contradicts the consequence of soundness for a proposed proof.
```
