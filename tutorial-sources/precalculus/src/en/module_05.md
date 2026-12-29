---
title: Angles and the unit circle
part: 2
minutes: 55
needs: Module 4 and the Pythagorean theorem
lead: Walk a given distance around a circular track. How far east and north have you moved? Sine and cosine keep track of both coordinates through a whole turn.
goals:
  - Convert between degrees, radians and arc lengths
  - Derive the key exact values of sine and cosine
  - Recover all angles with a given coordinate
---

## Measure a turn by its arc {#radians}

Start on the positive horizontal axis and take counterclockwise turns as positive. A circle of radius $r>0$ has circumference $2\pi r$. Doubling the radius doubles every arc subtending a given angle at the centre. The ratio of arc length to radius therefore measures the angle independently of the size of the circle.

One **radian** is the angle for which the arc length equals the radius. A full turn is $2\pi$ radians, a half turn is $\pi$ radians and a quarter turn is $\pi/2$ radians. To convert degrees to radians, multiply by $\pi/180$. For a turn through $\theta$ radians in a single direction, the distance travelled along the circle is $r|\theta|$. The sign of $\theta$ records the direction.

::: example The distance walked and the distance between the ends nocheck
A quarter turn on a track of radius 10 m covers $5\pi$ metres along the track. The start is $(10,0)$ and the end is $(0,10)$. The straight-line distance is $\sqrt{10^2+10^2}=10\sqrt2$ metres, less than the arc length.
:::

## A pair of coordinates {#unit}

The **unit circle** has centre $(0,0)$ and radius one. The point reached after turning through $\theta$ from $(1,0)$ defines the pair $(\cos\theta,\sin\theta)$. Since the coordinates lie on $x^2+y^2=1$,

$$
\cos^2\theta+\sin^2\theta=1.
$$

Here $\cos^2\theta$ means $(\cos\theta)^2$. Both coordinates repeat after $2\pi$. Reflection across the horizontal axis changes $\theta$ to $-\theta$, so cosine is even and sine is odd. Reflection across the vertical axis sends $\theta$ to $\pi-\theta$, preserving the sine and reversing the cosine.

Scaling to radius $r$ gives $(r\cos\theta,r\sin\theta)$. In the first quadrant, dropping a perpendicular to the horizontal axis produces a right triangle with hypotenuse $r$. Dividing the opposite and adjacent sides by $r$ recovers sine and cosine. Whenever $\cos\theta\ne0$, the slope of the line from the centre to the point is $\tan\theta=\sin\theta/\cos\theta$.

## Exact values from two drawings {#exact}

Draw a square with side length one. Its diagonal has length $\sqrt2$ and makes an angle of $\pi/4$ with the base. The two coordinates on the unit circle are therefore both $1/\sqrt2=\sqrt2/2$.

Next draw an equilateral triangle with side length two. An altitude splits it into two right triangles. Each has hypotenuse 2, short leg 1 and long leg $\sqrt{4-1}=\sqrt3$. The altitude halves the top angle of $\pi/3$ into two angles of $\pi/6$. Read the ratios from either acute angle.

| Degrees | Radians | Cosine | Sine |
|---|---|---|---|
| $0^\circ$ | $0$ | $1$ | $0$ |
| $30^\circ$ | $\pi/6$ | $\sqrt3/2$ | $1/2$ |
| $45^\circ$ | $\pi/4$ | $\sqrt2/2$ | $\sqrt2/2$ |
| $60^\circ$ | $\pi/3$ | $1/2$ | $\sqrt3/2$ |
| $90^\circ$ | $\pi/2$ | $0$ | $1$ |

## One coordinate can mean two directions {#angles}

Solve $\sin\theta=1/2$. The horizontal line of height $1/2$ meets the circle twice. In one turn, the table gives $\pi/6$ and reflection gives $5\pi/6$. Adding any whole number of turns gives all the solutions.

$$
\theta=\frac{\pi}{6}+2k\pi\quad\text{or}\quad
\theta=\frac{5\pi}{6}+2k\pi,\qquad k\in\mathbb Z.
$$

The inverse function $\arcsin$ selects the single angle in $[-\pi/2,\pi/2]$ with the given sine. Similarly $\arccos$ selects an angle in $[0,\pi]$. These restrictions make each inverse a function, as in [Module 3](module_03_EN.html#inverse). For instance $\arcsin(\sin(5\pi/6))=\pi/6$.

::: compute Recover a direction from both coordinates
A slope alone cannot distinguish opposite directions. Python's ```atan2(y, x)``` uses the signs of both coordinates. Its angle is in radians. Here we express the same direction in degrees between 0 inclusive and 360 exclusive.
```python
from math import atan2, degrees, hypot, sin, cos, isclose

for x, y in [(3, 4), (-3, -4), (0, 2), (-3, 4), (3, -4)]:
    r = hypot(x, y)
    assert r > 0
    angle = atan2(y, x)
    assert isclose(r*cos(angle), x, abs_tol=1e-12)
    assert isclose(r*sin(angle), y, abs_tol=1e-12)
    print((x,y), "radius", r, "degrees", round(degrees(angle) % 360, 3))
```
```output
(3, 4) radius 5.0 degrees 53.13
(-3, -4) radius 5.0 degrees 233.13
(0, 2) radius 2.0 degrees 90.0
(-3, 4) radius 5.0 degrees 126.87
(3, -4) radius 5.0 degrees 306.87
```
At the origin no direction is geometrically defined. The example excludes that input before asking for an angle.
:::

## Exercises {#exercises}

:::: exercise Arc length {#ex-5-1} ★
Convert $150^\circ$ to radians. How long is the corresponding arc on a circle of radius 6?
::: solution
Multiplying by $\pi/180$ gives $5\pi/6$. The arc length is $6(5\pi/6)=5\pi$.
```check
same(6*Rational(150,180),5)
```
:::
::::

:::: exercise A missing sign {#ex-5-2} ★★
Suppose $\cos\theta=-3/5$ and $\pi<\theta<3\pi/2$. Find $\sin\theta$ and $\tan\theta$.
::: solution
The square of the sine is $1-9/25=16/25$. In the third quadrant both coordinates are negative. Thus $\sin\theta=-4/5$ and $\tan\theta=4/3$.
```check
same(Rational(-3,5)**2+Rational(-4,5)**2,1)
same(Rational(-4,5)/Rational(-3,5),Rational(4,3))
```
:::
::::

:::: exercise All solutions in two turns {#ex-5-3} ★★★
Find every $\theta$ in $0\le\theta<4\pi$ with $\cos\theta=-1/2$.
::: solution nocheck
In the first turn a vertical line at $-1/2$ meets the circle at angles $2\pi/3$ and $4\pi/3$. Add $2\pi$ to each for the second turn, giving $8\pi/3$ and $10\pi/3$. The line has only two intersections per turn.
:::
::::

## Check yourself {#quiz}

```quiz
? Which coordinate gives the sine on the unit circle?
- [x] The vertical coordinate
- [ ] The horizontal coordinate
- [ ] The distance from the origin
> The ordered pair is $(\cos\theta,\sin\theta)$.

? At which angle is the tangent undefined?
- [ ] $\pi$
- [ ] $0$
- [x] $\pi/2$
> The cosine vanishes at $\pi/2$, so the corresponding line is vertical.

? How far does a point travel in a turn of $-2$ radians on a circle of radius 3?
- [ ] $-6$
- [x] $6$
- [ ] $6\pi$
> Arc length uses the magnitude of the angle in radians.
```
