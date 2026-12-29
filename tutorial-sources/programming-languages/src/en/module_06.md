---
title: Why a well-typed closed program cannot get stuck
part: 3
minutes: 75
needs: Modules 3 and 5, structural induction
lead: A checker runs only once. To rely on it throughout execution we need a theorem about the expression left after every step.
goals:
  - Prove progress using canonical forms
  - Identify the substitution lemma needed for preservation
  - Combine the two theorems and delimit the guarantee
---

## What happens next? {#progress}

Use left-to-right call by value, explicit parameter types and mathematical integers. A **canonical forms** argument starts with a value. Our only values are literals and lambdas. Only the literal rule types a value as $\mathrm{Int}$, and only the abstraction rule types a value as an arrow. So knowing a value's type tells us whether we can add it or call it.

**Progress** says that if $\varnothing\vdash e:T$, either $e$ is a value or some $e'$ satisfies $e\to e'$. Induct on the typing derivation. A variable cannot be typed in the empty context. A literal or lambda is already a value. For addition apply the hypothesis to the left operand. If it steps, step there. If the left is a value, apply the hypothesis to the right and step there if possible. Two values here must both be literals, so take the arithmetic step.

For application use the same left-to-right argument. When both children are values the function position has arrow type and must be a lambda. Beta reduction applies. We never needed a progress hypothesis for a lambda's open body.

## A step must keep the type {#preservation}

**Preservation** says that if $\varnothing\vdash e:T$ and $e\to e'$, then $\varnothing\vdash e':T$. Induct on the step derivation. A step inside an operand replaces that operand by another with the same type by induction. Rebuild the original addition or application rule. Computing an integer sum produces another integer. This leaves the beta step.

For $(\lambda x:A.b)\,v$ of type $B$, reading the typing rules backwards gives $x:A\vdash b:B$ and $\varnothing\vdash v:A$. The **substitution lemma** below gives the required result for $b[x:=v]$. We generalise the body context because the proof must descend under additional binders. Here $x$ is fresh for $\Gamma$.

$$

\Gamma,x:A\vdash b:B\quad\land\quad\varnothing\vdash v:A

\quad\Longrightarrow\quad\Gamma\vdash b[x:=v]:B.

$$

First justify **weakening** for a closed term. If a term has a type in one context, it has that same type in any context that agrees on its free variables. Induct on the term. At a variable use agreement, at a lambda extend both contexts with the same parameter type, and at each other constructor reuse the premises. For a closed term agreement is automatic.

Now induct on the typing of $b$. At $x$ use weakening to derive $\Gamma\vdash v:A$. Other names still use $\Gamma$. Literals remain unchanged. For addition and application apply both child hypotheses and rebuild the rule. At a lambda rename its binder fresh, extend $\Gamma$ with its type and use the hypothesis on the body. Discharge that binder again.

## Catch a missing rule {#experiment}

::: compute Exhaust the shallow integer fragment
```python
from itertools import product

def step(e, broken):
    if type(e) is int:
        return None
    a, b = e
    if type(a) is not int:
        r = step(a, broken)
        return None if r is None else (r, b)
    if type(b) is not int:
        r = step(b, broken)
        return None if r is None else (a, r)
    if broken and b == 0:
        return None
    return a + b

terms = [0, 1]
for _ in range(2):
    terms = [0, 1] + list(product(terms, repeat=2))

for broken in (False, True):
    stuck = [e for e in terms if type(e) is tuple and step(e, broken) is None]
    print(len(terms), broken, len(stuck), stuck[:1])
assert step((1, (0, 1)), False) == (1, 1)
```
```output
38 False 0 []
38 True 18 [(0, 0)]
```
Pairs stand for addition and `None` means no step. The broken machine accidentally forbids a zero on the right when adding literals. It still preserves types on steps it takes. Progress exposes the missing step on `(0, 0)`.
:::

Induction on the number of steps now propagates the original type to each reachable term. Progress at that term excludes a stuck state. This is **type safety** for this model. The argument itself gives no bound on the number of steps and no assurance that a program computes the intended answer.

## Exercises {#exercises}

:::: exercise Why closed? {#ex-6-1} ★
Give an open, well-typed term that is stuck under these rules.
::: solution nocheck
Under $x:\mathrm{Int}$ the term $x$ has integer type. It has no step and is not a value. The substitution semantics has no environment lookup step.
:::
::::

:::: exercise Count the search space {#ex-6-2} ★★
How many expressions are generated after the second expansion?
::: solution
Each expansion includes two leaves and all ordered pairs from the previous level. Thus $2+2^2=6$ and $2+6^2=38$.
```check
same(2+(2+2**2)**2,38)
```
:::
::::

:::: exercise A different error {#ex-6-3} ★★★
Replace the sum rule for $0+0$ by a step to $\lambda x:\mathrm{Int}.x$. Which proof fails first?
::: solution nocheck
There is still a step so progress on the original term holds. The new term has arrow type, violating preservation. In $(0+0)+1$ the next addition would be stuck.
:::
::::

## Check yourself {#quiz}

```quiz
? Which theorem keeps the initial type along a run?
- [x] Preservation, used repeatedly
- [ ] Progress alone
- [ ] Alpha-renaming alone
> Induct on the length of the run.

? What does an arrow-typed value look like here?
- [ ] A numeral
- [x] A lambda
- [ ] An application
> Inspect both the value grammar and typing rules.

? What does the safety argument exclude?
- [ ] A very long run
- [ ] An incorrect business rule
- [x] A reachable stuck term
> Preservation supplies the hypothesis for another use of progress.
```
