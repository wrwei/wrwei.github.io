---
title: The inverse function theorem
part: 2
minutes: 95
needs: Modules 1–2, invertible matrices and Cauchy sequences
lead: Solving a nearby equation requires two guarantees. The data must lie in the image and the recovered input must be unique nearby. A fixed-point iteration gives both.
goals:
  - Normalise an invertible derivative to the identity
  - Construct a local inverse with an explicit output neighbourhood
  - Prove differentiability and estimate the inverse error
---

## Put the equation in convenient coordinates {#normalise}

Let $F:U\to\R^n$ be $C^1$ on an open $U\subset\R^n$, $a\in U$, $A=DF(a)$ invertible. To solve $F(a+h)=y$, set
$$
G(h)=A^{-1}(F(a+h)-F(a)),\qquad z=A^{-1}(y-F(a)).
$$
We have $G(0)=0$, $DG(0)=I$ and seek $G(h)=z$. Choose $0<q<1$. By continuity take $r>0$ so the closed ball $\overline B_r$ about zero lies in $U-a$ and $\norm{I-DG(h)}\le q$ there. If $DF$ has Lipschitz constant $L$, it suffices that $\norm{A^{-1}}Lr\le q$ on such a ball.

Module 2 applied to $h-G(h)$ gives $\norm{G(h)-G(k)}\ge(1-q)\norm{h-k}$. This proves uniqueness throughout the ball. To prove existence we need to build a preimage.

## Keep the iteration inside the ball {#contraction}

Set $T_z(h)=z+h-G(h)$. Fixed points solve the equation. The segment bound gives $\norm{T_z(h)-T_z(k)}\le q\norm{h-k}$. Since $T_z(0)=z$,
$$
\norm{T_z(h)}\le\norm z+q\norm h\le r
\quad\text{if}\quad \norm z\le(1-q)r,\quad \norm h\le r.
$$
Iterate $h_{j+1}=T_z(h_j)$ from $h_0=0$. Consecutive increments satisfy $\norm{h_{j+1}-h_j}\le q^j\norm{h_1-h_0}$. Summing these bounds from $j$ onward shows the sequence is Cauchy. Its limit $h_*$ lies in the closed ball by completeness and solves $T_z(h_*)=h_*$ by continuity. Summing instead from the current increment gives the computable bound
$$
\norm{h_j-h_*}\le\frac{\norm{h_{j+1}-h_j}}{1-q}
=\frac{\norm{G(h_j)-z}}{1-q}.
$$
Strict inequality $\norm z<(1-q)r$ puts the solution in the open ball. The contraction bound and the claim that the ball maps into itself perform different jobs. For instance $T(h)=h/2+2$ shrinks distances but has no fixed point in $[-1,1]$.

## The derivative of the inverse {#inverse}

