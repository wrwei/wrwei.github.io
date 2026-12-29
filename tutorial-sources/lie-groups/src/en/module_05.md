---
title: Rotations in three dimensions
part: 3
minutes: 85
needs: Cross products, eigenvalues and skew-symmetric matrices
lead: A three-dimensional rotation has a fixed axis. Use the cross product to express it as a matrix exponential, then recover an axis and angle from the rotation matrix, including a half-turn.
goals:
  - Identify the bracket on the rotation algebra with the cross product
  - Derive Rodrigues’ rotation formula
  - Prove the axis-angle representation and handle exceptional angles
---

## Turn a vector into a generator {#hat}

Use right-handed coordinates and active rotations of column vectors. For $u=(u_1,u_2,u_3)^\top$ write

$$
\widehat u=\begin{pmatrix}
0&-u_3&u_2\\
u_3&0&-u_1\\
-u_2&u_1&0
\end{pmatrix}.
$$

Then $\widehat u\,v=u\times v$. This is a linear bijection from $\mathbb R^3$ to $\mathfrak{so}(3)$ because every skew-symmetric matrix of size three has these three independent entries. We call its inverse the vee map. In particular $\widehat{e_3}e_1=e_2$, fixing the sign of positive rotation about the vertical axis.

The vector triple product identity $u\times(v\times w)=v(u\cdot w)-w(u\cdot v)$ follows by expanding the components. Subtracting the expression with $u,v$ exchanged leaves $(u\times v)\times w$. Since the identity holds for all $w$,

$$
[\widehat u,\widehat v]=\widehat{u\times v}.
$$

For a rotation $R$, the cross product obeys $R(u\times v)=(Ru)\times(Rv)$. To prove this, take the dot product of both sides with $Rw$. The left gives the original scalar triple product and the right gives the same determinant multiplied by $\det R=1$. Since $Rw$ ranges over all vectors, the two sides agree. Thus $\operatorname{Ad}_R\widehat u=\widehat{Ru}$.

## Sum the exponential {#rodrigues}

Take a unit vector $a$ and let $K=\widehat a$. The triple product formula gives $K^2v=a(a\cdot v)-v$. Thus $K^2=aa^\top-I$ and $K^3=-K$. In the exponential series the positive odd powers alternate between $K$ and $-K$, and the positive even powers alternate between $K^2$ and $-K^2$.

::: theorem Rodrigues’ formula
For unit $a$, the rotation about $a$ by signed angle $\theta$ is

$$
e^{\theta K}
=I+\sin\theta\,K+(1-\cos\theta)K^2.
$$
:::

The series argument gives the formula. To identify the motion, note $Ka=0$, so the axis is fixed. For $v\perp a$ the action reduces to $v\cos\theta+(a\times v)\sin\theta$. On the oriented plane perpendicular to $a$ this is an ordinary rotation. For a general generator $\widehat u$ with $u\ne0$ use $\theta=\|u\|$ and $a=u/\|u\|$.

## Every rotation has an axis {#axis}

For $R\in SO(3)$ use $R-I=R(I-R^\top)$. Taking determinants yields

$$
\det(R-I)=\det(I-R)=-\det(R-I).
$$

The final sign uses odd dimension. Hence $R-I$ has a nonzero kernel. Choose a unit vector $a$ in it. Orthogonality preserves $a^\perp$, and the restriction has determinant one because $Ra=a$. In an oriented orthonormal basis of that plane the first column is $(\cos\theta,\sin\theta)$ and the second must be $(-\sin\theta,\cos\theta)$. Thus the rotation equals $e^{\theta\widehat a}$. Reversing $a$ if needed allows $0\le\theta\le\pi$.

The trace and antisymmetric part now give a recovery rule.

$$
\begin{aligned}
\cos\theta&=(\operatorname{tr}R-1)/2,\\
R-R^\top&=2\sin\theta\,\widehat a.
\end{aligned}
$$

For $0<\theta<\pi$, divide the second equation by $2\sin\theta$ and use the vee map. At zero the rotation is the identity and every axis works. At $\pi$, the antisymmetric part vanishes but $R+I=2aa^\top$. Any nonzero column of $R+I$, normalised, gives the axis up to sign. Near either endpoint, division by a small sine can magnify numerical errors.

::: compute Rotate about a body diagonal
Use $a=(1,1,1)/\sqrt3$. Apply Rodrigues’ formula directly to a vector, using $aa^\top v=a(a\cdot v)$. Track the first coordinate vector through three consecutive turns of $120$ degrees.
```python
from math import pi, cos, sin, sqrt

def rotate(v, t):
    x, y, z = v
    k = 1/sqrt(3)
    cross = k*(z-y), k*(x-z), k*(y-x)
    axial = (x+y+z)/3
    return tuple(cos(t)*b + sin(t)*c + (1-cos(t))*axial
                 for b, c in zip(v, cross))

v = (1, 0, 0)
for j in range(3):
    v = rotate(v, 2*pi/3)
    print(j+1, tuple(round(x) for x in v))
```
```output
1 (0, 1, 0)
2 (0, 0, 1)
3 (1, 0, 0)
```
Only the displayed components are rounded. Try a negative angle and predict the order of the three vectors.
:::

## Exercises {#exercises}

:::: exercise A positive quarter-turn {#ex-5-1} ★
Write the rotation about $e_3$ through $\pi/2$ and apply it to $(2,-1,4)^\top$.
::: solution
In the first two coordinates use the plane rotation $(x,y)\mapsto(-y,x)$ and keep the third coordinate fixed. The columns are $e_2,-e_1,e_3$ and the result is $(1,2,4)^\top$.
```check
R=Matrix([[0,-1,0],[1,0,0],[0,0,1]])
same((R*Matrix([2,-1,4])-Matrix([1,2,4])).norm(),0)
same(R.det(),1)
```
:::
::::

:::: exercise A hidden axis {#ex-5-2} ★★
The map $(x,y,z)\mapsto(y,x,-z)$ has determinant one and orthogonal columns. Recover its angle and axis.
::: solution
The trace is $-1$, giving cosine $-1$ and angle $\pi$. The first column of $R+I$ is $(1,1,0)^\top$, so a unit axis is $(1,1,0)^\top/\sqrt2$. Either sign works.
```check
R=Matrix([[0,1,0],[1,0,0],[0,0,-1]])
a=Matrix([1,1,0])/sqrt(2)
same(R.trace(),-1)
same((R+eye(3)-2*a*a.T).norm(),0)
```
:::
::::

:::: exercise Connectedness {#ex-5-3} ★★★
Use the axis-angle theorem to prove that $SO(3)$ is path connected.
::: solution nocheck
Write any $R=e^{\theta\widehat a}$. Then $s\mapsto e^{s\theta\widehat a}$ for $0\le s\le1$ is a continuous path of rotations from $I$ to $R$. Reverse one such path and concatenate another to connect any two rotations. A continuous global choice of axis is unnecessary.
:::
::::

## Check yourself {#quiz}

```quiz

? Which vector corresponds to $[\widehat{e_1},\widehat{e_2}]$?
- [ ] $-e_3$
- [x] $e_3$
- [ ] $0$
> Our hat map uses $u\times v$, with the given factor order.

? What does a rotation of trace three in $SO(3)$ represent?
- [ ] A half-turn
- [ ] A reflection
- [x] The identity
> The angle in $[0,\pi]$ has cosine one.

? Which matrix reveals the axis at a half-turn?
- [x] $R+I$
- [ ] $R-R^\top$
- [ ] $R^\top R-I$
> It equals $2aa^\top$ for a unit axis $a$.
```
