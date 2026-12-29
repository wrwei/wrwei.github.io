---
title: Harmonic functions and the Dirichlet problem
part: 3
minutes: 100
needs: Modules 4 and 5, polar coordinates and the divergence theorem
lead: Reconstruct a steady temperature inside a circular plate from the values around its rim, and quantify how the centre loses fine boundary detail.
goals:
  - Prove the mean value property and maximum principle
  - Derive the Poisson integral on the unit disk
  - Compare stable extension from the rim with unstable recovery of rim values from interior measurements
---

## At equilibrium the time derivative disappears {#harmonic}

A source-free conducting plate with constant material properties obeys $u_t=\kappa(u_{xx}+u_{yy})$. At equilibrium the temperature satisfies **Laplace's equation**
$$
\Delta u=u_{xx}+u_{yy}=0 .
$$
A $C^2$ function with this property is **harmonic**. The Dirichlet problem asks for a harmonic function inside a domain $\Omega$ that extends continuously to specified boundary values. We work with real temperatures and bounded connected open domains.

Harmonicity allows curvature in one direction if curvature in the other cancels it. For example $u=x^2-y^2$ has second derivatives $2,-2$. The origin is a saddle. To understand why a strict interior maximum is impossible we examine an entire circle around a point.

## The mean around a circle {#mean}

::: theorem Mean value property
If the closed disk of centre $p$ and radius $r>0$ lies in $\Omega$ and $u$ is harmonic there, then
$$
u(p)=\frac1{2\pi}\int_0^{2\pi}u(p+r(\cos\theta,\sin\theta))\,\dd\theta.
$$
:::

::: proof
Call the right side $M(r)$. Differentiation moves along the outward normal to the circle. Arc length is $\dd s=r\,\dd\theta$, so the divergence theorem gives
$$
M'(r)=\frac1{2\pi r}\int_{\partial B_r(p)}\partial_\nu u\,\dd s
=\frac1{2\pi r}\int_{B_r(p)}\Delta u\,\dd A=0.
$$
This holds also at every smaller positive radius. Thus $M$ is constant, and continuity gives its limit $u(p)$ as the radius decreases to zero.
:::

Suppose $u$ attains its global maximum $m$ at an interior point. Every smaller circle around it must consist entirely of points of value $m$. A single smaller value would lower the average on an arc by continuity. The set of maximisers is therefore open in $\Omega$ and also closed there by continuity. Connectedness forces the whole domain to have value $m$.

For $u$ continuous on the compact closure this implies the maximum and minimum occur on the boundary. Applying the result to both signs of the difference of two solutions gives
$$
\max_{\overline\Omega}\abs{u-v}\le\max_{\partial\Omega}\abs{u-v}.
$$
This proves uniqueness and uniform stability if solutions exist. We still need to build one.

## How the disk damps high frequencies {#modes}

Use polar coordinates $(r,\theta)$ on the unit disk. Away from zero,
$$
\Delta u=u_{rr}+\frac1r u_r+\frac1{r^2}u_{\theta\theta}.
$$
For $u=R(r)e^{in\theta}$ we get $r^2R''+rR'-n^2R=0$. The substitution $s=\log r$ changes this into $V''-n^2V=0$ for $V(s)=R(e^s)$. For $n\ne0$ the radial solutions are linear combinations of $r^{\abs n}$ and $r^{-\abs n}$. For $n=0$ they are a constant and $\log r$. Boundedness at the centre discards the singular terms.

The allowed terms are harmonic even at the centre. For $n\ge1$, $r^ne^{in\theta}=(x+iy)^n$ and the two Cartesian second derivatives cancel. Negative modes use the conjugate polynomial. A boundary oscillation of order $n$ therefore shrinks by $r^{\abs n}$ inside. At radius $1/2$, mode ten retains only $1/1024$ of its amplitude.

## Reconstruct continuous boundary data {#poisson}

Let $b(\theta)$ be a continuous $2\pi$-periodic boundary temperature with Fourier coefficients $b_n$. The expected solution is $\sum_{n\in\Z}b_n r^{\abs n}e^{in\theta}$. For every radius $\rho<1$ the series and its Cartesian derivatives through order two converge uniformly for $r\le\rho$. Indeed $\abs{b_n}\le\norm b_\infty$ and derivatives of the degree-$n$ polynomials for $n\ge2$ are bounded by a constant times $n^2\rho^{n-2}$ when $0<\rho<1$. Thus the sum is harmonic, including at the centre.

