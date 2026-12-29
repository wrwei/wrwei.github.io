---
title: Homotopies and deformation retracts
part: 1
minutes: 65
needs: Continuous maps, subspaces and paths
lead: Shrink a punctured plane onto a circle while keeping every point away from the missing origin. The formula will let us replace a difficult space by a simpler one when studying loops.
goals:
  - Build a homotopy and verify its endpoint conditions
  - Distinguish a retraction from a deformation fixing the target
  - Prove that a deformation retract preserves based loop classes
---

## One continuous map with two inputs {#homotopy}

Write $I=[0,1]$. For continuous maps $f,g:X\to Y$ a **homotopy** from $f$ to $g$ is a continuous map $H:X\times I\to Y$ satisfying

$$
H(x,0)=f(x),\qquad H(x,1)=g(x).
$$

Think of $u\in I$ as the time in a deformation. Continuity is joint in $x,u$. We use the product topology, where products of open sets form a base. In Euclidean examples ordinary continuity in all variables suffices. Write $f\simeq g$. A homotopy **relative to** $A\subseteq X$ also requires $H(a,u)=f(a)$ for every $a\in A$ and all $u$.

A [path](../geometry-topology/module_07_EN.html#paths) is a continuous map $\alpha:I\to X$. A path homotopy **with fixed endpoints** keeps both $\alpha(0)$ and $\alpha(1)$ unchanged. For a **based loop** both endpoints equal one chosen point $x_0$. We always keep that base point fixed during a based homotopy.

If the target is a convex subset of Euclidean space, the straight interpolation $H(x,u)=(1-u)f(x)+ug(x)$ stays in the target. Where the maps agree the interpolation stays put. This proves any two paths in a convex set with the same endpoints are homotopic with endpoints fixed.

Without convexity, test the entire deformation. Straight interpolation between the two constant maps with values $(1,0)$ and $(-1,0)$ in the punctured plane passes through the missing origin. Rotating along a semicircle gives a valid homotopy instead. Failure of a particular formula alone settles nothing about existence.

## When do simpler spaces suffice? {#retract}

A nonempty space $X$ is **contractible** if its identity map is homotopic to a constant map. A **retraction** onto a subspace $A$ is a continuous map $r:X\to A$ that fixes every point of $A$. With inclusion $i:A\to X$ this says $r\circ i=\mathrm{id}_A$.

We call $A$ a **deformation retract** here when, in addition, a homotopy from $\mathrm{id}_X$ to $i\circ r$ fixes $A$ throughout. This is also called a strong deformation retract. The maps $i,r$ are then homotopy inverses. In general, maps in opposite directions whose composites are homotopic to the respective identities give a **homotopy equivalence**.

::: example The punctured plane
Let $X=\mathbb R^2\setminus\{0\}$ and $A=S^1=\{x:\|x\|=1\}$. Put

$$
\begin{aligned}
r(x)&=x/\|x\|,\\
H(x,u)&=\left(1-u+\frac{u}{\|x\|}\right)x.
\end{aligned}
$$

The factor is positive because it interpolates between two positive numbers. Thus we avoid zero, and the formula is continuous on its domain. At $u=0$ it returns $x$, at $u=1$ it gives $r(x)$, and for $\|x\|=1$ it fixes $x$ at every time. This exhibits a deformation retract. The spaces have different compactness properties, so they cannot be homeomorphic.
```check
rho=Symbol('rho',positive=True)
size=(1-u+u/rho)*rho
same(expand(size),(1-u)*rho+u)
same(size.subs(u,1),1)
same(size.subs(rho,1),1)
```
:::

## Transfer loops in both directions {#loops}

Fix $x_0\in A$. Every loop $\alpha$ in $X$ based there deforms to $i\circ r\circ\alpha$ by $(t,u)\mapsto H(\alpha(t),u)$. Its endpoints stay fixed because $H$ fixes $A$. Conversely if two loops in $A$ become homotopic in $X$, composing that homotopy with $r$ gives a homotopy back in $A$.

Thus inclusion gives a bijection on based loop classes. Module 2 will show how to multiply these classes and Module 3 will count them for the circle.

::: compute Follow the deformation onto the unit circle
Move points from inside and outside the circle. Compare the lengths with the linear interpolation $(1-u)\|x\|+u$.
```python
from math import hypot

def deform(point, u):
    factor = 1 - u + u / hypot(*point)
    return tuple(factor * x for x in point)

for p in ((3, 4), (0, 0.5), (-1, 0)):
    radii = [hypot(*deform(p, j/4)) for j in range(5)]
    print(p, [round(r, 3) for r in radii])
```
```output
(3, 4) [5.0, 4.0, 3.0, 2.0, 1.0]
(0, 0.5) [0.5, 0.625, 0.75, 0.875, 1.0]
(-1, 0) [1.0, 1.0, 1.0, 1.0, 1.0]
```
One point stays still. Explain why the origin cannot be added to this program by assigning an arbitrary direction there.
:::

## Exercises {#exercises}

:::: exercise A contraction inside a disk {#ex-1-1} ★
Contract the closed unit disk onto $(1,0)$ while keeping that point fixed.
::: solution nocheck
Let $p=(1,0)$ and use $H(x,u)=(1-u)x+up$. Its norm is at most $(1-u)\|x\|+u\le1$. It has the required endpoints and $H(p,u)=p$.
:::
::::

:::: exercise A retraction without a deformation {#ex-1-2} ★★
For the discrete two-point space $\{a,b\}$, show that $\{a\}$ is a retract but cannot be a deformation retract.
::: solution nocheck
The constant map to $a$ is continuous and fixes $a$. A deformation would give a path $u\mapsto H(b,u)$ from $b$ to $a$. The continuous image of a connected interval is connected, and no connected subset of this discrete space contains both points.
:::
::::

:::: exercise Choose a radius {#ex-1-3} ★★★
Deform the annulus $2\le\|x\|\le5$ onto the radius-three circle. Where is a point of radius five halfway through?
::: solution
Use $H(x,u)=(1-u+3u/\|x\|)x$. Radius interpolates between the original radius and three, so stays in the annulus. The radius-three points are fixed. The given point is on the same ray at radius four when $u=1/2$.
```check
same(((1-u)*5+3*u).subs(u,Rational(1,2)),4)
```
:::
::::

## Check yourself {#quiz}

```quiz

? What must a based loop homotopy keep fixed?
- [ ] Every point of the initial loop
- [x] Both endpoint values at every stage
- [ ] The length of the loop
> Both ends stay at the base point.

? When does straight interpolation always stay in a Euclidean target?
- [x] The target is convex
- [ ] The target is bounded
- [ ] The target is closed
> Convexity includes every segment between two target points.

? What distinguishes the punctured plane from the unit circle as topological spaces?
- [ ] Only the punctured plane is path connected
- [ ] Their sets of based loop classes have different cardinalities
- [x] Only the circle is compact
> The circle is closed and bounded in the plane. The punctured plane is unbounded.
```
