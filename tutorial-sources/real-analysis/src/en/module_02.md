---
title: Sequences and the Cauchy criterion
part: 1
minutes: 85
needs: Module 1
lead: Turn a desired accuracy into a stopping index, then prove convergence even when you do not know the limit.
goals:
  - Give an explicit index for an error tolerance
  - Find a convergent subsequence of any bounded real sequence
  - Prove the Cauchy criterion using completeness
---

## The whole tail has to fit {#limit}

Imagine that a program returns an approximation $a_n$ after $n$ steps. A customer asks for error below $0.001$. Another asks for error below $10^{-8}$. A proof that $a_n$ tends to $L$ must handle every such request and guarantee the accuracy at **every subsequent step**.

::: definition Limit of a sequence
A real sequence $(a_n)_{n\ge1}$ **converges** to $L\in\R$, written $a_n\to L$, if
$$
\forall\varepsilon>0\quad\exists N\in\N\quad
\forall n\ge N\quad \abs{a_n-L}<\varepsilon.
$$
The index $N$ may depend on $\varepsilon$. Changing finitely many initial terms never changes the limit.
:::

::: example nocheck Turning an inequality around
For $a_n=(3n-1)/(n+2)$, subtract the proposed limit $3$. The error is $7/(n+2)<7/n$. It suffices to take an integer $N>7/\varepsilon$, which exists by the Archimedean property. For every $n\ge N$, the error is then below $\varepsilon$. This choice is deliberately a little generous.
:::

::: compute How much slack did we leave?
For $\varepsilon=1/100$, the simpler bound gives $N=701$. Inspect the exact error near the first acceptable index. Strict inequality matters here.
```python
from fractions import Fraction

eps = Fraction(1, 100)
for n in range(698, 702):
    error = abs(Fraction(3*n - 1, n + 2) - 3)
    print(n, error, error < eps)
```
```output
698 1/100 False
699 7/701 True
700 7/702 True
701 7/703 True
```
:::

::: widget name=sequence-tail
Try $\varepsilon=1/2$ and $N=11$. In the modified sequence the odd terms equal $3$ and the even terms keep their original values. Does the first term in the tail settle the question? Compare $N=12$ with $N=13$, then switch back to the original sequence.

The plot stops at $32$, but the test covers the entire tail. With $\varepsilon=1/q$, a nonzero error fails precisely when $7q\ge n+2$. The last failure for the original sequence is $7q-2$. For the modified sequence take the largest even index at most $7q-2$. In each case add one to find the least valid $N$.
:::

## How to spend an error budget {#laws}

A limit is unique. If $a_n$ converged to distinct $L$ and $M$, put $\varepsilon=\abs{L-M}/2$ and choose an index beyond both thresholds. The triangle inequality would give $\abs{L-M}\le\abs{L-a_n}+\abs{a_n-M}<2\varepsilon$, a contradiction.

Every convergent sequence is bounded. With $\varepsilon=1$ the tail satisfies $\abs{a_n}<\abs L+1$, and we can enlarge the bound to include the finite initial segment. This also explains why products behave well. If $a_n\to A$ and $b_n\to B$, choose $K\ge1$ bounding both $\abs{a_n}$ and $\abs B$. Then

$$
\abs{a_nb_n-AB}\le K\abs{b_n-B}+K\abs{a_n-A}.
$$

Make the two original errors each smaller than $\varepsilon/(2K)$, using the larger of the two thresholds. For sums the same argument uses $K=1$. If $B\ne0$, eventually $\abs{b_n}>\abs B/2$ and $\abs{1/b_n-1/B}\le2\abs{b_n-B}/\abs B^2$. This gives the quotient law on the tail where the denominator is nonzero.

We will also pass inequalities to limits. If $a_n\le b_n$ eventually, then $A\le B$. Otherwise $(A+B)/2$ eventually separates them in the opposite order. Strict inequalities can become equalities, as $0<1/n\to0$ illustrates.

## How completeness produces a limit {#monotone}

::: theorem Monotone convergence
A nondecreasing real sequence bounded above converges to the supremum of its terms. A nonincreasing sequence bounded below converges to the infimum.
:::

::: proof
For the increasing direction let $s=\sup\{a_n:n\in\N\}$, using completeness. Given $\varepsilon>0$, find one $a_N>s-\varepsilon$. Monotonicity turns that single success into an entire tail, since $s-\varepsilon<a_N\le a_n\le s$ for $n\ge N$. Apply the result to $-a_n$ for the other direction.
:::

