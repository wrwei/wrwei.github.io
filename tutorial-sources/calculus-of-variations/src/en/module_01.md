---
title: Functionals and first variations
part: 1
minutes: 80
needs: Differentiation, integration and the chain rule
lead: A single number can measure the cost of an entire curve. Learn to perturb that curve without breaking the rules of the problem and read the first change in cost.
goals:
  - State the domain of a functional and define a local minimiser
  - Compute first variations by differentiating a one-parameter family
  - Compare stationarity with an exact energy difference
---

## What is being varied? {#functional}

Fix a string at both ends and pull it sideways with a distributed load. The function $u(x)$ describes the proposed displacement at each point along the string. For a small-slope model with unit tension and a constant load of two, the total potential energy on $[0,1]$ is
$$
J[u]=\int_0^1\left(\tfrac12u'(x)^2-2u(x)\right)\,\dd x.
$$
The derivative term penalises steep slopes. The load term rewards displacement in the load direction. A rule assigning a scalar to each function in a specified class is a **functional**. Here choose the admissible class
$$
\mathcal A=\{u\in C^1[0,1]\colon u(0)=u(1)=0\}.
$$
Admissibility matters. If both ends could move freely by a common amount, a constant displacement $u=c$ would have energy $-2c$, unbounded below as $c\to+\infty$. The same integrand can lead to different problems depending on the boundary conditions.

A global minimiser $u_*$ satisfies $J[u_*]\le J[v]$ for every $v\in\mathcal A$. For a local minimiser specify what counts as nearby. In the $C^1$ norm the inequality is required for admissible $v$ with
$$
\norm{v-u_*}_{C^1}
=\max_x\abs{v(x)-u_*(x)}+\max_x\abs{v'(x)-u_*'(x)}<\delta
$$
for some $\delta>0$. Measuring only the displacement allows additional competitors with steep oscillations. For example $v_n(x)=\sin(n\pi x)/n$ tends uniformly to zero, while $\norm{v_n'}_\infty=\pi$.

## Probe one direction at a time {#direction}

Choose a direction $\eta\in C^1[0,1]$ with zero endpoint values. The entire line $u+t\eta$ remains admissible. Define the first variation in direction $\eta$ by
$$
\delta J[u;\eta]=\left.\frac{\dd}{\dd t}J[u+t\eta]\right|_{t=0}.
$$
If $u$ is a local minimiser and this derivative exists, the one-variable function of $t$ has a local minimum at zero. Its derivative must vanish. This argument works for every two-sided admissible direction, since $\norm{t\eta}_{C^1}=\abs t\norm\eta_{C^1}$. Vanishing first variation for all such directions is **stationarity**.

For a general integral $J[u]=\int_a^b F(x,u,u')\,\dd x$ let $F$ be continuously differentiable on an open neighbourhood of the graph $(x,u(x),u'(x))$. Use $y,p$ for the last two arguments. The chain rule gives
$$
\delta J[u;\eta]=\int_a^b
\left(F_y(x,u,u')\eta+F_p(x,u,u')\eta'\right)\,\dd x.
$$
Why can the derivative enter the integral? For sufficiently small $\abs t$ the perturbed graphs lie in a compact subset of the neighbourhood, by continuity and compactness of the interval. The derivative in $t$ of the integrand is continuous there and its magnitude has a uniform bound. The mean value theorem bounds the difference quotients by that same constant. Dominated convergence applies.

## An exact certificate of minimality {#certificate}

For the loaded string expand the square before taking a limit,
$$
J[u+t\eta]-J[u]
=t\int_0^1(u'\eta'-2\eta)\,\dd x
+\frac{t^2}{2}\int_0^1(\eta')^2\,\dd x.
$$
Try $u_*(x)=x(1-x)$. Since $u_*''=-2$, integration by parts gives $\int_0^1u_*'\eta'\,\dd x=2\int_0^1\eta\,\dd x$. The endpoint term vanishes. Thus $u_*$ is stationary. To compare with an arbitrary admissible $v$, put $\eta=v-u_*$ and $t=1$. Then
$$
J[v]-J[u_*]=\tfrac12\int_0^1(v'-u_*')^2\,\dd x\ge0 .
$$
Equality forces $v'-u_*'$ to vanish everywhere by continuity. The difference is then constant and zero at the endpoints. This proves global minimality and uniqueness. The nonnegative quadratic remainder supplied the additional information that the first variation alone lacked.

::: compute Change the amplitude and shape
Use midpoint quadrature to evaluate the functional at $u_*+t\sin(k\pi x)$. The predicted energy increment is $t^2 k^2\pi^2/4$. Print the frequency index, amplitude, measured increment and prediction.
```python
from math import sin, cos, pi, fsum

def energy(t,k,n=4096):
    def density(x):
        u = x*(1-x)+t*sin(k*pi*x)
        slope = 1-2*x+t*k*pi*cos(k*pi*x)
        return 0.5*slope*slope-2*u
    return fsum(density((i+0.5)/n) for i in range(n))/n

base = energy(0,1)
for k in (1,4):
    for t in (-0.1, 0.05, 0.1):
        measured = energy(t,k)-base
        predicted = (t*k*pi)**2/4
        print(k, t, f"{measured:.6f}", f"{predicted:.6f}")
```
```output
1 -0.1 0.024674 0.024674
1 0.05 0.006168 0.006169
1 0.1 0.024674 0.024674
4 -0.1 0.394784 0.394784
4 0.05 0.098696 0.098696
4 0.1 0.394784 0.394784
```
Changing the sign of $t$ leaves the exact increment unchanged. Multiplying frequency by four at fixed amplitude multiplies the cost increment by sixteen. The slope term explains both the energy penalty and the relevance of the chosen norm.
:::

## Exercises {#exercises}

:::: exercise Compare the zero string {#ex-1-1} ★
Find $J[u_*]$ and $J[0]$ directly. Does the sign of the minimum depend on choosing an energy reference?
::: solution
Since $\int_0^1 (1-2x)^2\,\dd x=1/3$ and $\int_0^1x(1-x)\,\dd x=1/6$, we get $J[u_*]=-1/6$ and $J[0]=0$. Adding a constant can change the sign of the minimum but preserves every energy difference.
```check
profile = x*(1-x)
same(integrate(diff(profile,x)**2/2-2*profile,(x,0,1)),-Rational(1,6))
same(integrate(profile,(x,0,1)),Rational(1,6))
```
:::
::::

:::: exercise A different integrand {#ex-1-2} ★★
Find the first variation of $\int_0^1(u'^2+u^4)\,\dd x$. Is the zero function the unique global minimiser with zero endpoints?
::: solution
Differentiation gives $\int_0^1(2u'\eta'+4u^3\eta)\,\dd x$. The integrand of the original functional is nonnegative. Since $u^4$ is continuous and nonnegative, the integral can vanish only when $u$ vanishes everywhere, so zero is the unique minimiser.
```check
same(diff((v+t*w)**2+(u+t*z)**4,t).subs(t,0),2*v*w+4*u**3*z)
```
:::
::::

:::: exercise A one-sided restriction {#ex-1-3} ★★★
Minimise $\int_0^1 u(x)\,\dd x$ over nonnegative $C^1$ functions with zero endpoints. What happens to the first variation at the minimiser along $\eta=x(1-x)$?
::: solution
The minimiser is zero by nonnegativity and continuity. Only $t\ge0$ is admissible along this direction, and the right derivative is $\int_0^1\eta\,\dd x=1/6>0$. The necessary condition for a one-sided feasible increase is a nonnegative right derivative.
```check
same(integrate(x*(1-x),(x,0,1)),Rational(1,6))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which object is the input to the string energy functional?
- [ ] The value at the midpoint alone
- [x] An admissible displacement function
- [ ] The minimum energy
> The energy depends on values and slopes along the full interval.

? What must a direction satisfy for two fixed endpoint values?
- [x] It vanishes at both endpoints.
- [ ] It is positive everywhere.
- [ ] Its derivative must vanish everywhere.
> The endpoint values must be unchanged along the perturbed line.

? What established global minimality in the string example?
- [ ] A finite number of numerical tests
- [ ] A vanishing derivative along a single direction
- [x] A nonnegative difference for every admissible competitor
> The energy difference is half the integral of the squared difference between the derivatives.
```
