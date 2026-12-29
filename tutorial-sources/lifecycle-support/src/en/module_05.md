---
title: Replace at a set age or wait for failure?
part: 2
minutes: 55
needs: Expected values from Module 3 and fractions
lead: Replacing each headset at a fixed age can prevent some failures. It can also discard months of usable life. Compare policies per month of service.
goals:
  - Specify an age rule including ties
  - Compute expected cost and time for a replacement cycle
  - Explain why averaging cycle rates can give the wrong choice
---

## Start with one position {#renew}

A museum keeps one listening station in service. After each replacement the new headset has an independent lifetime $L$ with the same distribution. It lasts two, four or six whole months with probabilities one quarter, one half and one quarter. This is a hypothetical distribution supplied for the exercise. A sample of headsets still working at inspection would require different treatment.

Plan to renew at age $a$ months. Failure at or before that age costs nine units, including disruption. Replacing a headset that still works costs three units. On the boundary, failure is observed first. Replacement takes negligible time and restarts the clock, even if it occurs early. This is an age rule. Replacing all units on fixed calendar dates is a separate policy.

## Pool months as well as money {#rate}

One cycle lasts $T=\min(L,a)$. Its cost is $C=3+6\,\mathbf{1}_{L\le a}$, where the indicator is one on failure and zero otherwise. Over many independent cycles, total cost divided by total months tends to $E[C]/E[T]$. Divide both totals by the same cycle count to see why the law of large numbers applies.

::: compute Compare age limits using exact fractions
```python
from fractions import Fraction

lives = (2,4,4,6)
def rate(a, failure=9):
    months = sum(min(l,a) for l in lives)
    cost = sum(failure if l <= a else 3 for l in lives)
    return Fraction(cost,months)

for a in range(1,7):
    print(a, rate(a))
assert rate(7) == rate(6)
```
```output
1 3
2 9/4
3 18/11
4 15/7
5 2
6 9/4
```
At three months one of the four equally weighted cases fails. Total cost is 18 for eleven months. Six months reproduces the policy of waiting for failure because no headset lasts longer. The least expensive integer age here is three.
:::

## What could change the decision? {#limits}

A repair queue creates downtime. For a calendar-time calculation, add that time to the cycle duration and specify loss during outages. Compare service achieved as well. A low spend per calendar month can reflect an idle station. For a short exhibition, the age already accumulated and remaining exhibition time matter.

## Exercises {#exercises}

:::: exercise A tie {#ex-5-1} ★
What happens when both lifetime and limit are four?
::: solution nocheck
The cycle ends at four months with cost nine under the stated priority.
:::
::::

:::: exercise Average the four rates {#ex-5-2} ★★
At age three what would equal weighting of individual cost rates give?
::: solution
$(9/2+1+1+1)/4=15/8$. It gives the short expensive cycle too much weight per month.
```check
same((9+2+2+2),15)
```
:::
::::

:::: exercise A cheaper failure {#ex-5-3} ★★★
If failure also costs three, which limit is best?
::: solution nocheck
Every cycle now costs three. Maximise mean duration by waiting at least six months. The rate is $3/4$ per month.
:::
::::

## Check yourself {#quiz}

```quiz
? What starts a new cycle?
- [ ] A calendar quarter
- [ ] The first order of the year
- [x] Installation of the next headset
> Age resets on replacement.

? Which denominator gives the long-run rate?
- [ ] Maximum lifetime
- [x] Expected cycle duration
- [ ] Probability of a failure
> Total time accumulates over successive cycles.

? Which data would challenge the renewal assumption?
- [x] Lifetimes depend on damage left by the previous headset.
- [ ] Some lifetimes are short.
- [ ] The observed lifetimes vary despite identical use.
> Residual damage can carry information across cycles.
```
