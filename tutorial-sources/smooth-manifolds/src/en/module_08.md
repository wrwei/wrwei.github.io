---
title: Stokes’ theorem on manifolds
part: 3
minutes: 100
needs: Integration of forms, exterior derivatives and partitions of unity
lead: A single sign convention connects the endpoints of an interval, the rim of a hemisphere and the two circles of an annulus. Prove the boundary integral formula and use it to detect a missing global primitive.
goals:
  - Define boundary orientation using an outward vector first
  - Reduce Stokes’ theorem to a half-space integral
  - Compare hemisphere, annulus and whole-sphere calculations
---

## A chart at the edge {#boundary}

For a manifold with boundary we allow charts onto relatively open subsets of

$$
\mathbb H^n=\{x\in\mathbb R^n:x^1\le0\}.
$$

A function is smooth up to the edge if locally it extends smoothly to a Euclidean open set. Any two smooth extensions have the same derivatives at interior points where they agree on a neighbourhood. Since the derivatives extend continuously to the edge, their values there agree as well. Chart transitions and their inverses must be smooth in this sense. The boundary $\partial M$ consists of points with $x^1=0$ in such a chart.

This description is independent of the chart. Transition derivatives remain invertible even on the edge, by differentiating the two inverse identities in the interior and extending the chain rule by continuity, or directly using local smooth extensions. An interior point cannot map to an edge point. The inverse function theorem would give an open Euclidean neighbourhood of its image entirely inside the half-space. Apply the same argument to the inverse. Boundary charts therefore restrict to ordinary charts in the remaining $n-1$ coordinates.

At an edge point the full tangent space has dimension $n$. We use all coordinate columns with the same transition rule as before. Two-sided curves constrained to stay in $M$ need not realise every column there. For example a curve in $(-\infty,0]$ passing through zero at an interior time has a local maximum. At the boundary use the chart definition of the tangent space or differentiate local extensions.

## Choose the outward direction first {#sign}

An outward-pointing vector $\nu$ has positive first component in our half-space chart. This sign is intrinsic. The first coordinate of a transition vanishes along the edge, so its tangential partials vanish. Its normal derivative is positive since the interior stays on the negative side and the derivative matrix is invertible.

Give $\partial M$ the **outward-first orientation**. For $n\ge2$ a boundary basis $v_2,\ldots,v_n$ is positive precisely when $(\nu,v_2,\ldots,v_n)$ is a positive basis of $T_pM$. Replacing $\nu$ by a positive multiple plus a tangent vector to the boundary preserves this sign.

For $n=1$ the boundary is zero-dimensional. Give a boundary point sign $+1$ when the outward vector is positive and $-1$ otherwise. Integration of a compactly supported function on this discrete boundary means summing its values with these signs. On an interval oriented to the right the right endpoint has sign $+1$ and the left endpoint sign $-1$. On an oriented planar disk with form $dx\wedge dy$, the rightmost point has outward vector $(1,0)$, so the positive boundary tangent points up. The boundary runs counterclockwise. At an inner circle of an annulus the outward vector points towards the hole, reversing the traversal.

## Prove the boundary integral formula {#stokes}

::: theorem Stokes’ theorem
Let $M$ be an oriented smooth $n$-manifold with boundary, $n\ge1$. For any smooth compactly supported $(n-1)$-form $\omega$ on $M$ and inclusion $i:\partial M\hookrightarrow M$,

