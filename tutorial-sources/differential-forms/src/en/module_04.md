---
title: Homotopies and the Poincaré lemma
part: 2
minutes: 90
needs: Module 3 and differentiation under an integral
lead: A smooth contraction of a domain to a point sweeps out one extra direction. Integrating along this direction gives a primitive for every closed form of positive degree on that domain.
goals:
  - Explain why exact forms have zero periods
  - Derive the homotopy formula with the time variable first
  - Construct primitives on star-shaped domains
---

## When does a primitive exist? {#closed}

A smooth form $\omega$ is **closed** if $d\omega=0$ and **exact** if $\omega=d\eta$ for a globally defined smooth form $\eta$ on the same domain. We call $\eta$ a primitive. Exact forms are closed because $d^2=0$. For a $k$-chain $C$ with $k\ge1$ and $\partial C=0$, called a **cycle**, Stokes gives
$$
\int_Cd\eta=\int_{\partial C}\eta=0.
$$
An integral around a cycle is called a **period** here. A nonzero period obstructs a primitive. Conversely, if a closed form is integrated over the boundary of any one-higher-dimensional chain within the domain, its period there vanishes. A cycle need not bound such a chain.

## One extra variable {#homotopy}

Take open sets $U,V$ in Euclidean spaces. A smooth **homotopy** $H:[0,1]\times U\to V$ joins $H_0(x)=H(0,x)$ and $H_1(x)=H(1,x)$. Assume smoothness up to both ends. For a $k$-form $\omega$ on $V$ with $k\ge1$, write uniquely
$$
H^*\omega=dt\wedge\alpha_t+\beta_t .
$$
Move $dt$ to the front of every term containing it. The forms $\alpha_t,\beta_t$ involve only spatial differentials and have degrees $k-1,k$. Restricting to a fixed time kills $dt$, giving $\beta_t=H_t^*\omega$. Define $K\omega=\int_0^1\alpha_t\,\dd t$ by integrating each coefficient. For a zero-form put $Kf=0$. Smoothness and compactness of the time interval justify differentiating these integrals locally in $x$.

::: theorem Homotopy formula
$$
H_1^*\omega-H_0^*\omega=d(K\omega)+K(d\omega).
$$
:::

::: proof
Use $d_x$ for spatial exterior differentiation. By the product rule and $dt\wedge dt=0$,
$$
H^*(d\omega)=d(H^*\omega)
=dt\wedge(\partial_t\beta_t-d_x\alpha_t)+d_x\beta_t.
$$
The minus sign comes from crossing $dt$ once. Integrating the coefficient after $dt$ gives $K(d\omega)=\beta_1-\beta_0-d_x(K\omega)$ by the fundamental theorem. The same calculation omitting the $\alpha$ term handles functions.
:::

If $\omega$ is closed and has positive degree, the two endpoint pullbacks differ by an exact form. For a closed zero-form the two pullbacks agree. They therefore give equal integrals over every cycle of matching degree in $U$. A deformation through the permitted domain preserves these readings.

## Contract the domain to a point {#poincare}

An open set $U$ is **star-shaped about $a$** if it contains $a$ and the whole segment from $a$ to every $x\in U$. Use $H(t,x)=a+t(x-a)$. Then $H_1$ is the identity and $H_0$ constant. A constant map has zero differential, so $H_0^*\omega=0$ for $k>0$. The homotopy formula proves the **Poincaré lemma** on such domains. Every closed form of positive degree has primitive $K\omega$. Each point of an open set has a small ball around it, so closed forms of positive degree always have primitives locally.

To extract $\alpha_t$ evaluate $H^*\omega$ with the time direction first. The time direction maps to $x-a$ and each spatial $v_i$ maps to $tv_i$. Multilinearity gives
$$
(K\omega)_x(v_1,\ldots,v_{k-1})
=\int_0^1 t^{k-1}\omega_{a+t(x-a)}(x-a,v_1,\ldots,v_{k-1})\,\dd t .
$$
For a one-form this is an ordinary line integral from $a$. For $k=2$ the factor $t$ is essential. If the coefficients are homogeneous polynomials of degree $m$ and $a=0$, the integral of $t^{m+k-1}$ contributes $1/(m+k)$.

