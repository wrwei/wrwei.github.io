---
title: Project — tracking an orbit
part: 4
minutes: 120
needs: Modules 4 and 7, Taylor expansion and Python functions
lead: An orbit can conserve angular momentum beautifully and still miss its appointment at periapsis. Design a numerical experiment that catches both kinds of error.
goals:
  - Choose scaled initial data with a known period and two invariants
  - Construct a reversible second-order step and prove angular momentum conservation
  - Measure accuracy under refinement and over multiple periods
---

## Specify a test before choosing an algorithm {#benchmark}

Take the two-body relative orbit of Module 4, with semimajor axis $a$ and gravitational parameter $\gamma$. Use $a$ as length unit and $\sqrt{a^3/\gamma}$ as time unit. The dimensionless position $\mathbf q$ and velocity $\mathbf v$ obey
$$
\dot{\mathbf q}=\mathbf v,\qquad
\dot{\mathbf v}=\mathbf f(\mathbf q)=-\frac{\mathbf q}{\norm{\mathbf q}^3}.
$$
Choose eccentricity $e=1/2$ and start at periapsis, the closest approach. The initial velocity is perpendicular to the radius. For any $0\le e<1$ the formulas from Module 4 give
$$
\mathbf q_0=(1-e,0),\qquad
\mathbf v_0=\left(0,\sqrt{\frac{1+e}{1-e}}\right),\qquad
T=2\pi .
$$
In particular the exact state returns after every multiple of $2\pi$. Two additional checks are available throughout the motion,
$$
E=\tfrac12\norm{\mathbf v}^2-\frac{1}{\norm{\mathbf q}}=-\tfrac12,\qquad
h=q_xv_y-q_yv_x=\sqrt{1-e^2}.
$$
Our first target is an absolute position error below $0.01$ at one period in these units. We will also measure maximum energy and angular momentum errors at all step endpoints. A return test uses the clock, while the invariants constrain the orbit’s size, eccentricity and sense of rotation. Even moving to a different point on the same exact orbit preserves both invariants.

## Split the Hamiltonian {#verlet}

For the kinetic part $K=\norm{\mathbf v}^2/2$ alone, Hamiltonian evolution is a straight drift with fixed velocity. For the potential part $U=-1/\norm{\mathbf q}$ alone, position is fixed while velocity changes at constant rate $\mathbf f(\mathbf q)$. Each subproblem is exactly solvable. Compose a half kick, a full drift and a half kick over a time step $s$,
$$
\begin{aligned}
\mathbf v_{1/2}&=\mathbf v+\tfrac s2\mathbf f(\mathbf q),\\
\mathbf q'&=\mathbf q+s\mathbf v_{1/2},\\
\mathbf v'&=\mathbf v_{1/2}+\tfrac s2\mathbf f(\mathbf q').
\end{aligned}
$$
This is **velocity Verlet**. The symbol $\mathbf v_{1/2}$ denotes an intermediate numerical value. The force in the last line must be evaluated at the new position. In an implementation it can then be reused for the next first kick.

::: proof Two exact properties of the discrete step
Each kick adds a multiple of $\mathbf q$ to $\mathbf v$ at fixed $\mathbf q$, so $\mathbf q\times\mathbf v$ is unchanged. Each drift adds a multiple of velocity to position and also leaves the cross product unchanged. Thus the composed step preserves $h$ in exact arithmetic for every step avoiding the singularity.

Each substep is inverted by negating its duration. The reverse order has the same kick–drift–kick pattern, so the inverse of the full step is obtained by replacing $s$ with $-s$. This is time symmetry. Neither argument proves exact conservation of $E$.
:::

## Predict the convergence rate {#order}

Substitute the first line into the second. We get $\mathbf q'=\mathbf q+s\mathbf v+s^2\mathbf f(\mathbf q)/2$ exactly. This agrees with the exact Taylor expansion through second order. Using $\mathbf f(\mathbf q')=\mathbf f(\mathbf q)+sD\mathbf f(\mathbf q)\mathbf v+O(s^2)$ in the final kick gives
$$
\mathbf v'=\mathbf v+s\mathbf f(\mathbf q)+\tfrac{s^2}2D\mathbf f(\mathbf q)\mathbf v+O(s^3),
$$
again matching the exact flow through second order. On a fixed finite time interval, suppose the steps and exact orbit stay in a bounded region separated from the singularity, with sufficiently small $s$. The Taylor remainder is uniformly bounded by $Ds^3$. To compare two updates, let $\rho>0$ bound all force evaluation radii from below. At positions less than $\rho/2$ apart the joining segment stays at least $\rho/2$ from zero, so a derivative bound controls the force difference. For larger separations, twice the maximum force divided by $\rho/2$ suffices as a Lipschitz constant. Each kick and drift thus amplifies state differences by at most $1+cs$ for a common $c$. Their product is bounded by $1+Cs$ for small $s$. Starting from exact data the global error satisfies
$$
b_{n+1}\le(1+Cs)b_n+Ds^3,\qquad
b_n\le Ds^3\sum_{j=0}^{n-1}(1+Cs)^j\le DT e^{CT}s^2
$$
for $ns\le T$. Halving the step should reduce an error with nonzero leading quadratic term by about four. The bound grows with $T$ and makes no promise of uniform accuracy over infinitely many periods.

