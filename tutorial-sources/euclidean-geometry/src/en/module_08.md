---
title: The smallest disk covering three towns
part: 3
minutes: 85
needs: Modules 2, 3, 5 and 7, squared distances
lead: Plan a transmitter for three towns. Find the least possible range, prove the site is unique and test the rule at the transition from acute to obtuse triangles.
goals:
  - Prove a lower bound using the most distant pair
  - Identify when the circumcentre is inside the triangle
  - Justify and implement a complete two-case solution
---

## Where should we place the transmitter? {#project}

Three distinct towns are marked as points $A,B,C$ on a flat map. A transmitter can be built at any point $P$. In this idealised model every point within range receives the signal, including points on the boundary. The required range is

$$
R(P)=\max\{PA,PB,PC\}.
$$

Minimise this number. Your report should give a site, a range and a reason every other site needs at least that much range. Does putting all three towns on the boundary always help? Try $A=(0,0)$, $B=(8,0)$ and $C=(4,1)$ before reading on.

A **disk** contains its boundary circle and the points inside. The **circumcircle** of a nondegenerate triangle passes through its three vertices. Its centre $O$ is the unique intersection of the perpendicular bisectors, as proved in [Module 2](module_02_EN.html#ex-2-3).

## Can two towns settle the problem? {#diameter}

Relabel the towns so $AB$ is a longest side. Let $M$ be its midpoint and $d=AB$. Every candidate satisfies

$$
d\le AP+PB\le 2R(P).
$$

To attain $R=d/2$, equality in the first inequality requires $P$ on $AB$, and equality in the second requires $PA=PB=d/2$. Thus **only $M$** could attain this bound. Test $MC\le d/2$. If it holds, the job is done. This includes collinear towns because the third lies between the farthest pair. In the opening example $MC=1$ and range 4 works. The circumcircle would waste range.

## Which side of a chord contains the centre? {#inside}

Assume now that $MC>d/2$. To see what this means, use coordinates in which $M=(0,0)$, $A=(-s,0)$, $B=(s,0)$, $C=(x,h)$ with $s=d/2$ and $h>0$. Distances give

$$
AC^2+BC^2-AB^2=2(x^2+h^2-s^2)=2(MC^2-s^2).
$$

This is positive. By the [angle test](module_03_EN.html#ex-3-3) the angle at $C$ is acute. The other angles are acute too, since the square of either remaining side is at most $AB^2$ and the other squared length in the sum is strictly positive.

The perpendicular bisector of $AB$ gives $O=(0,k)$. Equating $OA^2$ and $OC^2$ gives

$$
s^2+k^2=x^2+(h-k)^2,\qquad
k=\frac{x^2+h^2-s^2}{2h}.
$$

Thus $k>0$. More generally this calculation for **any** side shows that the circumcentre lies on the same side of the line as the opposite vertex exactly when the opposite angle is acute. Repeat for all three sides. The three open half-planes facing the opposite vertices intersect in the interior of the triangle. Hence $O$ lies inside.

## Why moving the antenna cannot help {#optimal}

::: theorem Smallest covering disk
If the disk with the longest side as diameter contains the third vertex, it is the unique smallest covering disk. Otherwise the unique smallest covering disk is the circumdisk.
:::

::: proof
The first case was proved by the two-town bound. In the second case write $\rho=OA=OB=OC$. Pick any rival point $P\ne O$ and draw the line through $O$ perpendicular to $OP$. At least one vertex $V$ lies strictly across this line from $P$. Otherwise all three vertices would lie in the closed half-plane containing $P$. Their segments and the triangle they fill would also lie there, making it impossible for $O$ on the dividing line to be an interior point.

Now $\angle POV$ is obtuse or straight. In the obtuse case the angle test gives $PV^2>PO^2+OV^2$. In the straight case $PV=PO+OV$. In either case $PV>\rho$. Therefore every other site needs a strictly greater range, proving optimality and uniqueness.
:::

## Test the switch {#switch}

::: compute Three families of sites
Use the original coordinates $A=(0,0)$ and $B=(8,0)$ so the midpoint is $(4,0)$. The script expects $AB$ to be a longest side. It checks that assumption, uses rational arithmetic and returns the centre height and **squared** radius. Predict the switch for $C=(4,h)$.
```python
from fractions import Fraction

def cover(x, h):
    assert h >= 0 and max(x*x, (x-8)**2)+h*h <= 64
    gap = (x-4)**2+h*h-16
    k = Fraction(0) if gap <= 0 else Fraction(gap, 2*h)
    r2 = 16+k*k
    assert (x-4)**2+(h-k)**2 <= r2
    return k, r2

for x, h in [(4, 1), (4, 4), (4, 6), (2, 4), (2, 0)]:
    print(x, h, *cover(x, h))
```
```output
4 1 0 16
4 4 0 16
4 6 5/3 169/9
2 4 1/2 65/4
2 0 0 16
```
For $C=(4,6)$, the midpoint alone would require range 6. The optimal centre lies $5/3$ units above it, with range $\sqrt{169/9}=13/3$. For $C=(2,4)$ the centre is only half a unit above the baseline. Explain why the numerator uses $x-4$ instead of $x$ in the code.
:::

Distinguish the towns lying on the boundary from those needed to prove the lower bound. In a right triangle all three lie on the boundary, yet the two endpoints of the hypotenuse alone force the optimal radius. In your report explain what changes for acute and obtuse triangles. If your map positions come from rounded readings, explain why a tiny positive computed difference near the switch may be inconclusive. For a broader discussion of feasibility and certificates see [Optimisation](../optimisation/module_01_EN.html#projection).

::: widget name=three-towns
Start at $(4,6)$ and compare the optimal disk with the one on diameter $AB$. Lower the height until the two disks agree. The diagram checks all three possible diameters before using the circumcircle, so you can also explore positions where $AB$ stops being a longest side. Values are rounded to three decimal places.
:::

## Exercises {#exercises}

:::: exercise Check the waste {#ex-8-1} ★
For $A=(0,0)$, $B=(8,0)$, $C=(4,1)$, find the circumradius. Compare with the smallest covering radius.
::: solution
The circumcentre height is $(1-16)/2=-15/2$. Its radius is $1+15/2=17/2$ since the third town is vertically above it. The optimum is 4. Requiring all three towns on the circle costs $9/2$ extra units of range.
```check
same(17/2-4,9/2)
```
:::
::::

:::: exercise A change of longest side {#ex-8-2} ★★
Why does the program reject $(x,h)=(0,8)$? Solve that case by hand.
::: solution
The side $BC$ has squared length 128 and is longer than $AB$. The triangle is right at $A$. The midpoint $(4,4)$ of the hypotenuse $BC$ is optimal and the squared radius is $128/4=32$.
```check
same((8**2+8**2)/4,32)
```
:::
::::

:::: exercise An extra town {#ex-8-3} ★★★
Suppose the disk of radius $\rho$ already proved optimal for three towns covers a fourth town. Could there now be a smaller optimum or a different centre with the same optimal radius?
::: solution nocheck
Any disk covering four towns covers the original three. The old lower bound and uniqueness therefore still apply, and the given disk is feasible. Both the optimal radius and the unique centre remain unchanged.
:::
::::

## Check yourself {#quiz}

```quiz
? What lower bound does a pair at distance $d$ give for the covering radius?
- [ ] $d$
- [x] $d/2$
- [ ] $2d$
> Both distances from the centre are at most the radius and their sum is at least $d$.

? Where is the optimal centre for a strictly obtuse triangle?
- [x] The midpoint of its longest side
- [ ] Always the intersection of all perpendicular bisectors
- [ ] The obtuse vertex
> The third vertex lies strictly inside the disk with the longest side as diameter.

? Which fact makes the separating-line proof work for acute triangles?
- [ ] All three sides have equal length
- [ ] Every altitude bisects its base
- [x] The circumcentre lies strictly inside the triangle
> Every line through an interior point has vertices on both sides.
```
