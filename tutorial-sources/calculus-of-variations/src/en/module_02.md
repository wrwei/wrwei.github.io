---
title: Euler–Lagrange equations
part: 1
minutes: 90
needs: Module 1, integration by parts and ordinary differential equations
lead: Convert an integral condition holding for every small perturbation into a differential equation. Then use symmetry to reduce its order.
goals:
  - Prove the fundamental lemma with a localised test function
  - Derive classical and weak stationarity conditions
  - Use a conserved momentum or the Beltrami identity
---

## A local consequence of many integral tests {#lemma}

For $J[u]=\int_a^b F(x,u,u')\,\dd x$ with prescribed endpoint values, Module 1 gave the necessary condition
$$
\int_a^b\left(F_y\eta+F_p\eta'\right)\,\dd x=0
$$
for every $C^1$ direction $\eta$ vanishing at the ends. The derivatives of $F(x,y,p)$ are evaluated along $(x,u(x),u'(x))$. To extract a pointwise equation we first need to know when all such integrals force a function to vanish.

::: theorem The fundamental lemma
Let $g$ be continuous on $[a,b]$. If $\int_a^b g\eta\,\dd x=0$ for every $C^1$ function supported in a compact subinterval of $(a,b)$, then $g=0$ on $[a,b]$.
:::

::: proof
Suppose $g(x_0)>0$ at an interior point. Continuity gives $a<c<x_0<d<b$ with $g>0$ on $[c,d]$. Set $\eta=(x-c)^2(d-x)^2$ there and zero elsewhere. This test function and its derivative agree with zero at both joins. The integral of $g\eta$ is strictly positive, a contradiction. Apply the same argument to $-g$ for a negative value. Continuity then extends the result to the endpoints.
:::

A single test, even a positive one on the whole interval, would allow positive and negative parts of $g$ to cancel. The ability to localise is essential.

## From stationarity to a boundary value problem {#equation}

Suppose $F$ is $C^2$ near the graph and $u\in C^2[a,b]$. Then $x\mapsto F_p(x,u,u')$ is continuously differentiable. Integrating its term by parts gives
$$
\delta J[u;\eta]=[F_p\eta]_a^b
+\int_a^b\left(F_y-\frac{\dd}{\dd x}F_p\right)\eta\,\dd x.
$$
The boundary term vanishes for the fixed endpoints. The fundamental lemma gives the **Euler–Lagrange equation**
$$
\frac{\dd}{\dd x}F_p(x,u,u')=F_y(x,u,u').
$$
The derivative on the left is total. Its expansion $F_{px}+F_{py}u'+F_{pp}u''$ shows why a second-order equation often appears. If $F_{pp}=0$ at a point we cannot generally divide by it to isolate $u''$. Conversely, a smooth solution satisfying the prescribed endpoints is stationary. Minimality requires another argument.

The original integral identity is the **weak form**. It may make sense with only one derivative of $u$. For example the identity $\int_0^1 u'\eta'\,\dd x=\int_0^1 f\eta\,\dd x$ for every zero-endpoint test function expresses $-u''=f$ weakly. It can also be used directly to set up numerical approximations.

## A coordinate missing from the integrand {#cyclic}

If $F$ is independent of $y$, the equation reduces to $F_p=C$, a constant. Consider an elastic layer with stiffness $k(x)=1+x$ and end displacements $u(0)=0$, $u(1)=1$. Minimise
$$
J[u]=\tfrac12\int_0^1(1+x)u'(x)^2\,\dd x .
$$
The conserved quantity is $(1+x)u'$, the transmitted force in this model. Thus $u'=C/(1+x)$ and the boundary data yield
$$
u_*(x)=\frac{\log(1+x)}{\log2},\qquad
J[u_*]=\frac{1}{2\log2}.
$$
The slope is larger in the softer region. To verify global minimality, expand $J[u_*+\eta]$. The cross term is $C\int_0^1\eta'\,\dd x=0$ at fixed endpoints. The remaining difference is the positive weighted integral of $\eta'^2/2$ for any nonzero admissible perturbation.

::: compute Compare slopes and transmitted forces
Divide the layer into equal elements. Use midpoint stiffnesses $k_i$ and a piecewise constant slope $s_i=C_h/k_i$. Choose $C_h$ so the total extension is one. Compare with the constant-slope competitor.
```python
from math import fsum, log

for n in (2, 8, 32, 128):
    k = [1+(i+0.5)/n for i in range(n)]
    force = n/fsum(1/a for a in k)
    slopes = [force/a for a in k]
    cost = fsum(a*s*s for a,s in zip(k,slopes))/(2*n)
    uniform = fsum(k)/(2*n)
    print(n, f"{slopes[0]:.5f}", f"{slopes[-1]:.5f}",
          f"{cost:.7f}", f"{uniform:.7f}")
print(f"{1/(2*log(2)):.7f}")
```
```output
2 1.16667 0.83333 0.7291667 0.7500000
8 1.35878 0.74514 0.7218543 0.7500000
32 1.42056 0.72706 0.7213793 0.7500000
128 1.43709 0.72276 0.7213495 0.7500000
0.7213475
```
Each row gives the first and last slopes followed by the two energies. A piecewise linear curve belongs to a larger class than $C^1$. The energy identity still holds by adding the integrals on each element, since the curve is continuous at the joins.
:::

## No explicit dependence on position {#beltrami}

For a general smooth extremal, differentiate $F-u'F_p$ along the graph. The two terms containing $u''F_p$ cancel, leaving
$$
\frac{\dd}{\dd x}(F-u'F_p)
=F_x+u'\left(F_y-\frac{\dd}{\dd x}F_p\right)=F_x.
$$
If $F$ has no explicit $x$ dependence, $F-u'F_p$ is constant. This is the Beltrami identity. For $F=p^2/2+V(y)$ it gives $V(u)-u'^2/2=C$. Differentiating that identity back gives the equation multiplied by $u'$, which can lose information where $u'=0$. Always substitute a proposed solution into the original Euler–Lagrange equation.

## Exercises {#exercises}

:::: exercise A localised test {#ex-2-1} ★
For $\eta=x^2(1-x)^2$ on $[0,1]$, check the endpoint values and slopes and compute its integral.
::: solution
The double roots make both values and slopes zero. Expanding gives $\int_0^1(x^2-2x^3+x^4)\,\dd x=1/30$. Rescaling this profile supplies the bump used in the lemma.
```check
bump = x**2*(1-x)**2
for end in (0,1):
    same(bump.subs(x,end),0)
    same(diff(bump,x).subs(x,end),0)
same(integrate(bump,(x,0,1)),Rational(1,30))
```
:::
::::

:::: exercise A shortest graph {#ex-2-2} ★★
For length $\int_0^1\sqrt{1+u'^2}\,\dd x$, prescribe $u(0)=0$, $u(1)=2$. Find the stationary curve and prove its minimality.
::: solution
The conserved quantity $u'/\sqrt{1+u'^2}$ is strictly increasing as a function of slope. Hence the slope is constant and $u=2x$. Integrating the norm of $(1,u')$ gives at least the norm of its integral $(1,2)$, namely $\sqrt5$. The line attains this value.
```check
same(diff(x/sqrt(1+x**2),x),1/(1+x**2)**Rational(3,2))
same(integrate(sqrt(1+diff(2*x,x)**2),(x,0,1)),sqrt(5))
```
:::
::::

:::: exercise A false first-integral solution {#ex-2-3} ★★★
For $F=p^2/2+y$ on $[0,1]$ with zero endpoints, give a curve satisfying a constant Beltrami expression but failing stationarity. Find the actual stationary curve.
::: solution
The zero curve makes $u-u'^2/2=0$. The differential equation is $u''=1$, which it violates. Integrating twice and using the endpoints gives $u=(x^2-x)/2$, whose Beltrami expression is $-1/8$.
```check
sol = (x**2-x)/2
same(diff(sol,x,2),1)
same(sol-diff(sol,x)**2/2,-Rational(1,8))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why use a test function supported on a short interior interval?
- [ ] To change both boundary values
- [ ] To force the derivative of every competitor to vanish
- [x] To isolate a region of one sign
> Local tests prevent cancellation with distant regions.

? Along a smooth stationary curve, which quantity is constant when $F$ is independent of $y$?
- [x] $F_p$
- [ ] $u$ for every problem
- [ ] $F_x$ for every problem
> The right side of the Euler–Lagrange equation vanishes.

? Which expression is conserved when $F_x=0$ along a smooth extremal?
- [ ] $F+u'F_p$
- [x] $F-u'F_p$
- [ ] $uF_y$
> Its total derivative equals the explicit partial derivative $F_x$.
```
