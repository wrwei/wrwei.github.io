---
title: Curvature and area on the sphere
part: 3
minutes: 90
needs: Spherical distance, Gaussian curvature and parallel transport
lead: A triangle with three right angles fits on a globe. Use its sides and angles to measure area, predict a transported arrow's final direction and explain why flat maps must distort distances.
goals:
  - Prove the spherical excess formula by counting lunes
  - Identify the return angle around a geodesic triangle
  - Connect total curvature to Euler characteristic on a triangulated sphere
---

## Choose the triangle carefully {#triangle}

On a sphere of radius $R>0$ centred at zero, choose three points with linearly independent position vectors. Join them by the shorter great-circle arcs. We use the convex spherical triangle enclosed by these arcs. Equivalently, take the part of the sphere consisting of nonnegative linear combinations of the three position vectors. It lies in an open hemisphere. Indeed, choose a linear functional taking the value one on each of the three basis vectors. It is strictly positive on this triangle.

The interior angles $A,B,C$ lie in $(0,\pi)$ and are measured between tangent rays at the vertices, in radians. First divide the vertex vectors by $R$ to work on the unit sphere. At a vertex $p$ project the position vector of a neighbour $q$ onto the tangent space at $p$ to obtain the direction of the shorter arc.

$$
w_q=q-(p\cdot q)p.
$$

It is nonzero under our hypotheses. Normalising two such projections and taking the arccosine of their dot product gives the interior angle.

## Count three lunes {#excess}

A **lune** is bounded by two semicircles joining opposite poles. Rotating these poles to the vertical axis turns the lune into a strip of longitudes of width $A$. Integrating $R^2\sin u$ over the full colatitude range and that longitude interval gives area $2R^2 A$.

::: theorem Girard's formula
For the triangle above of area $\Delta$,

$$
A+B+C-\pi=\frac{\Delta}{R^2}.
$$
:::
::: proof
Use the three linearly independent vertex vectors as a basis. Each point on the sphere has three coordinates in this basis. The planes of the great circles occur where one coordinate vanishes. Disregard these boundaries, which have zero area. The sign pattern $(+,+,+)$ describes the interior of our triangle.

At each vertex take the lune containing the triangle between its two incident great circles. In the interior of the lune at the first vertex the second and third coordinates are positive, while the first can have either sign. The other two lunes work cyclically. Their summed areas count the triangle three times and each region with exactly two positive coordinates once.

The four regions with at least two positives have total area $2\pi R^2$ because the antipodal map pairs them with the other four. The sum of the three lune areas counts exactly two extra copies of the triangle. Thus

$$
2R^2(A+B+C)=2\pi R^2+2\Delta.
$$

Divide both sides by $2R^2$ and subtract $\pi$ to obtain the formula.
:::

## What a returning arrow records {#return}

Travel around the triangle with its interior on the left and use the outward orientation. Each side is a geodesic, so the angle from its unit tangent to a parallel arrow stays fixed along that side. At a corner with interior angle $A$, the forward tangent turns left by $\pi-A$. The parallel arrow is carried through unchanged, so its angle relative to the tangent decreases by $\pi-A$.

After the three corners the reference tangent has returned to the starting one. Hence the arrow has rotated, modulo $2\pi$, by

$$
\begin{aligned}
A+B+C-3\pi&\equiv A+B+C-\pi\\
&=\Delta/R^2=\int_T K\,dA.
\end{aligned}
$$

