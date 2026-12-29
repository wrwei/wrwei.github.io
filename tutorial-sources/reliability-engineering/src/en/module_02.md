---
title: From an hourly rate to a mission probability
part: 1
minutes: 55
needs: Conditional probability, exponentials and logarithms
lead: The gallery extends its sky sequence from one hour to two. Should the curator double the quoted chance of interruption?
goals:
  - Interpret a hazard rate conditionally
  - Calculate exponential survival and its inverse
  - Test a constant-rate assumption against a changing load
---

## Look only at survivors {#rate}

Let $T$ be operating time in hours to first failure. Then $R(t)=P(T>t)$. Among systems still running at age $t$, the chance of failing in the next short interval of length $h$ is approximately $\lambda(t)h$. The limiting probability per unit time is the **hazard rate**. Its unit is inverse hours. A rate can exceed one per hour, while a probability cannot exceed one.

For $R(t)>0$, the probability of failing over the next $h$ hours given survival to $t$ is $[R(t)-R(t+h)]/R(t)$. Divide by $h$ and let $h$ approach zero from above. Where the survival curve is differentiable, this gives $\lambda(t)=-R'(t)/R(t)$. The derivative measures the local slope, and dividing by the surviving fraction changes the reference population.

For a constant $\lambda>0$, the loss of surviving probability per hour is proportional to the survivors. Solving $R'(t)=-\lambda R(t)$ with $R(0)=1$ gives $R(t)=e^{-\lambda t}$. Equivalently, survival over two consecutive hours is the product of first-hour survival and conditional survival through the second hour. Both factors equal $e^{-\lambda}$ in this model.

## Split a changing show {#load}

The renderer has a hypothetical rate of 0.04 per hour. At that constant rate, mean time to first failure is the area under the survival curve, $1/\lambda=25$ hours. At that age only $e^{-1}$ of a fresh population is expected still to have avoided failure. A mean is a poor deadline for an uninterrupted show.

::: compute Compare a quiet second hour with a busy one
```python
from math import exp, log, isclose

def survive(phases):
    return exp(-sum(rate * hours for rate, hours in phases))

one = survive([(0.04, 1)])
two = survive([(0.04, 2)])
busy = survive([(0.04, 1), (0.12, 1)])
print('failure', *(round(1 - p, 5) for p in (one, two, busy)))
print('95% duration in hours', round(-log(0.95) / 0.04, 4))
assert isclose(two, one**2)
assert 1 - two < 2*(1 - one)
```
```output
failure 0.03921 0.07688 0.14786
95% duration in hours 1.2823
```
A busier second hour with conditional rate 0.12 changes the exponent to $-(0.04+0.12)$. For a constant rate and target $r$, solving $e^{-\lambda t}\ge r$ yields $t\le-\ln(r)/\lambda$ for $0<r\le1$. Keep units consistent.
:::

## Check what time means {#check}

The constant model implies $R(s+t)/R(s)=R(t)$. If a renderer accumulates unfinished work, older runs may fail sooner. Compare survival over equal operating intervals at different ages and loads before relying on this memoryless property.

## Exercises {#exercises}

:::: exercise Half an hour {#ex-2-1} ★
At 0.04 per hour, what is 30-minute reliability?
::: solution
Convert 30 minutes to 0.5 hours. The exponent is $-0.04(0.5)=-0.02$ and reliability is about 0.9802.
```check
rounds(exp(-Rational(1,50)), '0.9802')
```
:::
::::

:::: exercise Double counting {#ex-2-2} ★★
Let $p$ be one-hour failure probability under a constant hazard. Express two-hour failure probability in terms of $p$.
::: solution
Both hours survive with probability $(1-p)^2$. The complement is $2p-p^2$. Only survivors enter the second hour.
```check
same(1-(1-x)**2,2*x-x**2)
```
:::
::::

:::: exercise A phase budget {#ex-2-3} ★★★
Require 90% reliability over two hours. The first-hour rate is 0.04. Bound the second-hour rate.
::: solution
For second rate $b$, require $0.04+b\le-\ln(0.9)$. Thus $b\le0.06536$ per hour approximately. The proposed 0.12 exceeds it.
```check
rounds(-log(Rational(9,10))-Rational(4,100),'0.06536')
```
:::
::::

## Check yourself {#quiz}

```quiz
? Who enters the hazard denominator?
- [x] Those still operating
- [ ] Every repaired system ever
- [ ] Only failed systems
> Hazard conditions on survival to that age.

? Which quantity is dimensionless?
- [ ] Hours
- [x] Rate times duration
- [ ] Hazard rate
> The time units cancel.

? At the exponential mean, what fraction survives?
- [ ] All
- [ ] Half exactly
- [x] About 37%
> The exponent equals minus one.
```
