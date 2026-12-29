---
title: Projective space and its charts
part: 3
minutes: 95
needs: One-dimensional subspaces, affine algebraic sets and regular maps
lead: Two parallel lines acquire a common point when the affine plane sits inside a projective plane. Learn how homogeneous coordinates record that point and how to move it into a convenient affine chart.
goals:
  - Use homogeneous coordinates and equations independently of scale
  - Identify affine charts and prove their transition maps are regular
  - Check a map into projective space using local coordinate ratios
---

## A point represented by a line {#coordinates}

A point of **projective space** $\mathbb P^n$ is a one-dimensional complex vector subspace of $\mathbb C^{n+1}$. Any nonzero vector spanning that line supplies **homogeneous coordinates** $[X_0:\cdots:X_n]$. Two vectors supply the same point precisely when one is a nonzero scalar multiple of the other. The zero vector represents no point.

On $\mathbb P^1$ every point $[S:T]$ with $T\ne0$ can be written uniquely as $[s:1]$ for $s=S/T$. When $T=0$ the only possibility is $[1:0]$. This is the point at infinity relative to this choice of affine chart. In $\mathbb P^2$ the analogous chart is

$$
(x,y)\longleftrightarrow[x:y:1],\qquad
(x,y)=(X/Z,Y/Z)\quad(Z\ne0).
$$

The missing points $[X:Y:0]$ form a projective line. They record directions in the affine plane. Indeed the lines $Y=mX+bZ$ for varying $b$ all pass through $[1:m:0]$, and vertical lines $X=cZ$ all pass through $[0:1:0]$.

## Which equations survive a change of scale? {#homogeneous}

A polynomial $F$ homogeneous of degree $d$ has $F(\lambda X)=\lambda^d F(X)$. Its zero condition therefore makes sense on projective points. Although the value can change with the representative, its vanishing is independent of the choice. An expression like $X-1=0$ would accept $[1:1]$ using one representative and reject it using $(2,2)$.

