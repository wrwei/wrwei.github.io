---
title: Stability tests and formulas
lead: First decide whether the equation is a map, a flow or a return map.
---

## Local stability {#local}

The following tests are for differentiable maps and smooth vector fields near the indicated point. Strict tests can be inconclusive on their boundaries.

| System | Attracting test | Repelling test |
| --- | --- | --- |
| [Scalar map](module_02_EN.html#derivative) $F(p)=p$ | $\abs{F'(p)}<1$ | $\abs{F'(p)}>1$ |
| [Scalar flow](module_03_EN.html#phase) $\dot x=f(x)$, $f(p)=0$ | $f'(p)<0$ | $f'(p)>0$ |
| [Planar linear flow](module_04_EN.html#classification) $\dot x=Ax$ | $\det A>0,\ \operatorname{tr}A<0$ | $\det A>0,\ \operatorname{tr}A>0$ |

In the planar case $\det A<0$ gives a saddle, with one stable and one unstable eigendirection. For a nonlinear system a [Lyapunov function](module_05_EN.html#criterion) positive definite near the origin yields stability for $\nabla V\cdot f\le0$ and asymptotic stability for strict negativity off the origin.

## Cycles and returns {#cycles}

For a [scalar cycle](module_02_EN.html#cycles) of least period $q$ the multiplier is
$$
(F^q)'(p_0)=\prod_{j=0}^{q-1}F'(p_j),\qquad p_j=F^j(p_0).
$$
For $F_r(x)=rx(1-x)$ the nonzero fixed point is $1-1/r$ when $r>1$, with multiplier $2-r$. The two-cycle born at the [flip](module_06_EN.html#flip) has multiplier $4+2r-r^2$ for $3<r\le4$.

For the [radial example](module_07_EN.html#hopf) $\dot r=r(\mu-r^2)$, $\dot\theta=1$, $\mu>0$, the cycle has radius $\sqrt\mu$, period $2\pi$ and transverse multiplier $e^{-4\pi\mu}$. Stability is measured by distance to the orbit.

## Exact orbit formulas {#orbits}

A [circle rotation](module_01_EN.html#rotation) satisfies $R_\alpha^n(x)=\{x+n\alpha\}$. A reduced rational $\alpha=p/q$ has period $q$. An irrational fraction of a turn gives dense orbits while preserving distances.

For the [Cantor coding](module_08_EN.html#coding), $\pi(s)=\sum_{j\ge0}2s_j/3^{j+1}$ and $F(\pi(s))=\pi(\sigma s)$. If codes first differ at $j$,
$$
3^{-(j+1)}\le\abs{\pi(s)-\pi(t)}\le3^{-j}.
$$
