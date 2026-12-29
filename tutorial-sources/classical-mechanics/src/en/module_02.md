---
title: Work and potential energy
part: 1
minutes: 90
needs: Module 1, gradients and substitution in integrals
lead: Find turning points before solving for time, then use an energy integral to see why a pendulum’s period changes with amplitude.
goals:
  - Derive the work–energy identity along a path
  - Read allowed regions and equilibria from a potential
  - Derive a period integral and its small-amplitude limit
---

## Accumulate force along a path {#work}

A force perpendicular to velocity can change the direction of motion without changing speed. To isolate changes of speed, take the dot product of $m\dot{\mathbf v}=\mathbf F$ with $\mathbf v$. For constant $m$,
$$
\frac{\dd}{\dd t}\left(\frac12m\norm{\mathbf v}^2\right)=\mathbf F\cdot\mathbf v .
$$
The expression in parentheses is the kinetic energy $K$. The right side is instantaneous power. Integrating between two times gives the work–energy identity
$$
K(t_2)-K(t_1)=\int_{t_1}^{t_2}\mathbf F\cdot\dot{\mathbf r}\,\dd t=W.
$$
For a force field depending on position alone this work is the line integral $\int_C\mathbf F\cdot\dd\mathbf r$ along the oriented path. It can depend on the path between the endpoints. For $\mathbf F=(-y,x)$, traverse the circle $\mathbf r(t)=(\cos t,\sin t)$ for $0\le t\le2\pi$. Both the field and the unit tangent are $(-\sin t,\cos t)$, so the work is $2\pi$.

## A potential accounts for stored energy {#potential}

A conservative force has a single-valued potential energy $U(\mathbf r)$ with $\mathbf F=-\nabla U$. Along any smooth path the chain rule gives $\mathbf F\cdot\dot{\mathbf r}=-\dd U/\dd t$. Work equals $U(\mathbf r_1)-U(\mathbf r_2)$ and vanishes around a closed loop. This rules out a global potential for the rotating field above. Adding a constant to $U$ changes neither the force nor any energy difference.

Allow a potential $U(\mathbf r,t)$ and a remaining force $\mathbf F_{\mathrm{other}}$. One more application of the chain rule gives
$$
\frac{\dd}{\dd t}(K+U)=\frac{\partial U}{\partial t}+\mathbf F_{\mathrm{other}}\cdot\mathbf v .
$$
With a time-independent potential and zero net power from all other forces, $E=K+U$ is constant. With linear drag $-b\mathbf v$ as the sole extra force it decreases at rate $b\norm{\mathbf v}^2$. The mechanical energy lost can appear in the surroundings as heat.

## Read the potential in one dimension {#turning}

For a conservative particle on a line,
$$
\frac12m\dot x^2+U(x)=E,\qquad
\dot x=\pm\sqrt{\frac2m(E-U(x))}.
$$
Only positions with $U(x)\le E$ are energetically allowed. Motion starting in one connected component of that set cannot reach another across a forbidden gap. The sign of velocity is chosen from the direction of motion. At an endpoint $x_*$ with $U(x_*)=E$ and $U'(x_*)\ne0$, velocity vanishes and the nonzero acceleration $-U'(x_*)/m$ turns the particle back.

If $U'(x_*)=0$ as well, a particle placed there at rest is an equilibrium. If the force is locally Lipschitz, a nonconstant trajectory with this energy cannot reach that state in finite time. Uniqueness applied backwards would make it the equilibrium trajectory. It may still approach the state as time tends to infinity. For example $U(x)=-kx^2/2$ with $k>0$ and $E=0$ permits the decreasing solution $x(t)=x_0e^{-\sqrt{k/m}\,t}$ from $x_0>0$. The origin is approached only as $t\to\infty$.

For two simple turning points $a<b$ enclosing an interval with $U<E$, the full period of oscillation is twice the one-way time,
$$
T=2\sqrt{\frac m2}\int_a^b\frac{\dd x}{\sqrt{E-U(x)}} .
$$
Near a simple endpoint the integrand behaves like a constant times the inverse square root of distance. Such a singularity is integrable. For $U=kx^2/2$ set $E=kA^2/2$ and $x=A\sin\phi$. The cosine from $\dd x$ cancels the square root and $T=2\pi\sqrt{m/k}$ independently of $A>0$.

## The pendulum without a small-angle approximation {#pendulum}

