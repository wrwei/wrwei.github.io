---
title: Charts and smooth atlases
part: 1
minutes: 70
needs: Open sets, homeomorphisms and multivariable calculus
lead: A point on a sphere can have two very different pairs of planar coordinates. What must hold on their overlap so that both observers agree about differentiability?
goals:
  - Identify the domain and image of a chart transition
  - Construct a smooth atlas on a sphere using two projections
  - Explain how a smooth structure adds information to a topology
---

## What needs coordinates? {#chart}

Suppose we can take measurements near each point of a space $M$ by listing $n$ real numbers. We want to transfer calculus to these local lists while keeping the results meaningful when we change the measuring system. A **topological manifold** of dimension $n$ without boundary has the following properties.

- It is Hausdorff. Distinct points have disjoint open neighbourhoods.
- It has a countable base. Every open set is a union of members of one countable family of open sets.
- Each point has an open neighbourhood $U$ with a homeomorphism $x:U\to x(U)$ onto an open subset of $\mathbb R^n$.

The pair $(U,x)$ is a **chart**. It sends points to coordinates. A parametrisation of a regular surface usually points in the opposite direction, from a plane region to the surface. A collection of charts covering $M$ is an **atlas**. We discuss manifolds without boundary until Module 8.

For charts $(U,x),(V,y)$ with nonempty overlap, a person given a coordinate list $x(p)$ can compute $y(p)$ via the **transition map**

$$
y\circ x^{-1}:x(U\cap V)\longrightarrow y(U\cap V).
$$

Both sets are open in Euclidean space because the charts are homeomorphisms onto open sets. Thus we can ask whether this map and its inverse are smooth in the ordinary sense of having continuous derivatives of all orders. If so, the charts are **smoothly compatible**. Disjoint charts are compatible by convention.

## A sphere in two views {#sphere}

Consider $S^2=\{(X,Y,Z):X^2+Y^2+Z^2=1\}$ with the subspace topology of $\mathbb R^3$. It inherits the Hausdorff and countable base properties. Let $N=(0,0,1)$ and $S=(0,0,-1)$. Project along lines from the north pole onto the plane $Z=0$, and repeat from the south.

$$
x_N=\frac{(X,Y)}{1-Z},\qquad
x_S=\frac{(X,Y)}{1+Z}.
$$

Each chart omits the pole it projects from. To invert the first chart put $r^2=u^2+v^2$ and use $X=u(1-Z),Y=v(1-Z)$. The sphere equation reduces to $r^2(1-Z)=1+Z$ after cancelling $1-Z\ne0$. Therefore

$$
x_N^{-1}(u,v)=\frac{(2u,2v,r^2-1)}{1+r^2}.
$$

The inverse of $x_S$ has the last component negated. These continuous formulas work for every real pair, so each chart maps its domain homeomorphically onto the plane. The missing pole of the other chart corresponds to $(0,0)$. The transition is

$$
x_S\circ x_N^{-1}(u,v)=\frac{(u,v)}{u^2+v^2}.
$$

It is smooth on the punctured plane, and applying it twice returns the original pair. Hence the two charts form a smooth atlas. The same recipe works for a sphere $S^n$ in $\mathbb R^{n+1}$ by replacing $(u,v)$ with a vector and $r^2$ with its squared norm.

## What fixes the smooth structure? {#structure}

An atlas is smooth if its charts are pairwise smoothly compatible. Add every chart compatible with all members of this atlas. Why are two newly added charts $y,z$ compatible with each other? Near any common point choose an original chart $x$ and factor the transition locally as

$$
z\circ y^{-1}=(z\circ x^{-1})\circ(x\circ y^{-1}).
$$

Each factor and its inverse is smooth on the corresponding overlap. Smoothness is local, so this proves compatibility. The resulting maximal smooth atlas is a **smooth structure**. A manifold equipped with one is a smooth manifold.

::: example Two atlases on the same line
Take the usual real line with its topology. The single chart $x(p)=p$ gives one smooth atlas. The single chart $y(p)=p^3$ gives another since it too is a homeomorphism. The transition $y\circ x^{-1}$ is smooth, but $x\circ y^{-1}(t)=\sqrt[3]t$ has no finite derivative at zero. Thus these atlases define different smooth structures on that fixed set. In Module 2 we will still find a diffeomorphism between the resulting manifolds.
```check
same(diff(t**3,t).subs(t,0),0)
same(limit(t**Rational(1,3)/t,t,0,dir='+'),oo)
```
:::

::: compute Move between the two sphere charts
For each of three coordinate pairs in the north chart, reconstruct the point on the sphere and find its coordinates in the south chart. Compare with inversion in the unit circle.
```python
from fractions import Fraction as Q

for u, v in ((1, 0), (2, 1), (0, 3)):
    r2 = u*u + v*v
    x, y, z = (Q(n, 1+r2) for n in (2*u, 2*v, r2-1))
    south = x/(1+z), y/(1+z)
    print(u, v, str(south[0]), str(south[1]),
          south == (Q(u, r2), Q(v, r2)))
```
```output
1 0 1 0 True
2 1 2/5 1/5 True
0 3 0 1/3 True
```
Try to locate the equator in both coordinate planes. Why would $(0,0)$ cause a division by zero in this experiment?
:::

## Exercises {#exercises}

:::: exercise Read a point in two charts {#ex-1-1} ★
For $p=(3/5,0,4/5)$ calculate $x_N(p)$ and $x_S(p)$.
::: solution
The denominators are $1/5$ and $9/5$. Thus the pairs are $(3,0)$ and $(1/3,0)$. Inversion sends the first to the second by dividing by nine.
```check
same(Rational(3,5)/(1-Rational(4,5)),3)
same(Rational(3,5)/(1+Rational(4,5)),Rational(1,3))
```
:::
::::

:::: exercise One chart for the whole sphere? {#ex-1-2} ★★
Show that a nonempty compact manifold without boundary of positive dimension cannot have one global chart.
::: solution nocheck
Its chart image would be a nonempty open compact subset of Euclidean space. Compactness also makes it closed. Connectedness of $\mathbb R^n$ would force the whole space as image, impossible because $\mathbb R^n$ is unbounded for $n>0$.
:::
::::

:::: exercise Orientation of the transition {#ex-1-3} ★★★
For $T(w)=w/\|w\|^2$ on the punctured plane find the derivative in the radial and perpendicular directions. Compute the determinant.
::: solution
For $r=\|w\|$, differentiation gives $DT_w h=h/r^2-2w(w\cdot h)/r^4$. The eigenvalue on $w$ is $-1/r^2$ and on the perpendicular direction it is $1/r^2$. The determinant is $-1/r^4$. Smooth compatibility allows either determinant sign.
```check
T=Matrix([u,v])/(u**2+v**2)
same(factor(T.jacobian([u,v]).det()),-1/(u**2+v**2)**2)
```
:::
::::

## Check yourself {#quiz}

```quiz

? Which direction does a chart map?
- [ ] From a coordinate region into the manifold
- [x] From a manifold neighbourhood to an open coordinate region
- [ ] From every manifold onto a sphere
> The inverse chart gives a local parametrisation.

? Where is the north-to-south stereographic transition defined?
- [x] On the plane minus the origin
- [ ] On the entire plane
- [ ] Only on the equator
> The origin of the north chart is the missing south pole of the other chart.

? What must hold on overlaps of smoothly compatible charts?
- [ ] Both charts assign the same coordinate list
- [ ] The transition is linear
- [x] The transition and its inverse are smooth
> This permits differentiation after either change of coordinates.
```