::: theorem Inverse function theorem
Under the hypotheses above there are open neighbourhoods $U_0$ of $a$ and $V_0$ of $F(a)$ such that $F:U_0\to V_0$ is bijective with $C^1$ inverse $H$. For $x=H(y)$, $DH(y)=DF(x)^{-1}$.
:::
::: proof
Use $V_0=\{y\colon\norm{A^{-1}(y-F(a))}<(1-q)r\}$ and $U_0=B_r(a)\cap F^{-1}(V_0)$. The construction gives bijectivity. The lower bound on $G$ gives $\norm{H(y')-H(y)}\le\norm{A^{-1}}\norm{y'-y}/(1-q)$. Also $\norm{DG(h)v}\ge(1-q)\norm v$, so $DG(h)$ is injective and hence invertible in equal dimensions. Therefore $DF(x)=A DG(x-a)$ is invertible for $x\in U_0$.

Let $k=H(y+v)-H(y)$. Differentiability of $F$ at $x$ gives $v=DF(x)k+o(\norm k)$. The inverse Lipschitz bound gives $\norm k=O(\norm v)$. Multiplying by $DF(x)^{-1}$ gives $k=DF(x)^{-1}v+o(\norm v)$. This proves differentiability. The formula for the derivative is continuous by continuity of $H$, $DF$ and matrix inversion on invertible matrices. The last fact follows from the adjugate formula with nonzero determinant.
:::

If $F\in C^r$, $r\ge2$, the derivative formula improves $H$ from $C^1$ to $C^2$ since $DF$ is $C^1$ and matrix inversion is smooth. Repeat up to $C^r$. This proves the smooth Euclidean result used in [Smooth Manifolds](../smooth-manifolds/module_03_EN.html#inverse).

::: compute Invert a coupled perturbation
Take $G(x,y)=(x+y^2/2,y+x^2/2)$. Its derivative minus the identity swaps and scales components, with norm $\max(\abs x,\abs y)$. On the ball of radius $1/2$ take $q=1/2$. The target $(0.16,0.12)$ has norm $0.2<0.25$. Print the iteration number, the current coordinates and a floating-point estimate of the error bound derived in exact arithmetic.
```python
from math import hypot

x = y = 0.0
for j in range(9):
    u, v = .16-y*y/2, .12-x*x/2
    bound = 2*hypot(u-x, v-y)
    if j % 2 == 0:
        print(j, f"{x:.9f} {y:.9f} {bound:.3e}")
    x,y = u,v
```
```output
0 0.000000000 0.000000000 4.000e-01
2 0.152800000 0.107200000 3.678e-03
4 0.154132730 0.108102839 6.111e-05
6 0.154154865 0.108117827 1.019e-06
8 0.154155234 0.108118077 1.698e-08
```
Here the derivative used to correct each residual stays fixed at its base value. Newton's method would use a fresh derivative at every step. The printed bound itself has floating-point rounding error.
:::

## Exercises {#exercises}

:::: exercise Optimise the guaranteed radius {#ex-4-1} ★
For the coupled map and $0<r<1$ take $q=r$. Which radius maximises the guaranteed output radius?
::: solution
The radius $r(1-r)=1/4-(r-1/2)^2$ is largest at $r=1/2$. This optimises the proof's bound only.
```check
same(r*(1-r),S.One/4-(r-S.Half)**2)
```
:::
::::

:::: exercise A singular derivative {#ex-4-2} ★★
Does a singular derivative exclude a continuous local inverse? Does it exclude a differentiable local inverse between open neighbourhoods?
::: solution nocheck
The cube map $x\mapsto x^3$ has a continuous inverse at zero despite its zero derivative. A differentiable inverse would force $DH(F(a))DF(a)=I$ by the chain rule. This is impossible for a singular square matrix.
:::
::::

:::: exercise Everywhere local {#ex-4-3} ★★
Show that $F(s,t)=e^s(\cos t,\sin t)$ is locally invertible everywhere. Give an open strip on which it is one-to-one and identify the image.
::: solution
The determinant is $e^{2s}>0$. On $-\pi<t<\pi$ each angle occurs once, so the image is the plane minus the nonpositive horizontal ray including zero. On the full plane of parameters the period $2\pi$ prevents injectivity.
```check
F=Matrix([exp(s)*cos(t),exp(s)*sin(t)])
same(F.jacobian([s,t]).det(),exp(2*s))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which bound ensures the closed ball maps into itself?
- [ ] $\norm z>r$
- [x] $\norm z\le(1-q)r$
- [ ] $q>1$
> The iteration adds a displacement of at most $qr$ to its value at zero.

? What is $DH(y)$?
- [x] $DF(H(y))^{-1}$
- [ ] $DF(y)$
- [ ] $DF(H(y))^\top$
> Invert the derivative at the recovered input.

? Which conclusion follows from the theorem at one point?
- [ ] Global injectivity
- [ ] Surjectivity onto all of $\R^n$
- [x] A differentiable inverse between suitable open neighbourhoods
> A periodic map can be locally invertible.
```
