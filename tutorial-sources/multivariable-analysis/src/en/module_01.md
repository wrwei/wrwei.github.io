---
title: Linear approximation in every direction
part: 1
minutes: 85
needs: Limits, partial derivatives, matrices and the Euclidean norm
lead: A sensor responds perfectly linearly to first order on every straight test track. A curved track may still reveal a first-order error. Which definition catches it?
goals:
  - Compare total, directional and partial derivatives
  - Prove differentiability from continuity of the first partial derivatives
  - Separate a bound in one direction from one valid in all directions
---

## One instrument, many possible displacements {#distance}

A sensor at the origin reports squared distance $s(x)=\norm x^2$ for a source at $x\in\R^2$. We displace the source from $a$ to $a+h$. The exact change is
$$
s(a+h)-s(a)=2a^\top h+\norm h^2.
$$
We could calibrate the linear response by two coordinate experiments, one for each column of the row matrix $2a^\top$. But the error guarantee is stronger than those experiments. For **every** nonzero displacement of length at most $\delta$, the error divided by the length is at most $\delta$. Later we will put two such sensors together and ask whether their readings determine the source.

Throughout, $\norm\cdot$ on vectors means Euclidean length unless specified. A vector sequence converges precisely when each coordinate does, by $\max_i\abs{h_i}\le\norm h\le\sqrt n\max_i\abs{h_i}$. Two consequences will recur. First, a Cauchy sequence in $\R^n$ has a limit by completeness of each coordinate. Second, a closed bounded set is compact. Extract a convergent subsequence of the first coordinates, then a subsequence for the second and so on using [Bolzano–Weierstrass](../real-analysis/module_02_EN.html#subsequences). The last subsequence converges in every coordinate and closedness keeps its limit inside the set. We use the sequential criterion for compactness in metric spaces.

For a linear map $A:\R^n\to\R^m$ write $\norm A=\sup_{\norm v=1}\norm{Av}$. The supremum is finite and attained because the unit sphere is compact and the matrix formula is continuous. Scaling gives $\norm{Ah}\le\norm A\norm h$ for all $h$, hence $\norm{BA}\le\norm B\norm A$. A scalar row $a^\top$ has norm $\norm a$ by Cauchy–Schwarz with equality along $a$ when $a\ne0$.

## A linear map with a uniform remainder {#frechet}

::: definition Differentiability at an interior point
Let $U\subset\R^n$ be open and $F:U\to\R^m$. It is **Fréchet differentiable** at $a\in U$ if there is a linear $A$ such that
$$
F(a+h)=F(a)+Ah+r(h),\qquad
\lim_{h\to0,\ h\ne0}\frac{\norm{r(h)}}{\norm h}=0 .
$$
Write $DF(a)=A$ and abbreviate the remainder by $o(\norm h)$.
:::

For each $\varepsilon>0$ one radius must work for every direction. Equivalently $\sup_{\norm v=1}\norm{r(tv)}/t\to0$ as $t\downarrow0$. This follows by writing $h=\norm h\,v$. Differentiability implies continuity because $\norm{Ah+r(h)}\le(\norm A+1)\norm h$ once $h$ is sufficiently small.

For each fixed vector $v$ substitute $h=tv$, divide the change by $t\ne0$ and take the two-sided limit. The **directional derivative** is $D_vF(a)=Av$. This proves uniqueness since linear maps agreeing on every basis vector coincide. In particular the matrix columns are the partial derivatives $\partial_j F(a)$. This matrix is the Jacobian matrix. The existence of the columns gives a candidate, which still requires a remainder estimate.

## The direction changes as the step shrinks {#curve}

Set $f(0,0)=0$ and elsewhere put
$$
f(x,y)=\frac{x^3y}{x^4+y^2}.
$$
Since $2\abs{x^2y}\le x^4+y^2$, we have $\abs f\le\abs x/2$, so $f$ is continuous at zero. On a line $(x,y)=t(a,b)$ with $b\ne0$,
$$
\frac{f(ta,tb)}t=\frac{ta^3b}{t^2a^4+b^2}\longrightarrow0 .
$$
For $b=0$ the quotient is identically zero. All directional derivatives agree with the zero linear map. Yet $f(x,x^2)=x/2$ for $x\ne0$. Dividing its magnitude by $\norm{(x,x^2)}$ gives $1/(2\sqrt{1+x^2})\to1/2$. The required estimate fails.

::: compute Straight and curved probes
Print the step, then the normalised errors on $y=x/16$ and $y=x^2$.
```python
from math import hypot

def ratio(x, y):
    f = x**3*y/(x**4+y**2)
    return abs(f)/hypot(x,y)

for j in (1, 2, 4, 8, 12, 16):
    h = 2.0**(-j)
    print(f"{h:.8f} {ratio(h,h/16):.7f} {ratio(h,h*h):.7f}")
```
```output
0.50000000 0.1228372 0.4472136
0.25000000 0.2348359 0.4850713
0.06250000 0.4990263 0.4990263
0.00390625 0.0621356 0.4999962
0.00024414 0.0038986 0.5000000
0.00001526 0.0002437 0.5000000
```
The fixed slope produces a temporary peak. A short sequence of step sizes can suggest convergence or divergence depending on which side of that peak it samples.
:::

::: widget name=moving-direction
Hold $m=1/16$ fixed and decrease $h$ through $1/16$. Why does the blue curve turn down? Then decrease $m$ at the same rate as $h$. Can a single radius force every blue reading below $0.1$?

On $(h,mh)$ the ratio is $hm/[(h^2+m^2)\sqrt{1+m^2}]$ for positive $h,m$. At fixed $m$ the first factor $hm/(h^2+m^2)$ peaks at $h=m$ by $(h-m)^2\ge0$, then tends to zero. Choosing $m=h$ keeps the first factor exactly $1/2$ at arbitrarily small scales. These peak points lie on the orange parabola probe.
:::

## A practical sufficient condition {#partials}

::: theorem Continuous partials at the base point
If the first partial derivatives exist in a neighbourhood of $a$ and are continuous at $a$, then $F$ is differentiable there.
:::
::: proof
First take a scalar component $f$. Move from $a$ to $a+h$ by changing one coordinate at a time. All intermediate points lie in the closed ball of radius $\norm h$ about $a$. On step $j$ the ordinary mean value theorem gives a change $h_j\partial_j f(\xi_j)$ for some point on that segment. A zero step contributes zero. Subtract the proposed linear response and bound the remainder by
$$
\sum_j\abs{h_j}\max_i\abs{\partial_i f(\xi_i)-\partial_i f(a)}
\le\sqrt n\norm h\max_i\abs{\partial_i f(\xi_i)-\partial_i f(a)}.
$$
Continuity at $a$ sends the finite maximum to zero. Combining the finitely many component estimates gives the vector result.
:::

Write $F\in C^1(U)$ when the first partials exist and are continuous throughout $U$. This implies $DF$ is continuous in operator norm, since $\norm A\le(\sum_{ij}\abs{A_{ij}}^2)^{1/2}$ by applying Cauchy–Schwarz to each row. Conversely each entry is bounded by the operator norm in magnitude, so matrix continuity can be tested entry by entry.

## Exercises {#exercises}

:::: exercise Two squared distances {#ex-1-1} ★
Put sensors at $(0,0)$ and $(2,0)$. Find the Jacobian of the pair of squared distances at $(1,b)$ and the exact norm of the remainder at displacement $h$.
::: solution
The rows are $(2,2b)$ and $(-2,2b)$. Each quadratic remainder is $\norm h^2$, so their vector has length $\sqrt2\norm h^2$. At $b=0$ the linear response to a vertical move vanishes at both sensors.
```check
X=Matrix([x**2+y**2,(x-2)**2+y**2])
same(X.jacobian([x,y]).subs(x,1),Matrix([[2,2*y],[-2,2*y]]))
same(X.jacobian([x,y]).det(),8*y)
```
:::
::::

:::: exercise Which other norms work? {#ex-1-2} ★★
Replace both Euclidean norms in the remainder criterion by maximum-coordinate norms. Does this change differentiability or the derivative?
::: solution nocheck
The new ratio lies between $1/\sqrt m$ and $\sqrt n$ times the Euclidean ratio by the coordinate estimates. Thus either ratio tends to zero exactly when the other does, with the same linear map.
:::
::::

:::: exercise Is continuity of partials necessary? {#ex-1-3} ★★★
Set $g(x,y)=x^2\sin(1/x)$ when $x\ne0$ and zero otherwise. Study differentiability at the origin and continuity of $\partial_x g$ there.
::: solution nocheck
Since $\abs g\le x^2\le\norm{(x,y)}^2$, the zero map is the derivative at the origin. For $x\ne0$ the partial derivative is $2x\sin(1/x)-\cos(1/x)$. Along $x=1/(2\pi n)$ it equals $-1$, so it fails to approach the value zero at the origin.
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the remainder estimate uniform in direction?
- [ ] Each line may have its own fixed tolerance.
- [x] One radius works in every direction for a given tolerance.
- [ ] Only coordinate axes need checking.
> Write a nonzero displacement as its length times a unit vector.

? What is column $j$ of the derivative matrix?
- [x] $\partial_j F$
- [ ] $F(a)$
- [ ] $\norm{DF(a)}$
> Apply the linear response to the $j$th basis vector.

? All directional derivatives at a point vanish. What follows?
- [ ] The function is constant nearby.
- [ ] The function is differentiable there.
- [x] If a total derivative exists, it is zero.
> The curved probe shows why existence is a separate question.
```
