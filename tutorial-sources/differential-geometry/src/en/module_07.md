---
title: Parallel transport
part: 3
minutes: 85
needs: Geodesics, tangent projection and linear differential equations
lead: Walk around a triangle on Earth, carrying an arrow without turning it in the tangent plane. When you get back the arrow may face a new direction. Trace the arrow around a triangle and then compare a circular route.
goals:
  - Differentiate a tangent field along a curve
  - Show that parallel transport preserves dot products
  - Compute the return rotation around a spherical cap
---

## Keeping an arrow parallel {#parallel}

A differentiable tangent field along a smooth path $\gamma$ assigns a vector $V(t)\in T_{\gamma(t)}S$ to each time. Its ordinary derivative may point out of the surface. Define its **covariant derivative** along the path by projecting back to the tangent plane.

$$
\nabla_t V=P(V')=V'-(V'\cdot n)n.
$$

A field is **parallel** when $\nabla_t V=0$. A geodesic has parallel velocity by definition. For an arbitrary path, parallel transport asks for a parallel field with a prescribed initial tangent vector. It depends on the path.

A parallel field has $V'$ normal. Differentiating $V\cdot n=0$ determines this normal component and gives the linear equation

$$
V'=-(V\cdot n')n.
$$

Conversely, every solution starting tangent stays tangent because $(V\cdot n)'=0$. The existence and uniqueness theorem for linear differential equations gives exactly one solution along a smooth segment. Replacing $n$ by $-n$ leaves the equation unchanged. Use successive patches as needed. Along a piecewise smooth path carry the final arrow of each piece into the next piece unchanged at the corner.

For parallel fields $V,W$, the derivative of $V\cdot W$ is $V'\cdot W+V\cdot W'=0$, since each derivative is normal. Lengths and angles are preserved. An arrow can still return rotated relative to its original direction. The rotation obtained around a closed path on an oriented surface is called its **holonomy**. Orientation is preserved because an ordered orthonormal pair stays orthonormal and varies continuously.

## Can an observer on the surface calculate it? {#intrinsic}

Write $x^1=u,x^2=v$, $X_i=\partial_i X$ and $g_{ij}=X_i\cdot X_j$. Expand $V=V^1X_1+V^2X_2$. Parallelism is equivalent to $V'\cdot X_k=0$ for both $k=1,2$. The product rule gives

$$
0=\sum_i (V^i)'g_{ik}
+\sum_{i,j} V^i(x^j)'(X_{ij}\cdot X_k).
$$

Each sum runs over the two coordinates. Even the second derivatives appearing here can be handled using only the metric. Differentiate $g_{jk},g_{ik},g_{ij}$ in directions $i,j,k$ respectively, add the first two and subtract the third. Mixed partials agree, so the terms cancel in pairs except for two copies of the desired dot product.

$$
2X_{ij}\cdot X_k
=\partial_i g_{jk}+\partial_j g_{ik}-\partial_k g_{ij}.
$$

Thus the transport equations depend on the metric and its first derivatives. On an unrolled cylinder in distance coordinates the metric is constant. The coordinate components of a parallel vector remain constant even as its ambient direction changes.

## A full turn around a parallel of latitude {#latitude}

On the unit sphere with the outward orientation, use fixed colatitude $0<u<\pi$ and longitude $v$ increasing eastward. Use the orthonormal frame pointing south and east.

$$
\begin{aligned}
e_1&=(\cos u\cos v,\cos u\sin v,-\sin u),\\
e_2&=(-\sin v,\cos v,0).
\end{aligned}
$$

With $v$ as parameter, $e_1'=\cos u\,e_2$. The tangent projection of $e_2'$ is $-\cos u\,e_1$ by orthogonality. Write a unit arrow as $V=\cos\theta\,e_1+\sin\theta\,e_2$. Differentiating and projecting gives

$$
\nabla_v V=(\theta'+\cos u)(-\sin\theta\,e_1+\cos\theta\,e_2).
$$

Parallelism requires $\theta'=-\cos u$. The frame returns to itself after one circuit, so the return angle is $-2\pi\cos u$ modulo $2\pi$. Adding one full turn gives $2\pi(1-\cos u)$, exactly the unit [cap area](module_04_EN.html#cap). This calculation covers a particular family of loops.

::: widget name=latitude-transport
Start pointing south. Set colatitude $u=60^\circ$ and move east by $180^\circ$ of longitude. Predict the arrow relative to the local frame, then finish the circuit. Repeat at $u=120^\circ$ or reverse the direction of travel. The plot shows the continuous angle. On the dial south points right and east points up, matching the oriented basis. For the full loop, use the area of the northern cap on the unit sphere as the rotation angle in radians, then convert that angle to degrees, using a negative sign for westward travel.
:::

At $u=60^\circ$ we have $\cos u=1/2$. Half a turn eastward changes the angle to $-90^\circ$, so the arrow points west. After a full turn the angle is $-180^\circ$, the same direction as $180^\circ$. At $u=120^\circ$ both changes reverse sign. The full-loop result agrees modulo one turn but the halfway arrow points east. For an open path this is a comparison with the local frame. Only a closed loop brings the arrow back to the original tangent plane at the original point.

::: compute Parallel transport by repeated projection
At each new point project the old arrow to the new tangent plane and normalise. For a small longitude step $h$, the new normal is $n+hn'+O(h^2)$. Since $V\cdot n=0$, projection changes the arrow by $-h(V\cdot n')n+O(h^2)$, matching the differential equation to first order.
```python
from math import pi, cos, sin, hypot, atan2

def dot(a, b):
    return sum(x*y for x, y in zip(a, b))

u = pi / 4
south, east = (cos(u), 0, -sin(u)), (0, 1, 0)
for steps in (16, 64, 256, 1024):
    arrow = south
    for j in range(1, steps+1):
        v = 2*pi*j/steps
        n = sin(u)*cos(v), sin(u)*sin(v), cos(u)
        d = dot(arrow, n)
        p = [x-d*y for x, y in zip(arrow, n)]
        length = hypot(*p)
        arrow = [x/length for x in p]
    angle = atan2(dot(arrow, east), dot(arrow, south))
    print(steps, f"{angle:.6f}")
print("cap", f"{2*pi*(1-cos(u)):.6f}")
```
```output
16 1.886362
64 1.855223
256 1.844257
1024 1.841305
cap 1.840302
```
The angle returned by atan2 lies between $-\pi$ and $\pi$. When trying other colatitudes, compare angles modulo a full turn.
:::

## Exercises {#exercises}

:::: exercise Follow the equator {#ex-7-1} ★
On the unit equator $\gamma(t)=(\cos t,\sin t,0)$ transport the upward arrow $(0,0,1)$.
::: solution nocheck
The constant arrow is tangent since it is perpendicular to every radial normal on the equator. Its derivative is zero, so uniqueness gives this constant field as the transport.
:::
::::

:::: exercise Reverse a loop {#ex-7-2} ★★
Transport once eastward along colatitude $\pi/3$ and then once westward along the same parallel. Report each rotation and their composition.
::: solution
For the first loop $\Delta\theta=-2\pi\cos(\pi/3)=-\pi$. The second has longitude change $-2\pi$, giving $+\pi$. Their sum is zero. In general reversing the path gives the inverse transport by uniqueness.
```check
same(-2*pi*cos(pi/3),-pi)
```
:::
::::

:::: exercise Three quarter-circles {#ex-7-3} ★★★
On the unit sphere follow the short arcs from the positive $x$-axis point to the positive $y$-axis point, then to the north pole, then back. Start with the arrow $e_y$ at $e_x$. What returns?
::: solution nocheck
Along the first arc the arrow is the unit tangent to a geodesic, so it arrives as $-e_x$. Along the second arc in the $yz$-plane that arrow is constant and tangent. The last arc starts with velocity $e_x$ at $e_z$ and ends with velocity $-e_z$ at $e_x$. Our arrow is its negative throughout, hence returns as $e_z$. At $e_x$ the rotation from $e_y$ to $e_z$ is a positive right angle.
:::
::::

## Check yourself {#quiz}

```quiz

? What characterises a parallel field along a surface path?
- [ ] Its ordinary derivative must be zero
- [x] Its covariant derivative is zero
- [ ] Its direction equals the path velocity
> Tangent projection removes the normal component of the ordinary derivative.

? Which data determine parallel transport in a coordinate patch, given a path and initial vector?
- [ ] The initial normal alone
- [ ] The total length alone
- [x] The metric and its first derivatives along the path
> The inner products involving second derivatives of the patch reduce to metric derivatives.

? What happens to the angle between two vectors as you transport them in parallel along the same path?
- [x] It stays constant for nonzero vectors
- [ ] It increases by the cap area
- [ ] It becomes zero
> Dot products and lengths are preserved.
```
