---
title: Normal and principal curvatures
part: 2
minutes: 90
needs: The first fundamental form and symmetric matrices
lead: A sheet rolled into a cylinder bends in one direction and stays straight in another. At a saddle the bending changes sign. Measure both effects by watching the surface normal change.
goals:
  - Derive the second fundamental form from the unit normal
  - Compute principal curvatures in a general coordinate grid
  - Distinguish normal curvature, Gaussian curvature and mean curvature
---

## How much of a turn points out of the surface? {#normal}

Choose a smooth unit normal $n$ on a regular patch $X$. Let $\gamma(s)$ be a unit-speed surface curve with tangent $T$. The acceleration component in the chosen normal direction is its **normal curvature** $k_n=\gamma''\cdot n$. Differentiating $T\cdot n=0$ gives

$$
k_n=-T\cdot\frac{dn}{ds}=T\cdot S(T),
$$

where $S(w)=-D_w n$ is the **shape operator**. Here $D_w n$ means the derivative of the normal along any surface curve of velocity $w$. In coordinates $w=aX_u+bX_v$ it is $an_u+bn_v$ by the chain rule. This proves it depends only on the velocity and is linear in $w$. It is tangent since $n$ has unit length.

Thus all unit-speed curves sharing a tangent at a point share the same normal curvature there. Their curvatures as space curves can differ at that point. A straight line and a circle tangent to it in a plane both have zero normal curvature relative to that plane.

## The second form and the metric {#shape}

For tangent vectors define $\mathrm{II}(w,z)=S(w)\cdot z$. Differentiating $n\cdot X_j=0$ with respect to coordinate $i$ gives $-n_i\cdot X_j=n\cdot X_{ij}$. Smoothness lets us exchange mixed partials, so this **second fundamental form** is symmetric and $S$ is self-adjoint for the surface dot product.

Let $b$ have entries $b_{ij}=n\cdot X_{ij}$. If $M$ represents $S$ in the coordinate basis, then $b=gM$ because $b_{ij}=X_i\cdot S(X_j)$. Hence

$$
M=g^{-1}b,\qquad k_n=\frac{c^\top b c}{c^\top g c}
$$

for a nonzero coordinate direction $c$. The denominator normalises the tangent. In a skew grid $M$ may look nonsymmetric. Its eigenvalues solve $\det(b-\lambda g)=0$.

::: theorem Euler's normal curvature formula
There is an orthonormal basis of principal directions $e_1,e_2$ with real eigenvalues $k_1,k_2$ called **principal curvatures**. A unit tangent at angle $\theta$ from $e_1$ towards $e_2$ has

$$
k_n=k_1\cos^2\theta+k_2\sin^2\theta.
$$
:::
::: proof
In an orthonormal tangent basis the matrix of $S$ is symmetric. Apply the spectral theorem. Substituting $T=e_1\cos\theta+e_2\sin\theta$ into $T\cdot S(T)$ gives the formula. The extreme values are the principal curvatures. If the eigenvalues agree every direction is principal.
:::

## Three surface tests {#gauss}

Define **Gaussian curvature** $K=k_1k_2=\det b/\det g$ and **mean curvature** $H=(k_1+k_2)/2$. Reversing the normal reverses both signed principal curvatures and $H$, preserving $K$. Our sign convention is $S=-Dn$ throughout.

- On a sphere of radius $R$ centred at the origin with the outward normal, $n(p)=p/R$. Thus $S=-I/R$ with $I$ the identity, giving $K=1/R^2$ and $H=-1/R$.
- On a circular cylinder of radius $R$ with vertical axis, the outward normal points radially outwards in the horizontal plane. Its derivative is zero along the axis direction and $1/R$ times the velocity along the circle. The principal curvatures are $0,-1/R$, so $K=0$.
- At the origin of $z=x^2-y^2$, the graph metric is the identity and the upward normal is vertical. The matrix $b$ is the Hessian with diagonal $2,-2$. Thus $K=-4,H=0$. In the two diagonal directions $k_n=0$.

## Cut the surface in a chosen direction {#section}

For the graph $z=(ax^2+by^2)/2$, the tangent plane at the origin is horizontal. The coordinate axes are principal directions with curvatures $a,b$ for the upward normal. Take a vertical plane through the direction $(\cos\theta,\sin\theta,0)$. Substituting $x=r\cos\theta$, $y=r\sin\theta$ gives its **normal section**

