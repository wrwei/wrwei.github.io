---
title: Norms and convergence
part: 1
minutes: 75
needs: Real vector spaces, sequences and continuous functions
lead: A sequence of functions can have vanishing average error while keeping its full peak error. Which notion of convergence should we use?
goals:
  - Verify that a proposed size is a norm
  - Compare convergence under two norms
  - Prove equivalence of norms in finite dimensions and identify its limits
---

## Which errors can the measurement see? {#norms}

Consider the error curve $e_n(t)=t^n$ on $[0,1]$. Its largest value stays at $1$. Its area drops to $1/(n+1)$. A controller concerned with peak deviation and an experiment measuring accumulated deviation may therefore reach different conclusions about the same approximation. Both conclusions can be formulated as precise statements about distances in a vector space.

::: definition Norm
On a real vector space $X$ a **norm** assigns each vector $x$ a finite number $\norm x\ge0$ satisfying, for all $x,y\in X$ and $\alpha\in\R$,
$$
\begin{aligned}
\norm x=0&\iff x=0,\\
\norm{\alpha x}&=\abs\alpha\,\norm x,\\
\norm{x+y}&\le\norm x+\norm y.
\end{aligned}
$$
The induced distance is $d(x,y)=\norm{x-y}$. A sequence $x_n$ converges in norm to $x$ when $\norm{x_n-x}\to0$.
:::

Apply the triangle inequality to $x=(x-y)+y$, and then exchange $x,y$. The result is the **reverse triangle inequality**

$$
\abs{\norm x-\norm y}\le\norm{x-y}.
$$

This proves that the norm itself varies continuously with its input. The same estimate shows that if $x_n\to x$ and $y_n\to y$, then $\norm{x_n-y_n}\to\norm{x-y}$, since the error is at most $\norm{x_n-x}+\norm{y_n-y}$.

## From lists to whole curves {#examples}

For $x=(x_1,\ldots,x_d)\in\R^d$ two useful norms are $\norm x_1=\sum_i\abs{x_i}$ and $\norm x_\infty=\max_i\abs{x_i}$. The scalar triangle inequality at each coordinate proves the triangle inequality for both, by summing or taking a maximum. They obey

$$
\norm x_\infty\le\norm x_1\le d\norm x_\infty.
$$

Replacing a finite list by an infinite one requires a choice of space. The space $\ell^1$ consists of real sequences $x=(x_j)_{j\ge1}$ with $\sum_j\abs{x_j}<\infty$. The space $\ell^\infty$ consists of bounded sequences, with norm $\sup_j\abs{x_j}$. Every member of $\ell^1$ belongs to $\ell^\infty$ by comparison with the sum. The constant sequence of ones belongs only to the latter.

The space $C[0,1]$ consists of continuous real functions, with pointwise addition and scalar multiplication. Our two measurements of a curve become

$$
\norm f_\infty=\max_{0\le t\le1}\abs{f(t)},\qquad
\norm f_1=\int_0^1\abs{f(t)}\,\dd t.
$$

The maximum exists by compactness. For the integral norm, why does a nonzero function have positive size? Choose $t_0$ with $\abs{f(t_0)}=c>0$. Continuity keeps $\abs f>c/2$ on a small interval of positive length around $t_0$ within the domain. Even at an endpoint there is a one-sided interval, so the integral is positive.

::: compute Equal area, different peaks
On $[0,1]$ take $p_n(t)=(n+1)t^n$. The maximum is $n+1$ and the antiderivative is $t^{n+1}$. Compare the exact integral with a right-endpoint sum on a fixed grid of 16 subintervals.
```python
from fractions import Fraction

for n in (1, 4, 16, 64):
    peak = n + 1
    area = Fraction(peak, n + 1)
    right = sum(peak * Fraction(k, 16)**n for k in range(1, 17)) / 16
    print(n, peak, area, f"{float(right):.4f}")
```
```output
1 2 1 1.0625
4 5 1 1.1628
16 17 1 1.6186
64 65 1 4.1286
```
A quadrature rule fixed in advance can give a poor measurement of area as the peaks grow narrower. The norm is defined by the true integral.
:::

