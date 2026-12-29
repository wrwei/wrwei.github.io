---
title: Nonlinear dynamics
part: 2
minutes: 80
needs: Modules 1, 3 and 4, first-order Taylor expansion
lead: Track what changes when a stable state disappears. Use a phase line, a linear approximation and an energy argument to make predictions without solving every trajectory.
goals:
  - Classify equilibria from the direction of motion
  - Use the Jacobian and recognise an inconclusive linearisation
  - Find a saddle-node bifurcation and quantify slow recovery
---

## Arrows on a line {#phase}

For an autonomous equation $x'=f(x)$ the rule depends only on the present state. Draw the zeros of $f$ on a line. Between consecutive zeros of a continuous $f$, motion points right if $f>0$ and left if $f<0$. Under local uniqueness a nonconstant trajectory cannot cross an equilibrium solution.

An equilibrium is **stable** if every prescribed neighbourhood contains all future positions of solutions that start sufficiently close to it. It is **asymptotically stable** if it is stable and all sufficiently nearby solutions converge to it. A point can be stable without attracting nearby solutions. For instance, every point of $x'=0$ has that property.

::: example A threshold between two attracting states
Consider $x'=x(1-x^2)$. At the four test points $-2,-1/2,1/2,2$, the signs are $+,-,+,-$. Thus $-1$ and $1$ attract nearby trajectories while zero repels them. A solution starting in $(0,1)$ increases and stays below 1. Its limit must equal 1. A smaller limit inside $(0,1)$ would give a slope bounded away from zero near the limit, contradicting convergence.
```check
f_=x*(1-x**2)
same_set(solve(f_,x),[-1,0,1])
same([sign(f_.subs(x,i_)) for i_ in (-2,-Rational(1,2),Rational(1,2),2)],[1,-1,1,-1])
```
:::

## The local linear rule {#linearisation}

At an equilibrium $\mathbf x_*$ of a differentiable system $\mathbf x'=\mathbf f(\mathbf x)$, write $\mathbf z=\mathbf x-\mathbf x_*$. A first-order expansion gives

$$
\mathbf z'=J\mathbf z+\mathbf r(\mathbf z),\qquad
J_{ij}=\frac{\partial f_i}{\partial x_j}(\mathbf x_*),
\qquad
\frac{\|\mathbf r(\mathbf z)\|}{\|\mathbf z\|}\to0.
$$

For a continuously differentiable vector field, the linearisation theorem gives local asymptotic stability if every eigenvalue of $J$ has negative real part. A positive real part for at least one eigenvalue gives instability. With no positive real parts and at least one zero real part, these criteria leave the question open.

For example, $x'=-x^3$ and $x'=x^3$ both have derivative zero at the origin. The first points in on both sides. The second points out. Looking at the nonlinear term resolves the ambiguity.

## When two equilibria meet {#bifurcation}

Consider a stock $x$ whose growth rate is $x(2-x)$ and whose removal rate is a constant $H\ge0$. The model applies while the stock is positive. Stop it at depletion. Completing the square yields

$$
x'=1-H-(x-1)^2,\qquad z'=\mu-z^2
\quad(z=x-1,\ \mu=1-H).
$$

For $0<H<1$ the equilibria are $x_\pm=1\pm\sqrt{1-H}$. Since the derivative of the right-hand side is $-2(x-1)$, the upper branch attracts and the lower branch repels. Starting below $x_-$ leads to depletion. At $H=1$ the two meet. Motion approaches 1 from above but moves away from below. For $H>1$ the slope is at most $1-H<0$ everywhere. This disappearance of a stable and an unstable equilibrium is a **saddle-node bifurcation**.

Near $x_+$ a small displacement satisfies approximately $v'=-2\sqrt{1-H}\,v$. The time to shrink by a factor $e$ in this linear model is $1/(2\sqrt{1-H})$. It grows without bound as $H$ approaches 1 from below. A locally stable system may therefore recover very slowly.

::: compute Approach the threshold
Report the two equilibria and the local recovery time. A very long recovery time makes short simulations a poor test of stability.
```python
from math import sqrt

for harvest in (0.75, 0.96, 0.99, 0.9999):
    gap = sqrt(1-harvest)
    values = 1-gap, 1+gap, 1/(2*gap)
    print(harvest, *(round(v, 3) for v in values))
```
```output
0.75 0.5 1.5 1.0
0.96 0.8 1.2 2.5
0.99 0.9 1.1 5.0
0.9999 0.99 1.01 50.0
```
:::

### How long until depletion? {#depletion}

::: widget name=harvest-threshold
Keep $H=0.96$ and try $x_0=0.7,0.8,0.9$. A small change in initial stock changes the eventual outcome. Then start with $x_0=2$ and compare the time to depletion for $H=1.01$ and $H=1.20$.
:::

When the rate is strictly negative on $[0,x_0]$, separation gives the exact time to reach zero. Write $z=x-1$. For $H>1$ let $r=\sqrt{H-1}$. Then

