---
title: Project — locating a source with two sensors
part: 3
minutes: 105
needs: Modules 4–7, iterated integrals and trigonometric substitution
lead: Two distance readings can locate a source above a line. Near the line, a tiny measurement error can change the number of possible locations. Derive and test an uncertainty region through that transition.
goals:
  - Separate two inverse branches and identify their common critical line
  - Compare a linear sensitivity estimate with an exact feasible region
  - Compute area by two methods and test a singular limit
---

## Define the experiment before inverting {#model}

Return to the sensors at $(0,0)$ and $(2,0)$. Their squared distances are $s=x^2+y^2$ and $t=(x-2)^2+y^2$. Assume the source is known to be in $y\ge0$. Use units in which the half-separation is one. For a reference source $(1,b)$, $b\ge0$, record two centred channels
$$
u=\tfrac12(s+t)-1-b^2=(x-1)^2+y^2-b^2,\qquad
v=\tfrac12(s-t)=2(x-1).
$$
Take a deterministic tolerance box $\abs u\le d$, $\abs v\le d$, with $0<d\le1/2$. The tolerance applies **after** combining the readings. Separate bounds on $s,t$ would give a rotated rectangle. For instance, bounding each raw error by $d$ gives $\abs{u+v}\le d$ and $\abs{u-v}\le d$, a diamond described by $\abs u+\abs v\le d$. No probability distribution is assumed. Our task is to give the extreme heights and area of all consistent source positions and decide when the linearised area is accurate to five percent relative to the exact area.

The forward map $F=(u,v)$ and its inverse branches satisfy
$$
DF(x,y)=\begin{pmatrix}2(x-1)&2y\\2&0\end{pmatrix},\quad
\det DF=-4y,\qquad
x=1+v/2,\quad y=\pm\sqrt{b^2+u-v^2/4}.
$$
Positive radicand gives two positions before the half-plane restriction, zero gives one, and a negative value gives none. On $y>0$ the positive branch is smooth. On $y=0$ rank falls to one. This is exactly the fold of Module 5 after subtracting a known quadratic function of $v$.

## What linearisation predicts {#linear}

At $(1,b)$ with $b>0$ the rows of $DF$ are orthogonal. Solving for first-order displacements gives $\Delta x=v/2$ and $\Delta y=u/(2b)$. The predicted rectangle has width $d$, height $d/b$ and area $A_{\rm lin}=d^2/b$. This estimate suggests unbounded area as $b\downarrow0$ with fixed tolerance. Check the hypotheses before accepting it.

The smallest radicand in the box is $b^2-d-d^2/4$ and the largest is $b^2+d$. The latter is attained at $v=0$. Since the box is connected, the radicand attains every intermediate value. The exact heights therefore range from
$$
y_{\min}=\sqrt{\max(0,b^2-d-d^2/4)}
,\qquad y_{\max}=\sqrt{b^2+d}.
$$
Only when $b^2>d+d^2/4$ does the **whole closed box** stay inside the smooth inverse domain. There the height error has the exact representation
$$
y-b=\frac{u-v^2/4}{y+b},\qquad
\abs{y-b}\le\frac{d+d^2/4}{y_{\min}+b}.
$$
At fixed positive $b$ and small $d$ the denominator approaches $2b$. Shrinking $b$ at the same time removes that uniform protection.

## Area at and beyond the fold {#area}

For $y>0$ apply Module 7 to the inverse on the part of the box where $b^2+u-v^2/4>0$. Its absolute determinant is $1/(4\sqrt{b^2+u-v^2/4})$. Points with $y=0$ add zero planar area. Integrate first in $u$ from $\max(-d,v^2/4-b^2)$ to $d$. The upper limit always gives a positive radicand here. An inverse square root at the lower end has a finite integral. By symmetry in $v$ the result is
$$
A=\int_0^d\left[
\sqrt{b^2+d-v^2/4}-\sqrt{\max(0,b^2-d-v^2/4)}
\right]\dd v .
$$
A direct vertical slice at $x=1+v/2$ gives the same height difference, with $\dd x=\dd v/2$ and two symmetric halves. This is an independent geometric check on the factor four in the Jacobian.

For a closed expression set $J(a)=\int_0^d\sqrt{\max(0,a-v^2/4)}\,\dd v$. This vanishes for $a\le0$. For $a>0$, put $w=\min(d,2\sqrt a)$ and substitute $v=2\sqrt a\sin t$ up to $w$. Integrating $2a\cos^2t$ gives
$$
J(a)=\tfrac w2\sqrt{a-w^2/4}+a\arcsin\!\left(\frac{w}{2\sqrt a}\right),\qquad
A=J(b^2+d)-J(b^2-d).
$$

