---
title: Testing predictions on later observations
part: 2
minutes: 50
needs: The fitted decay rate in Module 4 and the offset problem in Module 5
lead: A model fits the early data better and still gives the wrong answer about when to stop rinsing. Design a fair test before looking at the next readings.
goals:
  - Choose held-out observations that match a forecasting task
  - Compare typical errors, signed residuals and threshold decisions
  - Distinguish model selection from an independent final test
---

## Write down the test first {#protocol}

The studio usually records the first 16 minutes, then needs a forecast up to minute 48. A random split of all times might use minute 48 to help predict minute 24. That would be a reasonable interpolation exercise, but the studio does not have the later reading when it makes its forecast. Keep time order. Use the four readings at minutes 4 through 16 to fit or check the candidates and reserve minutes 24, 32, 40 and 48 for comparison.

Here are the two candidates. In this hypothetical experiment a separate test of the incoming water, available at the start, suggested a background concentration of 0.30 mg/L. We want to know whether including that background helps. Both models start at 8 mg/L and assume no fading. The sensor has been checked against a clear sample.

* **A** uses the fitted rate $\hat k$ from [Module 4](module_04_EN.html#fit) and a clear inlet. Its prediction is $8e^{-\hat k t}$.
* **B** uses the separate inlet test and the nominal flow rate. Its prediction is $0.30+7.70e^{-0.05t}$.

For each recorded time define the residual $e_i=Y_i-\hat C(t_i)$. Positive values mean we predicted too little dye. Use mean absolute error $\sum_i|e_i|/n$ as a summary in mg/L. Also check whether the predictions and readings agree on the decision $C\le0.8$. Two forecasts can have nearly equal absolute errors on opposite sides of the threshold.

## Open the later readings {#validation}

| Minute | Reading | A | B |
| --- | --- | --- | --- |
| 24 | 2.59 | 2.44 | 2.62 |
| 32 | 1.78 | 1.64 | 1.85 |
| 40 | 1.37 | 1.11 | 1.34 |
| 48 | 1.03 | 0.74 | 1.00 |

The forecasts are rounded here. At minute 48, A would already have stopped. The reading is still above the target. B would keep rinsing. We do not yet have an observation below the target, so we cannot verify an exact crossing time for B from this test.

::: compute Score the models without rounding the forecasts
```python
from math import exp, log, fsum

early = [(4, 6.48), (8, 5.44), (12, 4.32), (16, 3.68)]
later = [(24, 2.59), (32, 1.78), (40, 1.37), (48, 1.03)]
k = fsum(-t*log(y/8) for t,y in early)/sum(t*t for t,y in early)
models = {"A": lambda t: 8*exp(-k*t),
          "B": lambda t: 0.30+7.70*exp(-0.05*t)}
for name, model in models.items():
    for period, rows in [("early", early), ("later", later)]:
        errors = [y-model(t) for t,y in rows]
        mae = fsum(map(abs, errors))/len(rows)
        wrong = [t for t,y in rows if (model(t) <= 0.8) != (y <= 0.8)]
        print(name, period, round(mae, 4), [round(e, 3) for e in errors], wrong)
```
```output
A early 0.0729 [-0.084, 0.055, -0.098, 0.055] []
A later 0.2092 [0.15, 0.137, 0.264, 0.286] [48]
B early 0.1078 [-0.124, -0.021, -0.206, -0.08] []
B later 0.0408 [-0.029, -0.075, 0.028, 0.031] []
```
A wins on early mean absolute error. B wins on later mean absolute error, about 0.041 against 0.209 mg/L. All four later residuals of A have the same sign. The evidence points towards a persistent discrepancy, although four times from one run do not provide four independent experiments.
:::

## What to do with a win {#selection}

We have used the later readings to choose a model. Calling their score an independent evaluation of the chosen procedure would overlook that choice. Imagine trying fifty background levels and reporting only the smallest error. Some of the improvement could come from adapting to accidental features of these four points.

Freeze the choice, the pump setting, the calibration and the stopping rule. On fresh runs, measure through and beyond the predicted crossing. If performance across different tanks is the question, hold out entire tanks. In either case preserve the original time sequence within a run. A direct measurement of the inlet and a second sample from a remote corner can test explanations that a score alone cannot distinguish.

## Exercises {#exercises}

:::: exercise A small error with a large effect {#ex-6-1} ★
At a reading of $0.81$, compare forecasts $0.79$ and $0.84$ using absolute error and the stop decision at $0.8$.
::: solution
The first error is $0.02$, smaller than $0.03$, but only the second prediction agrees with the decision to continue. Near the threshold even the reading's own uncertainty matters.
```check
same([abs(81-p) for p in (79,84)],[2,3])
```
:::
::::

:::: exercise What does a zero average hide? {#ex-6-2} ★★
Compare residuals $(-0.2,0.2,-0.2,0.2)$ and $(-0.2,-0.2,0.2,0.2)$ in time order. Compute each signed mean and mean absolute error.
::: solution
Both have mean zero and mean absolute error $0.2$. The second changes sign only once, suggesting a possible drift to investigate. The summaries have discarded temporal order.
```check
same([sum(v) for v in [(-2,2,-2,2),(-2,-2,2,2)]],[0,0])
```
:::
::::

:::: exercise Bracket an observed crossing {#ex-6-3} ★★★
Suppose a later sample at minute 56 reads $0.76$ mg/L. Use this reading and the one at minute 48. If both samples are exact and the concentration decreases continuously, what interval contains the first crossing? What changes with $\pm0.05$ mg/L measurement error?
::: solution nocheck
With exact measurements the crossing lies strictly between 48 and 56 minutes. With bounded error the earlier concentration still exceeds $0.8$, but the later one might be $0.81$. We retain the lower bound of 48 minutes and lose the upper bound of 56.
:::
::::

## Check yourself {#quiz}

```quiz
? What split matches a forecast from minute 16?
- [ ] Use the last observation to set the background, then score that observation
- [ ] Choose times after inspecting all prediction errors
- [x] Fit on early times and compare at later times
> The prediction should use only information available at the forecast time.

? With $e=Y-\hat C$, what does a positive residual mean?
- [ ] Prediction above the reading
- [x] Prediction below the reading
- [ ] The inlet certainly contains dye
> The residual gives the direction of the discrepancy. Its cause requires further evidence.

? After choosing B using the four later times, how should we assess the selected procedure independently?
- [x] Freeze it and test on new runs
- [ ] Round its four predictions more finely
- [ ] Score the same four points again
> New runs separate evaluation from the choice made on the first run.
```
