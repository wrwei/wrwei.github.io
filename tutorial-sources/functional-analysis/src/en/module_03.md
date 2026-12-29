---
title: Bounded linear operators
part: 2
minutes: 85
needs: Modules 1 and 2
lead: Quantify how much a linear map amplifies an input error and use this bound to invert a perturbed identity.
goals:
  - Prove that a linear operator is continuous exactly when it is bounded
  - Compute operator norms by matching upper and lower bounds
  - Prove convergence of an operator series and construct an inverse
---

## A linear map between spaces of curves {#bounded}

In Module 2 the iteration contained an integration operator $V$ on $C[0,1]$ with $(Vf)(t)=\int_0^t f(s)\,\dd s$. Its linearity comes from the integral. The full map $f\mapsto1+Vf/2$ is affine because it adds a fixed constant function to the linear map $V/2$. Sending zero to one rules out linearity. Only the linear part acts on differences.

::: definition Bounded operator and operator norm
A linear map $T:X\to Y$ between normed spaces is **bounded** if a finite constant $M$ satisfies $\norm{Tx}_Y\le M\norm x_X$ for all $x$. Its **operator norm** is
$$
\norm T=\sup_{\norm x_X\le1}\norm{Tx}_Y.
$$
For each nonzero $x$ apply the definition to $x/\norm x_X$. This gives $\norm{Tx}_Y\le\norm T\norm x_X$, so the supremum is the least possible nonnegative bound.
:::

Denote the space of bounded linear maps by $\mathcal B(X,Y)$. The operator norm is a norm there. For example $\norm{(T+S)x}\le(\norm T+\norm S)\norm x$ implies the triangle inequality, and $\norm T=0$ forces every $Tx=0$. For compatible maps $\norm{ST}\le\norm S\norm T$ follows by bounding one application at a time.

::: theorem Boundedness and continuity
For a linear map, continuity at zero, continuity everywhere and boundedness are equivalent.
:::

::: proof
Boundedness gives $\norm{Tx-Ty}\le\norm T\norm{x-y}$, hence continuity everywhere and in particular at zero. Conversely, continuity at zero gives $\delta>0$ such that $\norm z<\delta$ implies $\norm{Tz}<1$. For $x\ne0$ put $z=\delta x/(2\norm x)$. Linearity then gives $\norm{Tx}<2\norm x/\delta$, a global bound.
:::

## Find the sharp constant {#sharp}

For the integration operator with the supremum norm on both spaces, $\abs{(Vf)(t)}\le t\norm f_\infty\le\norm f_\infty$ gives $\norm V\le1$. The constant function $f=1$ has norm one and $Vf(t)=t$ also has norm one. Hence $\norm V=1$. The upper estimate protects all inputs. One carefully chosen input certifies sharpness.

Now differentiate. Let $D:C^1[0,1]\to C[0,1]$ send $f$ to $f'$, using the supremum norm on both spaces. The inputs $t^n$ have norm one, while the output norms are $n$. This linear map is unbounded. Equip the domain instead with $\norm f_{C^1}=\norm f_\infty+\norm{f'}_\infty$, and the same rule has operator norm at most one. The spaces and norms belong in every operator claim.

## A space of operators {#complete}

::: theorem Completeness of operator space
If $Y$ is Banach and $X$ is any normed space, then $\mathcal B(X,Y)$ is Banach.
:::

::: proof
For an operator-norm Cauchy sequence $T_n$, the inequality $\norm{T_nx-T_mx}\le\norm{T_n-T_m}\norm x$ makes $T_nx$ Cauchy in $Y$ for every fixed $x$. Define $Tx=\lim_n T_nx$. Passing the linearity equations to the limit proves linearity.

Choose $N$ with $\norm{T_n-T_m}<\varepsilon/2$ for $m,n\ge N$. Let $m\to\infty$ at fixed $x$ to get $\norm{T_nx-Tx}\le(\varepsilon/2)\norm x$. This first proves that $T$ is bounded by comparison with $T_N$, then that $\norm{T_n-T}\le\varepsilon/2$.
:::