::: compute Check the area by vertical slices
Print the reference height, exact-formula area, midpoint discrepancy and relative linearisation error. Use a dash where the linear inverse is unavailable.
```python
from math import asin, fsum, pi, sqrt

def J(a,d):
    if a <= 0:
        return 0.0
    if d >= 2*sqrt(a):
        return pi*a/2
    return d*sqrt(a-d*d/4)/2 + a*asin(d/(2*sqrt(a)))

def exact(b,d):
    return J(b*b+d,d)-J(b*b-d,d)

def slices(b,d,n):
    def height(x):
        return (sqrt(b*b+d-(x-1)**2)
                -sqrt(max(0,b*b-d-(x-1)**2)))
    return d*fsum(height(1-d/2+d*(i+.5)/n) for i in range(n))/n

d = .1
for b in (1,.4,.3,.2,.1,0):
    area = exact(b,d)
    discrepancy = abs(slices(b,d,4096)-area)
    assert discrepancy < 1e-8
    err = f"{abs(d*d/b-area)/area:.4%}" if b else "-"
    print(f"{b:.1f} {area:.9f} {discrepancy:.2e} {err}")
```
```output
1.0 0.010016753 2.51e-13 0.1672%
0.4 0.026584647 5.46e-12 5.9608%
0.3 0.043493210 5.74e-12 23.3597%
0.2 0.037304915 6.70e-12 34.0306%
0.1 0.033040186 7.57e-12 202.6617%
0.0 0.031490516 7.95e-12 -
```
At $d=0.1$ the five-percent target holds for $b=1$ but already fails at $b=0.4$, where the box still lies on a smooth branch. Existence of a local inverse does not set the accuracy of a finite linear approximation. Near a partially clipped lower curve the midpoint rule can converge more slowly. Compare at several resolutions before trusting a new case.
:::

For a project report include a diagram of the two channels, the box condition, a comparison of the area methods and a case where the accuracy target and the smoothness test disagree. Repeat with $d=0.05$ and $b=0.4$. Explain how knowing the side of the sensor line affects the area.

::: widget name=sensor-fold
Keep $d=0.1$ and lower $b$ from $1$ through $0.4$ to $0$. When does the green region first touch the sensor line? The axes adapt separately to show the edges of the feasible set. Use the displayed areas to compare different settings.

The contact height is $b=\sqrt{0.1+0.1^2/4}\approx0.3202$. The first slider position below that threshold is $0.30$. The linear inverse at the reference still exists there but cannot describe every allowed reading. Reset to $b=0.4$ and halve $d$ to $0.05$. The relative area error falls below five percent. At $b=0$, try reducing $d$ by a factor of four and predict the area ratio using Exercise 3.
:::

## Exercises {#exercises}

:::: exercise Recover a point {#ex-8-1} ★
With $b=1$, $u=0.01$ and $v=0.2$, find the exact upper position and compare with the linear prediction.
::: solution
Here $v^2/4=0.01$, giving $(1.1,1)$. The linear prediction is $(1.1,1.005)$. The quadratic horizontal contribution accounts for all the change in the first channel.
```check
same(1+S(1)/100-(S.One/5)**2/4,1)
same(1+S(1)/200,S(201)/200)
```
:::
::::

:::: exercise Both branches {#ex-8-2} ★★
Without side information, what is the feasible area? Can the two branches meet?
::: solution nocheck
Reflection in $y=0$ preserves the readings. The reflected region and the original meet at most on that line, which has zero area. Their union has area $2A$. They meet exactly when $b^2\le d+d^2/4$, by the minimum-height calculation.
:::
::::

:::: exercise A different scaling law {#ex-8-3} ★★★
At $b=0$ show $A/d^{3/2}\to1$ as $d\downarrow0$. Compare with fixed $b>0$.
::: solution nocheck
Put $v=dt$. At $b=0$ the ratio becomes $\int_0^1\sqrt{1-dt^2/4}\,\dd t$, tending uniformly in the integrand to one. For fixed $b>0$ eventually no clipping occurs. Rationalise the difference of square roots to get $2d$ divided by their sum, which tends uniformly to $2b$. Hence $A/d^2\to1/b$. The change of exponent reflects loss of first-order height sensitivity.
:::
::::

## Check yourself {#quiz}

```quiz
? Where is the forward derivative singular?
- [ ] $x=1$
- [x] $y=0$
- [ ] $v=0$ only
> Its determinant is $-4y$.

? Which condition keeps every reading in the closed box on a smooth upper branch?
- [ ] $b>0$ alone
- [ ] $d>b^2$
- [x] $b^2>d+d^2/4$
> Check the minimum radicand over the entire box.

? Why can the area stay finite at a fold?
- [x] The inverse square root is locally integrable at zero.
- [ ] The inverse derivative stays bounded.
- [ ] The two branches cancel as signed areas.
> The nonnegative integral counts the area of the chosen branch.
```
