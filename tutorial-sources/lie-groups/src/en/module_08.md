---
title: Rigid motions and screw axes
part: 3
minutes: 95
needs: Axis-angle rotations, exponential curves and the adjoint action
lead: A door swings about its hinges and a screw turns about its axis. In each case the axis can miss the origin. Find the axis from an instantaneous velocity field and recover a complete finite motion.
goals:
  - Compose and invert rigid motions in homogeneous coordinates
  - Recover the axis and pitch of a constant generator
  - Prove that every proper rigid motion in three dimensions is an exponential
---

## Rotations and translations together {#group}

A proper rigid motion of three-space has the form $x\mapsto Rx+p$ with $R\in SO(3)$ and $p\in\mathbb R^3$. It preserves distances and orientation. To derive the form from these properties, let $f$ preserve distances and set $p=f(0)$ and $g(x)=f(x)-p$. Then $g$ preserves norms and distances. The identity

$$
2x\cdot y=\|x\|^2+\|y\|^2-\|x-y\|^2
$$

shows that it also preserves dot products. Thus $g(e_1),g(e_2),g(e_3)$ form an orthonormal basis. Taking dot products with them gives $g(x)=\sum_i x_i g(e_i)=Rx$ with $R$ orthogonal. Preserving orientation selects determinant one.

In **homogeneous coordinates** write the point as $(x,1)^\top$, meaning a column of four entries with final coordinate one. Use the matrix

$$
g=(R,p)=\begin{pmatrix}R&p\\0&1\end{pmatrix}.
$$

These matrices form the **special Euclidean group** $SE(3)$. Block multiplication gives

$$
\begin{aligned}
(R,p)(S,q)&=(RS,Rq+p),\\
(R,p)^{-1}&=(R^\top,-R^\top p).
\end{aligned}
$$

The right-hand translation $q$ gets rotated before it is added to $p$. As a manifold this is the product $SO(3)\times\mathbb R^3$ embedded by the block display, with inverse reading off the two blocks. Its dimension is six. The product of the matrices couples the two parts.

A tangent generator at the identity, often called a **twist**, has the form

$$
X=\begin{pmatrix}\widehat\omega&v\\0&0\end{pmatrix}.
$$

Let $g(t)=e^{tX}$. Differentiating $g(t)(x_0,1)^\top$ by $g'=Xg$ shows that the moving point follows the spatial velocity field

$$
x'(t)=\omega\times x(t)+v.
$$

Thus $v$ gives velocity at the origin, and $\omega$ gives angular velocity in radians per unit time. For $\omega=0$ the trajectory is $x_0+tv$.

## Find the screw axis {#screw}

Suppose $\omega\ne0$. We seek a point $c$ where velocity is parallel to $\omega$. Choose the point on that line closest to the origin by requiring $c\cdot\omega=0$. In $\omega\times c+v=h\omega$, taking a dot product with $\omega$ gives $h$. Taking a cross product on the left by $\omega$ and using the triple product gives $c$.

$$
h=\frac{\omega\cdot v}{\|\omega\|^2},\qquad
c=\frac{\omega\times v}{\|\omega\|^2}.
$$

These values solve the equation by substitution. Adding any multiple of $\omega$ to $c$ leaves the velocity unchanged, and all solutions arise this way since $\omega\times w=0$ exactly when $w$ is parallel to $\omega$. The **screw axis** is $c+\mathbb R\omega$. We take **pitch** $h$ to mean signed advance per radian along $\omega/\|\omega\|$. The advance per full turn is $2\pi h$.

::: theorem Motion of a constant twist
For $\omega\ne0$, write $R(t)=e^{t\widehat\omega}$. The point starting at $x_0$ moves according to

$$
x(t)=c+R(t)(x_0-c)+th\omega.
$$
:::
::: proof
At time zero this gives $x_0$. Its derivative is $\omega\times R(t)(x_0-c)+h\omega$. Using $\omega\times\omega=0$ and $h\omega-\omega\times c=v$ rewrites the derivative as $\omega\times x(t)+v$. Uniqueness of the linear equation proves the formula. In matrix terms the translation block of $e^{tX}$ is $(I-R(t))c+th\omega$.
:::

::: example A screw through an offset point
Take $\omega=(0,0,2)$ and $v=(0,-4,1)$. The formulas give $h=1/2$ and $c=(2,0,0)$. A point on the axis moves upwards at speed one. The origin begins two units from the axis. At time $\pi/4$ the rotation angle is $\pi/2$, sending the offset $(-2,0,0)$ to $(0,-2,0)$. The final position is $(2,-2,\pi/4)$.
```check
w0=Matrix([0,0,2])
v0=Matrix([0,-4,1])
c0=w0.cross(v0)/w0.dot(w0)
h0=w0.dot(v0)/w0.dot(w0)
same(h0,Rational(1,2))
same((c0-Matrix([2,0,0])).norm(),0)
R=Matrix([[0,-1,0],[1,0,0],[0,0,1]])
same(((eye(3)-R)*c0+pi*h0*w0/4-Matrix([2,-2,pi/4])).norm(),0)
```
:::

