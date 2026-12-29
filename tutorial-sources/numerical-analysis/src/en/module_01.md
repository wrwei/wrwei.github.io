---
title: Rounding and error
part: 1
minutes: 65
needs: Algebra, exponents and elementary limits
lead: A formula with a limit of one returns exactly zero. Trace the lost information through the calculation and find a better formula.
goals:
  - Choose between absolute and relative error
  - Relate the spacing of binary numbers to a rounding bound
  - Avoid catastrophic cancellation and bound accumulated roundoff
---

## What does a small error mean? {#errors}

Suppose an instrument reads $10.01$ when the reference is $10$. Its absolute error is $0.01$ and its relative error is $0.001$. The same absolute error applied to a reference of $0.001$ is ten times the signal. For an estimate $\hat x$ of $x$, use

$$
e_{\rm abs}=|\hat x-x|,\qquad
e_{\rm rel}=\frac{|\hat x-x|}{|x|}\quad(x\ne0).
$$

Absolute error has the units of the measurement. Relative error is dimensionless and undefined at zero. A useful acceptance rule is $|\hat x-x|\le a+r|x|$, where $a$ is an absolute tolerance tied to the application and $r$ is a relative tolerance.

## A scale-dependent grid {#rounding}

A positive normal binary floating-point number has form $(1.b_1\ldots b_{p-1})_2\,2^e$. The leading one counts towards the precision $p$. Between $2^e$ and $2^{e+1}$ the spacing is $2^{e-p+1}$. Rounding to the nearest value introduces at most half that spacing. Dividing by an input at least $2^e$ gives the relative bound $u=2^{-p}$, the **unit roundoff**.

For a correctly rounded arithmetic operation on stored operands, write its exact real result as $z$. If $z$ lies in the normal range and no overflow occurs,

$$
\operatorname{fl}(z)=z(1+\delta),\qquad |\delta|\le u.
$$

For binary64, $p=53$ and the next float above one is $1+2^{-52}$. That gap is twice the unit roundoff. Very small subnormal results require an absolute error analysis. The relative bound may fail there.

::: example A three-bit system
At $p=3$ the values from 1 up to 2 are $1,1.25,1.5,1.75,2$. The input $1.4$ rounds to $1.5$. Its relative error is $0.1/1.4=1/14$, below $u=1/8$. Starting at 8 the spacing grows to 2, so $8+1$ is halfway between 8 and 10. Under ties to even, the stored answer is 8 because its last significand bit is zero.
```check
same((Rational(3,2)-Rational(7,5))/Rational(7,5),Rational(1,14))
holds(Rational(1,14)<Rational(1,8))
same(2**(3-3+1),2)
```
:::

### Exactly halfway {#grid}

::: widget name=binary-grid
Leave $p=3$ and $e=3$. Try multipliers $1.125$, $1.375$ and $1.875$, corresponding to inputs $9,11,15$. Which ties round up? Now increase the exponent by one and compare absolute and relative errors.
:::

In this range the stored numbers have the form $2q$ with integer $q$ running from 4 through 8. A halfway input selects the neighbour with even $q$. Thus 9 goes to 8, 11 to 12 and 15 to 16. That last case carries into the next exponent. The grid **below** 16 has spacing 2, whereas the grid starting at 16 has spacing 4.

Multiplying every value and every gap by two doubles the absolute error but leaves the relative error unchanged if no range limit intervenes. By contrast, increasing $p$ by one at fixed exponent adds a stored number at every old midpoint. All three original inputs then become exactly representable.
```check
same([2*round(j_/2) for j_ in (9,11,15)],[8,12,16])
```

## Close numbers and lost digits {#cancellation}

The derivative of the exponential at zero is one. Therefore $(e^x-1)/x$ should approach one for small nonzero $x$. Suppose computing $e^x$ introduces a signed error $\eta$. Even if subtraction and division are then exact, the quotient error is $\eta/x$. When $x$ is tiny, previously harmless uncertainty can dominate the answer. This is **catastrophic cancellation**.

