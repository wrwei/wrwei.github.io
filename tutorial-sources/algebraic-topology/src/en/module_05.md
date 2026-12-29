---
title: The torus and its loops
part: 2
minutes: 75
needs: Winding numbers, products and integer matrices
lead: When opposite edges of a square are glued, a path can leave through the right edge and return from the left. Track its two crossing counts on a continuous lift to the plane.
goals:
  - Compute the fundamental group of a product
  - Classify based torus loops by two signed integers
  - Decide when an integer matrix gives a torus homeomorphism
---

## Two projections {#product}

Take spaces $X,Y$ with base points $x_0,y_0$. A map to $X\times Y$ is continuous exactly when both coordinates are continuous. Indeed, projections are continuous, and conversely the preimage of a basic open rectangle is the intersection of the two coordinate preimages. This observation applies both to paths and to homotopies.

::: theorem Product rule
Projection gives an isomorphism

$$
\begin{aligned}
\pi_1(X\times Y,(x_0,y_0))\\
\cong\pi_1(X,x_0)\times\pi_1(Y,y_0).
\end{aligned}
$$
:::
::: proof
Send $[\gamma]$ to the pair of projected classes. This is a homomorphism by the induced map rule, using coordinatewise multiplication in the product group. For any pair of based loops $\alpha,\beta$, the path $t\mapsto(\alpha(t),\beta(t))$ is a based loop in the product with those projections, proving surjectivity. If two loops have homotopic projections in each coordinate, pair their two based homotopies into a continuous based homotopy in the product. Thus the map is injective.
:::

## An unwrapped square {#torus}

The torus $T^2=S^1\times S^1$ can be represented by a [square with opposite sides identified](../geometry-topology/module_08_EN.html#torus). Put $P(t)=e^{2\pi i t}$ and

$$
q(x,y)=(P(x),P(y)).
$$

Points in the plane project to the same torus point if and only if they differ by an integer vector. Products of short arcs are evenly covered by disjoint open rectangles, so $q$ is a covering. Lifting a loop based at $(1,1)$ from $(0,0)$ gives a path ending at some $(m,n)\in\mathbb Z^2$.

By the product rule and [circle classification](module_03_EN.html#classification), the endpoint gives the isomorphism $\pi_1(T^2,(1,1))\cong\mathbb Z^2$. A representative for $(m,n)$ is $t\mapsto q(mt,nt)$. The intersection of a path with a drawn square edge may be complicated. The lift endpoint works even when the path travels along an edge for a while.

For example, take the horizontal loop $a(t)=q(t,0)$ of class $(1,0)$ and the vertical loop $b(t)=q(0,t)$ of class $(0,1)$. The commutator $a*b*\bar a*\bar b$ lifts to the boundary of a unit square ending at its starting corner. The lifted loop contracts linearly in the plane, and projecting gives a based contraction on the torus. This explains geometrically why the two classes commute.

## Maps built from matrices {#matrices}

Let $A$ be a two-by-two integer matrix. With $v$ a real column vector define $f_A(q(v))=q(Av)$. If $v$ changes by an integer vector $z$, then $Av$ changes by the integer vector $Az$, so the definition is independent of the representative. On each evenly covered neighbourhood use a local inverse of $q$ and compose with $A$ and $q$. This proves continuity. The base point $q(0)$ is fixed.

Lift a loop based at $q(0)$ to a path starting at zero and ending at $w\in\mathbb Z^2$. Applying $A$ to this path gives the lift of the image loop from zero to $Aw$. Thus the induced map on $\mathbb Z^2$ is multiplication by $A$.

::: theorem Homeomorphism test for these maps
The torus map $f_A$ is a homeomorphism exactly when $\det A=\pm1$.
:::
::: proof
If the determinant is a unit ($1$ or $-1$), the inverse matrix has integer entries by the two-by-two inverse formula. Then $f_{A^{-1}}$ is a continuous two-sided inverse. Conversely a homeomorphism induces an isomorphism on the fundamental group. Its inverse homomorphism on $\mathbb Z^2$ has an integer matrix $B$, whose columns are the images of the two standard generators. Hence $BA=I$ and the two integer determinants have product one.
:::

::: compute Detect points that collapse
Use a periodic grid of denominator six. Integer arithmetic modulo six gives exact images of points with those coordinates. Compare a shear, a doubling in one direction and a projection.
```python
from itertools import product

n = 6
for a, b, c, d in ((1, 1, 0, 1), (2, 0, 0, 1), (1, 0, 0, 0)):
    images = {((a*x+b*y) % n, (c*x+d*y) % n)
              for x, y in product(range(n), repeat=2)}
    print(a*d - b*c, len(images), n*n)
```
```output
1 36 36
2 18 36
0 6 36
```
Try a denominator of five. Doubling is bijective on that finite grid even though the torus map identifies $q(0,0)$ with $q(1/2,0)$. A finite test can miss collisions.
:::

## Exercises {#exercises}

:::: exercise Class of a loop {#ex-5-1} ★
Find the class of $t\mapsto q(2t+\sin(2\pi t),-3t)$ and its inverse.
::: solution
The displayed arguments provide the lift starting at zero. The endpoint is $(2,-3)$ and the inverse class is $(-2,3)$ by addition in the product group.
```check
same((2*t+sin(2*pi*t)).subs(t,1),2)
same((-3*t).subs(t,1),-3)
```
:::
::::

:::: exercise A shear {#ex-5-2} ★★
For $f(z,w)=(zw,w)$ on $S^1\times S^1$ compute the induced map, find an inverse and apply it to undo the image of $(2,3)$ in the fundamental group.
::: solution
Multiplication of complex numbers adds the two angles. Thus $(m,n)\mapsto(m+n,n)$. The inverse on the torus is $(z,w)\mapsto(z/w,w)$. The class $(2,3)$ maps to $(5,3)$ and subtracting the second component from the first recovers $(2,3)$.
```check
A=Matrix([[1,1],[0,1]])
same((A*Matrix([2,3]))[0],5)
same((A.inv()*Matrix([5,3]))[0],2)
```
:::
::::

:::: exercise An arbitrary torus map {#ex-5-3} ★★★
Explain why the determinant criterion alone cannot prove that an arbitrary continuous based map inducing the identity matrix is a homeomorphism. Construct a counterexample.
::: solution nocheck
On $[0,1]$ put $h(t)=\max(0,2t-1)$. Define $g(P(t))=P(h(t))$. The endpoint values agree after projection, so this descends continuously to the quotient circle. Its once-around lift ends at one, while half a circle is collapsed to one point. Thus $(z,w)\mapsto(g(z),w)$ induces the identity on both generators and fails injectivity. The criterion was proved for the specific maps $f_A$.
:::
::::

## Check yourself {#quiz}

```quiz

? A lift of a based torus loop starts at zero and ends at $(0,0)$. Which class does it represent?
- [x] The identity
- [ ] A generator of either factor
- [ ] No class until the path length is known
> The ordered pair of winding numbers completely determines the class.

? Which determinant guarantees that a two-by-two integer matrix gives a torus homeomorphism?
- [ ] $0$
- [ ] $2$
- [x] $-1$
> The inverse matrix then has integer entries.

? Why do the two coordinate generators commute?
- [ ] Their paths are pointwise equal
- [x] Their classes add in $\mathbb Z^2$
- [ ] Every fundamental group is abelian
> The product has two infinite cyclic factors.
```
