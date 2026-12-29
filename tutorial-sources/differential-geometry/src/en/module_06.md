---
title: Geodesics on surfaces
part: 3
minutes: 85
needs: Tangent planes, surface metrics and integration by parts
lead: An aeroplane following a great circle can pass north of both endpoints. How can a route that appears to bend on a map be straight from the surface traveller's point of view?
goals:
  - Test a geodesic by projecting acceleration
  - Relate shortest paths to stationary energy
  - Prove the spherical distance formula and locate a long detour
---

## Acceleration that the surface forces {#condition}

For a unit normal $n$ define the tangent projection $P(w)=w-(w\cdot n)n$. A smooth parametrised surface curve is a **geodesic** with affine parameter if

$$
P(\gamma'')=0.
$$

Thus acceleration is normal, possibly zero. The squared speed has derivative $2\gamma'\cdot\gamma''=0$. Every such curve has constant speed. A time change with nonconstant speed can spoil the equation even on a straight line.

For unit speed we can write $\gamma''=k_n n+k_g(n\times T)$, where $k_g$ is the signed **geodesic curvature**. These perpendicular components give $\kappa^2=k_n^2+k_g^2$. A traveller can follow a geodesic with $k_g=0$ while the space curve still bends.

::: example A helix revisited
The curve $(R\cos t,R\sin t,bt)$ on the radius-$R$ cylinder has acceleration $(-R\cos t,-R\sin t,0)$. This is normal, so the helix is a geodesic. After one turn, the vertical generator between the same endpoints has length $2\pi|b|$, strictly less than $2\pi\sqrt{R^2+b^2}$ when $R>0$. Being a geodesic alone cannot certify a global shortest path.
```check
q=Matrix([r*cos(t),r*sin(t),b*t])
same(trigsimp(q.diff(t).dot(q.diff(t))),r**2+b**2)
same(trigsimp(q.diff(t,2).dot(q.diff(t))),0)
```
:::

## Why minimisers satisfy the equation {#variation}

Fix endpoints and a time interval $[0,1]$. Write $L=\int_0^1\|\gamma'\|\,dt$ and define energy $E=\tfrac12\int_0^1\|\gamma'\|^2\,dt$. Cauchy–Schwarz gives $L^2\le 2E$, with equality at constant speed. A smooth regular length minimiser parametrised at constant speed therefore also minimises energy.

Let $c(t,\epsilon)$ be a smooth family of surface paths with the same endpoints and $c(t,0)=\gamma(t)$. Its initial variation $V=\partial_\epsilon c(t,0)$ is tangent and vanishes at the endpoints. Differentiate under the integral and integrate by parts.

$$
\begin{aligned}
E'(0)&=\int_0^1\gamma'\cdot V'\,dt\\
&=-\int_0^1\gamma''\cdot V\,dt.
\end{aligned}
$$

If acceleration is normal, every such derivative vanishes. Conversely, suppose its tangent projection is nonzero at an interior point. On a short interval in one patch we can choose $V$ equal to this projection times a nonnegative smooth bump supported there and positive near the point. To realise $V=aX_u+bX_v$, vary the coordinates by $\epsilon(a,b)$ and leave the curve unchanged elsewhere. Small variations stay in the open patch. The integral is then strictly negative, impossible at a minimum.

This proves the necessary condition and identifies geodesics with stationary paths for energy. It leaves open whether given endpoints admit a minimiser on an arbitrary surface.

## Great circles and distance {#sphere}

On a sphere of radius $R$ centred at zero, a unit-speed geodesic satisfies $\gamma''=\lambda\gamma$. Differentiating $\gamma\cdot\gamma=R^2$ twice gives $\gamma\cdot\gamma''=-1$, hence $\lambda=-1/R^2$. The unique solution starting at $p$ with unit tangent $w$ is

$$
\gamma(s)=p\cos(s/R)+Rw\sin(s/R).
$$

It traces a **great circle**, the intersection with a plane through the centre.

