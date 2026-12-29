---
title: Periods and de Rham cohomology
part: 3
minutes: 90
needs: Modules 2–4 and polar coordinates
lead: Local differentiation misses an entire circulation around a puncture. One loop integral recovers precisely the missing number on the punctured plane.
goals:
  - Define de Rham cohomology and its pairing with cycles
  - Classify all closed one-forms on the punctured plane modulo exact forms
  - Detect a higher-degree obstruction by a spherical flux integral
---

## What can periods distinguish? {#class}

Write $\Omega^k(U)$ for smooth $k$-forms on an open set $U$. Since $d^2=0$, every exact form lies in the kernel of $d$. The **de Rham cohomology** in degree $k$ is the real vector space
$$
H^k_{\rm dR}(U)=
\frac{\ker(d:\Omega^k(U)\to\Omega^{k+1}(U))}
     {d\Omega^{k-1}(U)} .
$$
Take the denominator to be zero in degree zero. Two closed forms define the same class $[\omega]$ when their difference is exact. On a nonempty connected open set a function with zero differential is locally constant and hence constant, giving $H^0_{\rm dR}(U)\cong\R$. On a star-shaped open set the cohomology groups in all positive degrees vanish by Module 4.

For a closed form $\omega$ and a cycle $C$ of the same degree, the period $\int_C\omega$ is unchanged when $\omega$ is replaced by $\omega+d\eta$. It is also unchanged if we replace $C$ by $C+\partial B$ since $\int_{\partial B}\omega=\int_Bd\omega=0$. Thus integration pairs classes of closed forms with cycles modulo boundaries. We will compute a particular case directly.

## The missing angular measurement {#angle}

On $U=\R^2\setminus\{0\}$ set
$$
\tau=\frac{-y\,dx+x\,dy}{2\pi(x^2+y^2)}.
$$
The polar map $p(r,t)=(r\cos t,r\sin t)$ on $(0,\infty)\times\R$ has determinant $r>0$. Substitution gives $p^*\tau=dt/(2\pi)$. It follows that $\tau$ is closed because its derivative pulls back to zero and the map has a smooth local inverse at every preimage. A counterclockwise circle about zero integrates $\tau$ to one. Hence $\tau$ is not exact.

For any piecewise smooth closed curve avoiding zero, choose an angle continuously along the parameter interval by using local angle branches and adding multiples of $2\pi$ on successive overlapping pieces. A finite subdivision suffices by compactness and uniform continuity of the normalised curve. The final angle differs from the first by $2\pi m$ for an integer $m$. Thus the integral of $\tau$ equals $m$, the [winding number](../algebraic-topology/module_03_EN.html).

## A complete calculation in degree one {#classification}

::: theorem A period and a potential
If $\omega$ is a smooth closed one-form on $U$ and $\Gamma$ is its integral around the counterclockwise unit circle, then
$$
\omega=df+\Gamma\tau
$$
for a smooth single-valued $f$ on $U$, unique up to a constant. Hence $H^1_{\rm dR}(U)\cong\R$ via the unit circle period.
:::

::: proof
The half-plane $(0,\infty)\times\R$ is convex. Its closed form $p^*\omega$ has a primitive $g(r,t)$ by Module 4. Periodicity of the pullback implies that $g(r,t+2\pi)-g(r,t)$ has zero differential. Connectedness makes the difference constant. Evaluating it at $(1,0)$ and integrating along the angle gives $\Gamma$.

Now $g(r,t)-\Gamma t/(2\pi)$ is periodic. It gives a well-defined smooth function $f$ of $(x,y)$ because all choices of angle differ by integer turns and smooth branches exist locally. Its differential pulls back to $p^*(\omega-\Gamma\tau)$, so equality holds on $U$ by local inversion. The period forces the coefficient of $\tau$, and two possible functions $f$ differ by a constant. Every real number is realised by a multiple of $\tau$, proving the isomorphism.
:::

A closed one-form on this domain has integral $m\Gamma$ on any loop of winding number $m$. The proof also works on an open circular annulus centred at the origin with a concentric reference circle inside it, since the allowed radii form an interval.

## A source detected by a sphere {#sphere}

