---
title: Frames along space curves
part: 1
minutes: 75
needs: Arc length, dot and cross products
lead: A circular helix with nonzero pitch bends at a constant rate, yet no plane contains it. Follow three perpendicular arrows to measure how the plane of bending rotates.
goals:
  - Construct the Frenet frame where curvature is positive
  - Derive the frame equations from orthogonality
  - Measure curvature and torsion of a helix
---

## Three directions at one point {#frame}

Let $\gamma$ be a regular $C^3$ curve in $\mathbb R^3$. For now use arc length $s$ and primes for differentiation in $s$. Just as in the plane $T=\gamma'$ is a unit vector and $T'\perp T$. The normal plane perpendicular to $T$ now offers infinitely many directions. When $\kappa=\|T'\|>0$, the turn itself selects one.

$$
N=\frac{T'}{\kappa},\qquad B=T\times N.
$$

The unit tangent $T$, **principal normal** $N$ and **binormal** $B$ form the right-handed Frenet frame. The **osculating plane** through the point is spanned by $T,N$. The second-order approximation is

$$
\gamma(s+h)=\gamma(s)+hT+\tfrac12h^2\kappa N+o(h^2).
$$

This explains why the osculating plane captures the bend. On a straight segment $\kappa=0$ and the definition cannot select $N$. We will work on intervals of strictly positive curvature.

## Differentiating an orthonormal frame {#equations}

Define **torsion** by $\tau=-B'\cdot N$. Since $B$ is a unit vector, $B'\perp B$. Differentiating $B\cdot T=0$ gives $B'\cdot T=-B\cdot\kappa N=0$, hence $B'=-\tau N$. Differentiating the two dot products $N\cdot T$ and $N\cdot B$ gives the remaining coefficients of $N'$. The component of $N'$ along $N$ vanishes because $N\cdot N=1$. We obtain the Frenet–Serret equations.

$$
\begin{aligned}
T'&=\kappa N,\\
N'&=-\kappa T+\tau B,\\
B'&=-\tau N.
\end{aligned}
$$

::: theorem A test for planarity
On an interval with positive curvature, the curve lies in a fixed plane exactly when $\tau$ is identically zero.
:::
::: proof
Zero torsion makes $B$ constant. Then $(\gamma\cdot B)'=T\cdot B=0$, the equation of a fixed plane after integration. Conversely, on a plane curve both tangent and its derivative are parallel to the plane. Thus $B$ is one of the two fixed unit normals. Continuity on an interval keeps that choice constant, giving $\tau=0$.
:::

## Formulas for a moving clock {#helix}

Use dots for time derivatives and $v=ds/dt>0$. From $\dot\gamma=vT$ and $\ddot\gamma=\dot vT+v^2\kappa N$ we have $\dot\gamma\times\ddot\gamma=v^3\kappa B$. On differentiating acceleration only the derivative of $N$ contributes to the binormal component, giving $\dddot\gamma\cdot B=v^3\kappa\tau$. Hence

$$
\begin{aligned}
\kappa&=\frac{\|\dot\gamma\times\ddot\gamma\|}{v^3},\\
\tau&=\frac{(\dot\gamma\times\ddot\gamma)\cdot\dddot\gamma}
{\|\dot\gamma\times\ddot\gamma\|^2}.
\end{aligned}
$$

::: example One turn of a spring
Let $\gamma(t)=(a\cos t,a\sin t,bt)$ with $a>0$. Speed is $v=\sqrt{a^2+b^2}$. The cross product is $(ab\sin t,-ab\cos t,a^2)$, of length $av$. Its dot product with the third derivative is $a^2b$. Consequently

$$
\kappa=\frac{a}{a^2+b^2},\qquad
\tau=\frac{b}{a^2+b^2}.
$$

Reflecting across the horizontal plane changes $b$ to $-b$. It reverses torsion while preserving curvature. The height gained per turn is $2\pi b$.
```check
d=Matrix([a*cos(t),a*sin(t),b*t]).diff(t)
cross=d.cross(d.diff(t))
same(trigsimp(d.dot(d)),a**2+b**2)
same(trigsimp(cross.dot(cross)),a**2*(a**2+b**2))
same(trigsimp(cross.dot(d.diff(t,2))),a**2*b)
```
:::

::: compute Estimate torsion from binormals
For the helix the binormal is the cross product above divided by $av$, and $N(0)=(-1,0,0)$. Use a centred difference for $dB/dt$ and convert to arc length.
```python
from math import sin, hypot

a, b = 2, 1
speed = hypot(a, b)

def binormal_x(t):
    return b * sin(t) / speed

for h in (0.5, 0.1, 0.01, 0.001):
    rate = (binormal_x(h) - binormal_x(-h)) / (2*h)
    print(h, f"{rate/speed:.8f}")
```
```output
0.5 0.19177022
0.1 0.19966683
0.01 0.19999667
0.001 0.19999997
```
For $a=2$ and $b=1$, compare the estimate with the exact torsion $b/(a^2+b^2)=1/5$. Omitting the last division would instead measure the change per unit time.
:::

## Exercises {#exercises}

:::: exercise Recover the frame {#ex-2-1} ★
For $a=3,b=4$, find $T,N,B$ at $t=0$.
::: solution
Velocity is $(0,3,4)$ of length five, hence $T=(0,3/5,4/5)$. Acceleration is $(-3,0,0)$ and speed is constant, so $N=(-1,0,0)$. Taking the cross product gives $B=(0,-4/5,3/5)$.
```check
same(Matrix([0,3,4]).cross(Matrix([-1,0,0]))[1],-4)
same(Matrix([0,3,4]).cross(Matrix([-1,0,0]))[2],3)
```
:::
::::

:::: exercise The twisted cubic {#ex-2-2} ★★
Find curvature and torsion of $(t,t^2,t^3)$ at zero.
::: solution
The first three derivatives at zero are $(1,0,0),(0,2,0),(0,0,6)$. Speed is one and the first two derivatives have cross product $(0,0,2)$. Thus $\kappa=2$ and $\tau=12/4=3$.
```check
d1,d2,d3=[Matrix([t,t**2,t**3]).diff(t,j).subs(t,0) for j in (1,2,3)]
b0=d1.cross(d2)
same(b0.dot(b0),4)
same(b0.dot(d3)/b0.dot(b0),3)
```
:::
::::

:::: exercise Reverse the trip {#ex-2-3} ★★★
What happens to torsion under the parameter reversal $t\mapsto-t$?
::: solution nocheck
At the corresponding point the first and third derivatives both change sign and the second does not. The cross product changes sign, so the triple product in the numerator is unchanged. The squared norm in the denominator is unchanged too. Torsion survives reversal of travel even though a mirror reflection changes its sign.
:::
::::

## Check yourself {#quiz}

```quiz

? Where is the Frenet normal defined for a regular space curve?
- [ ] At every point of a constant-speed curve
- [ ] Only along straight lines
- [x] Wherever curvature is positive
> The normal is the normalised arc-length derivative of the tangent.

? Which vector is perpendicular to the osculating plane?
- [ ] $N$
- [x] $B$
- [ ] $T$
> The plane is spanned by $T,N$.

? Which helix parameter changes sign under reflection in the horizontal plane?
- [x] Torsion for $b\ne0$
- [ ] Speed
- [ ] Curvature
> Reflection changes the signed rise per turn.
```
