---
title: A repairable gallery over time
part: 2
minutes: 60
needs: Exponential survival, means and basic derivatives
lead: The sky runs at opening time. By lunchtime a failure may have come and gone. Compute the probability of seeing a moving sky then.
goals:
  - Derive a long-run availability from cycles
  - Find the transient availability of a two-state model
  - Explain why faster restoration leaves first failure unchanged
---

## Count complete cycles {#cycles}

Alternate between up intervals $U$ and down intervals $D$. Assume successive cycles are independent and identically distributed with finite positive means. Each ending restoration returns the service to its original operating condition. Over many cycles, divide total up time by total cycle time. Dividing numerator and denominator by the number of cycles gives the long-run time fraction

$$A_\infty=\frac{E[U]}{E[U]+E[D]}.$$

With mean up time 25 hours and mean downtime half an hour, this gives $25/25.5\approx0.9804$. Use the full downtime if visitors also wait for diagnosis and checks. No exponential assumption was needed for this ratio. Here $A_\infty$ names a time average. The point probability $A(t)$ need not converge to it, as [the synchronised example](#ex-5-3) illustrates.

When a log calls $E[U]$ the mean time between failures (MTBF), check that it counts operating time and excludes repair. A calendar interval from one failure to the next includes the intervening downtime too. Using that calendar interval for $E[U]$ would count downtime twice in the denominator.

## Follow probability between states {#states}

Now assume independent exponential holding times with failure rate $\lambda$ while up and restoration rate $\mu$ while down, both per hour. In a short interval $h$, probability mass approximately $\lambda A(t)h$ leaves the up state and $\mu(1-A(t))h$ enters it. Taking the limit gives $A'=\mu-(\lambda+\mu)A$. Setting this to zero yields $\mu/(\lambda+\mu)$, the same ratio with means $1/\lambda$ and $1/\mu$.

Subtract equilibrium from both sides of the state equation in the form $A'=-(\lambda+\mu)(A-A_\infty)$. The difference from equilibrium decays exponentially. Starting up gives $A(t)=A_\infty+(1-A_\infty)e^{-(\lambda+\mu)t}$.

## Observe the difference {#compare}

::: compute Keep the failure rate fixed while changing restoration
```python
from math import exp

lam = 0.04
def available(t, mu, initial=1):
    a = mu / (lam + mu)
    return a + (initial - a)*exp(-(lam + mu)*t)

for t in [0, 1, 4, 24]:
    r = exp(-lam*t)
    slow, fast = available(t, 2), available(t, 4)
    print(t, *(round(x, 5) for x in (r, slow, fast)))
    assert r <= slow <= fast <= 1
assert available(0, 2, 0) == 0
```
```output
0 1.0 1.0 1.0
1 0.96079 0.98294 0.99027
4 0.85214 0.9804 0.9901
24 0.38289 0.98039 0.9901
```
The first number after time is uninterrupted survival. The next two count restored paths too. Doubling the restoration rate halves mean downtime under this model. It cannot prevent the first failure. If service starts down, use initial probability zero in the general solution printed in the code.
:::

## Exercises {#exercises}

:::: exercise Minutes and hours {#ex-5-1} ★
Mean up time is 20 hours and downtime is 30 minutes. Compute the long-run fraction.
::: solution
Convert to hours and take $20/(20+0.5)=40/41$. Combining 20 and 30 directly would mix units.
```check
same(20/(20+Rational(30,60)),Rational(40,41))
```
:::
::::

:::: exercise A target {#ex-5-2} ★★
At 25 mean up hours, bound mean downtime for at least 99% long-run availability.
::: solution
Solve $25/(25+d)\ge0.99$ to get $d\le25/99$ hours, just over 15 minutes. All downtime phases share that budget.
```check
same(25/(25+Rational(25,99)),Rational(99,100))
```
:::
::::

:::: exercise Regular cycles {#ex-5-3} ★★★
Every unit runs exactly 25 hours then stops for half an hour, all starting together. Does the long-run fraction equal availability at hour 25.25?
::: solution nocheck
No. At that instant every unit is down. The time fraction is still $25/25.5$. Fixed synchronised cycles violate the exponential model and the point probability can oscillate.
:::
::::

## Check yourself {#quiz}

```quiz
? Which rate acts while down?
- [ ] Failure rate
- [x] Restoration rate
- [ ] Both rates equally
> Only restoration leaves the down state.

? What changes when repairs become faster here?
- [ ] First-failure survival
- [ ] The opening state
- [x] Long-run availability
> Mean downtime decreases.

? Which result allows non-exponential cycles?
- [x] Long-run time fraction
- [ ] The given transient exponential curve
- [ ] Memorylessness
> Averages of complete cycles suffice for the ratio.
```
