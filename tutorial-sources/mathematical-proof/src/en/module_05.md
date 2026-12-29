---
title: Contradiction and a least counterexample
part: 2
minutes: 45
needs: Module 4 and reducing fractions
lead: Find the exact conflict in a proof of irrationality, then use a smallest failure to prove a statement about all integers above one.
goals:
  - State the negation of the target before starting
  - Explain why a reduced fraction matters
  - Use the least element principle on positive integers
---

## A contradiction must name both sides {#square-root}

A calculator gives $1.41421356$ for $\sqrt2$ to eight decimal places. Every terminating decimal is rational. Could an exact fraction agree with the square root? A longer display cannot settle this.

::: theorem
No rational number has square 2.
:::

::: proof
Suppose some rational number has square 2. Express it as $p/q$ with integers $p,q$, $q>0$, and with all common factors cancelled. In particular, 2 cannot divide both. Multiplying by $q^2$ gives

$$
p^2=2q^2.
$$

By [the even-square theorem](module_04_EN.html#parity), $p$ is even. Substitute $p=2r$ to obtain $4r^2=2q^2$, so $q^2=2r^2$. The theorem now makes $q$ even too. This contradicts the absence of a common factor 2. Therefore the assumed rational number cannot exist.
:::

::: pitfall
If the fraction were arbitrary, two even entries would simply invite cancellation. For example $6/4$ has two even entries. The initial choice of a reduced fraction turns that observation into a contradiction.
:::

## What a search can establish {#search}

::: compute A residual of one
Inspect $p^2-2q^2$ using integers. The equation demands exactly zero. Compare the last two columns as the denominators grow.
```python
for p, q in [(3, 2), (7, 5), (17, 12), (41, 29), (99, 70)]:
    residual = p*p - 2*q*q
    print(p, q, residual, round(residual/(q*q), 6))
```
```output
3 2 1 0.25
7 5 -1 -0.04
17 12 1 0.006944
41 29 -1 -0.001189
99 70 1 0.000204
```
Dividing the residual by $q^2$ gives the signed error in the **square** of the approximation. Even an integer residual of 1 can hide behind a small decimal error. The proof covers every denominator in a way this list cannot.
:::

## Choose a failure carefully {#least}

Every nonempty set of positive integers has a least member. This **well-ordering principle** lets us strengthen an assumption that there is a counterexample. Choose the smallest one, then try to construct a smaller failure.

::: example Every integer greater than one has a prime divisor nocheck
Assume otherwise and let $n$ be the smallest integer greater than one with no prime divisor. It cannot be prime, since then it would divide itself. Thus $n=ab$ with $1<a,b<n$. By minimality, $a$ has a prime divisor $p$. As $p\mid a$ and $a\mid n$, transitivity gives $p\mid n$, contradicting our choice of $n$.
:::

The same argument cannot automatically start with a smallest positive real counterexample. For any positive real $t$, the number $t/2$ is smaller and still positive. A least element requires a reason.

## Exercises {#exercises}

:::: exercise Locate the contradiction {#ex-5-1} ★
Someone stops at “$p$ is even” in the proof. What remains to show?
::: solution nocheck
A reduced fraction can have an even numerator, as $2/3$ shows. Substitute $p=2r$ and establish evenness of the denominator as well.
:::
::::

:::: exercise The smallest positive rational {#ex-5-2} ★★
Prove there is no smallest positive rational number.
::: solution nocheck
Suppose $s$ is the least. Then $s/2$ is rational, positive and strictly less than $s$, contradicting minimality.
:::
::::

:::: exercise A new irrational number {#ex-5-3} ★★★
Prove that $1+\sqrt2$ is irrational without repeating the parity argument.
::: solution nocheck
If $1+\sqrt2=p/q$ with integers $p,q$ and $q\ne0$, then $\sqrt2=(p-q)/q$ would be rational, contrary to the theorem.
:::
::::

## Check yourself {#quiz}

```quiz
? What assumption begins a contradiction proof of “no $x$ has property $P$”?
- [x] At least one such $x$ exists
- [ ] Every $x$ has the property
- [ ] Exactly one such $x$ exists
> The negation promises existence without fixing the number of witnesses.

? What makes the two even entries impossible?
- [ ] Both entries are integers
- [ ] The denominator is positive
- [x] The fraction was reduced
> Even entries would share a factor 2.

? Which nonempty set has no least element?
- [ ] Positive integers
- [x] Positive reals
- [ ] Integers greater than 7
> Halving any positive real gives a smaller one.
```
