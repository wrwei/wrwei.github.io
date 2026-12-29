---
title: Hilbert spaces and orthogonality
part: 3
minutes: 90
needs: Modules 1–3, inner products in Euclidean space
lead: When do infinitely many orthogonal components assemble into a vector, and how much error remains after truncation?
goals:
  - Derive the Cauchy–Schwarz inequality from an inner product
  - Establish that the square-summable sequences form a Hilbert space
  - Use Bessel’s inequality and Parseval’s identity to estimate truncation error
---

## What extra information does an inner product carry? {#inner}

A norm measures the size of an error. An inner product also tells us whether one proposed correction points in a direction that can reduce it. In a real inner product space, expanding the square gives

$$
\norm{x-ty}^2=\norm x^2-2t\langle x,y\rangle+t^2\norm y^2.
$$

If $\langle x,y\rangle=0$, every nonzero step along a nonzero $y$ strictly increases the squared error. This is the geometric reason to look for orthogonal residuals.

::: definition Real inner product and Hilbert space
A real **inner product** $\langle x,y\rangle$ is linear in each variable, symmetric and positive definite. Thus $\langle x,x\rangle\ge0$ with equality only for $x=0$. It induces the norm $\norm x=\sqrt{\langle x,x\rangle}$. A **Hilbert space** is complete in this norm. Vectors are **orthogonal** if their inner product is zero.
:::

::: theorem Cauchy–Schwarz inequality
For all $x,y$, $\abs{\langle x,y\rangle}\le\norm x\norm y$.
:::

::: proof
For $y=0$ both sides vanish. Otherwise set $t=\langle x,y\rangle/\norm y^2$ in the opening expansion. Nonnegativity gives $0\le\norm x^2-\langle x,y\rangle^2/\norm y^2$. Rearrange and take square roots.
:::

This proves the missing triangle inequality for the induced norm. Expand $\norm{x+y}^2$ and bound its cross term by $2\norm x\norm y$ to obtain $\norm{x+y}^2\le(\norm x+\norm y)^2$. Cauchy–Schwarz also shows $x\mapsto\langle x,y\rangle$ is continuous for fixed $y$.

## An infinite-dimensional Euclidean space {#ell2}

Let $\ell^2$ consist of real sequences with $\sum_j x_j^2<\infty$. It is a vector space because $(x_j+y_j)^2\le2x_j^2+2y_j^2$. Its inner product is $\langle x,y\rangle=\sum_j x_jy_j$. The series converges absolutely since $2\abs{x_jy_j}\le x_j^2+y_j^2$. This allows the linearity and symmetry laws to pass from finite sums to the limit.

::: theorem Completeness of the square-summable sequences
The space $\ell^2$ with this inner product is Hilbert.
:::

::: proof
Let $x^{(n)}$ be a Cauchy sequence in $\ell^2$. Each coordinate has a limit $x_j$ because its absolute difference is at most the full norm difference. The norms of all $x^{(n)}$ have a common bound $B$ by the Cauchy condition. For fixed $r$, take limits in the first $r$ coordinates to get $\sum_{j=1}^r x_j^2\le B^2$. This holds for all $r$, so $x\in\ell^2$.

For $m,n\ge N$ choose the Cauchy bound $\norm{x^{(n)}-x^{(m)}}_2<\varepsilon/2$. Keep only the first $r$ squares and let $m\to\infty$. Then $\sum_{j=1}^r\abs{x_j^{(n)}-x_j}^2\le\varepsilon^2/4$ independently of $r$. Let $r\to\infty$ to conclude norm convergence. This order of limits avoids assuming we can interchange an infinite sum with a limit.
:::

## How much does a partial expansion capture? {#bessel}

An **orthonormal sequence** $(e_j)$ has $\norm{e_j}=1$ and $\langle e_i,e_j\rangle=0$ for $i\ne j$. For $x$ in a Hilbert space set $a_j=\langle x,e_j\rangle$ and $s_n=\sum_{j=1}^n a_je_j$. Then $\langle x-s_n,e_k\rangle=0$ for $k\le n$. Pythagoras applied to $x=s_n+(x-s_n)$ yields

