---
title: Change of variables in several dimensions
part: 3
minutes: 110
needs: Modules 2 and 4, determinants, Borel measures and Tonelli’s theorem
lead: A determinant tells us the volume change of a linear map. A nonlinear substitution must justify using a different matrix at every point and counting each image point once.
goals:
  - Prove substitution for a single coordinate using sections
  - Factor a general local diffeomorphism into coordinate replacements
  - Handle multiplicity by separating injective branches
---

## The volume formula {#formula}

Write $\dd x$ for Lebesgue volume in $\R^n$. We use its product structure and [Tonelli's theorem](../measure-theory/module_07_EN.html#tonelli). A $C^1$ **diffeomorphism** is a bijective $C^1$ map with $C^1$ inverse between open sets. An injective $C^1$ map on an open set with everywhere invertible derivative has open image and is such a diffeomorphism onto it. Indeed the local inverse neighbourhoods of Module 4 cover the image and the local inverses agree by injectivity.

::: theorem Change of variables
Let $F:U\to V$ be a $C^1$ diffeomorphism between open subsets of $\R^n$. For every nonnegative Borel function $g$ on $V$,
$$
\int_V g(y)\,\dd y=\int_U g(F(x))\abs{\det DF(x)}\,\dd x.
$$
Both sides may be infinite. The identity extends to integrable real Borel functions by applying it to the positive and negative parts.
:::

For $g=\mathbf1_{F(E)}$ this gives $\abs{F(E)}=\int_E\abs{\det DF}$ for Borel $E\subset U$. The image is Borel because it is the preimage of $E$ under the continuous inverse. The absolute value on the determinant makes volume insensitive to reversing orientation. [Integration of differential forms](../differential-forms/module_02_EN.html#cell) keeps track of that sign.

## Step one — change one coordinate {#sections}

Start on an open interval $I$ with $C^1$ map $\phi$ having nowhere zero derivative. Its derivative has a constant sign, so $\phi$ is strictly monotone. On every compact subinterval $[a,b]\subset I$ the fundamental theorem gives
$$
\int_a^b\abs{\phi'(s)}\,\dd s=\abs{\phi(b)-\phi(a)}.
$$
Consequently the measure $B\mapsto\int_{\phi^{-1}(B)}\abs{\phi'}$ and length agree on compact intervals inside $\phi(I)$. Restrict both measures to one such interval. They are finite, agree on the whole interval and agree on the intersection-closed family of its closed subintervals and the empty set. These generate the Borel sets, so [measure uniqueness](../measure-theory/module_07_EN.html#dynkin) gives equality there. Exhaust $\phi(I)$ by increasing compact intervals and use continuity from below. This proves substitution for indicator functions, then simple functions by linearity and nonnegative Borel functions by monotone convergence.

Now consider a diffeomorphism $E(u,s)=(u,\phi(u,s))$ with $u\in\R^{n-1}$, whose domain may be any open set. Its absolute determinant is $\abs{\partial_s\phi}$. For each fixed $u$, the domain section is open in $\R$, hence a countable disjoint union of open intervals. Each component contains a distinct rational. The derivative in $s$ is nonzero on every component, and injectivity keeps their images disjoint. The image section consists exactly of these images since $u$ stays fixed. Apply the interval result on each component, sum, and integrate in $u$ using Tonelli on the nonnegative integrands extended by zero. This proves the theorem for $E$. A coordinate permutation also satisfies it by Tonelli and has absolute determinant one, so any one coordinate may be replaced.

## Step two — factor the map locally {#factor}

If the theorem holds for $P$ and $Q$ with matching domains, substitute first through $Q$ and then through $P$. The weight becomes $\abs{\det DQ(P(x))}\abs{\det DP(x)}=\abs{\det D(Q\circ P)(x)}$ by the chain rule. We may therefore compose the elementary transformations.

Fix $a\in U$. Permute output coordinates so every leading square minor of $DF(a)$ is nonzero. To see why, choose the first row with a nonzero first entry. Having selected $k-1$ rows independent in the first $k-1$ columns, they remain independent in the first $k$ columns. These $k$ columns have rank $k$, so another row extends the selection. Continue to $n$.

In this order define $P_0(x)=x$ and
$$
P_j(x)=(F_1(x),\ldots,F_j(x),x_{j+1},\ldots,x_n).
$$
The determinant at $a$ is the corresponding leading minor by block triangularity. Module 4 and finite intersection give one open neighbourhood $W$ of $a$ on which every $P_j$ is a diffeomorphism onto its image. The transition $P_j\circ P_{j-1}^{-1}$ changes only coordinate $j$ on $P_{j-1}(W)$. Composing the transitions proves the theorem on $W$, undoing the initial permutation at the end.

## Step three — count points once {#patches}

Use a countable cover by open balls $W_i$ inside such neighbourhoods. Balls with rational centres and positive rational radii suffice because each point inside an open set lies in one of these balls contained in it. Make disjoint Borel pieces $E_i=W_i\setminus\bigcup_{j<i}W_j$. Apply the local identity on $W_i$ with $g\,\mathbf1_{F(E_i)}$, interpreted as zero outside $F(E_i)$. By injectivity its pullback restricts the integral to $E_i$. The images partition $V$, so countable addition proves the global identity.

::: compute Two inverse branches
For $F(x,y)=(x,y^2)$ on $0<x<1$, $-1<y<1$, remove $y=0$ and treat each half separately. Each covers the open unit square once. Integrate $g(u,v)=1+v$ against $\abs{2y}$ by midpoints on each half and print both the single and double counts.
```python
from math import fsum

for n in (4,16,64,256):
    def branch(sign):
        ys = [sign*(j+.5)/n for j in range(n)]
        return fsum((1+y*y)*abs(2*y) for y in ys)/n
    upper, lower = branch(1), branch(-1)
    print(n, f"{upper:.8f} {upper+lower:.8f}")
```
```output
4 1.48437500 2.96875000
16 1.49902344 2.99804688
64 1.49993896 2.99987793
256 1.49999619 2.99999237
```
One branch gives $\int_0^1(1+v)\,\dd v=3/2$. Together they give three. Discarding just the critical line does not fix the double coverage.
:::

## Exercises {#exercises}

:::: exercise Shear and stretch {#ex-7-1} ★
Find the area of the image of the open unit square under $F(x,y)=(x,(1+x)y)$.
::: solution
The first coordinate is retained, and the second has positive slope $1+x$. Invert by division. Area is $\int_0^1(1+x)\,\dd x=3/2$.
```check
same(integrate(1+x,(x,0,1)),S(3)/2)
```
:::
::::

:::: exercise Sum and product {#ex-7-2} ★★
Use $F(x,y)=(x+y,xy)$ on $0<y<x<1$. Explain injectivity and find the area of its image.
::: solution
The two outputs determine $x,y$ as the two roots of a monic quadratic, and their order identifies each root. The determinant is $x-y>0$. Thus the area is $\int_0^1\int_0^x(x-y)\,\dd y\,\dd x=1/6$. On the full square interchanging the inputs would duplicate almost all readings.
```check
same(Matrix([x+y,x*y]).jacobian([x,y]).det(),x-y)
same(integrate(x-y,(y,0,x),(x,0,1)),S.One/6)
```
:::
::::

:::: exercise A density near a fold {#ex-7-3} ★★★
A point $(X,Y)$ is uniform on the open unit square. Find the density of $(X,Y^2)$ and verify its total mass.
::: solution
Use the inverse $(u,v)\mapsto(u,\sqrt v)$ with determinant $1/(2\sqrt v)$. Substituting into the probability integral for every Borel target set gives this density on the unit square and zero outside. Its integral is $[\sqrt v]_0^1=1$. Unboundedness near zero is compatible with finite mass.
```check
same(integrate(1/(2*sqrt(v)),(v,0,1)),1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which weight converts volume under $F$?
- [ ] $\operatorname{tr} DF$
- [x] $\abs{\det DF}$
- [ ] $\norm{DF}$
> Volume is insensitive to an orientation reversal.

? Why do the local coordinate replacements exist?
- [ ] Every minor of an invertible matrix is nonzero.
- [x] A row order makes all leading minors nonzero at the point.
- [ ] The determinant is constant on the whole domain.
> Apply local inversion to each partial replacement.

? Why disjointify the covering balls?
- [x] To count every point exactly once
- [ ] To force every determinant to be positive
- [ ] To replace the function by a constant
> Injectivity keeps images of disjoint pieces disjoint.
```
