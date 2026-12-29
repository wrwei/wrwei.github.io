---
title: What do surviving units tell us?
part: 3
minutes: 60
needs: Likelihood as a product, natural logarithms and survival
lead: Two renderers freeze. Three still show a moving sky when observation stops. Discarding the three survivors more than doubles the fitted rate.
goals:
  - Use right-censored observations in a rate estimate
  - Derive a one-sided bound for zero failures
  - Explain the role of independent exposure
---

## Keep partial histories {#censor}

Run five fresh, independent renderers at the same load. Stop each on failure or at a preassigned observation limit. A unit still working at its limit supplies a **right-censored** lifetime. We know only that it survived at least this long. The limit must carry no hidden information about an imminent failure. A technician stopping a run because the image has begun to stutter would challenge this assumption.

For an exponential lifetime, a failure at $t$ contributes density $\lambda e^{-\lambda t}$ and survival to a censoring time $t$ contributes $e^{-\lambda t}$. Multiplying independent contributions gives likelihood proportional to $\lambda^r e^{-\lambda H}$, with $r$ failures in $H$ total operating hours. For $r>0$, setting the log-likelihood derivative $r/\lambda-H$ to zero gives $\hat\lambda=r/H$. The derivative changes from positive to negative there. See the [NIST estimation example](https://www.itl.nist.gov/div898/handbook/apr/section4/apr451.htm).

## Build the exposure total {#fit}

::: compute Compare complete cases with all observations
```python
from math import exp, log, ceil, isclose

data = [(6, True), (9, True), (10, False), (10, False), (15, False)]
r = sum(failed for _, failed in data)
hours = sum(t for t, _ in data)
short = sum(t for t, failed in data if failed)
print(r, hours, round(r / short, 5), r / hours)
print('one hour', round(exp(-r / hours), 5))

upper = -log(0.05) / 100
print('zero in 100', round(upper, 5), round(exp(-upper), 5))
print('hours needed', ceil(-log(0.05) / 0.01))
assert isclose(exp(-100 * upper), 0.05)
```
```output
2 50 0.13333 0.04
one hour 0.96079
zero in 100 0.02996 0.97049
hours needed 300
```
The two failed units supply 15 hours. All five supply 50. The fitted rate is 0.04 per hour. Its implied one-hour survival is a point estimate and carries sampling uncertainty. The last two lines concern a separate zero-failure experiment.
:::

## How surprising is a clean run? {#zero}

Plan a fixed total of $H$ independent operating hours if no unit fails. Under rate $\lambda$, the probability of no failure is $e^{-\lambda H}$. Solve $e^{-\lambda_U H}=0.05$ for a one-sided 95% upper confidence bound after observing zero failures. Any larger rate would make such a clean result even less likely. The bound is $-\ln(0.05)/H$, giving a lower bound $e^{-\lambda_U t}$ on mission survival.

For example, suppose the aim is to bound the failure rate by 0.01 per hour after a clean run. Choose $H\ge-\ln(0.05)/0.01\approx299.57$ hours before testing. This explains the 300 whole hours in the lab. If a failure occurs, retain the data and use a method for nonzero counts. Starting the clock again after each failure until a clean stretch appears changes the sampling rule.

This confidence statement concerns repeated sampling under the model. It assigns no posterior probability to a fixed rate. A shared script defect can invalidate independent pooling. Keep file-level trials separate from local renderer hours.

## Exercises {#exercises}

:::: exercise Add a survivor {#ex-6-1} ★
One more renderer survives ten hours. Update the fitted rate.
::: solution
The failure count stays two while exposure becomes 60 hours. The estimate is $2/60=1/30$ per hour.
```check
same(Rational(2,50+10),Rational(1,30))
```
:::
::::

:::: exercise A longer clean run {#ex-6-2} ★★
How does doubling zero-failure exposure from 100 to 200 hours affect the 95% upper bound?
::: solution
The numerator is fixed and the denominator doubles. The bound falls from about 0.02996 to 0.01498 per hour. It remains positive.
```check
rounds(-log(Rational(5,100))/100,'0.02996')
rounds(-log(Rational(5,100))/200,'0.01498')
```
:::
::::

:::: exercise Many screens, one file {#ex-6-3} ★★★
Ten renderers share one file for ten hours. How many independent file choices did the gallery test? Can it claim 100 independent hours for file defects?
::: solution nocheck
One file choice. The local components may provide 100 operating hours for a conditional model, but repeated use of the same file does not sample new file choices. Vary the file and track shared outcomes.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a censored run contribute?
- [ ] An extra failure
- [x] Observed survival time
- [ ] A zero lifetime
> Its endpoint is an observation limit.

? Which total belongs in the fitted rate here?
- [x] 50 hours
- [ ] 15 hours
- [ ] Five hours
> All five runs contribute exposure.

? What does a clean 100 hours establish under the model?
- [ ] A perfect system
- [ ] Certainty about future runs
- [x] A finite upper confidence bound
> Zero observations of failure are compatible with positive rates.
```
