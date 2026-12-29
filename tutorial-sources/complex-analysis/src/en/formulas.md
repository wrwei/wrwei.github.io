---
title: Formula sheet
lead: Check the domain, orientation and singularities before using a contour formula. Positive simple closed contours here run counterclockwise.
---

## Points, branches and derivatives {#functions}

| Rule | Formula and conditions |
|---|---|
| [Modulus](module_01_EN.html#arithmetic) | For $z=x+iy$, $\bar z=x-iy$ and $\lvert z\rvert^2=z\bar z$. |
| [Polar product](module_01_EN.html#polar) | For nonzero factors multiply moduli and add arguments modulo $2\pi$. |
| [Exponential](module_02_EN.html#exponential) | $e^{x+iy}=e^x(\cos y+i\sin y)$. Its periods are $2\pi i k$ for nonzero integers $k$. |
| [Principal logarithm](module_02_EN.html#branches) | On the plane cut along $(-\infty,0]$, $\operatorname{Log}z=\ln\lvert z\rvert+i\operatorname{Arg}z$ with argument in $(-\pi,\pi)$. |
| [Derivatives](module_03_EN.html#rules) | $(e^z)'=e^z$ and $L'(z)=1/z$ on the domain of any logarithm branch $L$. |

For $f=u+iv$ with continuous first partial derivatives nearby, complex differentiability at a point is equivalent to the [Cauchy–Riemann equations](module_03_EN.html#cr) there.

$$
u_x=v_y,\quad u_y=-v_x,\quad f'=u_x+iv_x.
$$

## Contours {#contours}

On a [piecewise smooth path](module_04_EN.html#definition) and for $f$ continuous along it,

$$
\int_\gamma f\,dz=\int_a^b f(\gamma(t))\gamma'(t)\,dt.
$$

A primitive gives the endpoint difference. If $|f|\le M$ and the path length is $L$, the modulus of the integral is at most $ML$.

Let $C$ be positive, simple, closed and piecewise smooth. For $f$ holomorphic on and inside $C$ including a neighbourhood of the boundary, [Cauchy’s theorem](module_05_EN.html#theorem) gives $\int_C f\,dz=0$. For $a$ inside and $n\ge0$ an integer,

$$
\int_C\frac{f(z)}{(z-a)^{n+1}}\,dz
=\frac{2\pi i}{n!}f^{(n)}(a).
$$

For $C$ the circle of radius $R$ about $a$ and $M=\max_C|f|$, this gives $|f^{(n)}(a)|\le n!M/R^n$.

## Series and residues {#series}

The [Taylor coefficient](module_06_EN.html#taylor) of degree $n\ge0$ is $f^{(n)}(a)/n!$. For a [Laurent series](module_06_EN.html#laurent) on an annulus use a positive circle $C$ about $a$ within it. For $n\in\mathbb Z$,

$$
c_n=\frac{1}{2\pi i}\int_C\frac{f(z)}{(z-a)^{n+1}}\,dz.
$$

At an isolated singularity, the [residue](module_07_EN.html#residue) is the local $c_{-1}$. For $f=g(z)/(z-a)^m$ with $g$ holomorphic at $a$ and $m$ a positive integer, it is $g^{(m-1)}(a)/(m-1)!$. For holomorphic $p,q$ with $q(a)=0$, $q'(a)\ne0$, the residue of $p/q$ is $p(a)/q'(a)$.

The [residue theorem](module_07_EN.html#theorem) gives $2\pi i$ times the sum of interior residues for a positive simple piecewise smooth closed contour when the only failures of holomorphicity on or inside it are finitely many isolated singularities strictly inside. For [real integrals](module_08_EN.html#semicircle) check the separate tails and estimate the added arc.