::: compute Compare two ways to evaluate the same limit
The library function `expm1(x)` evaluates $e^x-1$ directly with high accuracy near zero. Each row compares the direct subtraction with the specialised function using binary64 arithmetic. Last digits can vary with the mathematics library.
```python
from math import exp, expm1

for x in (1e-4, 1e-8, 1e-12, 1e-16):
    direct = (exp(x) - 1)/x
    stable = expm1(x)/x
    print(x, round(direct, 10), round(stable, 10))
```
```output
0.0001 1.0000500017 1.0000500017
1e-08 0.9999999939 1.000000005
1e-12 1.0000889006 1.0
1e-16 0.0 1.0
```
At the final input the exponential rounded to 1. Subtracting 1 was exact. It could not retrieve the digits lost in the earlier step.
:::

::: example Eliminate the subtraction
For small positive $x$, evaluate $\sqrt{1+x}-1$. Multiplying numerator and denominator by the conjugate gives $x/(\sqrt{1+x}+1)$. Even if $1+x$ rounds to one, the numerator still holds $x$ and the denominator is close to 2.
```check
same((sqrt(1+x)-1)*(sqrt(1+x)+1),x)
same(limit(1/(sqrt(1+x)+1),x,0),Rational(1,2))
```
:::

## How many rounding steps matter? {#accumulation}

Multiply a sequence of stored nonzero numbers using $m$ rounded multiplications, assuming that the exact result of each multiplication lies in the normal range. The final value equals the exact product times $\prod_{j=1}^m(1+\delta_j)$. Its relative error is at most $(1+u)^m-1$. For $mu<1$, a convenient bound is

$$
(1+u)^m-1\le\frac{mu}{1-mu}.
$$

Expand by the binomial theorem and use $\binom mj\le m^j$ to bound the terms by a geometric series. The same argument bounds the magnitude of the negative error by taking absolute values in the expansion. This reasoning requires no independence between roundings.

## Exercises {#exercises}

:::: exercise Near zero {#ex-1-1} ★
With $a=10^{-6}$ and $r=10^{-3}$, does $\hat x=8\times10^{-7}$ pass the mixed tolerance test for $x=0$?
::: solution
Yes. The absolute error $8\times10^{-7}$ is below $10^{-6}$. A purely relative test would have zero tolerance here.
```check
holds(Rational(8,10**7)<Rational(1,10**6))
```
:::
::::

:::: exercise Spacing at a larger scale {#ex-1-2} ★★
For precision $p=5$ find the spacing in $[16,32)$ and the largest absolute error when rounding to nearest in that interval.
::: solution
Use $e=4$. The spacing is $2^{4-5+1}=1$, so rounding incurs at most $1/2$ absolute error, attained at midpoints.
```check
same(2**(4-5+1),1)
```
:::
::::

:::: exercise Another cancellation {#ex-1-3} ★★★
For $x$ near zero, rewrite $(1-\cos x)/x^2$ and compute the limit.
::: solution
Use $1-\cos x=2\sin^2(x/2)$. Then the ratio equals $\tfrac12(\sin(x/2)/(x/2))^2$, tending to $1/2$. This expression avoids subtracting nearly equal values.
```check
same(1-cos(x),2*sin(x/2)**2)
same(limit((1-cos(x))/x**2,x,0),Rational(1,2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the unit roundoff for 53-bit precision under rounding to nearest?
- [ ] $2^{-52}$
- [x] $2^{-53}$
- [ ] $10^{-53}$
> Half a gap above one is $2^{-53}$.

? Which error measure has the same units as the output?
- [x] Absolute error
- [ ] Relative error
- [ ] Unit roundoff
> Absolute differences retain the original units.

? Why can exact subtraction reveal a large relative error?
- [ ] Every subtraction is inaccurate.
- [ ] It guarantees overflow.
- [x] The operands may already contain errors as large as their difference.
> Small differences expose uncertainty in earlier computations.
```
