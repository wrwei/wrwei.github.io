---
title: Cut-free search and completeness
part: 2
minutes: 80
needs: The sequent rules and refutation sets in Module 3
lead: Given any finite classical propositional sequent, construct a proof or return a Boolean assignment that explains why it fails.
goals:
  - Find a strictly decreasing measure on each search branch
  - Turn an open atomic leaf into a refutation of the root
  - Prove soundness and completeness for a specified propositional calculus
---

## A search with two kinds of success {#search}

Use precisely the [initial sequents and backward steps](module_03_EN.html#rules) from Module 3, including deletion of $\bot$ on the right. Call this system $G$. A derivation in $G$ is **cut-free**. It never needs an extra intermediate lemma introduced by the cut rule studied in Module 5.

1. Close an initial sequent immediately, recording why it closes.
2. Otherwise select any compound occurrence, or a right-hand $\bot$. Apply the corresponding rule backwards and recursively search its premises. If every premise has a proof, attach them to form a proof of the goal. If a premise has a refutation, return that valuation immediately.
3. If neither step applies, all formulas are atoms with no atom on both sides. Set exactly the atoms on the left to true and all other atoms to false. This refutes the leaf, even when both sides are empty.

## Why does this terminate? {#measure}

Give an atom weight zero, $\bot$ weight one, and $A\circ B$ weight $1+w(A)+w(B)$ for each binary connective $\circ$. The weight of a sequent is the sum over all occurrences, counting repetitions on both sides. Expand abbreviations for negation before counting.

A backward step leaves the background unchanged in **each** child. The chosen occurrence is replaced by at most its two immediate parts or deleted if it is $\bot$. Thus every child weighs at least one less than the parent. With initial weight $d$ each path has at most $d$ edges and each node has at most two children. The entire tree has at most $2^{d+1}-1$ nodes. Counting total weight across both children would obscure this argument because the background may be copied.

::: theorem Soundness and completeness of G
A finite classical propositional sequent is derivable in $G$ if and only if it is valid under all Boolean valuations.
:::

::: proof
For soundness induct on a derivation. Initial sequents have empty refutation sets. Each step takes a union of empty sets and hence preserves validity. Right-hand deletion of $\bot$ preserves the refutation set exactly.

For completeness run the terminating search. By induction on weight it returns a derivation or a refutation. The two terminal cases are justified in the algorithm. At an internal node, a refutation of any child refutes the parent by the union identity. When every child returns a derivation, the rule assembles a derivation of the parent. A valid root permits no refutation, so search must return a derivation.
:::

## Extract one bad assignment {#diagnosis}

Try $\Rightarrow(P\to Q)\to(Q\to P)$. Move each right-hand implication in turn to obtain $P\to Q,Q\Rightarrow P$. The left implication rule has one premise $Q\Rightarrow P,P$ and another $Q,Q\Rightarrow P$. Both permit $Q$ true and $P$ false. Under that assignment the original antecedent is true but the consequent false.

::: compute Stop on the first open branch
An atom is a string other than ```#```. The string ```#``` denotes falsity. A tuple stores a connective and its two arguments. A pair of tuples stores the left and right sides. The search returns the set of true atoms in a refutation, or ```None``` when every branch closes. The project will keep a full proof as well.
```python
def split(goal):
    left, right = goal
    if '#' in left or set(left) & set(right):
        return 'closed', []
    for side, formulas in enumerate(goal):
        for i, f in enumerate(formulas):
            if isinstance(f, str) and f != '#':
                continue
            rest = formulas[:i] + formulas[i+1:]
            L, R = (rest, right) if side == 0 else (left, rest)

            def child(ls=(), rs=()):
                return L + ls, R + rs

            if f == '#':
                return 'bot-R', [child()]
            op, a, b = f
            tag = op + ('L' if side == 0 else 'R')
            if op == '&':
                parts = [child((a,b))] if side == 0 else [
                    child(rs=(a,)), child(rs=(b,))]
            elif op == '|':
                parts = [child((a,)), child((b,))] if side == 0 else [
                    child(rs=(a,b))]
            else:
                assert op == '>'
                parts = [child(rs=(a,)), child((b,))] if side == 0 else [
                    child((a,), (b,))]
            return tag, parts
    return 'open', []

def refute(goal):
    tag, children = split(goal)
    if tag == 'open':
        return set(goal[0])
    for child in children:
        result = refute(child)
        if result is not None:
            return result
    return None

pq, qp = ('>', 'P', 'Q'), ('>', 'Q', 'P')
for f in [('>', pq, qp), ('>', pq, pq), ('|','P','Q')]:
    model = refute(((), (f,)))
    print('valid' if model is None else sorted(model))
```
```output
['Q']
valid
[]
```
The empty set is a legitimate assignment. The code therefore checks explicitly for ```None```. Testing whether the result is truthy would lose an all-false counterexample.
:::

## Exercises {#exercises}

:::: exercise Count the path length {#ex-4-1} ★
For the failed implication in the worked example, what are the weight and the general node bound?
::: solution
The formula contains three implication signs and no falsity constant. Its weight is 3 and the general bound is $2^4-1=15$ nodes. Initial sequents can close much earlier.
```check
same(2**(3+1)-1,15)
```
:::
::::

:::: exercise A leaf with no left atoms {#ex-4-2} ★★
What refutes $\Rightarrow P,Q$? Why is a nonempty set of true atoms unnecessary?
::: solution nocheck
Set every atom false. The left condition is vacuous. The two right formulas are both false, so the empty set of true atoms is a witness.
:::
::::

:::: exercise A subformula bound {#ex-4-3} ★★★
Prove that every formula appearing anywhere in a $G$ derivation is a subformula of some formula of its final sequent. Include a formula itself among its subformulas.
::: solution nocheck
Induct on distance from the final sequent towards the leaves. At every backward step a formula is retained, deleted or decomposed into immediate subformulas. No new unrelated formula enters. Transitivity of being a subformula completes the induction.
:::
::::

## Check yourself {#quiz}

```quiz
? Why give falsity weight one?
- [ ] It has two children.
- [ ] Every atom has weight one.
- [x] Deleting it on the right must decrease the measure.
> The weight counts backward work, including this deletion.

? One child has a refutation. Why stop?
- [ ] All children must then be invalid.
- [x] Its valuation also refutes the goal.
- [ ] The goal must be initial.
> The child's refutation set is contained in that of the parent.

? Which result is completeness?
- [x] Every valid sequent has a derivation.
- [ ] Every derivable sequent is valid.
- [ ] Every formula is true.
> Soundness gives the reverse implication.
```