## A reproducible experiment {#experiment}

::: compute Halve the step repeatedly, then extend the horizon
The columns are steps per period, periods elapsed, final position error, largest sampled energy error and a pass flag for absolute angular momentum error below $10^{-11}$. Python complex numbers encode planar vectors. The imaginary part of $\overline q v$ is the signed cross product.
```python
from math import pi, sqrt

def force(q):
    return -q/abs(q)**3

def orbit(n, periods=1, e=0.5):
    s = 2*pi/n
    q = q0 = complex(1-e, 0)
    v = 1j*sqrt((1+e)/(1-e))
    h0 = sqrt(1-e*e)
    worst_E = worst_h = 0.0
    f = force(q)
    for _ in range(periods*n):
        v += s*f/2
        q += s*v
        f = force(q)
        v += s*f/2
        energy = abs(v)**2/2-1/abs(q)
        h = (q.conjugate()*v).imag
        worst_E = max(worst_E, abs(energy+0.5))
        worst_h = max(worst_h, abs(h-h0))
    return abs(q-q0), worst_E, worst_h

for n, periods in [(100,1), (200,1), (400,1), (800,1),
                   (1600,1), (800,10), (800,100)]:
    error, dE, dh = orbit(n, periods)
    print(n, periods, f"{error:.7f}", f"{dE:.7f}", dh < 1e-11)
```
```output
100 1 0.1804868 0.0054222 True
200 1 0.0445028 0.0013447 True
400 1 0.0110747 0.0003355 True
800 1 0.0027653 0.0000838 True
1600 1 0.0006911 0.0000210 True
800 10 0.0276488 0.0000838 True
800 100 0.2724116 0.0000838 True
```
:::

In the first five rows each doubling reduces the return error by a factor close to four. The first tested count meeting our target is $800$. At that resolution the sampled energy error stays below $0.000084$ over a hundred periods, yet the return error grows from about $0.0028$ after one period to $0.27$ after a hundred. A well-preserved energy gives little assurance of correct timing.

For a project report, give the units, initial data, time horizon, refinement ratios and first tested resolution meeting the target. Repeat the doubling experiment with $e=0.8$ until the same one-period target is met. As a check, $3200$ steps give a return error near $0.01479$ and $6400$ give about $0.00370$. The angular speed at periapsis is $h/(1-e)^2$, which explains why equal periods need not imply comparable numerical difficulty.

## Exercises {#exercises}

:::: exercise Verify the initial data {#ex-8-1} ★
For $e=1/2$ find the initial specific energy, specific angular momentum and angular speed.
::: solution
We have $r=1/2$ and $v=\sqrt3$. Thus $E=3/2-2=-1/2$, $h=\sqrt3/2$ and $\dot\theta=h/r^2=2\sqrt3$.
```check
same(sqrt(3)**2/2-1/S.Half,-S.Half)
same(sqrt(3)*S.Half/S.Half**2,2*sqrt(3))
```
:::
::::

:::: exercise Detect an incorrect kick {#ex-8-2} ★★
Suppose the last kick reuses the force at the old position. Derive the angular momentum error in one step as a function of $s$, $r$ and incoming $h$.
::: solution nocheck
Before the last kick $h$ is still exact. The spurious change is $(s/2)\mathbf q'\times\mathbf f(\mathbf q)$. Substitute $\mathbf q'=\mathbf q+s\mathbf v_{1/2}$ and $\mathbf f=-\mathbf q/r^3$. The result is $s^2h/(2r^3)$, using $\mathbf q\times\mathbf v_{1/2}=h$ in signed planar notation. It is positive for our anticlockwise orbit.
:::
::::

:::: exercise A more eccentric orbit {#ex-8-3} ★★★
Compare $e=0.8$ with $e=0.5$. By what factor should the step count grow to keep the same approximate angle per step at periapsis? Is that a bound on the final position error?
::: solution
At $e=0.8$ the rate is $0.6/0.2^2=15$. At $e=0.5$ it is $2\sqrt3$. The ratio is $5\sqrt3/2\approx4.33$. This estimates local resolution only. Errors in velocity, timing and orientation throughout the orbit can all contribute to the final displacement, so repeat the refinement test.
```check
ecc = Rational(4,5)
rate = sqrt(1-ecc**2)/(1-ecc)**2
same(rate,15)
same(rate/(2*sqrt(3)),5*sqrt(3)/2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which calculation makes a Verlet kick preserve angular momentum?
- [ ] $\mathbf q\cdot\mathbf f=0$
- [x] $\mathbf q\times\mathbf f=0$
- [ ] $\mathbf v\times\mathbf f=0$
> Gravity is radial at the current position.

? Which observation supports a leading quadratic global error at fixed time?
- [x] Doubling the step count reduces the error by a factor close to four.
- [ ] The angular momentum check passes once.
- [ ] The orbit forms a closed-looking curve.
> At fixed time doubling the count halves the step.

? Why compare a computed state with the starting point at $2\pi$?
- [ ] Energy uniquely identifies each point.
- [ ] Every numerical method returns exactly.
- [x] The known return time makes timing errors visible.
> An invariant can take the same value at many different points.
```
