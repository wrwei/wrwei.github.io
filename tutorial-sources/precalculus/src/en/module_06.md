---
title: Rotations and sinusoidal motion
part: 2
minutes: 55
needs: The unit circle and inverse trigonometric functions in Module 5
lead: A wheel turns at a steady rate. Use two successive rotations to derive the angle addition formulas, then predict when a point on the wheel reaches a specified height.
goals:
  - Derive the sine and cosine of a sum
  - Read amplitude, period and phase from a formula
  - Find both crossing times in a cycle
---

## Rotate two short arrows {#addition}

A point $(x,y)$ can be reached by moving $x$ units along the arrow $(1,0)$ and $y$ units along $(0,1)$. Negative coefficients mean moving backwards. Imagine rotating the whole sheet of paper counterclockwise through angle $\alpha$ about the origin. The first arrow now points to $(\cos\alpha,\sin\alpha)$. The second is still a quarter turn ahead.

A counterclockwise quarter turn sends $(u,v)$ to $(-v,u)$. You can see this by turning the horizontal step into an upward step and the upward step into a leftward step. The second arrow therefore becomes $(-\sin\alpha,\cos\alpha)$. Walking the original signed distances along these rotated arrows gives the rotated point

$$
(x\cos\alpha-y\sin\alpha,\ x\sin\alpha+y\cos\alpha).
$$

Start with a point at angle $\beta$ on the unit circle. Its coordinates are $x=\cos\beta$ and $y=\sin\beta$. After the rotation its angle is $\alpha+\beta$. Comparing coordinates proves

$$
\begin{aligned}
\cos(\alpha+\beta)&=\cos\alpha\cos\beta-\sin\alpha\sin\beta,\\
\sin(\alpha+\beta)&=\sin\alpha\cos\beta+\cos\alpha\sin\beta.
\end{aligned}
$$

