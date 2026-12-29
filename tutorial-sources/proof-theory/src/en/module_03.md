---
title: Sequents and invertible rules
part: 2
minutes: 65
needs: Classical truth tables and finite lists
lead: Turn an implication inside out by asking how it could be false. This single question gives a complete table of backward rules for classical propositional logic.
goals:
  - Interpret both sides of a sequent including empty sides
  - Derive the six logical rules from failure conditions
  - Check soundness and invertibility for each rule
---

## Put the counterexample first {#meaning}

We now use a different calculus. The formulas have atoms, the always false constant $\bot$, and connectives $\land,\lor,\to$. Write $\neg A$ as shorthand for $A\to\bot$. A **sequent** $\Gamma\Rightarrow\Delta$ has two finite collections of formulas. We allow repetitions and ignore order. A comma adds one occurrence. The arrow between collections is a separator, while $\to$ is a connective inside formulas.

A Boolean valuation **refutes** the sequent if it makes every left formula true and every right formula false. The sequent is **valid** if no valuation refutes it. Equivalently, whenever all left formulas hold, at least one right formula holds. Write $F(S)$ for the set of valuations refuting a sequent $S$. Use valuations over the same set of atoms throughout any comparison.

| Sequent | When is it valid? |
| --- | --- |
| $\Rightarrow A$ | $A$ is a tautology |
| $\Gamma\Rightarrow$ | The left formulas cannot all be true |
| $\Rightarrow$ | Never, since every valuation refutes it |
| $A,\Gamma\Rightarrow\Delta,A$ | Always, since $A$ cannot be both true and false |

The last row is an **initial sequent**. So is any sequent with $\bot$ on the left. Both need no premises. A $\bot$ on the right imposes no constraint on a refutation and can be deleted in backward search.

## Six backward steps {#rules}

The left column is a goal. The other columns give the required premises, with a dash meaning no second premise. All background formulas are retained in each premise. Each rule replaces just one chosen occurrence. Use the rule forwards to finish a derivation from its premises.

| Goal | First premise | Second premise |
| --- | --- | --- |
| $\Gamma,A\land B\Rightarrow\Delta$ | $\Gamma,A,B\Rightarrow\Delta$ | — |
| $\Gamma\Rightarrow\Delta,A\land B$ | $\Gamma\Rightarrow\Delta,A$ | $\Gamma\Rightarrow\Delta,B$ |
| $\Gamma,A\lor B\Rightarrow\Delta$ | $\Gamma,A\Rightarrow\Delta$ | $\Gamma,B\Rightarrow\Delta$ |
| $\Gamma\Rightarrow\Delta,A\lor B$ | $\Gamma\Rightarrow\Delta,A,B$ | — |
| $\Gamma,A\to B\Rightarrow\Delta$ | $\Gamma\Rightarrow\Delta,A$ | $\Gamma,B\Rightarrow\Delta$ |
| $\Gamma\Rightarrow\Delta,A\to B$ | $\Gamma,A\Rightarrow\Delta,B$ | — |

::: theorem Invertibility by tracking refutations
For every row with goal $S$ and premises $S_i$ we have $F(S)=\bigcup_i F(S_i)$. Consequently the goal is valid exactly when **all** its premises are valid.
:::

::: proof
Fix a valuation satisfying the background requirements, namely truth of $\Gamma$ and falsity of $\Delta$. A left conjunction must be true, requiring both parts true. A right conjunction must be false, requiring at least one part false. A left disjunction must have at least one true part. A right disjunction must have both parts false.

For a left implication we need truth of $A\to B$. Either $A$ is false, placing $A$ on the right in the first premise, or $B$ is true, placing $B$ on the left in the second. The possibilities can overlap. A right implication is false precisely when $A$ is true and $B$ false in the same valuation. These are the listed premises. A valuation violating the background requirements lies in none of the refutation sets. Finally, a union is empty exactly when each set in the union is empty.
:::

## A proof and a failed attempt {#example}

For $P,P\to Q\Rightarrow Q$ apply the left implication rule. The two premises are $P\Rightarrow Q,P$ and $P,Q\Rightarrow Q$. Both are initial, so we have a proof. Remove the assumption $P$. The corresponding premises become $\Rightarrow Q,P$ and $Q\Rightarrow Q$. Making both atoms false refutes the first premise and hence the original shortened goal.

::: compute A union with overlap
Check the left implication rule for $P\to Q\Rightarrow R$. Each triple records the truth values of $P,Q,R$ in that order. Which valuation is counted twice when the sizes of the two premise sets are added?
```python
from itertools import product

values = list(product([0, 1], repeat=3))
goal = {(p,q,r) for p,q,r in values if (not p or q) and not r}
first = {(p,q,r) for p,q,r in values if not r and not p}
second = {(p,q,r) for p,q,r in values if q and not r}
assert goal == first | second
print(sorted(goal))
print('overlap', sorted(first & second))
```
```output
[(0, 0, 0), (0, 1, 0), (1, 1, 0)]
overlap [(0, 1, 0)]
```
:::

::: widget name=refutations
The display omits the background formulas. Vary the connective and the side on which it appears. Can you account for every cross in the top row by looking at the premises below it? In each column, 0 means false and 1 means true.
:::

## Exercises {#exercises}

:::: exercise Sizes {#ex-3-1} ★
How many valuations refute each premise in the experiment? How many refute the goal?
::: solution
Each premise fixes two bits, leaving two choices for the third. The overlap is $(0,1,0)$. The union has size $2+2-1=3$.
```check
same(2+2-1,3)
```
:::
::::

:::: exercise Disjunction on the right {#ex-3-2} ★★
Derive $\Rightarrow P\lor\neg P$ using the table and the definition of negation.
::: solution nocheck
Start with $\Rightarrow P,P\to\bot$, obtained by reading the disjunction rule backwards. Its premise $P\Rightarrow P,\bot$ is initial. Reversing these steps gives a proof.
:::
::::

:::: exercise A tempting shortcut {#ex-3-3} ★★★
Would it suffice for validity if just one premise of the right conjunction rule were valid?
::: solution nocheck
No. $P\Rightarrow P\land Q$ has the valid premise $P\Rightarrow P$ but fails when $P$ is true and $Q$ false. This also refutes the second premise $P\Rightarrow Q$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which sequent is initial?
- [ ] $\Rightarrow P,Q$
- [x] $P,Q\Rightarrow P$
- [ ] $P\Rightarrow Q$
> The same formula appears on both sides.

? How does a valuation refute a sequent?
- [x] All left formulas true and all right formulas false.
- [ ] All formulas true.
- [ ] Some formula on each side false.
> One true conclusion would already prevent refutation.

? Which of $\land$ and $\lor$ creates two premises when it appears on the left?
- [ ] $\land$
- [ ] Neither of them.
- [x] $\lor$
> A true disjunction permits either part to be true.
```