::: theorem Distance on the sphere
For two points $p,q$ on the sphere the shortest length among piecewise smooth paths is $R\alpha$, where $\alpha=\arccos(p\cdot q/R^2)$ lies in $[0,\pi]$.
:::
::: proof
For $0<\alpha<\pi$ take $w=(q-p\cos\alpha)/(R\sin\alpha)$. The dot product formula for $\alpha$ makes $w$ a unit vector perpendicular to $p$. The great-circle solution reaches $q$ at $s=R\alpha$. For antipodes any unit tangent gives a semicircle, and for identical points use a constant path. To bound every competing path $\eta$ starting at $p$, write $f=p\cdot\eta/R^2$. Since $\eta'\perp\eta$, only $p-f\eta$ contributes to $f'$. Its norm is $R\sqrt{1-f^2}$, so

$$
|f'|\le\sqrt{1-f^2}\,\|\eta'\|/R.
$$

Avoid the derivative singularities of arccosine at the endpoints by using $\arccos(cf)$ for $0<c<1$. Its derivative in absolute value is at most $\|\eta'\|/R$ since $c^2(1-f^2)\le 1-c^2 f^2$. Integrate on each smooth piece and sum. Let $c$ increase to one. Continuity gives $\alpha\le L(\eta)/R$.
:::

::: compute Compare two routes at the same latitude
On a unit sphere choose two points at colatitude $u$ separated by a quarter turn of longitude. Their dot product is $\cos^2 u$. Compare the great-circle distance with the length of a quarter turn along the parallel.
```python
from math import acos, cos, sin, pi, radians

for colat in (15, 30, 45, 60, 90):
    u = radians(colat)
    shortest = acos(cos(u)**2)
    parallel = pi * sin(u) / 2
    print(colat, f"{shortest:.5f}", f"{parallel:.5f}")
```
```output
15 0.36810 0.40655
30 0.72273 0.78540
45 1.04720 1.11072
60 1.31812 1.36035
90 1.57080 1.57080
```
At a colatitude of $90^\circ$ the parallel is the equator, itself a great circle.
:::

## Exercises {#exercises}

:::: exercise The long arc {#ex-6-1} ★
On the sphere of radius three, two points make a central angle $\pi/3$. Compare the two great-circle arcs.
::: solution
The short arc has length $3\pi/3=\pi$. The other has length $3(2\pi-\pi/3)=5\pi$. Both are geodesics at constant speed, but only the short one minimises length.
```check
same(3*(2*pi-pi/3),5*pi)
```
:::
::::

:::: exercise Is a parallel straight? {#ex-6-2} ★★
Test a parallel $0<u<\pi$ on the unit sphere, travelled with longitude $t$, for the geodesic equation.
::: solution
Acceleration is $(-\sin u\cos t,-\sin u\sin t,0)$. It is nonzero and parallel to the radial normal exactly when $\cos u=0$. Thus only the equator qualifies.
```check
p=Matrix([sin(u)*cos(t),sin(u)*sin(t),cos(u)])
same(trigsimp(p.diff(t,2).dot(p.diff(u))),-sin(u)*cos(u))
```
:::
::::

:::: exercise A missing point {#ex-6-3} ★★★
In the plane minus the origin, do $(-1,0)$ and $(1,0)$ admit a shortest piecewise smooth path?
::: solution nocheck
Any path crosses $x=0$ at $(0,y)$ with $y\ne0$. Its two parts have total length at least $2\sqrt{1+y^2}>2$. Broken lines through $(0,\epsilon)$ for $\epsilon>0$ have lengths approaching two. The infimum is two and is never attained.
:::
::::

## Check yourself {#quiz}

```quiz

? What must vanish for an affinely parametrised geodesic?
- [ ] Normal acceleration
- [x] Tangential projection of acceleration
- [ ] Space curvature
> The surface may require a normal acceleration.

? How many shortest semicircles join antipodes on a sphere?
- [ ] Exactly two
- [ ] Exactly one
- [x] Infinitely many
> Every plane through their common diameter gives two.

? When does $L^2=2E$ hold on $[0,1]$ for a smooth path?
- [x] At constant speed
- [ ] Only on a plane
- [ ] Only for closed paths
> Equality in Cauchy–Schwarz here means the speed is constant.
```
