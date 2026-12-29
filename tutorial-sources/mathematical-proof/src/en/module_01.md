---
title: Who chooses the witness?
part: 1
minutes: 40
needs: School algebra and inequalities
lead: Read a quantified claim as a sequence of choices and write down exactly what would refute it.
goals:
  - Specify the domain of a variable
  - Track which choices may depend on earlier ones
  - Negate a statement with several quantifiers
---

## Two promises {#order}

I promise to name a larger integer than any integer you name. You say 100, I say 101. You say a million, I say a million and one. Now ask me to write down my number on a folded piece of paper **before** you choose yours. Can I keep my promise?

Write the two claims with both variables ranging over the integers.

$$
\begin{aligned}
A&:\quad \forall x\in\Z\;\exists y\in\Z\quad y>x,\\
B&:\quad \exists y\in\Z\;\forall x\in\Z\quad y>x.
\end{aligned}
$$

Read from left to right. The symbol $\forall$ lets a challenger choose any value in the domain. At $\exists$ you owe a **witness**, a specific value that makes the remaining claim true. For $A$ the rule $y=x+1$ supplies one for every challenge. For $B$ any proposed $y$ can be met with $x=y$. Strict inequality then fails. Even a hidden choice on paper cannot beat every possible $x$.

::: keyidea
When you choose a witness, list the variables already fixed. A formula for the witness may use those variables. A later universal choice must still be free.
:::

## Negation moves inward {#negation}

To deny that every student passed, one student who failed suffices. To deny that someone passed, you must say that everyone failed. Apply those two rules one layer at a time. For example, the negation of $A$ is

$$
\exists x\in\Z\;\forall y\in\Z\quad y\le x.
$$

The equality sign matters. If every $y$ were strictly less than the proposed $x$, even $y=x$ would be excluded. On a domain with a greatest element, such as $\{0,1,2\}$, the correct negation holds with $x=2$.

::: example An error tolerance nocheck
Suppose a positive measurement error $e$ is fixed. Can $e<\varepsilon$ hold for every positive tolerance $\varepsilon$? Choose $\varepsilon=e/2$ to refute this. If the tolerance comes first, $e=\varepsilon/2$ works. The same issue will reappear in definitions of convergence.
:::

## A finite experiment {#experiment}

::: compute A seat for every ticket holder
Each person lists seats they would accept. Predict both results before running the program. The outer loop tells you who moves first.
```python
choices = [{1, 2}, {2, 3}, {1, 3}]
seats = range(1, 4)
print(all(any(s in row for s in seats) for row in choices))
print(any(all(s in row for row in choices) for s in seats))
```
```output
True
False
```
Everyone has an acceptable seat, but no single seat suits everyone. The first test permits different people to name the same seat. Assigning distinct seats would require another condition.
:::

::: widget name=seats
Give A, B and C only seat 1. Do both quantified statements hold? Why is a third test needed to seat all three people at once? The diagram checks all possible assignments of distinct seats.
:::

## Exercises {#exercises}

:::: exercise A new domain {#ex-1-1} ★
Does $A$ hold when both variables range over the non-positive integers?
::: solution nocheck
No. Take $x=0$. Every allowed $y$ satisfies $y\le0$, so there is no larger choice.
:::
::::

:::: exercise An upper bound {#ex-1-2} ★★
Negate “there is a real $M$ such that every $x\in S$ satisfies $x^2\le M$”.
::: solution nocheck
For every real $M$ there exists $x\in S$ with $x^2>M$. The element may depend on $M$.
:::
::::

:::: exercise One answer for all challenges {#ex-1-3} ★★★
For nonempty domains, prove $\exists y\,\forall x\,P(x,y)$ implies $\forall x\,\exists y\,P(x,y)$. Does the converse hold?
::: solution nocheck
Fix the promised $y_0$. Given any $x$, use $y_0$ again. The converse fails for $P(x,y)$ meaning $y>x$ on the integers, as in the opening example.
:::
::::

## Check yourself {#quiz}

```quiz
? What refutes a universal statement?
- [ ] One input that works
- [x] One permitted input that fails
- [ ] A value outside the domain
> The claim covers every permitted input.

? Which inequality negates $a<b$?
- [x] $a\ge b$
- [ ] $a>b$
- [ ] $a\le b$
> Equality also makes the strict inequality false.

? In $\forall u\,\exists v\,\forall w$, what may the choice of $v$ depend on?
- [ ] $w$ alone
- [ ] Both $u$ and $w$
- [x] $u$ alone
> Only $u$ is fixed when $v$ must be supplied.
```
