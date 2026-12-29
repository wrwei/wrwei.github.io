---
title: Nonlinear equations
part: 1
minutes: 70
needs: Modules 1 and 2, derivatives and continuity
lead: Combine the reliability of a bracket with the speed of a tangent step. Learn how to certify the error even when the true root is unknown.
goals:
  - Prove an error bound for bisection
  - Derive Newton's iteration and its local quadratic error estimate
  - Use a derivative bound or bracket width to stop safely
---

## A bracket is a certificate {#bisection}

Suppose $f$ is continuous on $[a,b]$ and its endpoint values have opposite signs. The intermediate value theorem guarantees at least one root in the interval. This **bracket** may contain several roots. If $f$ is strictly monotone it contains exactly one.

Evaluate at $m=(a+b)/2$. If $f(m)=0$ in exact arithmetic, stop. Otherwise keep the half whose endpoints have opposite signs. Each **bisection** preserves a bracket and halves the width. After $n$ halvings the new midpoint $m_n$ is within half the current width of some root $r$ in that bracket, so

$$
|m_n-r|\le\frac{b-a}{2^{n+1}}.
$$

::: example Twenty halvings
To compute $\sqrt2$ solve $f(x)=x^2-2=0$ on $[1,2]$. The signs are opposite and $f'>0$. After 19 halvings the midpoint error is bounded by $2^{-20}\approx9.54\times10^{-7}$, already below $10^{-6}$. Twenty halvings give $2^{-21}\approx4.77\times10^{-7}$.
```check
holds(Rational(1,2**20)<Rational(1,10**6))
holds(Rational(1,2**19)>Rational(1,10**6))
rounds(10**7*Rational(1,2**21),"4.77")
```
:::

A sign change across a pole provides no guarantee. For example $1/x$ changes sign across zero and never vanishes. A repeated root such as the zero of $(x-1)^2$ may also escape a sign-change search.

## A tangent step {#newton}

At $x_j$, replace $f$ by the tangent line $f(x_j)+f'(x_j)(x-x_j)$. Its zero gives **Newton's method**, provided the derivative is nonzero.

