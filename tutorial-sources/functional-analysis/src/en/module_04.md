---
title: Linear functionals and Hahn–Banach
part: 2
minutes: 95
needs: Modules 1 and 3, linear subspaces
lead: A measurement is calibrated on a subspace. Can it be extended to all inputs without increasing its worst possible gain?
goals:
  - Identify bounded linear functionals and compute dual norms
  - Prove the real norm-preserving extension theorem
  - Construct a functional separating a point from a closed subspace
---

## A scalar measurement {#dual}

A **linear functional** is a linear map from a vector space into the scalar field, here $\R$. The continuous ones form the **dual space** $X^*=\mathcal B(X,\R)$ with norm $\norm F=\sup_{\norm x\le1}\abs{F(x)}$. The operator-space theorem makes $X^*$ Banach even when $X$ is incomplete.

On $C[0,1]$ in the supremum norm, evaluation $F(f)=f(1)$ has norm one, attained at the constant one. In the integral norm the same measurement is unbounded, since $f_n(t)=t^n$ has size $1/(n+1)$ and $F(f_n)=1$. Changing how we measure inputs changes which measurements are stable.

::: example nocheck The dual of the summable sequences
For $a\in\ell^\infty$, define $F_a(x)=\sum_j a_jx_j$ on $\ell^1$. Absolute convergence follows from $\sum_j\abs{a_jx_j}\le\norm a_\infty\norm x_1$. Thus $\norm{F_a}\le\norm a_\infty$. Testing the coordinate vectors $e_j$ gives $\norm{F_a}\ge\abs{a_j}$ for each $j$, so equality follows by a supremum.

Conversely any $F\in(\ell^1)^*$ gives $a_j=F(e_j)$ with $\abs{a_j}\le\norm F$. The finite truncations $\sum_{j=1}^n x_je_j$ tend to $x$ in $\ell^1$ since the absolute tails vanish. Continuity gives $F(x)=\sum_j a_jx_j$. We have identified the dual, including its norm.
:::

## Choose one unknown value {#extension}

::: theorem Hahn–Banach for real normed spaces
Let $M$ be a linear subspace of a real normed space $X$ and $f\in M^*$. There is $F\in X^*$ with $F\vert_M=f$ and $\norm F=\norm f$. Neither completeness of $X$ nor closedness of $M$ is required.
:::

The first step explains the role of the norm. Write $C=\norm f$ and choose $v\notin M$. To extend to $M+\R v$ we only need to pick the real number $\alpha=F(v)$. Every vector there has a unique representation $m+tv$, so linearity forces $F(m+tv)=f(m)+t\alpha$.

::: proof Extension by one dimension
To bound the absolute value at $m+v$ it suffices to arrange simultaneously for every $m\in M$ that
$$
-C\norm{m+v}-f(m)\le\alpha\le C\norm{m+v}-f(m).
$$
Any lower endpoint indexed by $m$ is at most any upper endpoint indexed by $n$, because
$$
f(n)-f(m)\le C\norm{n-m}\le C(\norm{n+v}+\norm{m+v}).
$$
Take $\alpha$ to be the supremum of the lower endpoints. This set is nonempty and bounded above by the upper endpoint at $n=0$, so its supremum is finite. For $t\ne0$, apply the bound at $m/t+v$ and multiply by $\abs t$. The case $t=0$ is given. The new norm is at most $C$ and at least $C$ by restriction.
:::

::: proof Extension to the entire space
When finitely many new directions suffice, repeat the one-dimensional argument. For general $X$ we use **Zorn’s lemma** as a set-theoretic principle. A nonempty partially ordered set in which every totally ordered subfamily has an upper bound has a maximal element.

Order all extensions with norm at most $C$ by further extension, allowing domains that are subspaces containing $M$. The original $f$ is one of them. This gives an upper bound for the empty chain. Along a nonempty chain the domains are nested and the values agree wherever they overlap. Their union is a linear subspace, and the combined functional is linear and still bounded by $C$, since any two inputs lie together in one member of the chain. A maximal extension therefore exists. If its domain omitted any $v$, the one-dimensional construction would extend it again. Thus its domain is $X$.
:::

