---
title: Rule sheet
lead: Keep the system, the direction of each rule and the scope of each name visible.
---

## Natural deduction {#nd}

An assumption gives a proof under any context containing that name with the declared formula. Pair proofs to introduce a conjunction and project either component to eliminate it. Introduce implication by discharging a named assumption and eliminate implication by application.

$$
\frac{\Gamma,x:A\vdash t:B}{\Gamma\vdash\lambda x^A.t:A\to B}
\qquad
\frac{\Gamma\vdash f:A\to B\quad\Gamma\vdash u:A}
{\Gamma\vdash f\,u:B}.
$$

Substituting $u$ for free $x$ in $t$ requires that $u$ prove $A$ under $\Gamma$. Rename bound names to avoid capture. For the [intuitionistic extension](module_06_EN.html#rules) add both disjunction introductions, reasoning by cases and elimination of falsity.

## Classical propositional search {#search}

Refute a sequent by making every left formula true and every right formula false. Close a branch immediately on a shared formula or on a left $\bot$. Delete a right $\bot$. In this table $L(A)$ and $R(A)$ mean placing a formula on that side, retaining the background. A comma keeps the formulas on one branch. A slash separates two required branches.

| Formula | Left | Right |
| --- | --- | --- |
| $A\land B$ | $L(A),L(B)$ | $R(A)\,/\,R(B)$ |
| $A\lor B$ | $L(A)\,/\,L(B)$ | $R(A),R(B)$ |
| $A\to B$ | $R(A)\,/\,L(B)$ | $L(A),R(B)$ |

Each child decreases the total number of binary connectives and falsity constants. The parent’s refutations form the union of the children’s refutations. Cut is admissible and unnecessary during search.

## Quantifiers {#quantifiers}

For a universal on the left or an existential on the right use an instance at a term. For a universal on the right or an existential on the left use a parameter fresh for the whole conclusion. In all cases substitute without capture. Review [why the restrictions matter](module_07_EN.html#rules).
