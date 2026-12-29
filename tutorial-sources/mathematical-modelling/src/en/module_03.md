---
title: Batch rinses and the continuous limit
part: 1
minutes: 55
needs: Module 2, geometric sequences and logarithms
lead: Draining a quarter of the tank and refilling it differs from running a pump for five minutes. Derive a recurrence and find when it approximates continuous flow.
goals:
  - Derive an exact recurrence for a physical operation
  - Bound the discrepancy between batch and continuous rinsing
  - Distinguish a numerical time step from a change of process
---

## Two ways to spend 30 litres {#batch}

Start with a full 120 L tank, uniformly mixed. Drain 30 L, close the drain, add 30 L of clear water and mix thoroughly. Three quarters of the original mass remain, and the final volume is the same as the initial volume. If the pump ran continuously instead, [Module 2](module_02_EN.html#solution) predicts a remaining fraction $e^{-30/120}\approx0.779$. The batch removes more dye per litre because none of the fresh water leaves during that batch.

Let $u$ be the fraction drained at each step, with $0\le u\le1$. We can also use replacement water of concentration $B$. Just before refill the mass is $(1-u)VC_j$. The refill adds $uVB$. Dividing the new mass by $V$ yields

$$
C_{j+1}=(1-u)C_j+uB,\qquad C_n-B=(1-u)^n(C_0-B).
$$

Each step multiplies the excess above the inlet concentration by $1-u$. With clear water and $u=1/4$, a tenth remains or less after $\lceil\log(0.1)/\log(0.75)\rceil=9$ batches. The inequality reverses when we divide by the negative logarithm. Keeping the ninth refill full gives 270 L of fresh water. A smaller final batch can save some of it.

## Hold total water fixed {#limit}

Measuring water use in tank volumes gives the dimensionless quantity $s=W/V$. Split this amount into $n$ equal replacements, so $u=s/n$. For $0<s<n$, compare the residual factors $R_n=(1-s/n)^n$ and $R=e^{-s}$.

::: theorem A bound for finite batches
$$
0\le 1-\frac{R_n}{R}\le\frac{s^2}{2(n-s)}.
$$
:::

::: proof
For $0<u<1$, subtract $u$ from $-\log(1-u)$ and integrate the difference of their derivatives.

$$
0\le-\log(1-u)-u=\int_0^u\frac{v}{1-v}\,dv
\le\frac{u^2}{2(1-u)}.
$$

Multiply by $n$ and substitute $u=s/n$. The middle term becomes $D=\log(R/R_n)$ and its upper bound becomes $s^2/[2(n-s)]$. Since $1-e^{-D}\le D$ for $D\ge0$, the claim follows.
:::

This proves convergence as $n$ grows with $s$ fixed. For one tankful and a relative discrepancy of at most 1%, $n=51$ suffices. It may be more than necessary. With a fixed fraction per batch, increasing $n$ also increases $s$, so that experiment answers a different question.

::: compute Check a bound and find the first acceptable split
```python
from math import expm1, log1p

s = 1.0
def relative_gap(n):
    return -expm1(n*log1p(-s/n) + s)

for n in (2, 4, 10, 50, 51, 100):
    bound = s*s/(2*(n-s))
    gap = relative_gap(n)
    assert 0 <= gap <= bound
    print(n, f"{gap:.6f}", f"{bound:.6f}")
print("first", next(n for n in range(2, 52) if relative_gap(n) <= 0.01))
```
```output
2 0.320430 0.500000
4 0.139919 0.166667
10 0.052194 0.055556
50 0.010084 0.010204
51 0.009885 0.010000
100 0.005021 0.005051
first 51
```
The functions ```log1p``` and ```expm1``` evaluate $\log(1+x)$ and $e^x-1$ accurately near zero. For each fixed $n$ the multiplication rule is exact for our ideal batch operation.
:::

::: widget name=rinse-limit
Set the total to 120 L. Try 1, 4, 50 and 51 batches. The relative gap uses the continuous residual as its denominator. Predict which two settings will straddle 1% before moving the slider.
:::

## The same formula in a different role {#euler}

For continuous rinsing over a time step $h$, forward Euler freezes the initial removal rate on that step. It gives $C_{j+1}=C_j-(qh/V)(C_j-B)$, exactly the algebra of the batch rule with $u=qh/V$. Here the true evolution on the step uses the exponential. Reducing $h$ improves the simulation. In the studio changing the number of batches changes the operation itself. At $qh/V>1$ a simulated excess can even reverse sign, warning that the time step is too long.

## Exercises {#exercises}

:::: exercise A final small batch {#ex-3-1} ★
After eight quarter-volume rinses with clear water, what fraction should the ninth replace to reach exactly one tenth of the original concentration?
::: solution
Solve $(3/4)^8(1-u)=0.1$ for $u=1-0.1(4/3)^8\approx0.00113$. The eighth batch leaves fraction $0.1001129$ approximately. The idealised ninth batch uses about $0.135$ L in a 120 L tank. Such precision may be unrealistic for an actual pump.
```check
u = 1 - Rational(1,10)*Rational(4,3)**8
same((1-u)*Rational(3,4)**8,Rational(1,10))
```
:::
::::

:::: exercise A warning sign {#ex-3-2} ★★
Run a single forward Euler step of 30 minutes with $q/V=0.05$ per minute, $B=0$ and $C_0=8$. Compare with the exact prediction.
::: solution
Euler gives $8(1-1.5)=-4$ mg/L. The model gives $8e^{-1.5}\approx1.79$ mg/L. A proposed batch fraction of 1.5 would also be impossible.
```check
same(8*(1-Rational(3,2)),-4)
```
:::
::::

:::: exercise Two unequal rinses {#ex-3-3} ★★★
For a fixed sum $a+b=s\le1$ of two nonnegative replacement fractions, which choice leaves the most dye when $B=0$?
::: solution nocheck
The remaining fraction is $(1-a)(1-b)=1-s+ab$. Since $4ab=s^2-(a-b)^2$, equal batches maximise it. A single replacement of size $s$ minimises it if allowed. This comparison ignores any equipment limits.
:::
::::

## Check yourself {#quiz}

```quiz
? Which procedure keeps all the clear water added during this batch in the tank?
- [ ] Mix while filling and draining simultaneously
- [x] Drain first and refill with the drain closed
- [ ] Add clear water, mix and then drain
> Draining finishes before the refill starts, so no water added in this batch escapes through the drain.

? What stays fixed in the continuous limit above?
- [x] Total replacement volume
- [ ] Volume per batch
- [ ] Number of batches
> Each batch uses a fraction $s/n$ of the tank.

? For $s=1$, what does the relative bound guarantee at $n=51$?
- [ ] $R_n=0.01$
- [ ] $R_n>R$
- [x] $0\le1-R_n/R\le0.01$
> The bound controls the difference relative to the continuous residual, which is $e^{-1}$ here.
```
