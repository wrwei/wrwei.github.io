---
title: Orientation and integration
part: 3
minutes: 90
needs: Coordinate transitions, pullbacks and change of variables
lead: Two coordinate maps can agree on the size of a patch and disagree on its sign. Choose an orientation, patch local integrals together and compute the signed area of the unit sphere.
goals:
  - Check orientability using coordinate changes or a top form
  - Justify the integral of a compactly supported top form
  - Integrate a sphere area form by stereographic projection
---

## Make the sign consistent {#orientation}

In a real vector space of positive dimension, ordered bases fall into two classes according to the sign of the change-of-basis determinant. An **orientation** selects one class as positive. On an $n$-manifold we require the choice to vary continuously. Equivalently one can choose a covering atlas whose transition determinants are everywhere positive. The coordinate bases of these charts then define a consistent choice.

A nowhere-vanishing top form $\Omega$ specifies an orientation by declaring a basis $v_1,\ldots,v_n$ positive if $\Omega(v_1,\ldots,v_n)>0$. Its sign on a local coordinate basis varies continuously and cannot change on a connected chart. If the sign is negative, reverse one coordinate.

The two stereographic charts of [Module 1](module_01_EN.html#ex-1-3) have a negative transition determinant. Reversing one coordinate in just one of them makes the determinant positive. A sign mismatch in a particular atlas alone is insufficient to prove nonorientability.

For comparison, form an open Möbius band from $\mathbb R\times(-1,1)$ by identifying $(t,s)$ with $(t+1,-s)$ and iterating this relation in both directions. Give the band the quotient topology. The projection is open since the preimage of the image of an open set is a union of its translates under the identification. Thus images of a countable base form a base. To separate two distinct classes, first compare their $t$ coordinates modulo one. If these differ, use disjoint short intervals modulo one. If they agree, choose representatives with equal $t$ and separate their $s$ values inside a strip of horizontal width less than one. Projection is injective there. These strips give charts by inverting the restricted projection, with transitions locally of the form $(t,s)\mapsto(t+k,(-1)^k s)$ for fixed integer $k$. Any orientation would pull back to a continuous orientation on the connected strip and thus have constant sign there. The identification would have to preserve that sign because the projection takes identified points to the same point. Its determinant is $-1$, a contradiction.

## One chart, then many {#integral}

The **support** of a form is the closure of the points where it is nonzero. Suppose a smooth $n$-form $\omega$ has compact support contained in a single positive chart $x:U\to V$. If

$$
(x^{-1})^*\omega=f(u)\,du^1\wedge\cdots\wedge du^n,
$$

define $\int_M\omega=\int_V f(u)\,d^n u$, the ordinary signed integral of $f$. On changing positive coordinates to $v$, the pulled-back coefficient becomes $f(u(v))\det(Du/Dv)$. The determinant is positive, so the Euclidean change of variables theorem gives the same integral. A negatively oriented parametrisation would introduce a minus sign.

For general compact support $K$ we need smooth nonnegative functions $\rho_i$ supported compactly in positive chart domains, with $\sum_i\rho_i=1$ near $K$. This is a finite **partition of unity** near $K$.

Here is a construction. For each point of $K$ choose a chart ball whose closure lies inside the chart. Use a smooth bump positive on the ball and zero outside, then extend by zero on $M$. In coordinates one may use

$$
b(u)=
\begin{cases}
\exp(-1/s)&s>0,\\
0&s\le0,
\end{cases}
\qquad s=R^2-\|u-a\|^2.
$$

Write $b(u)=h(s(u))$. For $s>0$, each derivative of the one-variable function $h$ is $\exp(-1/s)$ times a polynomial in $1/s$, so it tends to zero as $s$ decreases to zero. The extension by zero is smooth, and composing with $s(u)$ preserves smoothness. Compactness selects finitely many balls covering $K$. Their bumps $b_i$ have sum $B$ positive on $K$. For nonempty $K$ choose $0<\epsilon<\min_K B$. Use a smooth cutoff $\eta$ zero for $B\le\epsilon/2$ and one for $B\ge\epsilon$. One choice as a function of a real variable $t$ uses the same function $h$.

$$
\eta(t)=\frac{h(t-\epsilon/2)}
{h(t-\epsilon/2)+h(\epsilon-t)}.
$$

Set $\rho_i=b_i\eta(B)/B$ where $B>0$ and zero elsewhere. These functions are smooth because the cutoff vanishes near $B=0$. Now define the integral as the sum of the single-chart integrals of $\rho_i\omega$. For another such partition $\sigma_j$, insert $\sum_j\sigma_j$ into each summand. The pieces $\rho_i\sigma_j\omega$ are supported in overlaps and have equal integrals in either chart. Summing in the other order gives the second definition. If the support is empty, the form vanishes everywhere and its integral is zero.

## A global area form on a sphere {#sphere}

Give the unit sphere its outward orientation. Define $\Omega_p(v,w)=p\cdot(v\times w)$. This is smooth and alternating, and it is positive on an orthonormal pair whose cross product points outwards. The inverse south projection is

$$
X(u,v)=\frac{(2u,2v,1-u^2-v^2)}{1+u^2+v^2}.
$$

Put $D=1+u^2+v^2$. Differentiation gives $X_u\cdot X_v=0$ and $\|X_u\|=\|X_v\|=2/D$. The cross product points outwards at $(0,0)$, hence everywhere by continuity on the connected plane. Thus $X^*\Omega=(4/D^2)\,du\wedge dv$. The omitted south pole has measure zero in a chart. Integrate by exhausting the plane with disks and taking the limit.

$$
\int_{S^2}\Omega
=2\pi\int_0^\infty\frac{4r}{(1+r^2)^2}\,dr
=4\pi.
$$

::: compute Track the omitted cap
The disk of radius $R$ captures a fraction $R^2/(1+R^2)$ of the total area by the radial integral. Estimate the fraction using midpoint quadrature and compare with the exact formula.
```python
n = 1000
for R in (1, 2, 5, 10):
    h = R/n
    radii = ((j+0.5)*h for j in range(n))
    estimate = sum(2*r*h/(1+r*r)**2 for r in radii)
    print(R, f"{estimate:.7f}", f"{R*R/(1+R*R):.7f}")
```
```output
1 0.5000001 0.5000000
2 0.8000004 0.8000000
5 0.9615406 0.9615385
10 0.9901073 0.9900990
```
Increasing the radius with a fixed number of intervals also increases the step size. Distinguish the omitted cap from numerical integration error.
:::

## Exercises {#exercises}

:::: exercise Reverse one coordinate {#ex-7-1} ★
For $F(u,v)=(v,2u)$ compute $F^*(dx\wedge dy)$ and compare with the unsigned area factor.
::: solution
Pullback gives $dv\wedge2\,du=-2\,du\wedge dv$. The determinant is negative, so orientation reverses. Unsigned area is multiplied by two.
```check
same(Matrix([v,2*u]).jacobian([u,v]).det(),-2)
```
:::
::::

:::: exercise Verify the area coefficient {#ex-7-2} ★★
Use the inverse south projection to check $\Omega(X_u,X_v)$ on the axis $v=0$.
::: solution
On the axis, $D=1+u^2$, $X_u=(2(1-u^2),0,-4u)/D^2$ and $X_v=(0,2,0)/D$. Their cross product equals $4X/D^2$. Taking its dot product with the unit vector $X$ gives $4/D^2$.
```check
D=1+u*u+v*v
X=Matrix([2*u,2*v,2-D])/D
same(factor(X.dot(X.diff(u).cross(X.diff(v)))),4/D**2)
same(factor(X.diff(u).dot(X.diff(v))),0)
```
:::
::::

:::: exercise A shrinking support {#ex-7-3} ★★★
Why can a bump defined on a chart and supported inside a compact subset of that chart be extended by zero smoothly to $M$?
::: solution nocheck
The compact subset is closed in the Hausdorff space $M$. Every point outside the chart therefore lies in the open complement of this compact set. The extended function is identically zero there. Inside the chart smoothness holds by assumption, so smoothness is local everywhere.
:::
::::

## Check yourself {#quiz}

```quiz

? What determinant sign relates two positive charts?
- [ ] Negative
- [x] Positive
- [ ] Zero
> Both coordinate bases represent the chosen orientation.

? Why introduce a partition of unity?
- [x] To split a global form into chart-supported pieces
- [ ] To force every manifold to be orientable
- [ ] To eliminate all coordinate changes
> The weights sum to one near the support.

? What fraction of the unit sphere is covered by the inverse south projection of the unit disk?
- [ ] One quarter
- [ ] The entire sphere
- [x] One half
> The boundary circle maps to the equator.
```