A **projective algebraic set** $V_+(S)$ is the common zero set of homogeneous polynomials $S$. Their individual degrees may differ. These sets define the projective Zariski topology. Intersections combine all equations, and the union of two zero sets is cut out by all products of one equation from each family, as in [affine space](module_01_EN.html#topology). The constant one and zero give the empty and whole sets. A nonempty irreducible closed set is a **projective variety**.

## An affine atlas {#charts}

Let $U_i$ be the open set $X_i\ne0$. These $n+1$ sets cover projective space. In $U_i$ divide all coordinates by $X_i$ and omit the resulting one in position $i$. This identifies $U_i$ with $\mathbb A^n$. The inverse inserts a one in position $i$.

The identification respects the Zariski topologies. A homogeneous equation becomes an ordinary polynomial equation upon setting $X_i=1$. Conversely if $f$ has total degree $d$, replace each chart monomial of degree $k$ by the same monomial in the homogeneous coordinates times $X_i^{d-k}$. This homogenises $f$ and recovers it on setting $X_i=1$. The zero polynomial needs no change. Thus closed sets correspond in both directions.

On the overlap $U_Z\cap U_X$ in the plane we have

$$
[x:y:1]=[1:y/x:1/x].
$$

The coordinate change is $(x,y)\mapsto(y/x,1/x)$, defined where $x\ne0$. Its inverse sends $(u,v)$ to $(1/v,u/v)$ where $v\ne0$. In general one divides all old entries by the nonzero entry of the new chart. The transition and its inverse are [regular](module_04_EN.html#regular).

## Regular maps in projective coordinates {#maps}

In affine charts, a projective algebraic set becomes an affine algebraic set by setting the chart coordinate equal to one. A map between such spaces is a **morphism** if around each source point we can choose an open neighbourhood in a source chart mapping into a target chart, with regular coordinate functions there. Regular changes of coordinates make this condition independent of our chart choices.

A useful sufficient condition is a tuple $[F_0:\cdots:F_m]$ of homogeneous polynomials of the **same degree**, with **no common zero on the source**. Scaling a representative multiplies the outputs by the same nonzero factor. Near each point choose $F_j\ne0$. The target coordinates $F_i/F_j$ are then regular fractions on that open subset of the source chart. For a specified target variety, also check its equations.

For example $[S:T]\mapsto[S^2:ST:T^2]$ maps $\mathbb P^1$ into $V_+(XZ-Y^2)$ with no common zero. The expression $[S^2:ST]$ alone fails at $[0:1]$. On $S\ne0$ we can cancel the common factor to see the identity $[S:T]$, which does extend across the missing point.

::: compute Compare coordinate charts exactly
Normalise each representative wherever the chosen coordinate is nonzero. Include a scaled representative and a point on the line at infinity.
```python
from fractions import Fraction

def chart(p, i):
    if p[i] == 0:
        return None
    return tuple(str(Fraction(v, p[i]))
                 for j, v in enumerate(p) if j != i)

for p in ((2, 3, 1), (-4, -6, -2), (1, 3, 0), (0, 1, 0)):
    print(p, chart(p, 2), chart(p, 0), chart(p, 1))
```
```output
(2, 3, 1) ('2', '3') ('3/2', '1/2') ('2/3', '1/3')
(-4, -6, -2) ('2', '3') ('3/2', '1/2') ('2/3', '1/3')
(1, 3, 0) None ('3', '0') ('1/3', '0')
(0, 1, 0) None None ('0', '0')
```
The final point is missed by two of the charts. The remaining chart supplies an ordinary pair of affine coordinates.
:::

## Exercises {#exercises}

:::: exercise Parallel lines {#ex-6-1} ★
Find the intersection of $Y=2X+Z$ and $Y=2X-3Z$. Describe this point in $U_X$.
::: solution
Subtracting gives $4Z=0$, so $Z=0$ and $Y=2X$. The coordinate $X$ must be nonzero to avoid the zero vector. Thus the point is $[1:2:0]$, with chart coordinates $(2,0)$.
```check
same(Matrix([[-2,1,-1],[-2,1,3]]).rank(),2)
same((-2)*1+2-3*0,0)
```
:::
::::

:::: exercise A change of scale {#ex-6-2} ★★
Does $[S:T]\mapsto[S^2:T]$ define a map of projective lines? Check $[1:1]$.
::: solution
The representatives $(1,1)$ and $(2,2)$ map to $[1:1]$ and $[4:2]=[2:1]$. These differ, so the expression fails to define a map. The two coordinates scale by different powers of the same factor.
```check
same(Matrix([[1,1],[4,2]]).det(),-2)
```
:::
::::

:::: exercise Global functions on a projective line {#ex-6-3} ★★★
Prove that every regular function $\mathbb P^1\to\mathbb A^1$ is constant.
::: solution nocheck
In the two affine charts the function is represented by polynomials $P(s)$ and $Q(t)$ by Module 4. On the overlap $P(s)=Q(1/s)$ for all $s\ne0$. After multiplying by a sufficiently high power of $s$ this is a polynomial identity. The positive powers of $s$ in $P$ and negative powers in $Q(1/s)$ have no counterparts on the other side, so all nonconstant coefficients vanish. The constants agree on the overlap.
:::
::::

## Check yourself {#quiz}

```quiz

? Which vector represents $[1:0:2]$?
- [ ] $(0,0,0)$
- [x] $(-2,0,-4)$
- [ ] $(2,0,1)$
> Multiply all coordinates by the same nonzero scalar.

? How many points are missing from the chart $T\ne0$ of $\mathbb P^1$?
- [x] One
- [ ] None
- [ ] Infinitely many
> Every nonzero vector with second entry zero spans the same line.

? Why must a displayed tuple defining a projective morphism avoid a common zero?
- [ ] It would increase the total degree
- [ ] Zero coordinates are individually forbidden
- [x] All zero coordinates together represent no point
> At least one output coordinate must be nonzero to choose a target chart.
```
