---
title: Periodic motion and return maps
part: 4
minutes: 100
needs: Modules 2–6, polar coordinates and Green’s theorem
lead: Watch a trajectory cross the same section on each turn and use a one-dimensional map to decide whether the whole cycle attracts nearby states.
goals:
  - Distinguish a centre, a periodic orbit and a limit cycle
  - Construct a return map and compute its transverse multiplier
  - Prove a planar criterion that excludes closed orbits
---

## What should converge to a cycle? {#cycle}

A nonconstant solution $\gamma(t)$ is periodic if $\gamma(t+T)=\gamma(t)$ at all times for some $T>0$. We call the set of points it visits a periodic orbit $\Gamma$. A **limit cycle** is a periodic orbit isolated from other periodic orbits. Around the linear centre $\dot x=-y$, $\dot y=x$, every positive-radius circle is periodic and every such circle has neighbouring periodic circles. None is a limit cycle.

Measure distance to the orbit by $\operatorname{dist}(x,\Gamma)=\inf_{p\in\Gamma}\norm{x-p}$. Orbital attraction means this distance tends to zero for starts in a neighbourhood of $\Gamma$. Orbital stability requires sufficiently close starts to remain as close to the set as prescribed. Requiring convergence to a specific moving point $\gamma(t)$ would impose a phase condition. Even two solutions already on the same circular orbit can keep a constant angular separation.

## Cross a section once per circuit {#return}

Through a point $p$ of a planar periodic orbit choose a short line segment $\Sigma$ transverse to the vector field. Transverse means that the velocity has a nonzero component normal to the segment. For a nearby starting point $z\in\Sigma$ whose trajectory crosses the segment again in the same direction, let $\tau(z)$ be its first positive such time. The **Poincaré return map** is
$$
P(z)=\Phi_{\tau(z)}(z).
$$
Choose the local section so the reference orbit returns to $p$ after one full period. Then $P(p)=p$. For a smooth flow, why is there a smooth return time near this crossing? Write the section locally as $h(x)=0$ with nonzero gradient. At the return,
$$
\frac{\partial}{\partial t}h(\Phi_t(p))\bigg|_{t=T}
=\nabla h(p)\cdot f(p)\ne0.
$$
The implicit function theorem gives a nearby crossing time. Shrinking the section excludes earlier crossings away from the endpoints of the reference circuit by compactness of that middle arc. Near departure, transversality prevents immediate recrossing. The return time need not be constant for other systems.