## Invert a small perturbation {#neumann}

Suppose $X$ is Banach and $A\in\mathcal B(X,X)$ has $\norm A=q<1$. Let $S_n=I+A+\cdots+A^n$. Since $\norm{A^k}\le q^k$ for $k\ge1$, the partial sums are Cauchy by the geometric tail bound. They converge in operator norm to some $S$, with

$$
\norm{S-S_n}\le\frac{q^{n+1}}{1-q}.
$$

Direct multiplication gives $(I-A)S_n=S_n(I-A)=I-A^{n+1}$. Taking limits is valid because composition with a fixed bounded operator is continuous in operator norm. Thus $(I-A)S=S(I-A)=I$. This **Neumann series** gives $\norm{(I-A)^{-1}}\le1/(1-q)$. It solves every equation $x=b+Ax$ at once.

::: compute Compare two coordinates
Take $A(x,y)=(x/2,-y/4)$ and $b=(1,1)$ in the maximum norm. Here $q=1/2$ and the exact solution is $(2,4/5)$. Compare $S_nb$ with this solution and the common geometric error bound.
```python
from fractions import Fraction as F

u = v = F(0)
for n in range(7):
    u += F(1, 2)**n
    v += F(-1, 4)**n
    if n % 2 == 0:
        print(n, abs(2-u), abs(F(4, 5)-v), F(1, 2)**n)
```
```output
0 1 1/5 1
2 1/4 1/80 1/4
4 1/16 1/1280 1/16
6 1/64 1/20480 1/64
```
:::

## Exercises {#exercises}

:::: exercise Norm of a weighted swap {#ex-3-1} ★
Find the operator norm of $T(x,y)=(3y,-2x)$ with the maximum norm on both spaces.
::: solution nocheck
Each output coordinate is at most $3\max(\abs x,\abs y)$ in magnitude, and $T(0,1)=(3,0)$ attains the factor $3$. Thus $\norm T=3$.
:::
::::

:::: exercise Find a discontinuity sequence {#ex-3-2} ★★
Give functions tending uniformly to zero whose derivatives fail to tend uniformly to zero.
::: solution nocheck
Take $f_n(t)=t^n/n$ on $[0,1]$. Then $\norm{f_n}_\infty=1/n$, while $f_n'(t)=t^{n-1}$ has supremum norm $1$. This witnesses discontinuity of $D$ at zero in the original norms.
:::
::::

:::: exercise Invertibility beyond the norm test {#ex-3-3} ★★★
For $A(x,y)=(5y,0)$ with the maximum norm show $\norm A>1$ and nevertheless find $(I-A)^{-1}$.
::: solution nocheck
Testing $(0,1)$ gives $\norm A\ge5$, and $\abs{5y}\le5\max(\abs x,\abs y)$ gives equality. But $A^2=0$, so $(I-A)(I+A)=(I+A)(I-A)=I$. The finite sum $I+A$ is the inverse.
:::
::::

## Check yourself {#quiz}

```quiz
? Why does continuity at zero control a linear map everywhere?
- [x] Linearity transfers a bound by scaling and taking differences.
- [ ] Every normed space is compact.
- [ ] Every linear map has finite rank.
> Rescale any nonzero input into a small ball at zero.

? Which completeness assumption guarantees that $\mathcal B(X,Y)$ is Banach?
- [ ] Only $X$ is Banach.
- [x] $Y$ is Banach.
- [ ] $X$ has dimension one, with no condition on $Y$.
> Each candidate value $Tx$ is obtained by a limit in $Y$. For $X=\R$, evaluation at $1$ identifies $\mathcal B(\R,Y)$ isometrically with $Y$, which may be incomplete.

? What follows from $\norm A<1$ for a bounded operator on a Banach space?
- [ ] $A$ itself is invertible.
- [ ] $A$ has finite rank.
- [x] $I-A$ is invertible.
> The Neumann series gives its inverse.
```
