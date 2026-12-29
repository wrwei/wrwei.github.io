---
title: Projection and separating hyperplanes
part: 1
minutes: 60
needs: Vectors, dot products, norms and the extreme value theorem
lead: A requested delivery plan exceeds capacity. Find the smallest change that makes it feasible, then use the correction itself to prove that the original plan was impossible.
goals:
  - Distinguish feasibility, existence and uniqueness
  - Prove the nearest-point inequality in Euclidean space
  - Use a projected point to separate a target from a convex set
---

## A plan just outside the triangle {#triangle}

A van can carry five units in total. Loads $x$ and $y$ may be split into fractions. Two customers ask for four and three units. The possible pairs form the triangle

$$
C=\{(x,y):x\ge0,\ y\ge0,\ x+y\le5\}.
$$

Reducing both requests by one gives $(3,2)$. Reducing just the first gives $(2,3)$. Which is better? The answer depends on the objective. If we minimise the sum of the two shortfalls, both tie. If we minimise the sum of squared changes, they cost 2 and 4 respectively. This lesson uses squared Euclidean distance. It assigns the same weight to each coordinate, so we first need comparable units.

A set is **convex** when the entire segment between any two of its points stays in the set. Each linear inequality has this property, since evaluating a linear expression at a mixture gives the same mixture of its values. Intersecting convex sets preserves the property. If each load had to be a whole number, the midpoint of $(3,2)$ and $(2,3)$ would be forbidden. The same proof would no longer apply.

## Why a closest point exists {#projection}

::: theorem Euclidean projection
For any nonempty closed convex set $C\subseteq\mathbb R^n$ and target $a$, there is exactly one point $p=P_C(a)$ minimising $\|z-a\|^2$ over $z\in C$. For $p\in C$ the following condition characterises this point.

$$
(a-p)^\top(z-p)\le0\quad\text{for all }z\in C.
$$
:::

::: proof
Choose any $z_0\in C$. A closer point must lie in the closed ball of radius $\|z_0-a\|$ about $a$. The intersection of this ball with $C$ is nonempty and compact in finite dimensions. The continuous objective attains its minimum there. This works even for an unbounded $C$.

Take any minimiser $p$ and feasible $z$. For $0<t\le1$, convexity allows $p+t(z-p)$. Subtract the minimum squared distance from its squared distance and divide by $t$ to obtain

$$
0\le 2(p-a)^\top(z-p)+t\|z-p\|^2.
$$

Let $t$ decrease to zero. This gives the claimed sign. Conversely, if the sign condition holds, then

$$
\|z-a\|^2=\|p-a\|^2+\|z-p\|^2-2(a-p)^\top(z-p)
\ge \|p-a\|^2+\|z-p\|^2.
$$

Every other feasible point has strictly greater squared distance. This proves sufficiency and uniqueness together.
:::

## The separating plane {#separation}

Suppose $a\notin C$. Then $n=a-p\ne0$ and the projection inequality reads $n^\top z\le n^\top p$ throughout $C$. The target satisfies $n^\top a=n^\top p+\|n\|^2$. The hyperplane $n^\top z=n^\top p$ **supports** the set at $p$. Move it halfway towards $a$ and both sides are now strictly separated. The vector $n$ therefore gives a short proof that the target lies outside the set.

::: example Verifying the van allocation nocheck
For $a=(4,3)$ and $p=(3,2)$ the residual is $n=(1,1)$. The required inequality is just $x+y\le5$. Every feasible pair satisfies it, proving $p$ optimal. The original request lies on $x+y=7$, so $x+y=6$ strictly separates it from every feasible plan.
:::

::: compute Check a continuum using three vertices
Every point in the triangle is a convex combination of its three corners, with weights $1-(x+y)/5,x/5,y/5$. The expression being checked is affine in $z$. A nonpositive result at all three corners therefore proves the inequality on the entire triangle. We also test a tempting alternative.
```python
def residuals(a, p):
    corners = [(0, 0), (5, 0), (0, 5)]
    assert min(p) >= 0 and sum(p) <= 5
    return [sum((ai-pi)*(zi-pi) for ai, pi, zi in zip(a, p, z))
            for z in corners]

for p in [(3, 2), (2, 3)]:
    values = residuals((4, 3), p)
    print(p, values, max(values) <= 0)
```
```output
(3, 2) [-5, 0, 0] True
(2, 3) [-4, 6, -4] False
```
A positive value supplies a direction towards a feasible point that initially decreases the distance. The corner itself need not be nearer. To see why, look again at the term multiplied by $t$ in the proof.
:::

A different target can change which restrictions matter. Trying the same equal reduction for $(9,1)$ gives $(6.5,-1.5)$ on the capacity line. This point fails the nonnegativity test. Exercise 2 locates the true projection at a corner.

## Exercises {#exercises}

:::: exercise Which assumption matters? {#ex-1-1} ★
Give a nonempty convex subset of the real line with no nearest point to zero. Then give a closed set with two nearest points to zero.
::: solution nocheck
On $(0,1]$ the distances approach zero without reaching it. This set lacks closedness. In the closed set $\{-1,1\}$ both points have distance one from zero, so both are nearest. The set is nonconvex because it omits their midpoint.
:::
::::

:::: exercise A corner solution {#ex-1-2} ★★
Find the projection of $(9,1)$ onto the delivery triangle. Verify it without searching the edges.
::: solution
Take $p=(5,0)$. For any feasible $(x,y)$ the residual product is $4(x-5)+y\le-4y+y=-3y\le0$. Thus $p$ is the unique projection and the squared distance is $17$.
```check
same([4*(x-5)+y for x,y in [(0,0),(5,0),(0,5)]],[-20,0,-15])
same((9-5)**2+1**2,17)
```
:::
::::

:::: exercise Can projections magnify a change? {#ex-1-3} ★★★
For the same nonempty closed convex $C$, let $p=P_C(a)$ and $q=P_C(b)$. Show $\|p-q\|\le\|a-b\|$.
::: solution nocheck
Use $z=q$ for the first projection and $z=p$ for the second. Adding yields $\|p-q\|^2\le(a-b)^\top(p-q)\le\|a-b\|\|p-q\|$. If $p=q$ the result holds directly. Otherwise divide by the positive norm.
:::
::::

## Check yourself {#quiz}

```quiz
? Why can the triangle be checked at its corners?
- [ ] Every feasible load must be an integer
- [x] The expression is affine and the corners generate the triangle by convex combinations
- [ ] Closest points always lie at corners
> Each value is a weighted average of the corner values with nonnegative weights summing to one.

? For an exterior target $a$, which outward normal at the projection $p$ points from $p$ towards $a$?
- [x] $a-p$
- [ ] $p-a$
- [ ] $0$
> Taking $n=a-p$ gives $n^\top z\le n^\top p$ for every feasible $z$, while $n^\top a-n^\top p=\|a-p\|^2>0$.

? What is $P_C(a)$ when $a$ is feasible?
- [ ] The origin in every case
- [ ] The nearest boundary point in every case
- [x] $a$
> Zero distance is attainable and only the point itself attains it.
```
