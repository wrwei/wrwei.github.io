---
title: Surface patches and tangent planes
part: 2
minutes: 70
needs: Partial derivatives, chain rule and cross products
lead: On a globe all meridians meet at the poles. Decide whether a collapsing coordinate grid signals a singular surface or a poor choice of map.
goals:
  - Check when two parameters provide valid local coordinates
  - Identify the tangent plane using curves and partial derivatives
  - Relate graph normals, implicit gradients and orientation
---

## An actual coordinate patch {#patch}

Take a subset $S$ of $\mathbb R^3$. A **regular patch** $X:U\to S$ here maps an open region $U\subseteq\mathbb R^2$ homeomorphically onto a relatively open part of $S$. This means it is continuous, one-to-one there and has continuous inverse on its image. We also require $X$ to be smooth with

$$
X_u\times X_v\ne0.
$$

The subscripts indicate partial derivatives. Their independence gives two directions of motion. A smooth regular surface without boundary admits such patches around every point. We assume smoothness throughout to avoid counting derivatives at each step.

Why can we differentiate changes of coordinates? At any point one component of the cross product is nonzero. Project onto the other two coordinate axes. The resulting map from $U$ to the plane has a nonzero Jacobian determinant there. The inverse function theorem gives a smooth local inverse. Composing this inverse with the projection recovers $(u,v)$ smoothly on a sufficiently small patch. We use the inverse function theorem without proof.

::: example The cylinder seam
Take $X(u,v)=(\cos u,\sin u,v)$. Its cross product $(\cos u,\sin u,0)$ has unit length. For $u\in(-\pi,\pi)$ this parametrises the cylinder except the vertical seam through $(-1,0,0)$, with inverse given by a continuous angle and height. A shifted range covers the missing seam. Using all real $u$ repeats points, so the full map is only locally a patch.
```check
X=Matrix([cos(u),sin(u),v])
normal=X.diff(u).cross(X.diff(v))
same(trigsimp(normal.dot(normal)),1)
```
:::

## Velocities in the surface {#tangent}

A smooth curve on $S$ through $p=X(u_0,v_0)$ can locally be written $\gamma(t)=X(u(t),v(t))$. By the chain rule its velocity through $p$ is

$$
\dot\gamma=X_u\dot u+X_v\dot v.
$$

Conversely, every combination $aX_u+bX_v$ occurs. Take the straight path $(u_0+at,v_0+bt)$ in parameter space for small $t$. Thus the **tangent space** $T_pS$ is exactly the span of the two partial derivatives. The characterisation by velocities is independent of the chosen patch. The affine tangent plane through $p$ is $p+T_pS$.

A local unit normal is $n=(X_u\times X_v)/\|X_u\times X_v\|$. Swapping $u,v$ reverses its sign. Choosing a continuous unit normal across an entire surface gives an **orientation**. A local formula alone does not ensure compatible choices everywhere. On a sphere we may choose the outward radial normal globally.

## Implicit surfaces and graphs {#implicit}

Suppose a smooth function $f$ has $f(p)=c$ and $\nabla f(p)\ne0$. The implicit function theorem says its level set near $p$ is a graph in suitable coordinates. Along every curve on this level set the derivative of $f(\gamma(t))$ is zero. Hence $\nabla f(p)$ is perpendicular to all velocities, and the plane has equation

$$
\nabla f(p)\cdot(q-p)=0.
$$

For $z=g(x,y)$ take $f=z-g(x,y)$. Its gradient $(-g_x,-g_y,1)$ agrees with the cross product for $X(u,v)=(u,v,g(u,v))$. Its last component is always one. For other defining functions the gradient may vanish, in which case the test is inconclusive. For example, $f=z^2$ has zero gradient on the entire plane $f=0$.

::: compute Trace a shrinking coordinate grid
On the unit sphere set $X=(\sin u\cos v,\sin u\sin v,\cos u)$, where $u$ is colatitude measured from the north pole. Evaluate the magnitude of the cross product as $u$ decreases.
```python
from math import sin, cos, radians, hypot

for degrees in (90, 45, 10, 1, 0):
    u, v = radians(degrees), 0.4
    a = cos(u)*cos(v), cos(u)*sin(v), -sin(u)
    b = -sin(u)*sin(v), sin(u)*cos(v), 0
    x, y, z = a
    r, s, t = b
    size = hypot(y*t-z*s, z*r-x*t, x*s-y*r)
    print(degrees, f"{size:.6f}")
```
```output
90 1.000000
45 0.707107
10 0.173648
1 0.017452
0 0.000000
```
At zero all longitudes coincide. The upper graph $z=\sqrt{1-x^2-y^2}$ is smooth on the open unit disk and covers the north pole. Hence the degeneracy belongs to the grid.
:::

## Exercises {#exercises}

:::: exercise A plane on a saddle {#ex-3-1} ★
Find the tangent plane to $z=x^2-y^2$ at $(1,2,-3)$.
::: solution
The upward normal is proportional to $(-2,4,1)$. Thus $-2(x-1)+4(y-2)+(z+3)=0$, or $z=2x-4y+3$.
```check
same((x**2-y**2-(2*x-4*y+3)).subs({x:1,y:2}),0)
same(diff(x**2-y**2,y).subs(y,2),-4)
```
:::
::::

:::: exercise Find a velocity {#ex-3-2} ★★
Give a curve on the unit sphere through $(1,0,0)$ with initial velocity $(0,3,4)$.
::: solution
The proposed velocity is perpendicular to the radial direction. Divide it by five to obtain a second unit vector. A circle through the two directions traversed at speed five is $(\cos 5t,3\sin(5t)/5,4\sin(5t)/5)$. Differentiating at zero verifies the velocity.
```check
q=Matrix([cos(5*t),3*sin(5*t)/5,4*sin(5*t)/5])
same(trigsimp(q.dot(q)),1)
same(q.diff(t).subs(t,0).dot(Matrix([0,3,4])),25)
```
:::
::::

:::: exercise When a zero gradient hides a real problem {#ex-3-3} ★★★
Prove that the double cone $z^2=x^2+y^2$ admits no regular surface patch about its vertex.
::: solution nocheck
For each of $(1,0,1),(-1,0,1),(0,1,1)$ the line $t\mapsto tw$ with that direction $w$ lies on the cone. The three velocities through zero are independent. A regular patch would force all of them into one two-dimensional tangent space, a contradiction.
:::
::::

## Check yourself {#quiz}

```quiz

? What does a nonzero cross product of the two partial derivatives ensure?
- [ ] Global injectivity
- [x] Two independent tangent directions
- [ ] A constant normal
> A periodic parametrisation may have full rank everywhere.

? For a smooth regular level set $f=c$ with nonzero gradient, what is normal to its tangent plane?
- [x] $\nabla f$
- [ ] Every velocity along the level set
- [ ] The position vector on every surface
> By the chain rule, the gradient has zero dot product with every tangent velocity.

? What changes when we swap the two parameters?
- [ ] The tangent space
- [ ] The point set of the image
- [x] The sign of the cross product
> The cross product is antisymmetric.
```
