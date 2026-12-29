---
title: Central forces and Kepler orbits
part: 2
minutes: 110
needs: Modules 2–3, cross products and polar coordinates
lead: Derive an orbit from two conserved quantities. One fixes the plane and the rate at which area is swept out, and the other fixes the shape once the angular momentum is known.
goals:
  - Reduce a gravitational two-body problem to relative motion
  - Obtain the orbit equation and classify its solutions
  - Derive the period of an ellipse from conservation of angular momentum
---

## A plane selected by the motion {#torque}

For a particle of constant mass moving relative to a fixed inertial origin, its angular momentum is $\mathbf L=\mathbf r\times m\dot{\mathbf r}$. Differentiate. The term $\dot{\mathbf r}\times m\dot{\mathbf r}$ vanishes and the remainder is the torque about that origin,
$$
\dot{\mathbf L}=\mathbf r\times\mathbf F .
$$
A central force points along the line to the origin, so the torque vanishes. If $\mathbf L\ne0$, both position and velocity lie in the fixed plane perpendicular to $\mathbf L$. Zero angular momentum allows radial motion and requires separate treatment.

For two isolated point masses under mutual Newtonian gravitation let $\mathbf r=\mathbf r_1-\mathbf r_2$ and $r=\norm{\mathbf r}>0$. Their accelerations are $-Gm_2\mathbf r/r^3$ and $Gm_1\mathbf r/r^3$. Subtracting yields
$$
\ddot{\mathbf r}=-\gamma\frac{\mathbf r}{r^3},\qquad
\gamma=G(m_1+m_2).
$$
Multiplying by the reduced mass $\mu$ recovers the force $-Gm_1m_2\mathbf r/r^3$. The centre of mass travels uniformly. Divide relative angular momentum and relative energy by $\mu$ to obtain the conserved **specific** quantities
$$
\mathbf h=\mathbf r\times\dot{\mathbf r},\qquad
\varepsilon=\tfrac12\norm{\dot{\mathbf r}}^2-\frac\gamma r.
$$

## Trade the angle equation for a potential {#radial}

Choose polar coordinates in the plane with orientation such that $h=\norm{\mathbf h}=r^2\dot\theta>0$. The swept area in an infinitesimal angle is $\dd A=r^2\,\dd\theta/2$, so $\dot A=h/2$. Equal areas are swept in equal times under **any** central force with nonzero angular momentum.

Differentiating the radial and transverse unit vectors gives $\dot{\mathbf e}_r=\dot\theta\mathbf e_\theta$ and $\dot{\mathbf e}_\theta=-\dot\theta\mathbf e_r$. Thus $\dot{\mathbf r}=\dot r\mathbf e_r+r\dot\theta\mathbf e_\theta$ and the radial acceleration is $\ddot r-r\dot\theta^2$. Substituting $\dot\theta=h/r^2$ gives
$$
\varepsilon=\tfrac12\dot r^2+U_{\rm eff}(r),\qquad
U_{\rm eff}(r)=\frac{h^2}{2r^2}-\frac\gamma r,\qquad
\ddot r=-U_{\rm eff}'(r).
$$
The first term of the effective potential accounts for transverse kinetic energy. As $r\downarrow0$ this term dominates and the potential tends to infinity. Thus finite-energy motion with $h>0$ avoids collision. The unique minimum at $p=h^2/\gamma$ gives a circular solution when $\dot r=0$ there.

## The conic equation {#conic}

Since $\theta$ increases strictly we can use it as an independent variable. Set $u=1/r$ and use primes for derivatives in $\theta$ in this paragraph. From $\dot\theta=hu^2$ we obtain $\dot r=-hu'$ and $\ddot r=-h^2u^2u''$. Substitution in $\ddot r=h^2/r^3-\gamma/r^2$ cancels a factor $h^2u^2$ and gives a linear equation,
$$
u''+u=\frac1p,\qquad
r(\theta)=\frac{p}{1+e\cos(\theta-\theta_0)} .
$$
The homogeneous terms $A\cos\theta+B\sin\theta$ combine into a single cosine with amplitude $e/p\ge0$. The closest approach is at $\theta_0$ for $e>0$. Keep only angles with positive denominator. Substituting $u$ and $u'$ in $\varepsilon=h^2[(u')^2+u^2]/2-\gamma u$ gives
$$
e^2=1+\frac{2\varepsilon h^2}{\gamma^2}.
$$
Negative specific energy gives an ellipse, including a circle for $e=0$. Zero gives a parabola and positive energy gives a branch of a hyperbola. For a geometric check put $\theta_0=0$ and write $r=p-ex$. Squaring gives $(1-e^2)x^2+2pex+y^2=p^2$. Retain the original sign condition when going back to the unsquared equation.

## An orbital clock {#period}