On $\R^3\setminus\{0\}$ let $r=\sqrt{x^2+y^2+z^2}$ and take the flux form
$$
\Omega=\frac{x\,dy\wedge dz+y\,dz\wedge dx+z\,dx\wedge dy}{4\pi r^3}.
$$
The divergence coefficient is $(3r^{-3}-3r^2r^{-5})/(4\pi)=0$. On a sphere of radius $R>0$ centred at the origin the field has outward component $1/(4\pi R^2)$. With parameters ordered as colatitude $\theta$ followed by longitude $\varphi$, the outward area factor is $R^2\sin\theta$, so the pullback coefficient is $\sin\theta/(4\pi)$. Integrating over $[0,\pi]\times[0,2\pi]$ gives one.

Were $\Omega=d\eta$, the integral would vanish by cubical Stokes. The two meridians in the boundary of the parameter rectangle coincide with opposite signs, and each polar edge collapses to a point so integrates a one-form to zero. Therefore $[\Omega]\ne0$ in degree two. The filled ball contains the missing point, so applying Stokes to that ball with $\Omega$ would violate the domain assumption.

::: compute Integrate a period without choosing a global angle
A straight edge from $a$ to $b$ avoiding zero sweeps a signed angle of magnitude less than $\pi$. Use the two-argument arctangent of determinant and dot product. Add a potential difference and compare two polygons.
```python
from math import atan2, pi, fsum

def edge(a, b):
    x,y = a
    X,Y = b
    turn = atan2(x*Y-y*X, x*X+y*Y)/(2*pi)
    return X*Y-x*y + 3*turn

for offset in (0, 3):
    box = [(offset+x,y) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for points in (box,box[::-1]):
        s = fsum(edge(a,b) for a,b in zip(points,points[1:]+points[:1]))
        print(offset, round(s,10) or 0)
```
```output
0 3.0
0 -3.0
3 0
3 0
```
To see why a straight segment avoiding zero stays in one angular branch, let $z$ be its closest point to zero. For every point $p$ on the segment, the squared length of $z+t(p-z)$ has a minimum at $t=0$ over $[0,1]$. Its right derivative gives $z\cdot p\ge\norm z^2>0$. Thus the whole segment lies in one open half-plane, with angular range strictly less than $\pi$ by compactness. An edge through the origin must be excluded since the form is undefined there.
:::

## Exercises {#exercises}

:::: exercise Split a closed form {#ex-5-1} ★
On $U$ find the period and potential part of $\omega=2x\,dx+2y\,dy-5\tau$.
::: solution
The polynomial part is $d(x^2+y^2)$ and has zero period, so $\Gamma=-5$. A clockwise loop once around the origin gives $5$.
```check
same(diff(x**2+y**2,x),2*x)
same(diff(x**2+y**2,y),2*y)
```
:::
::::

:::: exercise A variable swirl {#ex-5-2} ★★
For smooth $h$ on $(0,\infty)$, when is $h(r)\tau$ closed on the punctured plane?
::: solution nocheck
The polar pullback has derivative $h'(r)\,dr\wedge dt/(2\pi)$. Local invertibility gives closedness exactly when $h'=0$, so $h$ is constant. The only exact case is the zero constant by the period test.
:::
::::

:::: exercise Two punctures {#ex-5-3} ★★★
Remove distinct points $a,b$ from the plane. Prove that the translates $\tau_a,\tau_b$ centred at these points give linearly independent classes.
::: solution nocheck
Take disjoint small disks centred at the punctures. On the first boundary the periods are one and zero. Indeed $\tau_b$ is defined and closed on a larger disk containing the first closed disk but missing $b$, so it has a primitive there. The other boundary reverses the roles. An exact linear combination would have both periods zero, forcing both coefficients to vanish. This proves independence without claiming spanning.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity survives adding a global differential to a closed one-form?
- [ ] Every coefficient
- [x] Every loop integral
- [ ] Every open path integral
> Endpoint terms cancel on a loop.

? Why does subtracting $\Gamma t/(2\pi)$ allow the primitive to descend?
- [ ] The radius becomes constant.
- [ ] The angular coordinate becomes unique.
- [x] The result is periodic in the lifted angle.
> Changing the angle by a full turn leaves the value unchanged.

? What does the unit spherical flux establish about $\Omega$?
- [x] Its degree-two class is nonzero.
- [ ] It is exact outside zero.
- [ ] It is smooth on the entire filled ball.
> An exact flux form would have zero integral on this sphere.
```