Insert the coefficient integrals. Absolute convergence for each $r<1$ permits summing the geometric series inside. This gives the **Poisson integral**
$$
u(r,\theta)=\frac1{2\pi}\int_0^{2\pi}P_r(\theta-\phi)b(\phi)\,\dd\phi,
\qquad
P_r(t)=1+2\sum_{n\ge1}r^n\cos(nt)
=\frac{1-r^2}{1-2r\cos t+r^2}.
$$
The kernel is positive and its mean is one. For $0<\delta\le\abs t\le\pi$ and $0<r<1$,
$$
P_r(t)\le\frac{1-r^2}{2r(1-\cos\delta)}\to0
\quad(r\uparrow1).
$$
Subtract $b(\theta)$ inside the integral. Uniform continuity makes the difference smaller than $\varepsilon$ on a short arc about $\theta$. Positivity and unit mass bound this portion by $\varepsilon$. Outside the arc use $2\norm b_\infty$ times the last kernel bound. Hence $u(r,\theta)\to b(\theta)$ uniformly in $\theta$. Together with continuity of $b$ this gives continuity at the rim even along nonradial approaches. The maximum principle now completes the Dirichlet problem on the disk.

::: compute When a quadrature grid misses the peak
Take $b(\theta)=2+\cos(3\theta)$ and evaluate at angle zero. The exact result is $2+r^3$. Compare it with a midpoint grid around the boundary.
```python
from math import pi, cos, sin, fsum

for r in (0.5, 0.95, 0.99):
    for n in (32, 256, 2048):
        grid = (2*pi*(j+0.5)/n for j in range(n))
        value = fsum((2+cos(3*t))*(1-r*r) /
                     ((1-r)**2+4*r*sin(t/2)**2) for t in grid)/n
        print(r, n, f"{value:.6f}", f"{abs(value-(2+r**3)):.6f}")
```
```output
0.5 32 2.125000 0.000000
0.5 256 2.125000 0.000000
0.5 2048 2.125000 0.000000
0.95 32 1.879865 0.977510
0.95 256 2.857363 0.000012
0.95 2048 2.857375 0.000000
0.99 32 0.448217 2.522082
0.99 256 2.544811 0.425488
0.99 2048 2.970299 0.000000
```
The denominator uses $(1-r)^2+4r\sin^2(t/2)$ to avoid cancellation. As $r$ approaches one, the kernel concentrates on a narrow arc. The continuous boundary problem is stable even when this fixed-grid approximation is poor.
:::

## Exercises {#exercises}

:::: exercise Three boundary modes {#ex-6-1} ★
Solve the disk problem for $b(\theta)=3-2\sin\theta+\cos(2\theta)$ and give the centre value.
::: solution
The harmonic extension is $3-2r\sin\theta+r^2\cos(2\theta)=3-2y+x^2-y^2$. At the centre the value is $3$, the mean of the boundary data.
```check
temp = 3-2*y+x**2-y**2
same(diff(temp,x,2)+diff(temp,y,2),0)
same(temp.subs({x:0,y:0}),3)
same(trigsimp(temp.subs({x:cos(t),y:sin(t)})-(3-2*sin(t)+cos(2*t))),0)
```
:::
::::

:::: exercise Average over a disk {#ex-6-2} ★★
Show that a harmonic function equals its average over any closed disk centred at the evaluation point and contained in the domain.
::: solution nocheck
Use polar coordinates about $p$. The angular integral at each radius $\rho$ equals $2\pi u(p)$ by the circle mean value property. Multiply by $\rho$ and integrate from zero to $r$ to get $\pi r^2u(p)$. Divide by area.
:::
::::

:::: exercise Can we extrapolate outwards? {#ex-6-3} ★★★
At a fixed interior radius $0<\rho<1$ one measures the complete angular temperature. Show that recovering the rim from these data has no uniform Lipschitz estimate in the supremum norm, even for harmonic polynomials.
::: solution nocheck
Compare zero with $u_n=r^n\cos(n\theta)$. The rim difference is one in supremum norm, whereas the measured difference is $\rho^n$. A uniform estimate would give $1\le C\rho^n$ for all $n$, impossible. This reverses the direction controlled by the maximum principle.
:::
::::

## Check yourself {#quiz}

```quiz
? What fixes the centre temperature on the unit disk?
- [ ] The largest boundary value
- [x] The boundary mean
- [ ] The boundary derivative at one point
> All nonconstant modes vanish at the centre.

? Which radial solution is excluded by regularity at the centre for mode zero?
- [ ] $1$
- [ ] $0$
- [x] $\log r$
> The logarithm diverges as $r$ decreases to zero.

? What follows from the maximum principle alone for prescribed continuous boundary values?
- [x] At most one continuous harmonic extension
- [ ] A solution on every domain without further assumptions
- [ ] Stable outward recovery from an interior circle
> Apply the principle to the difference of two proposed solutions.
```
