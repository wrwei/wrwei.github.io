---
title: Calibrate on one class and validate on another
part: 3
minutes: 55
needs: The one-inspector reference calculation and squared errors
lead: The average inspection lasts three minutes. Does a three-minute constant predict the wait when long jobs arrive together?
goals:
  - Fit a service parameter from observations
  - Test predictions on held-out evidence
  - Trace a mismatch to a modelling assumption
---

## Separate two sources of evidence {#fit}

A timing study records inspection durations 2, 4, 4, 2, 2, 4. Start the stopwatch at handover to exclude waiting. Fit a constant $d$ by minimising $\sum_i(t_i-d)^2$. Subtract and add the sample mean inside each square. The cross term sums to zero, leaving a constant plus $n(d-\bar t)^2$. Thus $d=3$. The nonzero residuals still matter.

Reserve another class for validation. Before opening its outcome log, agree to require the exact refusal count and mean admitted wait within half a minute of observation for this replay. These local tolerances reflect a staffing exercise. Passing one replay would supply only limited evidence.

## Predict before looking {#holdout}

The held-out class arrives at the usual six times. Three student places are available. The inspector works without breaks and immediately takes the next waiting job. Students 1, 2, 3, 4 and 6 actually start at 0, 4, 8, 10 and 12. Student 5 is refused. Predict using only the arrival times, then compare.

::: compute Audit the errors at two levels
```python
from statistics import mean

times = [2,4,4,2,2,4]
duration = mean(times)
arrivals = [0,1,2,5,5,9]
observed = {1:0, 2:4, 3:8, 4:10, 6:12}
ends = []
predicted = {}
for j,a in enumerate(arrivals, 1):
    if sum(f > a for f in ends) < 3:
        start = max(a, ends[-1] if ends else 0)
        predicted[j] = start
        ends.append(start + duration)

def wait(starts):
    return mean(start - arrivals[j-1] for j,start in starts.items())

print(duration, sum((x-duration)**2 for x in times))
print(predicted, wait(predicted), wait(observed))
print(len(predicted) == len(observed), abs(wait(predicted)-wait(observed)) <= .5)
```
```output
3 6
{1: 0, 2: 3, 3: 6, 4: 9, 6: 12} 2.6 3.4
True False
```
The model predicts one refusal correctly. It underestimates the admitted mean by 0.8 minutes. Students 2 and 3 start one and two minutes too early. The first two inspections in this class each take four minutes, so the delay builds before later shorter jobs can absorb it.
:::

## Revise the model’s claim {#revision}

Retain the constant for simple workload calculations. For a queue experiment, try durations 2 and 4 with equal probability, fitted to the timing frequencies. Independence between students is a new assumption. Equipment kits borrowed together may require similar checks. Once the held-out class has guided this revision, reserve fresh classes to assess the revised model, including busy days and refusals.

## Exercises {#exercises}

:::: exercise Check the fit {#ex-5-1} ★
What sum of squared errors would $d=2$ give?
::: solution
Three observations differ by two minutes, giving 12 square minutes. At 3 all six differ by one, giving 6.
```check
same(3*2**2,12)
```
:::
::::

:::: exercise Check the tail {#ex-5-2} ★★
How many observed and predicted waits exceed four minutes?
::: solution
Observed waits are 0, 3, 6, 5, 3. Two exceed four. Predicted waits are 0, 2, 4, 4, 3. None exceed four.
```check
same([sum(t>4 for t in z) for z in [[0,3,6,5,3],[0,2,4,4,3]]],[2,0])
```
:::
::::

:::: exercise Selection bias {#ex-5-3} ★★★
A new timing sheet contains only inspections finished at or before minute 10. Explain a bias and propose a repair.
::: solution nocheck
Among jobs starting at 8, a two-minute job can appear but a four-minute job cannot. Follow all starts in the chosen interval until completion. Record refused attempts separately because they never have a measured service time.
:::
::::

## Check yourself {#quiz}

```quiz
? Which data set determines the fitted constant?
- [x] The initial timing study
- [ ] The withheld start log
- [ ] The predicted refusal list
> The comparison class is reserved for assessment.

? Which agreed check fails?
- [ ] Refusal count
- [x] Admitted mean wait
- [ ] Both
> The mean error exceeds half a minute.

? What needs new evidence after revision?
- [ ] The sum of the original six times
- [ ] The syntax of a loop
- [x] Predictive performance on unseen classes
> The earlier comparison informed the revision.
```