Here $T$ is the triangle and $K=1/R^2$. For an octant all three angles are $\pi/2$. The excess is $\pi/2$, matching the [direct transport](module_07_EN.html#ex-7-3). Our proofs establish this relation for these spherical triangles and, in Module 7, for circular caps on the unit sphere.

A smooth local isometry to a plane would preserve the metric and hence the [transport equations](module_07_EN.html#intrinsic). In the plane every parallel arrow is constant. Any open patch contains a spherical cap of angular radius strictly less than $\pi/2$. Its interior contains three points with independent position vectors and their whole triangle. Indeed for a unit cap axis $n$ and angular radius $\delta$, the inequality $n\cdot p>\|p\|\cos\delta$ persists under positive combinations by the triangle inequality. The resulting triangle has positive area smaller than a hemisphere, so its return angle is nonzero modulo $2\pi$. This contradiction rules out even a local flattening that preserves all tangent lengths.

## Project — triangulate the whole sphere {#project}

Suppose a finite collection of the triangles above covers the sphere edge to edge with disjoint interiors and no hanging vertices. Let $V,E,F$ count vertices, edges and triangular faces. Interior angles around each vertex sum to $2\pi$, and every edge belongs to exactly two triangles. Summing the excess over the faces gives

$$
\begin{aligned}
\int_{S_R^2} K\,dA &= 2\pi V-\pi F\\
&=2\pi(V-E+F).
\end{aligned}
$$

The second equality uses $3F=2E$. The left side is $4\pi$ by the sphere area formula, so $V-E+F=2$. This is the sphere case of the relation between total curvature and Euler characteristic. The general Gauss–Bonnet theorem for smooth closed surfaces is a deeper result beyond this calculation.

::: compute A tetrahedron projected onto a sphere
The four listed vertices, after normalisation, form a regular tetrahedron containing zero in its interior. Radial projection of its faces gives four spherical triangles. Compute every corner from tangent projections and sum the excesses.
```python
from itertools import combinations
from math import acos, hypot, pi

def unit(v):
    return tuple(x / hypot(*v) for x in v)

def dot(p, q):
    return sum(x*y for x, y in zip(p, q))

def towards(p, q):
    d = dot(p, q)
    return unit([y-d*x for x, y in zip(p, q)])

def angle(p, q, r):
    c = dot(towards(p, q), towards(p, r))
    return acos(max(-1, min(1, c)))

points = [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)]
total = 0
for a, b, c in combinations(map(unit, points), 3):
    area = angle(a, b, c) + angle(b, c, a) + angle(c, a, b) - pi
    total += area
    print(f"{area/pi:.6f}")
print("total / pi", f"{total/pi:.6f}")
```
```output
1.000000
1.000000
1.000000
1.000000
total / pi 4.000000
```
Clamp the computed cosine to the interval $[-1,1]$ to absorb small rounding errors. Explain the equal areas by symmetry. Then replace the first vertex by $(2,1,1)$. The origin stays inside because the new vector plus the second vector plus $3/2$ times each of the last two gives zero. Normalising only changes the positive weights. Predict the total before rerunning.
:::

## Exercises {#exercises}

:::: exercise Read an area {#ex-8-1} ★
A spherical triangle on a sphere of radius two has angles $\pi/2,\pi/2,\pi/3$. Find its area.
::: solution
The excess is $\pi/3$. Multiplying by the squared radius gives $4\pi/3$. After a suitable rotation it occupies one sixth of the upper hemisphere, bounded by two meridians and the equator.
```check
same(4*(pi/2+pi/2+pi/3-pi),4*pi/3)
```
:::
::::

:::: exercise Recover the scale {#ex-8-2} ★★
A small spherical triangle of area $3$ has angle sum $\pi+1/12$. Determine the radius and the positive return angle.
::: solution
The excess is $1/12$ radian. Thus $R^2=3/(1/12)=36$ and $R=6$. The rotation is $1/12$ radian modulo a full turn.
```check
same(sqrt(3/Rational(1,12)),6)
```
:::
::::

:::: exercise Predict one tetrahedral corner {#ex-8-3} ★★★
Show directly from dot products that every angle in the projected regular tetrahedron is $2\pi/3$.
::: solution
Distinct unit vertices have dot product $d=-1/3$. At $p$, the projections of $q,r$ have squared lengths $1-d^2$ and dot product $d-d^2$. The cosine of the angle is $(d-d^2)/(1-d^2)=d/(1+d)=-1/2$. The angle is $2\pi/3$ and each excess is $\pi$.
```check
d=-Rational(1,3)
same(acos((d-d**2)/(1-d**2)),2*pi/3)
same(3*(2*pi/3)-pi,pi)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What is the area of a lune of angle $A$ on the unit sphere?
- [ ] $A$
- [x] $2A$
- [ ] $A^2$
> It occupies the fraction $A/(2\pi)$ of the sphere.

? If a sphere and triangle are enlarged by a factor of two, what happens to the excess?
- [x] It stays fixed
- [ ] It doubles
- [ ] It quadruples
> The area and squared radius change by the same factor.

? Why does $3F=2E$ hold in this triangulation?
- [ ] Every vertex has three edges
- [ ] All triangles are congruent
- [x] Each triangle has three edges and each edge belongs to two triangles
> Count incidences between faces and edges in two ways.
```
