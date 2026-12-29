---
title: Boundaries and Stokes’ formula on cubes
part: 2
minutes: 90
needs: Modules 1–2 and iterated integration
lead: When the faces of a planar mesh are traced counterclockwise, each interior edge is traversed twice in opposite directions. A careful sign convention makes those contributions cancel and turns a volume calculation into a boundary measurement.
goals:
  - Derive the exterior derivative and its pullback rule
  - Compute the oriented boundary of a parametrised cube
  - Prove Stokes’ formula for finite cubical chains
---

## The derivative measured by a loop {#exterior}

On a small rectangle follow the bottom edge to the right, then travel counterclockwise. For $\alpha=P\,dx+Q\,dy$, the horizontal pieces integrate the bottom value of $P$ minus the top value. The vertical pieces integrate the right value of $Q$ minus the left value. The fundamental theorem of calculus and Fubini turn the sum into the double integral of $Q_x-P_y$. This sign pattern defines the appropriate derivative of a one-form.

For a smooth form $\omega=\sum_I a_I\,dx^I$ on an open set, its **exterior derivative** is
$$
d\omega=\sum_I da_I\wedge dx^I
=\sum_{j,I}\partial_j a_I\,dx^j\wedge dx^I .
$$
The new differential goes on the left. For our two planar measurements,
$$
d\alpha=(Q_x-P_y)\,dx\wedge dy,\qquad
d(\star\alpha)=(P_x+Q_y)\,dx\wedge dy .
$$
In three dimensions with $\alpha=P\,dx+Q\,dy+R\,dz$, the coefficients of $d\alpha$ in cyclic order $dy\wedge dz,dz\wedge dx,dx\wedge dy$ are the components of the curl. Applying $d$ to the flux form $\star\alpha$ gives the divergence times the volume form.

::: proof Three identities used in integration
First, $d^2\omega=0$. Terms with repeated differentials vanish. The terms with indices $i,j$ and $j,i$ cancel since mixed partials agree and wedge signs differ. Second, if $\eta$ has degree $p$, then
$$
d(\eta\wedge\omega)=d\eta\wedge\omega+(-1)^p\eta\wedge d\omega .
$$
Apply the ordinary product rule to coefficients. In the second term the new differential crosses $p$ factors. Finally $d(F^*\omega)=F^*(d\omega)$. For a term $a\,dx^I$, the pullback is $(a\circ F)dF^{i_1}\wedge\cdots\wedge dF^{i_k}$. The exterior derivative of each differential factor vanishes by $d^2=0$ and $d(a\circ F)=F^*da$ by the chain rule.
:::

## A boundary has signs {#boundary}

A cubical $k$-chain $C$ is a finite formal real linear combination of the parametrised $k$-cells of Module 2. Integrate by linearity. Let $\sigma_{i,b}$ be the face of $\sigma$ obtained by fixing parameter $i$ at $b\in\{0,1\}$ and keeping the others in their original order. Use
$$
\partial\sigma=\sum_{i=1}^k(-1)^{i-1}(\sigma_{i,1}-\sigma_{i,0}),
$$
extend linearly and set the boundary of a point to zero. The sign comes from moving the outward coordinate direction into first place. On a lower face the outward vector points against the coordinate direction, contributing an extra factor of $-1$. On a square with coordinates $(s,t)$ we get the right edge minus the left edge, then the bottom minus the top. With each remaining coordinate increasing, this gives counterclockwise traversal.

Each choice of two distinct fixed coordinates and their endpoint values occurs twice in $\partial^2\sigma$. If $i<j$, fixing $i$ first moves index $j$ to position $j-1$. Fixing $j$ first leaves $i$ unchanged. The endpoint signs are identical in the two orders, while the position signs differ by $-1$. Thus $\partial^2=0$. To cancel shared faces directly as formal chains, choose matching face parametrisations. Different orientation-preserving parametrisations still give equal integrals by Module 2.

## Integration exchanges the two operations {#stokes}

::: theorem Cubical Stokes formula
For a finite smooth $k$-chain $C$ in an open domain and a smooth $(k-1)$-form $\omega$ there, with $k\ge1$,
$$
\int_C d\omega=\int_{\partial C}\omega .
$$
:::

