---
title: Lines, circles and distances
part: 2
minutes: 50
needs: The Pythagorean theorem and Modules 1–3
lead: Two radio beacons give distances to a receiver. Find both possible locations and decide which extra fact would distinguish them.
goals:
  - Turn distances into coordinate equations
  - Describe a line even when its slope is undefined
  - Find and interpret intersections of circles
---

## Read a distance from coordinates {#distance}

On a flat map with equal scales on the two axes, the points $P=(p,q)$ and $X=(x,y)$ form opposite corners of a rectangle. The side lengths are $|x-p|$ and $|y-q|$. The diagonal joins $P$ to $X$, so the Pythagorean theorem gives

$$
d(P,X)=\sqrt{(x-p)^2+(y-q)^2}.
$$

This formula also works when one side has length zero. Moving halfway in each coordinate gives the midpoint $((p+x)/2,(q+y)/2)$. Substitute it into the distance formula. Each coordinate difference is halved, so the squared distance from either endpoint is one quarter of the original squared length.

A **circle** is the set of points at a fixed positive distance $r$ from a centre $(p,q)$. The equation is $(x-p)^2+(y-q)^2=r^2$. Both distances being compared are nonnegative, so squaring here is reversible. At a given $x$ we can solve for $y$ only if $|x-p|\le r$. At interior values of $x$ the circle has two heights. The upper and lower semicircles are graphs of the two functions $y=q+\sqrt{r^2-(x-p)^2}$ and $y=q-\sqrt{r^2-(x-p)^2}$.

## Which line passes through both points? {#lines}

If two points $(x_1,y_1)$ and $(x_2,y_2)$ have different horizontal coordinates, their slope is the rise per unit of horizontal change. Every segment of their line has the same ratio by similar triangles. This gives the point-slope equation

$$
y-y_1=m(x-x_1),\qquad m=\frac{y_2-y_1}{x_2-x_1}.
$$

If their horizontal coordinates agree but their heights differ, the line is $x=x_1$. The slope is undefined. If both coordinates agree, we have only one point and infinitely many choices of line. The general form $Ax+By=C$ with $A,B$ not both zero includes vertical lines when $B=0$.

::: example Recognise a circle in expanded form nocheck
Start from $x^2+y^2-6x+4y-12=0$. Use [completing the square](module_02_EN.html#formula) in each coordinate. Since $x^2-6x=(x-3)^2-9$ and $y^2+4y=(y+2)^2-4$, the equation becomes $(x-3)^2+(y+2)^2=25$. Its centre is $(3,-2)$ and its radius is 5.
:::

## Two distances give a line first {#intersection}

Two beacons are at $(0,0)$ and $(6,0)$. The receiver is five units from each. A single measurement would leave a whole circle. Use both measurements together.

$$
x^2+y^2=25,\qquad (x-6)^2+y^2=25.
$$

Subtract the first equation from the second. Both square terms cancel, leaving $-12x+36=0$, so $x=3$. The line halfway between the two beacons contains every point equidistant from them. Now return to the first measurement. It gives $9+y^2=25$, so $y=4$ or $y=-4$. We have two possible positions, reflected in the line through the beacons.

Knowing that the receiver is north of the horizontal axis would select $(3,4)$. A third beacon on that axis would give the same distance for both candidates. Its position matters as much as the number of measurements.

::: compute Classify intersections without taking a square root
Place two centres at $(0,0)$ and $(d,0)$ with $d>0$, and let the radii be $r$ and $s$. Subtraction now gives $2dx=d^2+r^2-s^2$. Compute $y^2$ exactly, even when $x$ is a fraction.
```python
from fractions import Fraction

for d, r, s in [(6, 5, 5), (10, 5, 5), (11, 5, 5), (4, 5, 3), (1, 5, 2)]:
    x = Fraction(d*d + r*r - s*s, 2*d)
    y2 = r*r - x*x
    count = 0 if y2 < 0 else 1 if y2 == 0 else 2
    print((d, r, s), "x =", x, "y^2 =", y2, "points =", count)
```
```output
(6, 5, 5) x = 3 y^2 = 16 points = 2
(10, 5, 5) x = 5 y^2 = 0 points = 1
(11, 5, 5) x = 11/2 y^2 = -21/4 points = 0
(4, 5, 3) x = 4 y^2 = 9 points = 2
(1, 5, 2) x = 11 y^2 = -96 points = 0
```
A negative value of $y^2$ means no real intersection. A zero value means tangency. The last example has one circle strictly inside the other. The derivation assumes distinct centres because it divides by $d$.
:::

::: widget name=beacon-circles
A stays at the origin with radius 5. Move B and change its radius. Can you make the circles touch with B inside the first circle, then with B outside? Coordinates are rounded to three decimal places.
:::

## Exercises {#exercises}

:::: exercise A vertical line {#ex-4-1} ★
Find the line and midpoint for $(2,5)$ and $(2,-1)$. Find the line of points equidistant from them.
::: solution
The joining line is $x=2$ and the midpoint is $(2,2)$. Equal squared distances give $(y-5)^2=(y+1)^2$, hence $y=2$. This horizontal line is the perpendicular bisector.
```check
same((2-5)**2,(2+1)**2)
```
:::
::::

:::: exercise A line meets a circle {#ex-4-2} ★★
Find all intersections of $y=x+1$ and $x^2+y^2=5$.
::: solution
Substitution gives $2x^2+2x-4=0$, so $(x-1)(x+2)=0$. The points are $(1,2)$ and $(-2,-1)$. Both satisfy both equations.
```check
same([u**2+(u+1)**2 for u in (1,-2)],[5,5])
```
:::
::::

:::: exercise When does a third beacon help? {#ex-4-3} ★★★
At which locations $(a,b)$ does a third exact distance distinguish $(3,4)$ from $(3,-4)$? Include the case where it coincides with a candidate.
::: solution
The difference of squared distances is $(b-4)^2-(b+4)^2=-16b$. It is nonzero exactly when $b\ne0$. Coincidence gives one zero distance and another of 8, which works.
```check
b = symbols('b')
same(expand((b-4)**2-(b+4)**2),-16*b)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why can subtracting two circle equations help?
- [ ] Every pair of circles meets twice
- [ ] The subtraction already gives both coordinates
- [x] The squared coordinate terms cancel after expansion
> When the centres differ, the surviving linear equation restricts possible intersections to a line.

? What is the centre of $(x+1)^2+(y-2)^2=9$?
- [ ] $(1,-2)$
- [x] $(-1,2)$
- [ ] $(1,2)$
> Both squared differences vanish at the centre.

? How many common points do two circles with the same centre and equal positive radii have?
- [x] Infinitely many
- [ ] Exactly one
- [ ] Exactly two
> Their equations describe the same circle. The formula dividing by the centre distance does not apply.
```
