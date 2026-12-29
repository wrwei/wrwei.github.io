---
title: The chain rule and segment estimates
part: 1
minutes: 85
needs: Module 1, the one-variable mean value theorem and the fundamental theorem of calculus
lead: A derivative predicts an infinitesimal change. To compare two actual readings we must follow a whole segment and decide which one-variable arguments survive.
goals:
  - Prove the chain rule by tracking two remainders
  - Bound changes of vector outputs along a segment
  - Certify injectivity by comparison with a single linear map
---

## Two stages of a measurement {#chain}

Let $F:U\subset\R^n\to V\subset\R^m$ and $G:V\to\R^p$ have open domains. If we send a small input change through both stages, the first stage can rotate it, stretch it or even send its linear part to zero. The second stage has to accept whatever direction it receives.

::: theorem Chain rule
If $F$ is differentiable at $a$ and $G$ at $F(a)$, then the composition is differentiable at $a$ and
$$
D(G\circ F)(a)=DG(F(a))DF(a).
$$
:::
::: proof
Write $A=DF(a)$, $B=DG(F(a))$ and $k=F(a+h)-F(a)=Ah+r(h)$. The composite change is
$$
Bk+s(k)=BAh+Br(h)+s(k).
$$
The first error divided by $\norm h$ tends to zero since $\norm{Br(h)}\le\norm B\norm{r(h)}$. For small $h$ we have $\norm k\le C\norm h$ with $C=\norm A+1$. Given $\varepsilon>0$, choose $h$ small enough that $\norm{s(k)}\le\varepsilon\norm k$. This inequality includes $k=0$ since $s(0)=0$. Thus $\norm{s(k)}\le C\varepsilon\norm h$. Both errors meet the definition without division by a possibly zero intermediate change.
:::

Take $G(z)=\norm{z-b}^2/2$ with fixed $b$. The derivative row is $(z-b)^\top$. For scalar functions write the gradient as a column, the transpose of the derivative row. The rule gives
$$
\nabla(G\circ F)(a)=DF(a)^\top(F(a)-b).
$$
The transpose carries an output sensitivity back to input coordinates. This is the local algebra behind [reverse differentiation](../scientific-computing/module_07_EN.html). It also shows why a singular derivative can hide a nonzero residual from a gradient test.

## A vector version of the mean value bound {#segment}

