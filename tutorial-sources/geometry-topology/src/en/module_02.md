---
title: Curves, length and curvature
part: 1
minutes: 65
needs: Derivatives, integrals and Module 1
lead: Two riders follow the same circular track at different speeds. Length measures the road travelled. Curvature measures how quickly the tangent turns per metre.
goals:
  - Separate a parametrised path from its trace
  - Compute arc length and justify a change of parameter
  - Obtain the plane curvature formula from the unit tangent
---

## From a trip to an integral {#length}

A parametrised plane curve $\gamma:[a,b]\to\R^2$ assigns a position $(x(t),y(t))$ to each time. Its **trace** is the set of positions visited. Travelling around a circle twice gives the same trace as one lap. The distance travelled doubles. Try changing the time interval in the [parametric curves lesson](../calculus/module_16_EN.html#parametric).

For a continuously differentiable curve the velocity is $\gamma'=(x',y')$ and the speed is $v=\|\gamma'\|$. We call the curve **regular** when $v>0$ everywhere. Its arc length from $a$ to $t$ is

$$
s(t)=\int_a^t\|\gamma'(u)\|\,du.
$$

To see why, join successive positions by chords. On a short interval $[u,u+h]$, the displacement is the integral of velocity. If the velocity differs from $\gamma'(u)$ by at most $\varepsilon$ there, the chord length differs from $h\|\gamma'(u)\|$ by at most $h\varepsilon$, by the triangle inequality. Continuity on the closed bounded interval makes such a step size possible uniformly, a fact proved in Module 6. The errors therefore total at most $(b-a)\varepsilon$, while the speed sums converge to the integral. This limit also equals the supremum of the lengths of all inscribed polygonal paths. Every fixed subdivision gives a lower bound on the integral, since the norm of the velocity integral on each subinterval is at most the integral of the speed. Sufficiently fine subdivisions give polygonal lengths arbitrarily close to the integral.

::: theorem Changing clocks
Let $\gamma:[a,b]\to\R^2$ be continuously differentiable. If $\phi:[c,d]\to[a,b]$ is a continuously differentiable increasing bijection, then $\gamma\circ\phi$ has the same length as $\gamma$.
:::

::: proof
The chain rule gives speed $v(\phi(u))|\phi'(u)|$. Here $\phi'\ge0$, so substitution $t=\phi(u)$ gives $\int_a^b v(t)\,dt$. For a decreasing bijection, the minus sign from $|\phi'|$ cancels the reversed integration limits. A second lap would violate bijectivity of the time change.
:::

## Measuring a bend {#curvature}

On a regular twice continuously differentiable curve the unit tangent is $T=\gamma'/v$. Since $ds/dt=v$, differentiation per unit length means applying $(1/v)d/dt$. Define the unsigned **curvature** by $\kappa=\|dT/ds\|$. Doubling speed alone cannot change this quantity.

Differentiate $T\cdot T=1$ to obtain $T\cdot T'=0$. Thus the absolute determinant of columns $T,T'$ equals $\|T'\|$. In $\gamma''=v'T+vT'$ the first term is parallel to $\gamma'=vT$. Taking the determinant with $\gamma'$ removes that term, giving $|\det(\gamma',\gamma'')|=v^2\|T'\|$. One more division by speed converts the time derivative to a length derivative.

$$
\kappa=\frac{|x'y''-y'x''|}{(x'^2+y'^2)^{3/2}}.
$$

::: example One lap on a circle
Let $\gamma(t)=(R\cos(2t),R\sin(2t))$ for $R>0$ and $0\le t\le\pi$. Its speed is $2R$, so one lap has length $2\pi R$. The tangent $(-\sin(2t),\cos(2t))$ changes at rate $2$ per unit time. Per unit length the rate is $2/(2R)=1/R$. Smaller circles bend more sharply.
```check
R=Symbol('R',positive=True)
curve=Matrix([R*cos(2*t),R*sin(2*t)])
vel=curve.diff(t)
same(trigsimp(vel.dot(vel)),4*R**2)
same(trigsimp(Matrix.hstack(vel,vel.diff(t)).det())/(2*R)**3,1/R)
```
:::

::: compute Approximate a lap by chords
In a regular inscribed polygon on the unit circle each side is $2\sin(\pi/n)$. Compare successive perimeters with the true length.
```python
from math import pi, sin

for n in (4, 8, 16, 32, 64):
    length = 2*n*sin(pi/n)
    print(n, f"{length:.6f}", f"{2*pi-length:.6f}")
```
```output
4 5.656854 0.626331
8 6.122935 0.160250
16 6.242890 0.040295
32 6.273097 0.010088
64 6.280662 0.002523
```
Each refinement replaces a chord by two shorter chords that form a triangle with the original one. Their summed length is larger. The observed convergence agrees with the integral argument.
:::

## Exercises {#exercises}

:::: exercise A straight journey {#ex-2-1} ★
Find the length and curvature of $\gamma(t)=(3t,4t+1)$ for $0\le t\le2$.
::: solution
The velocity $(3,4)$ has norm $5$, so length is $10$. The constant unit tangent $(3/5,4/5)$ has zero derivative, hence curvature zero.
```check
same(integrate(sqrt(3**2+4**2),(t,0,2)),10)
```
:::
::::

:::: exercise Where does the parabola bend most? {#ex-2-2} ★★
Compute $\kappa$ for $(t,t^2)$ on the real line and locate the maximum.
::: solution
The velocity is $(1,2t)$ and the acceleration is $(0,2)$. Their determinant is $2$. Thus $\kappa=2/(1+4t^2)^{3/2}$. The denominator is at least one, with equality only at $t=0$, so the maximum is $2$ at the vertex.
```check
q=Matrix([t,t**2])
same(Matrix.hstack(q.diff(t),q.diff(t,2)).det(),2)
same(q.diff(t).dot(q.diff(t)),1+4*t**2)
```
:::
::::

:::: exercise Stop at the origin {#ex-2-3} ★★★
Compare $\gamma(t)=(t^3,0)$ and $\eta(t)=(t,0)$ on $[-1,1]$. Do both admit the curvature formula at zero? Compare their lengths.
::: solution
The change $t\mapsto t^3$ is increasing and bijective. Both curves traverse the segment once, with lengths $\int_{-1}^1 3t^2\,dt=2$ and $\int_{-1}^1 1\,dt=2$. The first speed vanishes at zero, so its formula there divides by zero. The regular parametrisation $\eta$ gives the segment curvature zero everywhere in its interior.
```check
same(integrate(3*t**2,(t,-1,1)),2)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which expression measures speed?
- [ ] $\|\gamma\|$
- [x] $\|\gamma'\|$
- [ ] $\|\gamma''\|$
> Speed is the magnitude of the velocity vector.

? A circle doubles its radius. What happens to its curvature?
- [x] It halves
- [ ] It doubles
- [ ] It stays fixed
> The tangent turns through the same angle over twice the length.

? Which property of a regular curve allows division by $ds/dt$?
- [ ] The trace is closed
- [ ] The curvature is positive
- [x] The speed never vanishes
> The derivative of accumulated arc length equals the speed.
```