Use a local scalar coordinate on $\Sigma$. If $\abs{P'(p)}<1$, the crossings converge geometrically by Module 2. Between crossings the flight times remain close to $T$, and continuous dependence on bounded time intervals keeps each flight close to the reference orbit. The crossing points converge to $p$, and the greatest distance to the orbit on each successive flight tends to zero. For each point of the orbit, transversality at its next crossing ensures that nearby starts also reach the section near $p$. A finite cover of the compact orbit then handles all sufficiently close starts.

## A cycle born from an equilibrium {#hopf}

Consider the smooth planar family
$$
\dot x=(\mu-x^2-y^2)x-y,\qquad
\dot y=x+(\mu-x^2-y^2)y.
$$
For $r>0$ compute $\dot r=(x\dot x+y\dot y)/r$ and $\dot\theta=(x\dot y-y\dot x)/r^2$. Cross terms cancel to give
$$
\dot r=r(\mu-r^2),\qquad \dot\theta=1 .
$$
For $\mu<0$ the origin attracts all starts. At $\mu=0$, $\dot r=-r^3$ still leads to the origin. For $\mu>0$ the origin repels and every start of positive radius approaches $r_*=\sqrt\mu$ by the scalar phase line. The circle at that radius has period $2\pi$. Every other positive radius changes monotonically, proving isolation of the cycle. The linearisation at zero has eigenvalues $\mu\pm i$. This is a directly solved example of a **supercritical Hopf bifurcation**. Proving such behaviour for more general equations needs additional hypotheses about the crossing and nonlinear terms.

Take the positive horizontal ray as a section. Since the angular speed is one, every return takes $2\pi$. Set $z=1/r^2$. For $\mu>0$, $\dot z=-2\mu z+2$, so the exact return in this coordinate is
$$
P_z(z)=\frac1\mu+\left(z-\frac1\mu\right)e^{-4\pi\mu}.
$$
Its fixed point $1/\mu$ has multiplier $e^{-4\pi\mu}$. A smooth change of section coordinate with nonzero derivative leaves the multiplier unchanged by the chain rule, since the derivatives of the coordinate map and its inverse cancel at a fixed point. The multiplier also follows from the radial linearisation $\dot w=-2\mu w$ over one period.

::: compute Follow a return without time-stepping error
Choose $\mu=0.1$ and initial radius $0.5$. Compare the ratios of radial errors and errors in $z$.
```python
from math import pi, exp, sqrt

mu = 0.1
factor = exp(-4*pi*mu)
z = 1/0.5**2
for turn in range(1, 7):
    next_z = 1/mu+(z-1/mu)*factor
    old_r, new_r = 1/sqrt(z), 1/sqrt(next_z)
    ratio = (new_r-sqrt(mu))/(old_r-sqrt(mu))
    print(turn, f"{new_r:.7f}", f"{ratio:.6f}",
          f"{(next_z-1/mu)/(z-1/mu):.6f}")
    z = next_z
```
```output
1 0.3472653 0.168891 0.284610
2 0.3242043 0.256997 0.284610
3 0.3184378 0.277070 0.284610
4 0.3168521 0.282488 0.284610
5 0.3164051 0.284008 0.284610
6 0.3162782 0.284438 0.284610
```
The $z$ ratio is constant because its return map is affine. The radial ratio approaches the same number only near the fixed point.
:::

## Rule out a closed orbit by flux {#bendixson}

::: theorem Bendixson's criterion in a strict-sign case
Let $f=(P,Q)$ be $C^1$ on a simply connected open region of the plane. If $\partial_x P+\partial_y Q$ is strictly positive everywhere or strictly negative everywhere, the region contains no nonconstant periodic orbit.
:::

::: proof
A nonconstant periodic solution never has zero velocity, since uniqueness would then make it an equilibrium. Hence some coordinate is strictly monotone for a short time after departure and there is a positive interval with no return. Among the return times up to a known period there is therefore a smallest positive one by closedness away from zero. Uniqueness makes this a period. The orbit traced over this least period is a simple closed curve. A self-intersection before completing the period would give an earlier return to the same state. The enclosed domain $D$ lies in the region by simple connectivity. The vector field is tangent to the orbit, so its normal flux around the boundary vanishes. Green's theorem gives
$$
0=\int_{\partial D}f\cdot\nu\,\dd s
=\iint_D(\partial_xP+\partial_yQ)\,\dd A.
$$
The last integral has a strict sign since $D$ has positive area, a contradiction.
:::

In the Hopf example the divergence is $2\mu-4r^2$. For $\mu>0$ it changes sign within the disk bounded by the cycle. Along the cycle itself it is negative. A sign test only on the curve would miss the region whose integral matters.

## Exercises {#exercises}

:::: exercise A slower turn {#ex-7-1} ★
Keep $\dot r=r(1-r^2)$ but set $\dot\theta=1/2$. Find the period and the transverse multiplier of the unit circle.
::: solution
One turn takes $4\pi$. The radial derivative at one is $-2$, so the multiplier is $e^{-8\pi}$.
```check
same(diff(r*(1-r**2),r).subs(r,1),-2)
same(exp(-2*2*pi/S.Half),exp(-8*pi))
```
:::
::::

:::: exercise Damped planar motion {#ex-7-2} ★★
Exclude nonconstant periodic orbits for $\dot x=y$, $\dot y=-x-x^3-by$ with $b>0$. Give an energy check as well.
::: solution
The divergence is $-b<0$ on the simply connected plane. Alternatively $V=y^2/2+x^2/2+x^4/4$ has $\dot V=-by^2$. A periodic solution would have zero energy change in a period, forcing continuous $y$ to vanish identically. Then $x+x^3=0$, so $x=0$.
```check
rhs = -x-x**3-b*y
V = y**2/2+x**2/2+x**4/4
same(diff(y,x)+diff(rhs,y),-b)
same(diff(V,x)*y+diff(V,y)*rhs,-b*y**2)
```
:::
::::

:::: exercise Why exclude a hole? {#ex-7-3} ★★★
Restrict the Hopf example at $\mu=1$ to the annulus $0.9<r<1.1$. Show that the divergence is strictly negative and yet there is a periodic orbit. Locate the failed hypothesis.
::: solution nocheck
On this annulus $2-4r^2<2-4(0.9)^2<0$, and $r=1$ is a periodic orbit. The annulus is not simply connected. The disk enclosed by the orbit extends outside the annulus. In fact the divergence $2-4r^2$ is positive near the centre of that disk.
:::
::::

## Check yourself {#quiz}

```quiz
? What distinguishes a limit cycle from a periodic orbit in a centre?
- [ ] It must be circular.
- [ ] Its speed must be constant.
- [x] It is isolated from other periodic orbits.
> Isolation concerns neighbouring orbits.

? What does transversality guarantee locally at a return?
- [x] A nonzero derivative of the section condition with respect to time
- [ ] A zero vector field
- [ ] Constant return times for all starts
> This is the derivative used by the implicit function theorem.

? For positive $\mu$ in the example, which radius is periodic?
- [ ] $2\sqrt\mu$
- [x] $\sqrt\mu$
- [ ] $0$ as a nonconstant orbit
> At this positive radius radial motion vanishes while the angle advances.
```