Return to bisection in Module 1. Its lower endpoints increase or stay fixed and its upper endpoints decrease or stay fixed. Both sequences are bounded. After $n$ halvings the difference is $2^{-n}\le1/(n+1)$, since $2^n\ge n+1$ by induction. The limits therefore coincide. Taking limits in $\ell_n^2<2\le u_n^2$ shows that the common limit has square $2$.

## Extract a convergent subsequence {#subsequences}

A **subsequence** $a_{n_k}$ selects terms with strictly increasing indices. Since $n_k\ge k$, every subsequence of a convergent sequence has the original limit. For example, $(-1)^n$ diverges because its even and odd subsequences have different limits.

::: theorem Bolzano–Weierstrass
Every bounded real sequence has a convergent subsequence.
:::

::: proof
Enclose all terms in a closed interval of length $D>0$. Bisect it and keep a closed half containing infinitely many indices. Repeat inside the retained half. The endpoints of the nested intervals converge by monotonicity and have a common limit $c$ because the lengths $D/2^k$ tend to zero. The point $c$ lies in every interval, by passing the endpoint inequalities to the limit.

Choose $n_k$ larger than the previous index with $a_{n_k}$ in the $k$th retained interval. There are always infinitely many choices. Now $\abs{a_{n_k}-c}\le D/2^k$, so $a_{n_k}\to c$.
:::

## Compare terms with each other {#cauchy}

::: theorem Cauchy criterion on the real line
A real sequence converges exactly when it is **Cauchy**, meaning
$$
\forall\varepsilon>0\quad\exists N\in\N\quad
\forall m,n\ge N\quad\abs{a_m-a_n}<\varepsilon.
$$
:::

::: proof
For a convergent sequence, put both terms within $\varepsilon/2$ of the limit and use the triangle inequality. Conversely, a Cauchy sequence is bounded. Taking tolerance $1$ puts its tail within distance $1$ of a fixed term $a_N$, and the remaining terms are finite in number. Bolzano–Weierstrass gives a subsequence converging to some $L$.

Given $\varepsilon>0$, first pick $N$ from the Cauchy condition for $\varepsilon/2$. Fix one subsequence index $n_k\ge N$ with $\abs{a_{n_k}-L}<\varepsilon/2$. For every $n\ge N$, we now have $\abs{a_n-L}\le\abs{a_n-a_{n_k}}+\abs{a_{n_k}-L}<\varepsilon$.
:::

The freedom to choose **both** indices will matter when we add infinitely many terms. Two consecutive partial sums can be very close even as distant ones drift apart.

## Exercises {#exercises}

:::: exercise A strict threshold {#ex-2-1} ★
Find the least $N$ for which $5/(n+1)<1/50$ for all $n\ge N$.
::: solution
The condition is $n+1>250$, so $N=250$. At $249$ the error equals the threshold.
```check
same(Rational(5,250), Rational(1,50))
assert Rational(5,251) < Rational(1,50)
```
:::
::::

:::: exercise A recurrence without a formula {#ex-2-2} ★★
Let $a_1=1$ and $a_{n+1}=(a_n+4)/2$. Prove convergence before solving for the limit.
::: solution nocheck
Induction gives $a_n\le4$ since averaging two numbers at most $4$ preserves this bound. Then $a_{n+1}-a_n=(4-a_n)/2\ge0$. Monotone convergence applies. Taking limits gives $L=(L+4)/2$, so $L=4$.
:::
::::

:::: exercise Small steps, large separation {#ex-2-3} ★★★
Assume that each positive integer has a positive square root. Prove that $a_n=\sqrt n$ has successive differences tending to zero but fails the Cauchy condition.
::: solution nocheck
Rationalising gives $a_{n+1}-a_n=1/(\sqrt{n+1}+\sqrt n)\le1/\sqrt n$, below $\varepsilon$ for $n>1/\varepsilon^2$. Yet $\abs{a_{4n}-a_n}=\sqrt n\ge1$ for arbitrarily large $n$. The tolerance $1$ fails.
:::
::::

## Check yourself {#quiz}

```quiz
? What may the threshold $N$ in the definition of convergence depend on?
- [ ] The later index $n$
- [x] The requested tolerance
- [ ] Only the first term
> Choose $N$ after receiving the tolerance and before testing all later indices.

? What does boundedness alone guarantee for a real sequence?
- [x] A convergent subsequence
- [ ] A unique subsequential limit
- [ ] Convergence of the full sequence
> The alternating signs $(-1)^n$ show why the stronger claims fail.

? Which estimate is enough to prove a sequence is Cauchy?
- [ ] $\abs{a_{n+1}-a_n}\le1/n$
- [ ] $\abs{a_n}\le1$
- [x] $\abs{a_m-a_n}\le1/n$ whenever $m\ge n$
> Order the two indices and make the reciprocal of the smaller one sufficiently small.
```
