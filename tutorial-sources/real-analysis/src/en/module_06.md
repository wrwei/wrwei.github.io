---
title: Derivatives and the mean value theorem
part: 3
minutes: 75
needs: Modules 4 and 5
lead: A derivative describes a single point. Prove why a bound on derivatives controls a change across an entire interval.
goals:
  - Derive the necessary condition at an interior extremum
  - Prove Rolle’s theorem and the mean value theorem
  - Bound output changes and errors in approximate roots
---

## A small residual and an unknown error {#derivative}

We can check that $1.414^2=1.999396$, only $0.000604$ short of $2$. That number measures the discrepancy in the equation. How far is the input $1.414$ from the true root? A nearly flat function might change very little over a long distance. To turn a residual into an input error bound we need information about slopes.

::: definition Derivative at an interior point
For $f$ defined on a neighbourhood of $c$, the **derivative** at $c$ is the finite limit, when it exists,
$$
f'(c)=\lim_{h\to0}\frac{f(c+h)-f(c)}{h}.
$$
:::

Differentiability implies continuity at $c$. For $h\ne0$, multiply the quotient by $h$ to recover $f(c+h)-f(c)$, which tends to zero. The converse fails for $\abs x$ at zero. Its right quotient is $1$ and its left quotient is $-1$.

For the square, the quotient at $c$ simplifies to $2c+h$, so $f'(c)=2c$. This computes one tangent slope at a time. We next connect tangents to the line between two endpoints.

## Why a horizontal tangent appears {#rolle}

::: theorem Fermat’s necessary condition
If $f$ has a local maximum or minimum at an interior point $c$ and is differentiable there, then $f'(c)=0$.
:::

::: proof
At a local maximum, $f(c+h)-f(c)\le0$ for small $\abs h$. Dividing by $h>0$ gives a nonpositive quotient, while $h<0$ gives a nonnegative one. The two one-sided limits agree by differentiability, forcing both to be zero. At a minimum apply the maximum argument to $-f$.
:::

::: theorem Rolle’s theorem
Suppose $a<b$, $f$ is continuous on $[a,b]$, differentiable on $(a,b)$ and $f(a)=f(b)$. Some $c\in(a,b)$ satisfies $f'(c)=0$.
:::

::: proof
A constant function works at every interior point. Otherwise some value is strictly above or below the common endpoint value. The extreme value theorem guarantees an attained maximum or minimum of that kind. It must lie inside the interval, where Fermat’s condition applies.
:::

## Subtract the secant line {#mvt}

::: theorem Mean value theorem
If $a<b$, $f$ is continuous on $[a,b]$ and differentiable on $(a,b)$, then for some $c\in(a,b)$,
$$
f(b)-f(a)=f'(c)(b-a).
$$
:::

::: proof
Set $s=(f(b)-f(a))/(b-a)$ and $g(x)=f(x)-f(a)-s(x-a)$. The new function vanishes at both endpoints and retains the required continuity and differentiability. Its difference quotient equals that of $f$ minus $s$. Rolle’s theorem supplies $c$ with $0=g'(c)=f'(c)-s$.
:::

Apply the theorem on each subinterval $[u,v]$ of $[a,b]$. If $f'\ge0$ throughout the interior, then $f(v)\ge f(u)$ whenever $u<v$. If $f'=0$ throughout, $f$ is constant. For $\abs{f'}\le M$ we obtain the **Lipschitz bound** $\abs{f(v)-f(u)}\le M\abs{v-u}$. This quantitative form of uniform continuity requires no continuity of the derivative.

## Use a lower bound on the slope {#residual}

Suppose $f(r)=0$ and $x$ and $r$ belong to an interval where the theorem applies. If $\abs{f'}\ge m>0$ in the interior, then for $x\ne r$, $\abs{f(x)}=\abs{f'(c)}\abs{x-r}\ge m\abs{x-r}$. Thus

$$
\abs{x-r}\le\frac{\abs{f(x)}}{m}.
$$

::: example A certified root error
For $f(x)=x^2-2$ both $1.414$ and $\sqrt2$ lie in $[1,2]$, where $f'(x)=2x\ge2$. The input error is at most $0.000604/2=0.000302$.
```check
q = Rational(1414,1000)
same(q**2, Rational(1999396,1000000))
same((2-q**2)/2, Rational(302,1000000))
```
:::

::: compute Tighten the interval before estimating
Both numbers also lie in $[1.4,1.5]$. Recompute the guarantee for several lower endpoints after checking that each interval contains the root and the approximation.
```python
from fractions import Fraction

x = Fraction("1.414")
for left in map(Fraction, ("1", "1.4", "1.414")):
    assert 0 < left <= x <= Fraction("1.5")
    assert left**2 <= 2 <= Fraction("1.5")**2
    bound = abs(x*x - 2) / (2*left)
    print(left, bound, f"{float(bound):.9f}")
```
```output
1 151/500000 0.000302000
7/5 151/700000 0.000215714
707/500 151/707000 0.000213579
```
The exact fraction is the bound. Its rounded decimal helps compare sizes.
:::

## Exercises {#exercises}

:::: exercise Locate a mean value point {#ex-6-1} ★
For $f(x)=x^2$ on $[1,5]$, compute a point guaranteed by the mean value theorem.
::: solution
The secant slope is $(25-1)/4=6$. Solving $2c=6$ gives $c=3$.
```check
same(Rational(5**2-1,5-1),6)
same(diff(x**2,x).subs(x,3),6)
```
:::
::::

:::: exercise Lose just one hypothesis {#ex-6-2} ★★
Give an example with equal endpoint values and positive derivative throughout $(0,1)$. Which hypothesis of Rolle’s theorem fails?
::: solution nocheck
Take $f(x)=x$ for $0\le x<1$ and $f(1)=0$. Then $f(0)=f(1)$ and $f'=1$ inside. Continuity fails at $1$.
:::
::::

:::: exercise A derivative on a disconnected domain {#ex-6-3} ★★★
Construct a nonconstant function on $(-2,-1)\cup(1,2)$ with derivative zero everywhere. Explain exactly why the usual proof breaks down.
::: solution nocheck
Set $f=0$ on the left interval and $f=1$ on the right. At every point the function is locally constant, so the derivative is zero. A segment joining an input on the left to one on the right contains points outside the domain. The mean value theorem cannot be applied on that segment.
:::
::::

## Check yourself {#quiz}

```quiz
? Which condition is required at the endpoints for the mean value theorem?
- [ ] Equal values
- [x] Continuity from within the interval
- [ ] Zero derivative
> Differentiability is required only in the open interval.

? What can be concluded from $f'(c)=0$ alone?
- [x] The tangent at $c$ is horizontal.
- [ ] There is a strict local minimum.
- [ ] The function is constant near $c$.
> The cubic $x^3$ has derivative zero at the origin and increases through it.

? Which bound turns a small residual into a guaranteed small root error on a suitable interval?
- [ ] An upper bound on $\abs f$
- [ ] An upper bound on $\abs{f'}$
- [x] A strictly positive lower bound on $\abs{f'}$
> Divide the residual by that lower bound.
```