## When are two norms interchangeable? {#equivalence}

Norms $p,q$ on the same space are **equivalent** if some constants $0<c\le C<\infty$ satisfy $c\,p(x)\le q(x)\le C\,p(x)$ for every $x$. Applying both estimates to differences shows that they give exactly the same convergent sequences and limits.

::: theorem Equivalence in finite dimensions
Any two norms on a finite-dimensional real vector space are equivalent.
:::

::: proof
For dimension zero the claim is immediate. Otherwise choose a basis $e_1,\ldots,e_d$ and use $p(x)=\max_i\abs{x_i}$ in that basis. Any other norm $q$ satisfies
$$
q(x)\le\sum_i\abs{x_i}q(e_i)\le p(x)\sum_i q(e_i).
$$
This upper estimate and the reverse triangle inequality imply continuity of $q$ in the coordinate norm $p$. On the set $p(x)=1$, any sequence admits a convergent subsequence. Extract a convergent subsequence of the first coordinates, then of the second coordinates within that subsequence, and continue for the finitely many coordinates. The limit still has $p(x)=1$.

Choose points on this set with $q$ approaching its infimum. A convergent subsequence and continuity show that the infimum is attained, so it is some $c>0$ because zero is outside the set. Apply $q\ge c$ to $x/p(x)$ for $x\ne0$ to obtain $q(x)\ge c\,p(x)$. Every norm is therefore comparable to the same coordinate norm, proving the claim.
:::

In $C[0,1]$ the inequality $\norm f_1\le\norm f_\infty$ holds, but the opening example $t^n$ rules out $\norm f_\infty\le C\norm f_1$ with a fixed $C$. Specifying the norm is part of specifying a convergence problem.

## Exercises {#exercises}

:::: exercise Check both bounds {#ex-1-1} ★
For $x=(3,-2,1)$ compute $\norm x_1,\norm x_\infty$ and verify the finite-dimensional comparison.
::: solution
The sum of absolute values is $6$, the maximum is $3$, and $3\le6\le9$.
```check
v = [3,-2,1]
same(sum(map(abs,v)),6)
same(max(map(abs,v)),3)
```
:::
::::

:::: exercise A measurement with a blind spot {#ex-1-2} ★★
Is $p(f)=\abs{f(0)}$ a norm on $C[0,1]$? Can you turn it into one by restricting to a subspace?
::: solution nocheck
The nonzero function $f(t)=t$ has $p(f)=0$. On the subspace of constant functions the measurement equals the absolute value of the constant, a norm.
:::
::::

:::: exercise Spread one unit over many coordinates {#ex-1-3} ★★★
Find a sequence in $\ell^1$ converging to zero in the supremum norm while remaining one unit away from zero in the sum norm.
::: solution nocheck
Let $x^{(n)}$ have first $n$ entries $1/n$ and all others zero. Then $\norm{x^{(n)}}_\infty=1/n$ and $\norm{x^{(n)}}_1=n/n=1$. The factor $d$ in the finite-dimensional comparison cannot be chosen uniformly over dimensions.
:::
::::

## Check yourself {#quiz}

```quiz
? Which inequality controls the change of a norm?
- [ ] $\abs{\norm x-\norm y}\ge\norm{x-y}$
- [x] $\abs{\norm x-\norm y}\le\norm{x-y}$
- [ ] $\norm{x+y}\ge\norm x+\norm y$
> Apply the triangle inequality in both directions.

? What is the supremum norm of $t^n$ on $[0,1]$ for $n\ge1$?
- [x] $1$
- [ ] $1/(n+1)$
- [ ] $0$
> Evaluate at $t=1$.

? Which property follows from equivalence of two norms?
- [ ] They assign every vector the same size.
- [ ] Their unit balls are identical.
- [x] Their convergent sequences and limits agree.
> Two-sided constant bounds transfer convergence of differences.
```