For $e<1$ completing the square gives semiaxes $a=p/(1-e^2)$ and $b=a\sqrt{1-e^2}$. The focus distances at the two ends of the major axis are $a(1-e)$ and $a(1+e)$. The energy relation reduces to $\varepsilon=-\gamma/(2a)$. Divide the area $\pi ab$ by the area rate and use $h^2=\gamma a(1-e^2)$ to obtain
$$
T=\frac{2\pi ab}{h}=2\pi\sqrt{a^3/\gamma}.
$$
Thus at fixed total mass, all ellipses with the same semimajor axis have the same period. Their speeds along the path can be very different. Combining the two formulas for $\varepsilon$ gives $v^2=\gamma(2/r-1/a)$ for the relative speed.

::: compute Compare three ellipses
Fix $\gamma=a=1$. Reconstruct the energy, angular momentum and period from the closest approach and the speed there.
```python
from math import sqrt, pi

for e in (0, 0.5, 0.9):
    rp = 1-e
    vp = sqrt(2/rp-1)
    h = rp*vp
    energy = vp*vp/2-1/rp
    b = sqrt(1-e*e)
    period = 2*pi*b/h
    print(e, f"{vp:.6f}", f"{h:.6f}", f"{energy:.6f}", f"{period:.6f}")
```
```output
0 1.000000 1.000000 -0.500000 6.283185
0.5 1.732051 0.866025 -0.500000 6.283185
0.9 4.358899 0.435890 -0.500000 6.283185
```
The close pass gets faster as eccentricity grows. A simulation at fixed step size may need refinement near this part of the orbit.
:::

::: widget name=kepler-sectors
The experiment uses $a=\gamma=1$. First try a circle and a duration $T/8$. Both sectors span $45^\circ$. Raise $e$ to $0.6$ without changing the clock. Predict which angle grows. Can you recover either area without computing its angle?

The total area is $\pi b$ with $b=\sqrt{1-e^2}$. Each sector sweeps $1/8$ of the total area in time $T/8$. For $e=0.6$ this gives an area of $\pi(0.8)/8=\pi/10$ per sector. A point on the ellipse relative to the focus has coordinates $(\cos u-e,b\sin u)$, where $u$ is called the **eccentric anomaly**. Its area increment is $(x\,\dd y-y\,\dd x)/2=b(1-e\cos u)\,\dd u/2$. Integration from the closest point gives $b(u-e\sin u)/2$. To advance a fraction $f$ of a period we therefore solve $u-e\sin u=2\pi f$. Its derivative is at least $1-e>0$, so bisection works. Starting at the farthest point instead adds $\pi$ to the starting parameter and changes the minus sign to a plus for the increment. The displayed angles are measured at the focus from each starting radius.
:::

## Exercises {#exercises}

:::: exercise Recover the ellipse {#ex-4-1} ★
When $\gamma=1$, the closest and farthest separations are $1$ and $3$. Find $a,e,h^2$ and the ratio of speeds at those points.
::: solution
Adding the two distances gives $2a=4$ and subtracting gives $2ae=2$, so $a=2$, $e=1/2$ and $h^2=a(1-e^2)=3/2$. At both points motion is transverse, so $r_pv_p=r_av_a=h$ and $v_p/v_a=3$.
```check
same(2*(1-S.Half**2),Rational(3,2))
same((1+S.Half)/(1-S.Half),3)
```
:::
::::

:::: exercise A radial perturbation {#ex-4-2} ★★
At fixed nonzero $h$, linearise the radial equation about the circle of radius $p$. Compare the resulting angular frequency with the angular speed on the circle.
::: solution
At $h^2=\gamma p$, $U_{\rm eff}''(p)=3h^2/p^4-2\gamma/p^3=\gamma/p^3$. Thus $\delta=r-p$ satisfies $\ddot\delta+(\gamma/p^3)\delta=0$ to first order. Its angular frequency $\sqrt{\gamma/p^3}$ equals $h/p^2$ with the chosen orientation.
```check
p,gamma = symbols('p gamma',positive=True)
U = gamma*p/(2*r**2)-gamma/r
same(diff(U,r).subs(r,p),0)
same(diff(U,r,2).subs(r,p),gamma/p**3)
```
:::
::::

:::: exercise Escape and radial motion {#ex-4-3} ★★★
Find the minimum initial speed for escape from radius $r_0$ with a tangential launch. Why does classification using $e$ alone fail for radial launches?
::: solution nocheck
Reaching arbitrarily large radius requires $\varepsilon\ge0$. At equality $v=\sqrt{2\gamma/r_0}$, and the tangential launch has $h>0$, $p=2r_0$ and $e=1$. It starts at the vertex of an unbounded parabola. For $h=0$ the expression for $e^2$ gives one at every energy and the angle cannot serve as a clock. Radial motion must instead be studied using its signed velocity and energy.
:::
::::

## Check yourself {#quiz}

```quiz
? What gives equal swept areas in equal times?
- [ ] Constant speed
- [x] Vanishing torque about the centre
- [ ] A circular orbit is required
> The rate is half the magnitude of the specific angular momentum.

? With $h>0$ and $\varepsilon>0$, which gravitational orbit occurs?
- [ ] Ellipse
- [ ] Parabola
- [x] Hyperbola
> The eccentricity is greater than one.

? If $a$ quadruples at fixed total mass, by what factor does the period change?
- [x] $8$
- [ ] $4$
- [ ] $16$
> The exponent is $3/2$.
```