## Construct a vector potential {#potential}

For $F=(x,-y,0)$ the flux form $\omega=x\,dy\wedge dz-y\,dz\wedge dx$ is closed because $\operatorname{div}F=0$. Insert the radial vector $(x,y,z)$ into its first argument and divide by $1+2$. This gives
$$
K\omega=\tfrac13(2xy\,dz-xz\,dy-yz\,dx).
$$
For example the coefficient of $dy\wedge dz$ in its derivative is $2x/3+x/3=x$. The other cyclic coefficients are $-y$ and zero. Thus the coefficient vector of this one-form is a vector potential with curl $F$. Adding $df$ for any smooth function $f$ gives another primitive with the same derivative.

::: compute A radial integral can miss a whole field
For $\eta=-y\,dx+x\,dy$ and $a=0$, every radial integral is zero. Compute the straight and broken path readings from the origin to several points, using the path via $(x,0)$ for the latter. Midpoints are exact for these affine coefficients.
```python
from fractions import Fraction as F

def edge(a, b):
    x, y = a
    X, Y = b
    return -F(y+Y,2)*(X-x)+F(x+X,2)*(Y-y)

O = (0, 0)
for B in [(1,1), (2,-3), (-4,-2)]:
    x,y = B
    A = (x,0)
    direct = edge(O,B)
    broken = edge(O,A)+edge(A,B)
    print(B, direct, broken, broken-direct)
    assert broken-direct == x*y
```
```output
(1, 1) 0 1 1
(2, -3) 0 -6 -6
(-4, -2) 0 8 8
```
Here $d\eta=2dx\wedge dy$. The broken-path integral minus the straight-path integral is twice the signed area of the triangle. In the homotopy formula the entire form comes from $K(d\eta)$. Checking closedness was indispensable.
:::

## Exercises {#exercises}

:::: exercise A weighted area form {#ex-4-1} ★
Find a primitive of $x^2\,dx\wedge dy$ on the plane by the radial construction.
::: solution
The degree sum is four, giving $x^2(x\,dy-y\,dx)/4$. Its derivative coefficient is $3x^2/4+x^2/4=x^2$.
```check
same(diff(x**3/4,x)-diff(-x**2*y/4,y),x**2)
```
:::
::::

:::: exercise A different centre {#ex-4-2} ★★
For $dx\wedge dy$ compare radial primitives from $(0,0)$ and $(a,b)$. Find a function whose differential is the second minus the first.
::: solution
The second is $((x-a)\,dy-(y-b)\,dx)/2$. Subtracting gives $(b\,dx-a\,dy)/2=d((bx-ay)/2)$.
```check
a,b=symbols("a b")
same(diff((b*x-a*y)/2,x),b/2)
same(diff((b*x-a*y)/2,y),-a/2)
```
:::
::::

:::: exercise Pull back a closed form along a deformation {#ex-4-3} ★★★
Let $G:U\to U$ be smoothly homotopic to a constant map through maps into $U$. Show that $G^*\omega$ is exact for every closed positive-degree form $\omega$ on $U$. Must $\omega$ itself be exact?
::: solution nocheck
With the constant map first, the homotopy identity gives $G^*\omega=dK\omega$. No conclusion about $\omega$ follows in general. Take $G$ constant on the punctured plane and $\omega=(-y\,dx+x\,dy)/(x^2+y^2)$. Its derivative is zero by direct differentiation but its integral along the unit circle is $2\pi$, so it cannot be exact.
:::
::::

## Check yourself {#quiz}

```quiz
? Which identity ensures exact forms are closed?
- [ ] $\partial^2=0$ alone
- [x] $d^2=0$
- [ ] $\star^2=1$ in all degrees
> Apply the exterior derivative twice to the primitive.

? Why extract $dt$ first?
- [x] It fixes the sign of the spatial derivative term.
- [ ] It removes the endpoint maps.
- [ ] It makes every form closed.
> Moving past the time differential contributes one minus sign.

? For constant coefficients what radial factor occurs for a three-form?
- [ ] $1$
- [ ] $1/2$
- [x] $1/3$
> Two spatial vectors each pick up a factor of $t$.
```