$$
T=\int_{-1}^{x_0-1}\frac{dz}{z^2+H-1}
=\frac{\arctan((x_0-1)/r)+\arctan(1/r)}{r}.
$$

Starting from 2 gives $T=2\arctan(1/r)/r$. At $H=1.01$ this is about $29.42$, although the initial rate is $-1.01$. Most of the time is spent passing near the vanished equilibrium at 1. As $H$ decreases to 1 from above, $rT\to\pi$. Even after both equilibria have disappeared, their meeting point still determines the long time scale.

For $H=1$ and $x_0<1$ the integrand is $1/z^2$ and $T=x_0/(1-x_0)$. For $0<H<1$ and $x_0<x_-$, set $s=\sqrt{1-H}$. Partial fractions give the antiderivative $\log|(z-s)/(z+s)|/(2s)$. In every case the integral stops at zero stock. Extrapolating to negative values would leave the model's physical domain.
```check
r_,z_=symbols("r_ z_",real=True)
same(diff(atan(z_/r_)/r_,z_),1/(z_**2+r_**2))
same(diff(log((z_-r_)/(z_+r_))/(2*r_),z_),1/(z_**2-r_**2))
same(round(2000*atan(10)),2942)
```

## A pendulum in the phase plane {#pendulum}

In dimensionless time a damped pendulum satisfies $\theta'=v$, $v'=-\sin\theta-cv$, with $c\ge0$. A point in the **phase plane** specifies angle and angular velocity. Rest points are $(j\pi,0)$ for integers $j$. The Jacobian is

$$
J=\begin{pmatrix}0&1\\-\cos\theta&-c\end{pmatrix}.
$$

At the bottom $\theta=0$ the characteristic polynomial is $\lambda^2+c\lambda+1$. For $c>0$ both roots have negative real part. At the upright position $\theta=\pi$, the constant term becomes $-1$. The real roots have opposite signs and the equilibrium is an unstable saddle.

::: example Resolve the undamped case by energy
At $c=0$ the linearised eigenvalues at the bottom are $\pm i$. Use $E=v^2/2+1-\cos\theta$. Along motion, $E'=v(-\sin\theta-cv)+v\sin\theta=-cv^2$. With $c=0$ energy is constant. On any sufficiently small circle about the bottom, the continuous energy has a positive minimum by compactness. All sufficiently close initial states lie inside this circle with energy below that minimum. Their trajectories cannot cross the circle. Those with positive energy cannot converge to zero energy. The equilibrium is stable and fails to attract.
```check
energy_=v**2/2+1-cos(x)
same(diff(energy_,x)*v+diff(energy_,v)*(-sin(x)-c*v),-c*v**2)
same(Matrix([[0,1],[1,-c]]).det(),-1)
```
:::

## Exercises {#exercises}

:::: exercise A basin of attraction {#ex-5-1} ★
For $x'=x(1-x^2)$ determine the limit for $x(0)=2$ and for $x(0)=-1/2$.
::: solution
From 2 the solution decreases towards 1, which it cannot cross. From $-1/2$ it decreases towards $-1$. Both limits must be zeros of the continuous right-hand side.
```check
same([f_.subs(x,j_) for j_ in (2,-Rational(1,2))],[-6,-Rational(3,8)])
```
:::
::::

:::: exercise Right at the threshold {#ex-5-2} ★★
For $H=1$ and $x(0)=2$ solve the stock model. Does its distance to 1 decay exponentially?
::: solution
Here $z=x-1$ satisfies $z'=-z^2$ with $z(0)=1$. Separation yields $x=1+1/(1+t)$. The distance decays algebraically, more slowly than any positive-rate exponential.
```check
same(diff(1/(1+t),t),-1/(1+t)**2)
```
:::
::::

:::: exercise A barrier to inversion {#ex-5-3} ★★★
Start the pendulum at $\theta=0$ with $|v(0)|<2$. Prove it cannot reach the upright position for any $c\ge0$.
::: solution
Initially the energy is $v(0)^2/2<2$. It never increases. At $\theta=\pi$ or $-\pi$ the potential term alone equals 2, so continuity of the angle rules out a passage to the top.
```check
same([energy_.subs({x:z_,v:0}) for z_ in (pi,-pi)],[2,2])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which sign of $f'$ at a scalar equilibrium ensures local asymptotic stability for smooth $f$?
- [x] Negative
- [ ] Zero
- [ ] Positive
> The linearised perturbation then decays exponentially.

? What happens as $H$ approaches 1 from below?
- [ ] The two equilibria move apart.
- [x] Local recovery near the upper state slows.
- [ ] The stable state instantly vanishes for every $H<1$.
> The restoring slope tends to zero.

? What makes the upright pendulum unstable?
- [ ] Zero acceleration exactly at equilibrium
- [ ] Dissipation alone
- [x] A positive eigenvalue of its Jacobian
> One linearised direction grows, even with damping.
```