On $[0,2\pi]$ the path $\gamma(t)=(\cos t,\sin t)$ returns to its start while $\norm{\gamma'(t)}=1$ everywhere. Thus the secant velocity zero is never an instantaneous velocity. Applying the scalar mean value theorem separately produces different intermediate points.

Suppose $[x,y]\subset U$ and $F$ is differentiable on $U$. For a nonzero output change $d=F(y)-F(x)$ choose $w=d/\norm d$. Apply the ordinary [mean value theorem](../real-analysis/module_06_EN.html#mvt) to $t\mapsto w^\top F(x+t(y-x))$ on $[0,1]$. The chain rule gives an interior $t$ such that
$$
\norm d=w^\top DF(x+t(y-x))(y-x)
\le \sup_{z\in[x,y]}\norm{DF(z)}\norm{y-x}.
$$
The bound for $d=0$ is immediate when the supremum is finite. On a convex domain a uniform bound $M$ for the derivative gives a Lipschitz bound $M$ for the map. Convexity supplies the segments. On a disconnected open set a function can have zero derivative and different constant values on different components.

If $F\in C^1$, the fundamental theorem applied componentwise gives more information,
$$
F(y)-F(x)=\int_0^1 DF(x+t(y-x))(y-x)\,\dd t.
$$
For example if $DF$ is Lipschitz with constant $L$ on the segment, subtract $DF(x)(y-x)$ and integrate the bound $Lt\norm{y-x}^2$. The linearisation error is at most $L\norm{y-x}^2/2$. The factor one half comes from averaging the distance along the segment.

## Prevent cancellation before integrating {#lower}

A positive lower bound on $\norm{DF(z)v}$ for unit $v$ need not give a lower bound on the final displacement. The circle already shows the difficulty. The direction of velocity matters. Compare instead with a fixed matrix $A$ satisfying $\norm{Ah}\ge m\norm h$ for all $h$, $m>0$. Suppose $\norm{DF(z)-A}\le q<m$ on a convex open set. Apply the segment bound to $F(z)-Az$ to get
$$
(m-q)\norm{y-x}\le\norm{F(y)-F(x)}
\le(\norm A+q)\norm{y-x}.
$$
The lower bound follows by subtracting the error norm from $\norm{A(y-x)}$. Thus $F$ is injective there and the inverse on its image is Lipschitz with constant at most $1/(m-q)$. We have yet to show whether that image contains a whole neighbourhood of a particular output.

::: compute Distortion along a chord
Take $F(x,y)=(x,y+x^2)$ on the strip $\abs x<r$. Its derivative differs from $I$ by a matrix with sole possible nonzero entry $2x$ in row two, column one, so $q=2r$ works. For endpoints $(-r/2,0)$ and $(r,r/2)$ use the same bound up to the closed strip by continuity. Compare the output-to-input distance ratio with the two bounds.
```python
from math import hypot

def F(x,y):
    return x, y+x*x

def distance(a,b):
    return hypot(a[0]-b[0],a[1]-b[1])

for r in (.1,.25,.49,.5,.75):
    a,b = (-r/2,0),(r,r/2)
    ratio = distance(F(*a),F(*b))/distance(a,b)
    assert 1-2*r <= ratio <= 1+2*r
    print(f"{r:.2f} {1-2*r:.2f} {ratio:.6f} {1+2*r:.2f}")
```
```output
0.10 0.80 1.015997 1.20
0.25 0.50 1.043582 1.50
0.49 0.02 1.095912 1.98
0.50 0.00 1.098294 2.00
0.75 -0.50 1.162567 2.50
```
At $r=1/2$ the computed lower bound reaches zero. The map still has inverse $(u,v)\mapsto(u,v-u^2)$ on the entire plane. A sufficient test can become uninformative before the actual property fails.
:::

## Exercises {#exercises}

:::: exercise From readings to two channels {#ex-2-1} ★
For squared distances $s=x^2+y^2$, $t=(x-2)^2+y^2$, let $u=(s+t)/2-1$, $v=(s-t)/2$. Compute $D(u,v)$ at $(1,b)$ using the chain rule.
::: solution
Left multiplication by the channel matrix takes half-sums and half-differences of the rows from Module 1. The resulting rows are $(0,2b)$ and $(2,0)$. Indeed $u=(x-1)^2+y^2$ and $v=2(x-1)$.
```check
J=Matrix([[2,2*b],[-2,2*b]])
same(Matrix([[1,1],[1,-1]])*J/2,Matrix([[0,2*b],[2,0]]))
```
:::
::::

:::: exercise A residual hidden from the gradient {#ex-2-2} ★★
For the two channels of Exercise 1 set $J=((u-1)^2+v^2)/2$. Is $(1,0)$ stationary? Is it a minimum?
::: solution
At that point the residual $(-1,0)$ is orthogonal to the Jacobian image, so the gradient vanishes. On the vertical line $J(1,y)=(1-y^2)^2/2$ decreases from $1/2$ for small nonzero $y$. On the horizontal line $J(1+h,0)=(1+h^2)^2/2$ increases. It is a saddle.
```check
J=((x**2+y**2-1)**2+4*x**2)/2
same(J.subs(y,0),(1+x**2)**2/2)
same(J.subs(x,0),(1-y**2)**2/2)
```
:::
::::

:::: exercise A lower bound without a fixed matrix {#ex-2-3} ★★★
Suppose $F:U\to\R^n$ is $C^1$ on a convex open $U\subset\R^n$ and $h^\top DF(z)h\ge m\norm h^2$ for all $z,h$ with $m>0$. Prove $\norm{F(y)-F(x)}\ge m\norm{y-x}$.
::: solution nocheck
Take $h=y-x$ and dot the segment integral with $h$. Its value is at least $m\norm h^2$ and at most $\norm h\norm{F(y)-F(x)}$ by Cauchy–Schwarz. Divide when $h\ne0$. The statement at zero is immediate. Only the symmetric part of the derivative contributes to the quadratic form.
:::
::::

## Check yourself {#quiz}

```quiz
? In what order do derivatives act for $G\circ F$?
- [ ] $DG$ first
- [ ] Add the two derivative matrices.
- [x] $DF$ first
> A displacement reaches the intermediate space through $DF$.

? What does the circle example rule out?
- [x] A universal vector equality with a single intermediate derivative
- [ ] The chain rule
- [ ] An upper bound by maximum speed
> The average velocity vanishes while the speed stays one.

? Which condition makes the lower estimate useful for inversion?
- [ ] $q=m$
- [x] $q<m$
- [ ] $q>m$
> The estimate must separate distinct inputs by a positive multiple of their distance.
```