::: proof
It suffices to take one cell $\sigma$. Pull back to the cube using the third identity above. Write
$$
\sigma^*\omega=\sum_i(-1)^{i-1}a_i\,ds^1\wedge\cdots
\wedge\widehat{ds^i}\wedge\cdots\wedge ds^k ,
$$
where the hat deletes one factor. In $d(\sigma^*\omega)$ only $\partial_i a_i$ survives from term $i$. Reordering cancels its sign. Integrating each $\partial_i a_i$ first in $s^i$ gives the upper face value of $a_i$ minus the lower. On a face with $s^i$ fixed, every other term in the original pullback vanishes because it contains $ds^i$. The surviving sign $(-1)^{i-1}$ cancels the position sign in $\partial\sigma$, leaving exactly the same difference. Add over $i$ and then over cells.
:::

Parametrise a nondegenerate triangle with vertices $A,B,C$ by $\sigma(s,t)=A+s(B-A)+(1-s)t(C-A)$. Its Jacobian in these two edge directions is $1-s$, positive inside. The edge $s=1$ collapses to $B$, with zero integral for a one-form. The other three give the oriented triangle boundary $A\to B\to C\to A$. We will use this case on a mesh.

::: compute Cancel shared edges before integrating
Tile an L-shaped region with three unit squares. For $\omega=x^2\,dy$, vertical edges at $x$ carry $x^2$ per upward unit. Compare the surviving boundary integral with the integral of $2x\,dx\wedge dy$ over all faces.
```python
from collections import Counter

cells = [(0,0), (1,0), (0,1)]
edges = Counter()
for x, y in cells:
    edges["v",x+1,y] += 1
    edges["v",x,y] -= 1
    edges["h",x,y] += 1
    edges["h",x,y+1] -= 1
outer = [(e,c) for e,c in edges.items() if c]
boundary = sum(c*x*x for (kind,x,y),c in outer if kind=="v")
interior = sum(2*x+1 for x,y in cells)
print(4*len(cells), len(outer))
print(boundary, interior)
assert boundary == interior
```
```output
12 8
5 5
```
The first row counts edge occurrences before and after cancellation. Two shared edges remove four occurrences.
:::

## Exercises {#exercises}

:::: exercise A weighted circulation {#ex-3-1} ★
For $\omega=xy\,dx+x^2y\,dy$ compute $\int_{\partial[0,1]^2}\omega$ with the standard orientation.
::: solution
The area coefficient is $2xy-x$ and integrates to zero. The right edge contributes $1/2$ and the top $-1/2$, with the others zero.
```check
same(integrate(diff(x**2*y,x)-diff(x*y,y),(x,0,1),(y,0,1)),0)
```
:::
::::

:::: exercise The lower face {#ex-3-2} ★★
On the standard cube compute the boundary integral of $\omega=(2+z)\,dx\wedge dy$.
::: solution
Only the two horizontal faces survive. They contribute $3-2=1$ with opposite signs. The exterior derivative is $dz\wedge dx\wedge dy=dx\wedge dy\wedge dz$ and integrates to one.
```check
same(integrate(diff(2+z,z),(x,0,1),(y,0,1),(z,0,1)),1)
```
:::
::::

:::: exercise Change the spanning chain {#ex-3-3} ★★★
If $C_1,C_2$ have identical oriented boundaries in a domain, prove the integrals of $d\omega$ agree. What weaker condition on $\omega$ near the boundary alone would be insufficient for this proof?
::: solution nocheck
Apply Stokes to $C_1-C_2$ whose boundary is zero. The form must be available smoothly on a neighbourhood of both full chains. Smoothness only near their common boundary would leave the interior integrals unjustified.
:::
::::

## Check yourself {#quiz}

```quiz
? Which of these parametrised edges carries a minus sign in the boundary of the ordered square?
- [ ] The right edge with increasing second parameter
- [x] The top edge with increasing first parameter
- [ ] The bottom edge with increasing first parameter
> The top is traversed from right to left.

? Why is $d^2=0$?
- [ ] All coefficients are constant.
- [ ] Every derivative is zero.
- [x] Mixed partials agree and paired wedge terms have opposite signs.
> Terms with repeated factors vanish individually.

? Which identity permits moving Stokes’ formula to the parameter cube?
- [x] $d(\sigma^*\omega)=\sigma^*(d\omega)$
- [ ] $d(\sigma^*\omega)=-\sigma^*(d\omega)$
- [ ] $\partial^2=\partial$
> The pullback respects exterior differentiation.
```