$$
x_{j+1}=x_j-\frac{f(x_j)}{f'(x_j)}.
$$

::: theorem A local error estimate
Suppose $f$ has two continuous derivatives near $r$, $f(r)=0$, and on an interval about $r$ we have $|f'|\ge m>0$ and $|f''|\le M$. For an iterate in that interval,

$$
|x_{j+1}-r|\le\frac{M}{2m}|x_j-r|^2 .
$$
:::

::: proof
Expand $f(r)$ about $x_j$ using Taylor's theorem with remainder. For some $\xi$ between $x_j$ and $r$,

$$
0=f(x_j)+f'(x_j)(r-x_j)+\tfrac12f''(\xi)(r-x_j)^2.
$$

Divide by $f'(x_j)$ and substitute the Newton step. Taking absolute values gives the bound. A sufficiently small starting error keeps the next iterate inside the same neighbourhood and makes the error decrease at least quadratically.
:::

::: compute Compare two approaches to the same root
For $f(x)=x^2-2$ the Newton step simplifies to $(x+2/x)/2$. Print the two estimates before updating either. The last column compares Newton's estimate to the library square root, itself a rounded number.
```python
from math import sqrt

lo, hi = 1.0, 2.0
z = 1.5
for j in range(6):
    mid = (lo+hi)/2
    print(j, f"{mid:.7f}", f"{z:.12f}", f"{abs(z-sqrt(2)):.2e}")
    if mid**2 < 2:
        lo = mid
    else:
        hi = mid
    z = (z+2/z)/2
```
```output
0 1.5000000 1.500000000000 8.58e-02
1 1.2500000 1.416666666667 2.45e-03
2 1.3750000 1.414215686275 2.12e-06
3 1.4375000 1.414213562375 1.59e-12
4 1.4062500 1.414213562373 2.22e-16
5 1.4218750 1.414213562373 2.22e-16
```
By the last two iterations the displayed Newton estimate has stopped changing. The mathematical error bound assumes exact operations. Floating-point rounding eventually limits the observed improvement.
:::

## Protect the iteration and decide when to stop {#stopping}

::: example A cycle
For $f(x)=x^3-2x+2$, the Newton step from 0 goes to 1. The step from 1 goes back to 0. Neither value is a root. A sign-changing bracket is $[-2,-1]$, where $f(-2)=-2$ and $f(-1)=3$.
```check
f_=x**3-2*x+2
step_=x-f_/diff(f_,x)
same([step_.subs(x,j_) for j_ in [0,1]],[1,0])
same([f_.subs(x,j_) for j_ in [-2,-1]],[-2,3])
```
:::

One safeguard maintains a sign-changing bracket. Accept a finite Newton proposal only if it lies in the middle half of the bracket. Otherwise use the midpoint. Evaluate the proposal and update the bracket by signs. Until an exact root is found, the retained width is at most three quarters of its previous value. In floating point, check for a midpoint equal to an endpoint and report the precision limit. Reliable sign decisions are essential for a rigorous bracket.

A second stopping rule follows from the mean value theorem. If $|f'|\ge m>0$ between $x$ and a root $r$, then $|x-r|\le |f(x)|/m$. Without such a scale, even a tiny residual could mean a large error.

## Follow the safeguard on the cubic {#guard}

Return to $f(x)=x^3-2x+2$. Start on $[-2,0]$. Propose a tangent step from the endpoint with smaller $|f|$, taking the left endpoint in a tie. For this experiment each graph enlarges the **previous** bracket and draws the retained interval below it.

::: widget name=bracket-steps
Check each of the first three updates. Why does the algorithm reject the same Newton proposal twice even though it lies close to the root? Compare the two midpoint error bounds after three updates.
:::

At $-2$ the tangent proposes $-2+2/10=-1.8$. This is outside $[-1.5,-0.5]$, so the first test uses $-1$ and keeps $[-2,-1]$. The same proposal misses the new middle half $[-1.75,-1.25]$. Testing $-1.5$ gives $f(-1.5)=1.625$, leaving $[-2,-1.5]$.

Now the endpoint with smaller residual is $-1.5$. Its tangent gives $-1.5-1.625/4.75=-35/19$, inside the permitted region. The value there is negative. The new midpoint error bound is $(35/19-1.5)/2=13/76$. Three pure halvings give the smaller worst-case bound $1/8$. The safeguard guarantees at least a quarter reduction in width on every step. Bisection may still narrow the interval faster.
```check
f_=x**3-2*x+2
step_=x-f_/diff(f_,x)
same(step_.subs(x,-2),Rational(-9,5))
same(step_.subs(x,-Rational(3,2)),-Rational(35,19))
holds(f_.subs(x,-Rational(35,19))<0)
same((Rational(35,19)-Rational(3,2))/2,Rational(13,76))
```

## Exercises {#exercises}

:::: exercise Count the halvings {#ex-3-1} ★
On $[0,8]$ how many halvings guarantee a midpoint error of at most $1/64$ for a continuous function with opposite signs at the endpoints?
::: solution
Require $8/2^{n+1}\le1/64$, so $n\ge8$. The first midpoint before any halving has error bound 4.
```check
same(Rational(8,2**9),Rational(1,64))
```
:::
::::

:::: exercise A tiny residual {#ex-3-2} ★★
Take $f(x)=10^{-9}(x-3)$ and $x=2$. Find the residual magnitude and use the derivative bound to recover the root error.
::: solution
The residual magnitude is $10^{-9}$ and the slope is also $10^{-9}$. Dividing gives the exact error of 1. Rescaling the equation changed the residual while leaving the root fixed.
```check
g_=(x-3)/10**9
same(abs(g_.subs(x,2))/diff(g_,x),1)
```
:::
::::

:::: exercise A double root {#ex-3-3} ★★★
For $f(x)=(x-r)^2$, show why Newton's method loses its quadratic convergence. How would you change the update if the multiplicity were known?
::: solution
For $x\ne r$ the correction is $(x-r)/2$, so the error only halves. The condition $|f'|\ge m>0$ fails near $r$. Doubling the Newton correction reaches the root in one exact step for this polynomial.
```check
h_=(x-r)**2
same(x-h_/diff(h_,x)-r,(x-r)/2)
same(x-2*h_/diff(h_,x),r)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which assumption makes opposite endpoint signs useful?
- [x] Continuity on the full interval
- [ ] A positive second derivative at one endpoint
- [ ] A small derivative at the midpoint
> The intermediate value theorem uses continuity.

? Why might Newton's method fail before computing a step?
- [ ] The root is negative.
- [x] The derivative at the current point is zero.
- [ ] The function is increasing.
> The update divides by the derivative.

? For a bracket of width 0.2, what error can be certified for its midpoint?
- [ ] At most 0.01
- [ ] Exactly zero
- [x] At most 0.1
> The midpoint lies half a width from either endpoint.
```