Putting $\beta=\alpha$ gives the double-angle formulas. Replacing $\beta$ by $-\beta$ gives subtraction formulas by the symmetries from [Module 5](module_05_EN.html#unit). As a quick check, rotate through $\alpha$ and then back through $-\alpha$. The first coordinate of the unit horizontal arrow returns to $\cos^2\alpha+\sin^2\alpha=1$.

::: example An exact value between familiar angles nocheck
Write $75^\circ=45^\circ+30^\circ$. The sine addition formula gives

$$
\sin 75^\circ
=\frac{\sqrt2}{2}\frac{\sqrt3}{2}+\frac{\sqrt2}{2}\frac12
=\frac{\sqrt6+\sqrt2}{4}.
$$

Adding just the two sines would give a value above 1. The unit circle rules that out immediately.
:::

## Build a clock into a circle {#wave}

Suppose a wheel has radius 4 m, its centre is 5 m above the ground and it turns once every 12 seconds. Let $t=0$ when a marked point is level with the centre and moving upwards at the right edge. Uniform angular motion gives an angle of $(2\pi/12)t$ radians after $t$ seconds. The vertical coordinate is

$$
h(t)=5+4\sin(\pi t/6).
$$

The centre height 5 is the **midline**. The radius 4 is the **amplitude**, half the difference between the maximum 9 and minimum 1. A **period** is a positive time shift that preserves every height. Increasing $t$ by 12 seconds adds $2\pi$ to the angle. This is the smallest positive period, called the **fundamental period**, since the point reaches the top just once per turn. A point starting at the top instead has an initial angle, or **phase**, of $\pi/2$. Its height is $5+4\sin(\pi t/6+\pi/2)=5+4\cos(\pi t/6)$.

For the original point, $h(t)=7$ means $\sin(\pi t/6)=1/2$. The two angles in the first turn are $\pi/6$ and $5\pi/6$. Multiplying by $6/\pi$ gives $t=1$ and $t=5$. The height is at least 7 from 1 to 5 seconds inclusive, a duration of four seconds. Within the first cycle, the height is exactly 7 only at these two times.

## Two waves with one frequency {#phase}

Suppose a measurement gives $3\cos\theta+4\sin\theta$. The coefficients suggest a right triangle with hypotenuse 5. Choose $\phi$ in the first quadrant with $\cos\phi=3/5$ and $\sin\phi=4/5$. The subtraction formula gives

$$
3\cos\theta+4\sin\theta=5\cos(\theta-\phi).
$$

So the greatest possible value is 5 and it occurs at $\theta=\phi$ modulo full turns. The two terms cannot simultaneously take their individual maxima of 3 and 4. Try finding the maximum of $a\cos\theta+b\sin\theta$ the same way. The case $a=b=0$ is a separate constant function.

::: compute A clock that misses the peak
Observe the wheel only at even seconds. Compare the highest recorded value with the exact maximum from the circle. Change the sampling interval to one second.
```python
from math import sin, cos, pi, atan2, isclose

phi = atan2(4,3)
for step in (2, 1):
    heights = []
    for t in range(0, 12, step):
        angle = pi*t/6
        heights.append(5 + 4*sin(angle))
        assert isclose(3*cos(angle) + 4*sin(angle),
                       5*cos(angle-phi), abs_tol=1e-12)
    print(step, [round(h,3) for h in heights], "max", round(max(heights),3))
```
```output
2 [5.0, 8.464, 8.464, 5.0, 1.536, 1.536] max 8.464
1 [5.0, 7.0, 8.464, 9.0, 8.464, 7.0, 5.0, 3.0, 1.536, 1.0, 1.536, 3.0] max 9.0
```
The two-second grid skips the highest point at $t=3$. A larger number of observations at exactly the same phases on later turns would repeat the same error. To see why sampling can obscure the speed of a turn, try the [sampling lesson in Fourier Analysis](../fourier-analysis/module_07_EN.html) after calculus.
:::

::: widget name=wheel-samples
Move the point from 1 to 5 seconds. The wheel shows its position and the graph shows height in metres. Change only the recording interval from 2 to 3 seconds. Why can fewer observations give a better peak estimate?
:::

## Exercises {#exercises}

:::: exercise A double angle {#ex-6-1} ★
If $\sin\theta=3/5$ and $\cos\theta=4/5$, compute $\cos(2\theta)$ and $\sin(2\theta)$.
::: solution
The cosine is $(16-9)/25=7/25$ and the sine is $2(3)(4)/25=24/25$. The sum of their squares is one, which checks the arithmetic.
```check
same(7**2+24**2,25**2)
```
:::
::::

:::: exercise Starting at the lowest point {#ex-6-2} ★★
Give the midline, amplitude and period of $h(t)=8-2\cos(\pi t/4)$. When does it first reach a maximum for $t\ge0$?
::: solution
The midline is 8, amplitude 2 and period 8. The minus sign puts the minimum at $t=0$. The first maximum is 10 at $t=4$, when the cosine equals $-1$.
```check
same(8-2*(-1),10)
```
:::
::::

:::: exercise A maximum with a negative coefficient {#ex-6-3} ★★★
Find the maximum of $-5\cos\theta+12\sin\theta$. In which quadrant does it occur?
::: solution
The amplitude is $\sqrt{25+144}=13$. Choose $\phi$ with coordinates $(-5/13,12/13)$ on the unit circle. The expression is $13\cos(\theta-\phi)$, so the maximum is 13 at $\theta=\phi$ modulo $2\pi$, in the second quadrant.
```check
same(5**2+12**2,13**2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How does a counterclockwise quarter turn move $(2,3)$?
- [ ] $(3,-2)$
- [ ] $(-2,-3)$
- [x] $(-3,2)$
> A quarter turn sends $(x,y)$ to $(-y,x)$.

? What is the smallest positive period of $\sin(3t)$?
- [ ] $6\pi$
- [x] $2\pi/3$
- [ ] $3$
> One full cycle requires $3T=2\pi$, so $T=2\pi/3$. A shift of $6\pi$ also repeats the values, but it covers nine cycles.

? Why is the maximum of $3\cos\theta+4\sin\theta$ below 7?
- [x] Sine and cosine cannot both equal 1 at the same angle
- [ ] Sine never equals 1
- [ ] Cosine is always negative
> The sum of their squares is 1. The phase calculation gives the actual maximum of 5.
```
