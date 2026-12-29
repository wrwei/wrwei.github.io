---
title: Smooth maps and tangent vectors
part: 1
minutes: 80
needs: Charts, the chain rule and linear maps
lead: The same runner can have different velocity components on two maps. Define a velocity at a point without choosing a permanent coordinate system, then follow it through a smooth map.
goals:
  - Check smoothness in any compatible pair of charts
  - Identify tangent vectors with classes of curves and directional derivatives
  - Derive the differential and its composition rule
---

## Compare maps in coordinates {#maps}

For smooth manifolds $M,N$ of dimensions $m,n$, a continuous map $F:M\to N$ is **smooth** if around every $p$ there are charts $x$ near $p$ and $y$ near $F(p)$ for which the coordinate map

$$
\widehat F=y\circ F\circ x^{-1}
$$

is smooth near $x(p)$. Restrict the source neighbourhood so its image stays in the target chart. Changing charts composes $\widehat F$ on either side with smooth transitions, so the test gives the same result with any compatible charts. Compositions of smooth maps are smooth by the same reasoning.

A **diffeomorphism** is a smooth bijection with smooth inverse. Between the two lines in [Module 1](module_01_EN.html#structure), use the usual source chart $x(p)=p$ and target chart $y(q)=q^3$. The set map $F(p)=\sqrt[3]p$ has coordinate expression $y(F(p))=p$. The inverse also has identity coordinate expression. Thus this map is a diffeomorphism even at zero. The identity set map between those same lines fails the inverse smoothness test.

## Velocities as curve classes {#tangent}

Take smooth curves $\gamma:(-\epsilon,\epsilon)\to M$ with $\gamma(0)=p$. Declare two equivalent if their coordinate velocities at zero agree in a chart $x$. In a new chart $z$, the chain rule gives

$$
(z\circ\gamma)'(0)
=D(z\circ x^{-1})_{x(p)}(x\circ\gamma)'(0).
$$

The matrix is invertible because the reverse transition is smooth and the derivative of their composition is the identity. Thus equality of coordinate velocities is independent of the chart. The equivalence class is a **tangent vector** $v$ at $p$. Denote its components in $x$ by $v_x$.

Every column $a\in\mathbb R^m$ occurs. Use $\gamma(t)=x^{-1}(x(p)+ta)$ for sufficiently small $t$. Thus components give a bijection from the set $T_pM$ of tangent vectors to $\mathbb R^m$. Use it to add and scale vectors. Because all component changes are linear, these operations are independent of the chart. The **tangent space** $T_pM$ has dimension $m$.

::: example Velocity across the equator
In the north stereographic chart of the sphere, at coordinates $(1,0)$ take velocity $(2,3)$. The south coordinates are obtained by $T(w)=w/\|w\|^2$. The derivative there has diagonal entries $-1,1$ and zero off-diagonal entries. The same tangent vector has south components $(-2,3)$.
```check
T=Matrix([u,v])/(u**2+v**2)
vel=T.jacobian([u,v]).subs({u:1,v:0})*Matrix([2,3])
same(vel[0],-2)
same(vel[1],3)
```
:::

## Apply a vector to a function {#derive}

For a smooth real-valued function $f$ near $p$, define $v(f)=(f\circ\gamma)'(0)$. Writing $x^j$ for coordinate functions, the chain rule gives

$$
v(f)=\sum_{j=1}^m v_x^j
\frac{\partial(f\circ x^{-1})}{\partial x^j}(x(p)).
$$

The right side depends only on the class of $\gamma$. Applying $v$ to $x^j$ recovers $v_x^j$. Thus two tangent vectors acting equally on every local smooth function coincide. We denote the basis vectors with standard coordinate columns by $\partial_j|_p$. The product rule gives

$$
v(fg)=v(f)g(p)+f(p)v(g).
$$

## The differential {#differential}

A smooth map $F:M\to N$ sends curves to curves. Its **differential** or pushforward at $p$ is

$$
\begin{aligned}
dF_p &:T_pM\to T_{F(p)}N,\\
dF_p[\gamma]&=[F\circ\gamma].
\end{aligned}
$$

In coordinates the new velocity column is $D\widehat F_{x(p)}v_x$. This proves the rule is well defined and linear. For a second smooth map $G:N\to L$, applying both to a curve gives

$$
d(G\circ F)_p=dG_{F(p)}\circ dF_p.
$$

In particular the differential of a diffeomorphism is invertible. For a real-valued $f$, identify $T_{f(p)}\mathbb R$ with $\mathbb R$ by the usual coordinate. Then $df_p(v)=v(f)$.

::: compute Compare velocities across charts
Follow the north-coordinate line $(1+2t,3t)$ and estimate its south-coordinate velocity at zero by centred differences.
```python
def south(t):
    x, y = 1 + 2*t, 3*t
    r2 = x*x + y*y
    return x/r2, y/r2

for h in (0.1, 0.01, 0.001, 0.0001):
    a, b = south(h), south(-h)
    velocity = [(x-y)/(2*h) for x, y in zip(a, b)]
    print(h, *(f"{v:.6f}" for v in velocity))
```
```output
0.1 -1.557883 3.035187
0.01 -1.995401 3.000894
0.001 -1.999954 3.000009
0.0001 -2.000000 3.000000
```
Compare with $(-2,3)$. Add $t^2$ to the first component of the original line. Why does the limiting velocity stay the same?
:::

## Exercises {#exercises}

:::: exercise Two curves through one point {#ex-2-1} ★
In one chart the curves have coordinates $(t,t^2)$ and $(\sin t,0)$. Compare their tangent vectors at zero. Are the curves identical near zero?
::: solution
Both pass through coordinates $(0,0)$ with velocity $(1,0)$. They give the same tangent vector. The second coordinates differ for every nonzero small $t$, so the curves are distinct.
```check
same(diff(t-sin(t),t).subs(t,0),0)
same(diff(t**2,t).subs(t,0),0)
```
:::
::::

:::: exercise Differentiate height {#ex-2-2} ★★
In the north chart on the sphere, evaluate the differential of the height function $Z$ at $(1,0)$ on the velocity vector $(2,3)$.
::: solution
The formula is $Z=(u^2+v^2-1)/(1+u^2+v^2)$. Its partial derivatives at $(1,0)$ are $1,0$, so $dZ_p(v)=2$. In the south chart the height formula is negated, and the first velocity component is also negated, giving the same answer.
```check
height=(u**2+v**2-1)/(u**2+v**2+1)
same((2*diff(height,u)+3*diff(height,v)).subs({u:1,v:0}),2)
```
:::
::::

:::: exercise A smooth bijection {#ex-2-3} ★★★
On the usual real line prove that $F(t)=t^3$ has no smooth inverse near zero, using the differential.
::: solution nocheck
Its differential at zero is the zero linear map. If a smooth inverse existed, the differential of the composition would be the identity, but any linear map composed after the zero map gives zero.
:::
::::

## Check yourself {#quiz}

```quiz

? Which datum determines the tangent class of a curve through $p$?
- [ ] Its second derivative alone
- [ ] Its full image as a set
- [x] Its velocity at zero in one chart
> Transition derivatives carry equal velocities to equal velocities.

? Where does $dF_p(v)$ live for $v\in T_pM$ and $F:M\to N$?
- [x] $T_{F(p)}N$
- [ ] $T_pM$ for every map
- [ ] Always $\mathbb R$
> It is the velocity of the image curve.

? Which operation recovers the $j$th component of a tangent vector?
- [ ] $v(1)$
- [x] $v(x^j)$
- [ ] $x^j(p)$
> Apply the vector to the coordinate function.
```