::: compute How many extensions can there be?
On the horizontal axis of $\R^2$ set $f(x,0)=x$. Every extension is $F(x,y)=x+\alpha y$. For the sum norm the dual norm is $\max(1,\abs\alpha)$ by the coordinate argument above. For the maximum norm it is $1+\abs\alpha$, attained by choosing signs. Compare the two columns.
```python
from fractions import Fraction

for a in (Fraction(k, 2) for k in range(-3, 4)):
    print(a, max(1, abs(a)), 1 + abs(a))
```
```output
-3/2 3/2 5/2
-1 1 2
-1/2 1 3/2
0 1 1
1/2 1 3/2
1 1 2
3/2 3/2 5/2
```
In the first norm every $\alpha\in[-1,1]$ preserves the norm. In the second only $\alpha=0$ does.
:::

::: widget name=extension-ball
Hold $\alpha=0.7$ fixed and change the unit ball. The dashed line $F=1$ always passes through $(1,0)$. Does this line touch the ball only at its boundary, or does it enter the interior? The solid line marks the largest attainable level. Move $\alpha$ through $1$ with the sum norm selected and watch which point attains the maximum.

For the Euclidean ball, Cauchy–Schwarz gives $F(x,y)\le\sqrt{1+\alpha^2}$, attained in the direction $(1,\alpha)$. Thus the Euclidean norm also permits just one norm-preserving extension.
:::

## Separate a point from a subspace {#separation}

Let $M$ be a closed linear subspace of $X$ and $z\notin M$. The distance $d=\inf_{m\in M}\norm{z-m}$ is positive. Otherwise a sequence in $M$ would converge to $z$. On $M+\R z$ set $f(m+tz)=td$. For $t\ne0$,

$$
\norm{m+tz}=\abs t\norm{z+m/t}\ge\abs t d=\abs{f(m+tz)}.
$$

For $t=0$ the inequality is automatic. A sequence of $m$ approaching the distance infimum makes $\abs{f(z-m)}/\norm{z-m}$ approach one, so $\norm f=1$. Hahn–Banach yields $F$ on $X$ with norm one, vanishing on all of $M$ and satisfying $F(z)=d$. This measurement detects how far $z$ lies from the subspace even if no nearest point is available.

## Exercises {#exercises}

:::: exercise Evaluation at two points {#ex-4-1} ★
On $C[0,1]$ with the supremum norm find the norm of $F(f)=f(1)-f(0)$.
::: solution nocheck
The triangle inequality gives $\abs{F(f)}\le2\norm f_\infty$. The curve $f(t)=2t-1$ has norm one and gives $F(f)=2$. Thus $\norm F=2$.
:::
::::

:::: exercise Recover the norm from the dual {#ex-4-2} ★★
Show $\norm x=\sup_{\norm F\le1}\abs{F(x)}$ for $F\in X^*$.
::: solution nocheck
Boundedness gives the upper estimate. For $x\ne0$ apply separation with $M=\{0\}$ and $z=x$. The resulting norm-one functional has $F(x)=\norm x$. For $x=0$ both sides are zero.
:::
::::

:::: exercise A norm never attained {#ex-4-3} ★★★
For $a_j=1-1/j$ prove that $F_a$ on $\ell^1$ has norm one but no unit vector attains it.
::: solution nocheck
The supremum of $a_j$ is one. If $\norm x_1=1$ then $\abs{F_a(x)}\le1-\sum_j\abs{x_j}/j<1$, since some coordinate is nonzero. Testing $e_j$ approaches the norm arbitrarily closely.
:::
::::

## Check yourself {#quiz}

```quiz
? Which functionals belong to $X^*$?
- [ ] All scalar-valued maps
- [ ] Only functionals attaining a maximum
- [x] Bounded linear functionals
> Continuity and boundedness coincide for linear maps.

? What does the real Hahn–Banach theorem preserve?
- [x] The functional’s norm and its values on the original subspace
- [ ] Uniqueness of the extension
- [ ] An inner product on every space
> Several extensions may have the same norm.

? Why is closedness used in the separation argument?
- [ ] It gives a finite basis.
- [x] It ensures positive distance from an outside point.
- [ ] It makes the ambient space complete.
> A point in the closure has distance zero.
```
