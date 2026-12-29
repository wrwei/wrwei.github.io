---
title: The first fundamental form
part: 2
minutes: 75
needs: Regular patches, matrices and double integrals
lead: A rectangular sheet wraps around a cylinder without stretching. A world map cannot use the same trick everywhere. Start by measuring lengths, angles and areas in a grid.
goals:
  - Read lengths and angles from a positive definite matrix
  - Prove the change of coordinates rule
  - Compute the area of a spherical cap and a torus
---

## A ruler in parameter space {#metric}

Draw a tiny arrow $(a,b)$ in the parameter plane of a regular patch $X(u,v)$. Its image to first order is $aX_u+bX_v$. Expanding the squared length gives the **first fundamental form**.

$$
\begin{aligned}
E&=X_u\cdot X_u,\quad F=X_u\cdot X_v,\\
G&=X_v\cdot X_v,\quad
g=\begin{pmatrix}E&F\\F&G\end{pmatrix},\\
I(a,b)&=Ea^2+2Fab+Gb^2.
\end{aligned}
$$

With $A$ the matrix of columns $X_u,X_v$, we have $g=A^\top A$. Independence of the columns means $I(a,b)>0$ for every nonzero arrow. For coordinate columns $w,z$, the actual dot product is $w^\top g z$. For two nonzero vectors, divide this dot product by the product of their lengths to obtain the cosine of the angle between them. The coordinate grid is orthogonal precisely when $F=0$.

For a path with coordinate velocity $w(t)=(\dot u,\dot v)^\top$, its length on the surface is $\int\sqrt{w^\top g w}\,dt$, evaluating $g$ along the path. The customary notation $ds^2=E\,du^2+2F\,du\,dv+G\,dv^2$ records the same rule.

::: example Unroll a cylinder
For radius $R>0$ use $X(u,v)=(R\cos u,R\sin u,v)$. We obtain $E=R^2,F=0,G=1$. With horizontal distance $x=Ru$ the metric becomes $dx^2+dv^2$. On an angular interval shorter than one turn this is an isometry to a flat strip in the sense of matching tangent lengths. A straight line of slope $m$ in the strip wraps into a helix of height $2\pi Rm$ per turn if continued across the seam.
```check
X=Matrix([r*cos(u),r*sin(u),v])
A=X.jacobian([u,v])
same(trigsimp((A.T*A)[0,0]),r**2)
same((A.T*A)[0,1],0)
same((A.T*A)[1,1],1)
```
:::

## Change the grid {#coordinates}

Suppose old coordinates are smooth functions of new ones with invertible Jacobian $J$. The patch derivative in new coordinates is $AJ$ by the chain rule. The new metric is therefore $\widetilde g=J^\top gJ$. A vector with new components $\widetilde w$ has old components $w=J\widetilde w$. Substitution shows both grids give the same squared length.

The parallelogram on $X_u,X_v$ has area $\|X_u\times X_v\|$. Squaring gives $EG-F^2=\det g$. This motivates the area integral over a region $D$ in a single patch.

$$
\operatorname{Area}(X(D))=\iint_D\sqrt{EG-F^2}\,du\,dv.
$$

Taking determinants of the metric transformation shows that $\sqrt{\det\widetilde g}=|\det J|\sqrt{\det g}$. This is exactly the factor required by the change of variables theorem. Area is independent of the grid. To combine patches, count each region once. Smooth seams and isolated points have zero area and may be omitted.

## A cap on a sphere {#cap}

Use colatitude $u$ and longitude $v$ on a sphere of radius $R>0$.

$$
X=R(\sin u\cos v,\sin u\sin v,\cos u).
$$

Differentiating gives $E=R^2,F=0,G=R^2\sin^2 u$. Thus a parallel at colatitude $u$ has length $2\pi R\sin u$. For $0\le u\le\alpha\le\pi$ the cap area is

$$
2\pi R^2\int_0^\alpha\sin u\,du
=2\pi R^2(1-\cos\alpha).
$$

At $\alpha=\pi$ this recovers $4\pi R^2$. For a small cap the ratio to $\pi(R\alpha)^2$ tends to one, since $1-\cos\alpha$ is asymptotic to $\alpha^2/2$.

::: compute Measure the error of flat bands
Approximate the area of a unit hemisphere by multiplying each band's meridian width by the circumference at its middle.
```python
from math import pi, sin

for n in (2, 8, 32, 128):
    du = pi / (2*n)
    area = sum(2*pi*sin((i+0.5)*du)*du for i in range(n))
    print(n, f"{area:.7f}", f"{area-2*pi:.7f}")
```
```output
2 6.4476298 0.1644445
8 6.2932899 0.0101046
32 6.2838162 0.0006309
128 6.2832247 0.0000394
```
All errors have the same sign. The sine function is concave on this interval, so its midpoint value exceeds the average over each band.
:::

## Exercises {#exercises}

:::: exercise A skew grid {#ex-4-1} ★
Compute the metric, coordinate angle and area density of $X=(u+v,v,0)$.
::: solution
The columns are $(1,0,0),(1,1,0)$, giving $E=1,F=1,G=2$. The cosine is $1/\sqrt2$, so the angle is $\pi/4$. The area density is $\sqrt{2-1}=1$.
```check
M=Matrix([u+v,v,0]).jacobian([u,v])
same((M.T*M).det(),1)
same((M.T*M)[0,1],1)
```
:::
::::

:::: exercise A path across a cylinder {#ex-4-2} ★★
On the cylinder $R=2$, follow $u=t,v=3t$ from $0$ to $\pi$. Find the length.
::: solution
The squared speed is $4\cdot1^2+3^2=13$. The length is $\pi\sqrt{13}$. The same answer follows from the unrolled displacement $(2\pi,3\pi)$.
```check
same(sqrt((2*pi)**2+(3*pi)**2),pi*sqrt(13))
```
:::
::::

:::: exercise Area of a ring torus {#ex-4-3} ★★★
Let $R>r>0$ and $h=R+r\cos u$. Find the area of $X=(h\cos v,h\sin v,r\sin u)$ over one turn of each angle.
::: solution
The two partial derivatives are perpendicular with lengths $r$ and $h$. Positivity of $h$ follows from $R>r$. Each point away from the seams occurs once, since its longitude determines $v$ and the radial offset and height recover $u$. The density is $rh$. Integrating over $v$ contributes $2\pi$, and integrating $r(R+r\cos u)$ over $u$ gives $2\pi Rr$. Total area is $4\pi^2 Rr$.
```check
R=Symbol('R')
h=R+r*cos(u)
M=Matrix([h*cos(v),h*sin(v),r*sin(u)]).jacobian([u,v])
same(trigsimp((M.T*M)[0,0]),r**2)
same(trigsimp((M.T*M)[0,1]),0)
same(2*pi*integrate(r*h,(u,0,2*pi)),4*pi**2*R*r)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What does $F=0$ tell us?
- [x] The coordinate directions are perpendicular
- [ ] Both partial derivatives have unit length
- [ ] Area density vanishes
> The mixed coefficient is a dot product.

? What multiplies $du\,dv$ in the surface area element?
- [ ] $EG$
- [ ] $E+G$
- [x] $\sqrt{EG-F^2}$
> This is the length of the cross product.

? What is the area of the cap $\alpha=\pi/3$ on the unit sphere?
- [ ] $2\pi$
- [x] $\pi$
- [ ] $4\pi$
> Use $\cos(\pi/3)=1/2$.
```