Take a point mass on a rigid massless rod of length $\ell$ with a fixed pivot. Measure $\theta$ from the downward vertical and choose zero potential at the bottom. Speed is $\ell\abs{\dot\theta}$ and the height above the bottom is $\ell(1-\cos\theta)$. An ideal radial constraint does no work since the velocity is tangential. For release from rest at $0<\theta_0<\pi$,
$$
\tfrac12m\ell^2\dot\theta^2
=mg\ell(\cos\theta-\cos\theta_0).
$$
Let $k=\sin(\theta_0/2)$ and substitute $\sin(\theta/2)=k\sin\phi$ in the quarter-period integral from zero to $\theta_0$. We have $\cos\theta-\cos\theta_0=2k^2\cos^2\phi$ and $\dd\theta=2k\cos\phi\,\dd\phi/\sqrt{1-k^2\sin^2\phi}$. Thus
$$
T(\theta_0)=4\sqrt{\frac\ell g}\int_0^{\pi/2}
\frac{\dd\phi}{\sqrt{1-k^2\sin^2\phi}} .
$$
The integrand increases with amplitude for interior $\phi$. As $\theta_0\downarrow0$ it tends uniformly to one, giving $T_0=2\pi\sqrt{\ell/g}$. As $\theta_0\uparrow\pi$ it increases to $1/\cos\phi$, whose integral diverges at $\pi/2$. A release near the inverted equilibrium can take a very long time to complete one swing.

::: compute How accurate is the small-angle period?
Calculate $T/T_0$ by midpoint quadrature in the regular variable $\phi$. Compare two grid sizes.
```python
from math import sin, sqrt, pi, radians, fsum

def ratio(angle, n):
    k = sin(radians(angle)/2)
    grid = ((j+0.5)*pi/(2*n) for j in range(n))
    return fsum(1/sqrt(1-(k*sin(phi))**2) for phi in grid)/n

for angle in (5, 30, 90, 150, 179):
    print(angle, f"{ratio(angle,32):.7f}", f"{ratio(angle,4096):.7f}")
```
```output
5 1.0004762 1.0004762
30 1.0174088 1.0174088
90 1.1803406 1.1803406
150 1.7622037 1.7622037
179 3.5325191 3.9010652
```
Angles in the first column are degrees. Close to $180$ degrees the integrand has a steep peak, and the coarse rule can miss part of it. The divergence at the endpoint follows from the integral argument.
:::

## Exercises {#exercises}

:::: exercise A path-dependent field {#ex-2-1} ★
For $\mathbf F=(-y,x)$ compute the work from $(0,0)$ to $(1,1)$ along the straight diagonal and along the horizontal segment followed by the vertical one.
::: solution
On $(t,t)$ the integrand is $-t+t=0$. The horizontal part at $y=0$ also gives zero. The vertical part at $x=1$ gives $\int_0^1 1\,\dd y=1$. The work depends on the path, so the field has no potential on the plane.
```check
same(Matrix([-t,t]).dot(Matrix([1,1])),0)
same(integrate(Matrix([-y,1]).dot(Matrix([0,1])),(y,0,1)),1)
```
:::
::::

:::: exercise A double well {#ex-2-2} ★★
For $U(x)=(x^2-1)^2$ and energy $E=1/4$, find the two allowed intervals. Can a particle starting at $x=1$ reach $x=-1$?
::: solution
The inequality $\abs{x^2-1}\le1/2$ gives $1/2\le x^2\le3/2$. The intervals are $[\sqrt{1/2},\sqrt{3/2}]$ and its reflection through zero. A continuous trajectory cannot cross the gap because $U(0)=1>E$.
```check
U = (x**2-1)**2
for q in (S.Half,Rational(3,2)):
    same(U.subs(x,sqrt(q)),Rational(1,4))
    same(U.subs(x,-sqrt(q)),Rational(1,4))
```
:::
::::

:::: exercise First amplitude correction {#ex-2-3} ★★★
Derive $T/T_0=1+\theta_0^2/16+O(\theta_0^4)$ as $\theta_0\to0$ in radians.
::: solution
For small $k$, Taylor's theorem gives $(1-k^2\sin^2\phi)^{-1/2}=1+k^2\sin^2\phi/2+O(k^4)$ uniformly in $\phi$ because the second derivative of $(1-z)^{-1/2}$ is bounded on $[0,1/2]$. The average of $\sin^2\phi$ over the quarter circle is $1/2$. Thus $T/T_0=1+k^2/4+O(k^4)$. Use $k^2=\theta_0^2/4+O(\theta_0^4)$.
```check
same(2*integrate(sin(x)**2,(x,0,pi/2))/pi,S.Half)
same(series(1+sin(x/2)**2/4,x,0,4).removeO(),1+x**2/16)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity equals the rate of change of kinetic energy?
- [ ] $\norm{\mathbf F}\norm{\mathbf v}$ for every motion
- [ ] $\mathbf F\cdot\mathbf r$
- [x] $\mathbf F\cdot\mathbf v$
> Only the component along the motion supplies instantaneous power.

? At a simple turning point, which statement holds?
- [x] Velocity is zero and acceleration is nonzero.
- [ ] Both velocity and acceleration vanish.
- [ ] Energy is below the potential.
> The potential slope supplies the reversing force.

? For a pendulum oscillating below the inverted position, how does the period vary with amplitude?
- [ ] It stays exactly constant.
- [x] It increases with amplitude.
- [ ] It decreases to zero.
> The transformed quarter-period integrand increases with amplitude.
```