$$
\norm x^2=\sum_{j=1}^n a_j^2+\norm{x-s_n}^2.
$$

In particular $\sum_{j\ge1}a_j^2\le\norm x^2$, **Bessel’s inequality**. Also $\norm{s_m-s_n}^2=\sum_{j=n+1}^m a_j^2$ for $m>n$, so the partial sums are Cauchy and converge to some $s$. The same calculation proves convergence of $\sum_j b_j e_j$ for any square-summable coefficients $b_j$.

When finite linear combinations of the $e_j$ are dense, the sequence is an **orthonormal basis**. Then $x-s$ is orthogonal to each $e_j$ by continuity, hence to every finite combination, hence by density to itself. Thus $s=x$ and

$$
\norm x^2=\sum_{j=1}^\infty\abs{\langle x,e_j\rangle}^2.
$$

This is **Parseval’s identity**. For the usual coordinate vectors in $\ell^2$ density follows because every square-summable sequence has vanishing squared tail. If we omit the first coordinate vector we lose its entire contribution, despite retaining infinitely many orthonormal directions.

::: compute Count how many coordinates suffice
For $x_j=2^{-j}$, the squared norm is $\sum_{j\ge1}4^{-j}=1/3$. Compute the **squared** residual exactly, then take its square root for the norm error.
```python
from fractions import Fraction
from math import sqrt

energy = Fraction(1, 3)
for n in range(1, 13):
    energy -= Fraction(1, 4**n)
    if n in (1, 4, 8, 10):
        print(n, energy, f"{sqrt(energy):.7f}")
```
```output
1 1/12 0.2886751
4 1/768 0.0360844
8 1/196608 0.0022553
10 1/3145728 0.0005638
```
:::

## Exercises {#exercises}

:::: exercise Remove a component {#ex-5-1} ★
In $\R^2$ let $x=(3,1)$ and $e=(1,1)/\sqrt2$. Compute $\langle x,e\rangle e$ and the squared residual.
::: solution
The coefficient is $4/\sqrt2$. The component is $(2,2)$ and the residual is $(1,-1)$ with squared norm $2$.
```check
v=Matrix([3,1])
e=Matrix([1,1])/sqrt(2)
p=v.dot(e)*e
same(p,Matrix([2,2]))
same((v-p).dot(v-p),2)
```
:::
::::

:::: exercise A norm without an inner product {#ex-5-2} ★★
Show that every inner product norm satisfies $\norm{x+y}^2+\norm{x-y}^2=2\norm x^2+2\norm y^2$. Use this to exclude the maximum norm on $\R^2$.
::: solution nocheck
Expand both squared norms and cancel the cross terms. For the two coordinate unit vectors in the maximum norm the left side is $1+1=2$ and the right side is $4$. This violates the parallelogram identity.
:::
::::

:::: exercise Detect a missing direction {#ex-5-3} ★★★
Prove that an orthonormal sequence in a Hilbert space is an orthonormal basis if the only vector orthogonal to every member is zero.
::: solution nocheck
For arbitrary $x$, Bessel's inequality and completeness give a limit $s$ of its partial expansions. As above $x-s$ is orthogonal to every member, hence zero by assumption. Thus finite combinations approximate every $x$.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition is both necessary and sufficient for an inner product space to be a Hilbert space?
- [ ] Finite dimension
- [x] Completeness in the induced norm
- [ ] A finite orthogonal basis
> Every Cauchy sequence must converge in the space.

? For an orthonormal sequence what does Bessel’s inequality control?
- [ ] The sum of the absolute coefficients
- [ ] The number of nonzero coefficients
- [x] The sum of the squared coefficients
> The unrecovered squared error is nonnegative.

? What ensures Parseval’s identity for every vector?
- [x] The span of the orthonormal family is dense.
- [ ] The sequence has infinitely many members.
- [ ] Every member has unit length.
> Density rules out a nonzero residual orthogonal to all the directions.
```