## Project — reconstruct a finite motion {#reconstruct}

Given $(R,p)$, can we recover some $X$ with $e^X=(R,p)$? If $R=I$, choose a pure translation with $v=p$. Otherwise use the [axis-angle theorem](module_05_EN.html#axis) to find a unit axis $a$ and angle $0<\theta\le\pi$. Put $\omega=\theta a$ and decompose

$$
p_\parallel=(a\cdot p)a,\qquad
p_\perp=p-p_\parallel.
$$

Set $h=(a\cdot p)/\theta$. On $a^\perp$ the map $I-R$ is invertible, since a nonidentity rotation of a plane fixes only zero. Solve $(I-R)c=p_\perp$ there. Finally choose $v=h\omega-\omega\times c$. At time one the translation block computed above is $p_\perp+p_\parallel=p$, with the prescribed rotation. This proves surjectivity of the exponential for $SE(3)$. Other angle choices can produce other generators.

::: compute Verify the reconstructed axis
For a positive quarter-turn around the vertical direction with translation $(3,1,2)$, solve $c_x+c_y=3$ and $-c_x+c_y=1$ with $c_z=0$. Track the origin during the recovered motion and check its distance to the axis.
```python
from math import pi, cos, sin, hypot

px, py, rise = 3, 1, 2
cx, cy = (px-py)/2, (px+py)/2
theta = pi/2
pitch = rise/theta
for t in (0, 0.25, 0.5, 0.75, 1):
    x = cx - cx*cos(t*theta) + cy*sin(t*theta)
    y = cy - cx*sin(t*theta) - cy*cos(t*theta)
    z = t*pitch*theta
    radius = hypot(x-cx, y-cy)
    print(t, *(f"{a:.5f}" for a in (x, y, z, radius)))
```
```output
0 0.00000 0.00000 0.00000 2.23607
0.25 0.84149 -0.23044 0.50000 2.23607
0.5 1.70711 -0.12132 1.00000 2.23607
0.75 2.46508 0.31075 1.50000 2.23607
1 3.00000 1.00000 2.00000 2.23607
```
The endpoint is the given translation and the radius remains $\sqrt5$. Compare with linearly interpolating the translation block. The latter choice usually describes a different motion between the same endpoints.
:::

## Exercises {#exercises}

:::: exercise Order of a turn and a slide {#ex-8-1} ★
Take a positive quarter-turn $R$ around $e_3$ and a translation by $e_1$. Find the image of zero in the two possible orders.
::: solution
Sliding first then rotating gives $Re_1=e_2$. Rotating the origin first leaves it fixed, so the final slide gives $e_1$. The block law explains the difference.
```check
same((R*Matrix([1,0,0])-Matrix([0,1,0])).norm(),0)
```
:::
::::

:::: exercise A hinge {#ex-8-2} ★★
Choose a generator rotating at unit angular speed about the vertical line through $(3,2,0)$ with no axial advance. Find the origin's position after a half-turn.
::: solution
Take $\omega=e_3,h=0,c=(3,2,0)$, so $v=-\omega\times c=(2,-3,0)$. At time $\pi$ the rotation negates both horizontal components. The origin moves to $2c=(6,4,0)$.
```check
c1=Matrix([3,2,0])
same((-Matrix([0,0,1]).cross(c1)-Matrix([2,-3,0])).norm(),0)
same(((eye(3)-diag(-1,-1,1))*c1-2*c1).norm(),0)
```
:::
::::

:::: exercise Change the spatial frame {#ex-8-3} ★★★
Compute $\operatorname{Ad}_{(R,p)}X$ in the pair notation $(\omega,v)$.
::: solution nocheck
Multiply $gXg^{-1}$ in blocks. The upper left block is $R\widehat\omega R^\top=\widehat{R\omega}$. The upper right block is $Rv-\widehat{R\omega}p=Rv+p\times(R\omega)$. The new pair is therefore $(R\omega,Rv+p\times(R\omega))$. The translation of the frame matters because $v$ is the velocity at the origin.
:::
::::

## Check yourself {#quiz}

```quiz

? In $(R,p)(S,q)$, what is the translation block?
- [ ] $p+q$
- [x] $Rq+p$
- [ ] $Sp+q$
> The right factor acts first and its translation is subsequently rotated by $R$.

? What happens when $\omega=0$ in a constant twist?
- [x] Pure translation, possibly stationary
- [ ] Always a half-turn
- [ ] The exponential is undefined
> The point equation reduces to $x'=v$.

? With pitch $h$ measured per radian, what is the signed advance in one positive turn?
- [ ] $h$
- [ ] $h/(2\pi)$
- [x] $2\pi h$
> A full turn contains $2\pi$ radians.
```
