---
title: Which studio connects the print to the north?
part: 2
minutes: 55
needs: Arguments from Module 1 and positive rules from Module 3
lead: The archive has credits in one ledger and studio addresses in another. Prove a northern connection using one studio that appears in both ledgers.
goals:
  - Check argument types before applying a rule
  - Translate a shared variable into a join on the same identifier
  - Distinguish an answer from the witnesses supporting it
---

## Three kinds of objects {#schema}

Our **domain** consists of three prints, four studios and two districts. These types are disjoint, and each ID names one object. A predicate's **signature** fixes its argument types in order. A type check asks whether a tuple is even a candidate for the relation. Passing that check tells us nothing about the truth of the claim.

| Predicate | Argument types | Recorded tuples |
| --- | --- | --- |
| `made` | Print, studio | `(a,reed) (a,lark) (b,heron) (c,kite)` |
| `based` | Studio, district | `(reed,north) (lark,north) (heron,south)` |
| `photo` | Print | `a b c` |

The argument order in `made(reed,a)` is invalid here. By contrast, `based(kite,north)` has the right types but no record. We have no rule limiting a studio to a single district, and the list of credits can be incomplete. Even the recorded southern address of Heron cannot rule out a northern connection for `b`.

## One binding must work twice {#join}

Write $M(x,s)$ for a credit, $B(s,d)$ for a studio address and $N(x)$ for the northern tag. In the following rule $x$ ranges over prints and $s$ over studios. The symbol $\forall$ means “for every”. The name $\mathrm{north}$ is a constant.

$$
\forall x\,\forall s\,\big((M(x,s)\land B(s,\mathrm{north}))\to N(x)\big).
$$

Substitute one print and one studio everywhere they occur. This gives a **ground instance** of the [positive rules](module_03_EN.html#rules). There are $3\cdot4=12$ possible instances here. Only two have their bodies supported. Both conclude $N(a)$. When asking which prints qualify for this tag via the rule, we ask whether **there exists** at least one studio that works. Such a studio is a **witness**.

A **join** matches credits and addresses on the shared studio. To see why that matters, pair the Heron credit on `b` with Reed's northern address. Each record is real within the example, yet there is no single value of $s$ in that pair. A rule using two independent studio variables would give the wrong tag.

::: compute Keep the matching pairs before projecting to print IDs
```python
from itertools import product

prints = set('abc')
studios = {'reed','lark','heron','kite'}
districts = {'north','south'}
made = {('a','reed'), ('a','lark'), ('b','heron'), ('c','kite')}
based = {('reed','north'), ('lark','north'), ('heron','south')}

def typed(rows, left, right):
    return all(x in left and y in right for x,y in rows)

assert typed(made, prints, studios)
assert typed(based, studios, districts)
assert not typed({('reed','a')}, prints, studios)

witnesses = {(x,s) for x,s in made for t,d in based
             if s == t and d == 'north'}
answers = {x for x,s in witnesses}
broken = {x for x,s in made for t,d in based if d == 'north'}
print(sorted(witnesses))
print(sorted(answers), sorted(broken))
assert witnesses == {(x,s) for x,s in product(prints, studios)
                     if (x,s) in made and (s,'north') in based}
```
```output
[('a', 'lark'), ('a', 'reed')]
['a'] ['a', 'b', 'c']
```
The second line contrasts the correct result with a query that drops the equality test. In that query any northern studio makes every credited print pass. The final assertion checks the joined result against a complete enumeration of the twelve substitutions. The two methods generate candidates differently but must agree on every witness.
:::

## Keep one answer and all its explanations {#project}

**Projection** keeps selected columns. Projecting the two witness pairs onto print IDs and using sets gives one answer, `a`. This step answers the editor's question but erases the distinction between two explanations. Save both pairs alongside the answer. If Reed moves, Lark may still support the tag. Compare the [database lesson on row counts](../databases/module_03_EN.html#bags) when duplicates are important.

Here a one-way rule populates the tag from known witnesses. A fact asserting $N(c)$ directly would give a tag without naming a witness. If obtaining a studio ID is part of the task, ask for the matching pairs. The implication alone cannot run backwards and invent a credit.

## Exercises {#exercises}

:::: exercise Count substitutions and conclusions {#ex-4-1} ★
Add `(kite,north)` to the address ledger. Count the possible substitutions, matching pairs and distinct print answers.
::: solution
The domains stay fixed, so there are still twelve substitutions. The Kite credit adds a third match, now giving two print IDs, `a` and `c`.
```check
same([3*4,len([(x,s) for x,s in ['ar','al','bh','ck'] if s in 'rlk']),len({x for x,s in ['ar','al','bh','ck'] if s in 'rlk'})],[12,3,2])
```
:::
::::

:::: exercise Trace the broken join {#ex-4-2} ★★
With the original ledgers, how many pairs of rows survive if only the district test is kept? How many survive both tests?
::: solution
Each of four credits pairs with each of two northern addresses, giving eight pairs. Enforcing studio equality leaves two.
```check
same([len([(s,t) for s in 'rlhk' for t in 'rl' if not strict or s==t]) for strict in [False,True]],[8,2])
```
:::
::::

:::: exercise Change the question to every studio {#ex-4-3} ★★★
For each print with at least one recorded credit, require a northern address record for every credited studio on file. Add `(a,kite)` to the original credits but leave the original addresses unchanged. Does `a` still pass each test?
::: solution
The existential test passes using Reed. The new test fails because the Kite address is missing. This failure concerns coverage of the records. It supplies no evidence that Kite is outside the north.
```check
same([bool(set('rlk') & set('rl')),set('rlk')<=set('rl')],[True,False])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which variable connects the two ledgers?
- [ ] The title
- [x] The studio ID
- [ ] The number of source slips
> The same studio must occur in a credit and in a northern address.

? What does projection onto print IDs omit?
- [x] Which studios supported the answer
- [ ] The IDs of all matching prints
- [ ] The ability to count distinct matching prints
> The studio column disappears, and duplicate print IDs collapse in a set.

? What does a well-typed missing address mean here?
- [ ] The address has been disproved.
- [ ] The print and studio must be the same object.
- [x] It is a possible candidate with no recorded support.
> The signature checks argument categories. It cannot supply a missing address.
```