$$
z=\tfrac12(a\cos^2\theta+b\sin^2\theta)r^2.
$$

The parameter $r$ measures horizontal displacement. Speed at zero is one, so the second derivative of this height at zero gives the upward normal curvature. Any acceleration caused by changing speed is tangent and drops out of the normal component.

::: widget name=normal-section
With $a=2,b=-2$, predict where the section will be straight. Vary the angle, then flip the normal while keeping the surface fixed. Which of the three curvature readings change? Finally make $a=b$ and try to change the curvature by rotating the section.
:::

For the initial saddle $a=2,b=-2$, the upward curvature is $2\cos(2\theta)$, so the section is straight at $45^\circ$ and $135^\circ$. At $30^\circ$ it is $1$. Flipping the normal changes this to $-1$ while $K=-4$ and $H=0$ remain unchanged. Try $a=2,b=1$ to see a nonzero mean curvature reverse sign. When $a=b$ every direction gives the same reading.

::: compute A saddle in a skew grid
Use $x=u+v,y=v$ on the saddle. At the origin the coordinate vector $(a,b)$ has physical components $(a+b,b)$. Compare the raw quadratic form with the normalised curvature.
```python
for a, b in ((1, 0), (0, 1), (-1, 1), (2, 1)):
    x, y = a + b, b
    first = x*x + y*y
    second = 2*x*x - 2*y*y
    print((a, b), first, second, f"{second/first:.3f}")
```
```output
(1, 0) 1 2 2.000
(0, 1) 2 0 0.000
(-1, 1) 1 -2 -2.000
(2, 1) 10 16 1.600
```
Which coordinate vector points along the physical $y$-axis? Multiplying it by ten changes both forms by a factor of one hundred.
:::

## Exercises {#exercises}

:::: exercise Tilt a direction on a cylinder {#ex-5-1} ★
On a cylinder of radius two with the outward normal, find the normal curvature at an angle of $\pi/3$ from the circumferential direction.
::: solution
The circumferential curvature is $-1/2$ and the axial curvature is zero. Euler's formula gives $-\cos^2(\pi/3)/2=-1/8$.
```check
same(-cos(pi/3)**2/2,-Rational(1,8))
```
:::
::::

:::: exercise Recover the spectrum {#ex-5-2} ★★
For the skew grid in the experiment, compute $g,b$ and the principal curvatures at zero.
::: solution
Expansion gives $g=\left(\begin{smallmatrix}1&1\\1&2\end{smallmatrix}\right)$ and $b=\left(\begin{smallmatrix}2&2\\2&0\end{smallmatrix}\right)$. The determinant of $b-\lambda g$ is $\lambda^2-4$. The roots are $2,-2$ as in the original grid.
```check
g=Matrix([[1,1],[1,2]])
bmat=Matrix([[2,2],[2,0]])
same((bmat-t*g).det(),t**2-4)
same((g.inv()*bmat).trace(),0)
```
:::
::::

:::: exercise Gaussian curvature of a graph {#ex-5-3} ★★★
For $z=f(x,y)$ derive a formula for $K$ in terms of the first and second derivatives. Apply it to $z=x^2+y^2$.
::: solution
Write $W=\sqrt{1+f_x^2+f_y^2}$. The normal is $(-f_x,-f_y,1)/W$, so $b$ is the Hessian divided by $W$. Since $\det g=W^2$, taking the determinant ratio gives

$$
K=\frac{f_{xx}f_{yy}-f_{xy}^2}{(1+f_x^2+f_y^2)^2}.
$$

For the paraboloid this becomes $4/(1+4x^2+4y^2)^2$, positive everywhere.
```check
f=x**2+y**2
A=Matrix([x,y,f]).jacobian([x,y])
same((A.T*A).det(),1+4*x**2+4*y**2)
same(hessian(f,(x,y)).det(),4)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which quantity is unchanged by reversing $n$?
- [ ] $H$ for every patch
- [x] $K$
- [ ] Each signed principal curvature on a sphere
> Both factors in the product change sign.

? What are the extrema of normal curvature among unit directions?
- [x] The principal curvatures
- [ ] The two diagonal entries of every metric
- [ ] The two coordinate speeds
> Use the weighted average in Euler's formula.

? What follows from $K<0$?
- [ ] One principal curvature vanishes
- [ ] Both principal curvatures have the same sign
- [x] Principal curvatures have opposite signs
> Their product is negative.
```