$$
\int_M d\omega=\int_{\partial M} i^*\omega .
$$
:::
::: proof
The [partition construction](module_07_EN.html#integral) works in boundary charts by restricting ordinary bumps to the half-space. Write $\omega=\sum_j\rho_j\omega$ as a finite sum of chart-supported forms. Differentiating the entire sum gives $d\omega=\sum_j d(\rho_j\omega)$. The terms involving $d\rho_j$ cancel because the sum of the weights is one near the support. It suffices by linearity and naturality of $d$ to prove the formula in a single chart.

For $n=1$ on each oriented interval the result is the fundamental theorem of calculus with signed endpoint values. Any open end of the coordinate interval contributes zero because the form has compact support away from it.

For $n\ge2$ take a positive chart, reversing a tangential coordinate if needed, and extend the supported form by zero to the whole model space. Write

$$
\begin{aligned}
\omega&=\sum_{j=1}^n(-1)^{j-1}a_j\,\eta_j,\\
\eta_j&=dx^1\wedge\cdots\wedge\widehat{dx^j}
\wedge\cdots\wedge dx^n.
\end{aligned}
$$

The hat omits a factor. Only the $j$th partial derivative of $a_j$ survives in $da_j\wedge\eta_j$. Moving $dx^j$ into place contributes $(-1)^{j-1}$, cancelling the displayed sign. The coefficient of $d\omega$ is therefore $\sum_j\partial_j a_j$.

In a full-space chart each term integrates to zero by integrating along the $j$th line first, using compact support. In the half-space the same holds for $j\ge2$. For $j=1$, writing $x'=(x^2,\ldots,x^n)$, we get

$$
\int_{-\infty}^0\partial_1 a_1(x^1,x')\,dx^1=a_1(0,x').
$$

This equals the coefficient of the restricted form on the positive boundary coordinates $x'$, since $i^*dx^1=0$. Integrating in the remaining variables completes the proof. Fubini applies because the coefficients are smooth with compact support.
:::

## Project — a form on a hemisphere {#hemisphere}

Orient the closed upper unit hemisphere outwards as part of the sphere. Take $\omega=(x\,dy-y\,dx)/2$ restricted from three-space. Then $d\omega=dx\wedge dy$ on the surface by pullback. At $(1,0,0)$ the outward tangent to the hemisphere across its rim is $-e_z$. The pair $(-e_z,e_y)$ has cross product $e_x$, pointing out of the sphere. The positive equator therefore runs counterclockwise as viewed from above.

Parametrise the equator by $(\cos t,\sin t,0)$ to obtain $\omega=dt/2$. The boundary integral is $\pi$. For a second calculation project the open upper hemisphere onto the open unit disk. The graph parametrisation $(x,y,\sqrt{1-x^2-y^2})$ has upward normal and pulls the two-form back to $dx\wedge dy$. Its integral is also $\pi$. The omitted rim has zero surface area.

The full sphere has empty boundary. The integral of any exact two-form there is zero. But the outward area form $\Omega$ has integral $4\pi$ by [Module 7](module_07_EN.html#sphere). It is closed by dimension and cannot be globally exact.

## A shrinking hole {#annulus}

Compare the same area primitive $\omega=(x\,dy-y\,dx)/2$ with the [angular form](module_06_EN.html#angle) $\alpha=(x\,dy-y\,dx)/r^2$ on the annulus $a\le r\le2$ with $0<a<2$. At $a=0$ take the closed disk.

::: widget name=stokes-rims
For $\omega+\alpha$, predict which contributions shrink with the inner circle and which stay constant. Move $a$ to zero and compare the individual forms. The entries are multiples of $\pi$.
:::

On a counterclockwise circle of radius $r>0$, the common numerator pulls back to $r^2\,dt$. Thus the two forms integrate to $\pi r^2$ and $2\pi$. With $dx\wedge dy$ positive and $a>0$ the inner circle runs clockwise, so the sum of the forms gives

$$
(4\pi+2\pi)-(\pi a^2+2\pi)=\pi(4-a^2).
$$

At $a=0$ the outer integral is still $6\pi$ and there is no inner boundary. The angular term now fails the smoothness hypothesis at the origin. In fact no smooth extension across it is possible. A smooth one-form has bounded coefficients near zero, so its integral around a shrinking circle tends to zero with the circumference. The angular integral stays at $2\pi$.

::: compute Check the hole's sign
Integrating $\omega$ along a straight segment from $(x,y)$ to $(u,v)$ gives $(xv-yu)/2$. Approximate an annulus of radii one and two by two regular polygons with opposite boundary directions.
```python
from math import pi, sin, cos

def rim(radius, n, direction):
    angles = [direction*2*pi*j/n for j in range(n)]
    pts = [(radius*cos(t), radius*sin(t)) for t in angles]
    edges = zip(pts, pts[1:] + pts[:1])
    return sum((x*v-y*u)/2 for (x, y), (u, v) in edges)

for n in (8, 32, 128, 512):
    outer = rim(2, n, 1)
    inner = rim(1, n, -1)
    print(n, f"{(outer+inner)/pi:.6f}", f"{(outer-inner)/pi:.6f}")
```
```output
8 2.700949 4.501582
32 2.980761 4.967934
128 2.998795 4.997992
512 2.999925 4.999875
```
The first ratio approaches three, the area divided by $\pi$. The second counts both circles positively and approaches five. The polygons approximate the smooth boundary by direct line integration.
:::

## Exercises {#exercises}

:::: exercise An interval with reversed orientation {#ex-8-1} ★
For $f(t)=t^2$ on $[1,3]$ oriented from three to one, compute $\int df$ by both sides of Stokes’ theorem.
::: solution
The integral is $\int_3^1 2t\,dt=-8$. The terminal endpoint one is positive and three is negative, giving $f(1)-f(3)=1-9=-8$.
```check
same(integrate(2*t,(t,3,1)),-8)
```
:::
::::

:::: exercise A circulation on an ellipse {#ex-8-2} ★★
For $a,b>0$ take the positively oriented ellipse $(a\cos t,b\sin t)$. Integrate $x\,dy$ and identify the interior integral.
::: solution
The pullback is $ab\cos^2 t\,dt$. Its integral over one turn is $\pi ab$. Since $d(x\,dy)=dx\wedge dy$, this is the area integral over the filled ellipse.
```check
same(integrate(a*b*cos(t)**2,(t,0,2*pi)),pi*a*b)
```
:::
::::

:::: exercise The angular form again {#ex-8-3} ★★★
For the angular form in Module 6 integrate around the positively oriented boundary of $1\le r\le2$. Why can we not use the entire disk to conclude that the outer integral vanishes?
::: solution nocheck
The outer circle contributes $2\pi$ and the clockwise inner circle contributes $-2\pi$. The total is zero as required by closedness and Stokes’ theorem on the annulus. On the disk the origin is present and the angular form is undefined there, so the smoothness hypothesis fails.
:::
::::

## Check yourself {#quiz}

```quiz

? In our half-space $x^1\le0$, what is an outward vector on the edge?
- [ ] $-\partial_1$
- [ ] The zero vector
- [x] $\partial_1$
> Increasing the first coordinate crosses out of the domain.

? What degree must $\omega$ have in Stokes’ formula on an $n$-manifold?
- [x] $n-1$
- [ ] $n$
- [ ] $n+1$
> Its exterior derivative must have top degree.

? On a compact oriented manifold with empty boundary, what is the integral of an exact top form?
- [ ] Always one
- [x] Zero
- [ ] Always the unsigned volume
> The boundary side of Stokes’ theorem is the integral over the empty set.
```
