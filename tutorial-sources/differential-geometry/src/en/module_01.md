---
title: Arc length and plane curvature
part: 1
minutes: 65
needs: Derivatives, integrals and vectors
lead: A road designer specifies how sharply a road turns at each metre. Can you reconstruct the road? A sign, an initial position and a heading make the difference.
goals:
  - Differentiate with respect to distance along a regular curve
  - Calculate signed curvature and interpret its sign
  - Reconstruct a plane curve from its turning rate
---

## A clock that measures distance {#speed}

Take a twice continuously differentiable plane curve $\gamma(t)=(x(t),y(t))$ on an interval. Write $v=\|\gamma'(t)\|$ for speed. The curve is **regular** if $v>0$ everywhere. Choose a starting parameter $t_0$ and measure signed distance along the trip, positive for increasing time.

$$
s(t)=\int_{t_0}^t v(u)\,du,\qquad
\frac{d}{ds}=\frac1v\frac{d}{dt}.
$$

The [chord approximation](../geometry-topology/module_02_EN.html#length) justifies the length integral. As $ds/dt=v>0$, the function $s$ increases strictly and its inverse is differentiable in the interior. By the chain rule $T=d\gamma/ds=\gamma'/v$ has unit length. We can use $s$ as a parameter even when we cannot write down its inverse explicitly.

At a stop this calculation breaks down. The curve $(t^3,0)$ has zero velocity at zero, even though its trace near zero is a straight segment. A bad parameter can hide a perfectly regular trace.

## Left or right? {#turn}

Give the plane its usual orientation and let $J(x,y)=(-y,x)$ rotate a vector left by a right angle. Since $T\cdot T=1$, differentiation shows that $dT/ds$ is perpendicular to $T$. Define **signed curvature** $k$ by

$$
\frac{dT}{ds}=kJT.
$$

Positive $k$ means turning left. Its absolute value is the unsigned curvature $\kappa$. If $T=(\cos\theta,\sin\theta)$ for a continuously chosen local heading $\theta$, differentiation gives $k=d\theta/ds$. Using a discontinuous angle readout at the cut from $\pi$ to $-\pi$ would produce a spurious jump.

For a time parameter, $\gamma'=vT$ and $\gamma''=v'T+v^2kJT$. The determinant of $T,JT$ is one. Taking a determinant with velocity removes the contribution from changing speed.

$$
k=\frac{x'y''-y'x''}{(x'^2+y'^2)^{3/2}}.
$$

::: example A change of direction
On $\gamma(t)=(t,t^3)$ the determinant is $6t$ and speed is $\sqrt{1+9t^4}$. Thus $k=6t/(1+9t^4)^{3/2}$ changes sign at zero. The tangent is horizontal there. The curve is regular, and its turning direction reverses at this inflection point.
```check
d=Matrix([t,t**3]).diff(t)
same(Matrix.hstack(d,d.diff(t)).det(),6*t)
same(d.dot(d),1+9*t**4)
```
:::

## From curvature back to position {#reconstruct}

::: theorem Reconstructing a unit-speed plane curve
For a continuous $k$ on an interval containing zero, a point $p$ and a heading $\theta_0$, there is exactly one unit-speed curve with that signed curvature, initial position and initial unit tangent $(\cos\theta_0,\sin\theta_0)$.
:::

::: proof
Integrate the two rates in order.

$$
\begin{aligned}
\theta(s)&=\theta_0+\int_0^s k(u)\,du,\\
\gamma(s)&=p+\int_0^s(\cos\theta(u),\sin\theta(u))\,du.
\end{aligned}
$$

Differentiating verifies unit speed and the turning equation. For uniqueness, two candidate tangents have difference $D$ satisfying $D'=kJD$. Then $(\|D\|^2)'=2kD\cdot JD=0$. They start equal, so they remain equal. Integrating from the same starting point gives identical positions.
:::

::: compute A transition from straight to curved
Set $k(s)=s$, start at the origin and face east. Then $\theta(s)=s^2/2$. Approximate the position after two metres by midpoint integration of the unit tangent. Each step is a straight segment of length $h$.
```python
from math import cos, sin, hypot

for n in (4, 16, 64, 256):
    h = 2 / n
    x = y = 0.0
    for j in range(n):
        angle = ((j + 0.5) * h)**2 / 2
        x += h * cos(angle)
        y += h * sin(angle)
    print(n, f"{x:.6f}", f"{y:.6f}", f"{hypot(x, y):.6f}")
```
```output
4 1.354895 1.006094 1.687592
16 1.336381 0.998165 1.668007
64 1.335268 0.997658 1.666811
256 1.335198 0.997626 1.666737
```
The last column is displacement length. Why is it smaller than two? Reverse the sign of $k$ and predict which column changes sign.
:::

## Exercises {#exercises}

:::: exercise Clockwise motion {#ex-1-1} ★
For $\gamma(t)=(3\cos 2t,-3\sin 2t)$ find speed, signed curvature and total turning for $0\le t\le\pi$.
::: solution
Speed is $6$. The determinant of velocity and acceleration is $-72$, so $k=-72/6^3=-1/3$. Length is $6\pi$. Integrating $k$ over this distance gives $-2\pi$, one clockwise turn.
```check
d=Matrix([3*cos(2*t),-3*sin(2*t)]).diff(t)
same(trigsimp(d.dot(d)),36)
same(trigsimp(Matrix.hstack(d,d.diff(t)).det()),-72)
```
:::
::::

:::: exercise A bend of constant strength {#ex-1-2} ★★
Reconstruct the curve starting at zero with eastward tangent and $k=2$. Give its centre.
::: solution
The heading is $2s$. Integrating gives $(\sin(2s)/2,(1-\cos(2s))/2)$. Subtracting $(0,1/2)$ leaves a vector of length $1/2$, so this is the centre.
```check
same(integrate(sin(2*t),(t,0,s)),(1-cos(2*s))/2)
same(integrate(cos(2*t),(t,0,s)),sin(2*s)/2)
```
:::
::::

:::: exercise A new clock {#ex-1-3} ★★★
How does signed curvature change under a twice continuously differentiable time change $t=\phi(u)$ with nonzero derivative? Prove your answer.
::: solution nocheck
The new velocity is $\gamma'(\phi)\phi'$. Acceleration adds the parallel term $\gamma'(\phi)\phi''$ to $\gamma''(\phi)(\phi')^2$. The determinant therefore gains $(\phi')^3$ while speed cubed gains $|\phi'|^3$. The result is $k(\phi(u))$ for increasing time and its negative for decreasing time.
:::
::::

## Check yourself {#quiz}

```quiz

? Which condition lets us differentiate locally with respect to arc length by dividing by speed?
- [ ] The curve is closed
- [x] Speed is positive
- [ ] The acceleration is nonzero
> The derivative of arc length with respect to time is speed.

? A regular plane curve turns right. Which sign does $k$ have?
- [x] Negative
- [ ] Positive
- [ ] Always zero
> Our $J$ points left from the tangent.

? Which quantity gives the net change of a continuous heading?
- [ ] $\int |k|\,ds$
- [ ] $\int v\,dt$
- [x] $\int k\,ds$
> Signed turns can cancel one another.
```
