---
title: Evaluating forecasts in time order
part: 3
minutes: 120
needs: Modules 4, 5 and 7, regression and sample means
lead: A service needs load forecasts for tomorrow and for the day seven days from now. Run a forecast competition in observation order and report what actually improved over a weekly baseline.
goals:
  - Design a rolling evaluation with separate fitting, selection and test periods
  - Fit calendar effects and a trend using only data available at each origin
  - Interpret paired error comparisons when forecast windows overlap
---

## Agree on the decision before fitting {#task}

A service schedules capacity each evening. It needs tomorrow's load to assign staff and the load **seven days from now** to book extra equipment. The second quantity is one day's load at a longer horizon. A forecast of next week's total would require a different target and a different score. We will issue both forecasts every day for a synthetic record of 294 consecutive days.

Before seeing any evaluation results, fix the following protocol. Values are available by the end of each day and never revised. The sampling grid has no gaps. A positive error means demand exceeded the forecast. Select a method separately for each horizon by the lowest validation root mean squared error. If scores tie exactly, prefer the earlier method in the list. After selection, report test errors for that method and a simple baseline.

For errors $e_j=y_j-\widehat y_j$ on $m$ evaluated targets, we report

$$
\mathrm{RMSE}=\sqrt{\frac1m\sum_j e_j^2},\qquad \mathrm{MAE}=\frac1m\sum_j\lvert e_j\rvert,\qquad \mathrm{ME}=\frac1m\sum_j e_j.
$$

All three quantities are in load units. RMSE penalises occasional large misses strongly. MAE shows average absolute discrepancy. Mean error reveals directional bias but positive and negative errors can cancel. Each pair of methods must be evaluated on the same target dates at the same lead time.

## Use a moving forecast origin {#origins}

Number the days from zero. Write $n$ for the number of observations known at an origin. The history ends at $n-1$ and an $h$-step forecast targets day $n+h-1$. An **expanding window** starts at day zero and uses the entire history at each origin. A fixed-length rolling window would retain only the most recent part of that history. The forecast origin moves forward under either design.

| Phase | First available history | Target must precede | What may change? |
|---|---|---|---|
| Initial fit | Days 0–111 | Day 112 for observations used in this fit | Model coefficients |
| Validation | $n=112$ | Day 210 | Coefficients at each origin and method choice at the end |
| Test | $n=210$ | Day 294 | Coefficients by the fixed updating rule |

At the first test origin all observations through day 209 are known. The one-day forecast targets day 210. The seven-day forecast targets day 216. If we instead evaluated the seven-day forecast for day 210 using a method selected with results through day 209, that selection would have used information unavailable at the required origin.

::: example Count the scored predictions before touching the data
For a phase starting with $n=a$ and excluding targets on or after day $b$, the largest allowed history length is $b-h$. There are $b-a-h+1$ forecasts when this is positive. Thus validation has 98 one-day and 92 seven-day predictions. Test has 84 and 78. These counts are useful checks on indexing.
```check
for a_,b_,h_,count_ in [(112,210,1,98),(112,210,7,92),(210,294,1,84),(210,294,7,78)]:
    targets_=[n_+h_-1 for n_ in range(a_,b_-h_+1)]
    same(len(targets_),count_)
    same(targets_[-1],b_-1)
    same(targets_[0],a_+h_-1)
```
:::

It is legitimate to use yesterday's realised test load to issue today's forecast if the deployed service would update this way. Keep the choice of algorithm and all decision thresholds fixed. A different task, such as issuing a full month of forecasts on day one, would require freezing the history for that entire batch.

## Three forecasting rules {#methods}

**Method 0 uses last week.** Predict the same weekday from seven days before the target. At horizons one to seven that observation is always available. This **seasonal naive forecast** is an informative baseline when weekdays have recurring demand. A more complex method has to earn its extra work against this rule.

**Method 1 fits a trend with weekday effects.** Write $j(t)=t\bmod 7$ and use the model $y_t=\alpha_{j(t)}+\beta t+u_t$. Estimate seven weekday intercepts and one common slope. Within weekday $j$, compute the means $\bar y_j$ and $\bar t_j$ of the observed loads and times. For fixed slope the optimal intercept is $\bar y_j-\beta\bar t_j$. Substituting into least squares gives

$$
\widehat\beta=\frac{\sum_t(t-\bar t_{j(t)})(y_t-\bar y_{j(t)})}{\sum_t(t-\bar t_{j(t)})^2}.
$$

For day $s$ in weekday group $j$, the fitted baseline is $\widehat m_s=\bar y_j+\widehat\beta(s-\bar t_j)$. The denominator needs within-weekday time variation, which is present in our training windows. This estimator lets a Monday and a Friday have separate levels while sharing evidence about the trend.

**Method 2 predicts the remaining deviation.** Compute fitted residuals $r_t=y_t-\widehat m_t$ on the available history. Fit an AR(1) through zero to consecutive residuals, then forecast day $s=n+h-1$ as

$$
\widehat\phi=\frac{\sum_{t=1}^{n-1} r_{t-1}r_t}{\sum_{t=1}^{n-1}r_{t-1}^2},\qquad \widehat y_s=\widehat m_s+\widehat\phi^{\,h}r_{n-1}.
$$

Set the correction to zero if the denominator is zero or $\lvert\widehat\phi\rvert\ge1$. This fallback is a design choice for this exercise. The two-stage fit is a forecasting rule, with no claim that it jointly maximises the likelihood. If the correction is useful at one step but fades quickly, the best seven-day rule may be simpler.

## Run the full competition {#experiment}

::: compute One data generator and one forecasting interface
The synthetic generator uses a time trend, a fixed weekly pattern and persistent deviations. The forecasts receive only the history and the horizon. The true coefficients appear only in the generator. The first output line for each horizon lists its validation count, three validation RMSE values and selected method. The following two lines give method, test count, RMSE, MAE and mean error.
```python
from math import sqrt
from random import Random
from statistics import mean

rng = Random(904)
days = [8, 5, 3, 4, 12, -18, -14]
data, e = [], 0.0
for t in range(294):
    e = 0.7*e + rng.gauss(0, 4)
    data.append(95 + 0.14*t + days[t % 7] + e)

def forecast(history, h):
    n = len(history)
    assert n >= 14 and 1 <= h <= 7
    target = n+h-1
    last_week = history[target-7]
    mt = [mean(range(j, n, 7)) for j in range(7)]
    my = [mean(history[j::7]) for j in range(7)]
    u = [t-mt[t % 7] for t in range(n)]
    v = [y-my[t % 7] for t, y in enumerate(history)]
    slope = sum(x*y for x, y in zip(u, v))/sum(x*x for x in u)
    base = my[target % 7] + slope*(target-mt[target % 7])
    resid = [y-slope*x for x, y in zip(u, v)]
    var = sum(r*r for r in resid[:-1])
    ar = sum(a*b for a, b in zip(resid, resid[1:]))/var if var else 0
    if abs(ar) >= 1:
        ar = 0
    return last_week, base, base + ar**h*resid[-1]

def score(h, start, stop):
    errors = [[], [], []]
    for n in range(start, stop-h+1):
        target = n+h-1
        pred = forecast(data[:n], h)
        for column, value in zip(errors, pred):
            column.append(data[target]-value)
    return errors

def rmse(errors):
    return sqrt(mean(x*x for x in errors))

for h in (1, 7):
    valid = score(h, 112, 210)
    chosen = min(range(3), key=lambda j: rmse(valid[j]))
    test = score(h, 210, 294)
    print(h, len(valid[0]), [round(rmse(x), 3) for x in valid], chosen)
    for j in (0, chosen):
        err = test[j]
        print(j, len(err), round(rmse(err), 3),
              round(mean(map(abs, err)), 3), round(mean(err), 3))
```
```output
1 98 [7.618, 5.494, 4.438] 2
0 84 7.42 5.869 0.697
2 84 3.955 3.099 -0.013
7 92 [7.737, 5.466, 5.493] 1
0 78 7.292 5.77 0.242
1 78 5.311 4.32 -0.18
```
The target index appears inside the scoring function, never inside the slice of observations supplied to the forecaster. Every model uses precisely the same training cutoff. Recomputing the weekday averages at each origin is essential. A weekday effect fitted to all 294 days would already encode the future.
:::

## Read the result without overselling it {#report}

At one day, validation selects the residual correction. Its test RMSE is 3.955 against 7.420 for the weekly baseline. Its mean error is close to zero in this test window. At seven days, validation selects the trend plus calendar model. The two fitted models differ by only $5.493-5.466=0.027$ in validation RMSE. That small gap is weak evidence for a stable ordering. The selected rule's test RMSE is 5.311 against 7.292 for the baseline.

The generator favours these methods by design. The result checks an implementation and illustrates how a persistent component can matter at shorter horizons. It supplies no evidence about a real service that changes its schedule, receives missing readings or faces different load shocks. For a real report include the evaluation dates, update policy, number of origins and the date at which the method was fixed.

## How many independent comparisons did we make? {#dependence}

Keep errors paired by target date. For methods A and B under squared loss define $D_t=e_{A,t}^2-e_{B,t}^2$. The sample mean of these differences estimates the expected loss difference. Positive values favour B. If the difference series is weakly stationary, [Module 1](module_01_EN.html#average) gives the variance of its average using all the autocovariances of $D_t$. Consecutive forecast errors can share future shocks, and consecutive fits share most of their training data. Independent-error formulas need justification.

::: example Seven days ahead in a random walk
For $X_t=X_{t-1}+\varepsilon_t$ with independent unit-variance centred shocks, the error of the optimal seven-step forecast from time $t$ is $\sum_{j=1}^7\varepsilon_{t+j}$. Consecutive errors have covariance six. At lag $k$ from zero through six the covariance is $7-k$. At longer lags it is zero. The long-run variance of this **error series** is $7+2(6+5+\cdots+1)=49$. Ignoring overlap would give just seven. A loss-difference series has its own covariance structure and needs a separate calculation.
```check
same(7+2*sum(range(1,7)),49)
same(2*sum(7-k_ for k_ in range(1,7))+7,7**2)
```
:::

As a final project, add a fixed 56-day training window as a candidate, introduce a gradual change in the weekday effect in a fresh synthetic series and repeat the entire validation protocol. Inspect the paired errors by date. A short window may adapt faster at the cost of a less precise trend estimate. Keep the original test report intact. Choosing a new variant in response to those test results would make them part of the development process.

## Exercises {#exercises}

:::: exercise Find the earliest legal test date {#ex-8-1} ★
Suppose validation ends with day 209 and you add a 14-day horizon. What is the first available test target and how many test targets remain before day 294? How would you generalise the weekly baseline?
::: solution
The first history length is 210, so the target is $210+14-1=223$. There are $294-210-14+1=71$ test targets. Step back $\lceil h/7\rceil$ whole weeks from the target. At 14 days this uses day 209 at the first test origin. The code's seven-day restriction would have to change as well.
```check
same(210+14-1,223)
same(len(range(210,294-14+1)),71)
same(223-7*ceiling(Rational(14,7)),209)
```
:::
::::

:::: exercise Two scores can rank forecasts differently {#ex-8-2} ★★
Compare error vectors $A=(0,0,6)$ and $B=(3,3,3)$ by MAE and RMSE. Which operational preference does each ranking express?
::: solution
The MAEs are two and three, favouring A. The RMSEs are $\sqrt{12}$ and three, favouring B. A has smaller average absolute misses. B avoids a single large error and therefore wins under squared loss. A workload with asymmetric shortage penalties would motivate another loss function.
```check
same(sum([0,0,6])/3,2)
same(sum(i_**2 for i_ in [0,0,6])/3,12)
holds(sqrt(12)>3)
```
:::
::::

:::: exercise A finite overlap calculation {#ex-8-3} ★★★
For ten consecutive seven-step errors from the random-walk example, find the exact variance of their mean. Compare with treating them as independent.
::: solution
The lag formula gives $[10(7)+2\sum_{k=1}^6(10-k)(7-k)]/100=3.78$. Independence would give $0.7$. The large-sample approximation $49/10=4.9$ also differs because the record is short relative to the overlap length.
```check
lags_=Matrix(10,10,lambda i_,j_:max(0,7-abs(i_-j_)))
same(sum(lags_)/100,Rational(378,100))
same(sum(lags_),70+2*sum((10-j_)*(7-j_) for j_ in range(1,7)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which history is legal at a forecast origin?
- [ ] A record scaled by next month's mean
- [ ] Demand through the target day
- [x] Only information available by the origin
> Every preprocessing step must respect the forecast origin.

? What can be updated during the test in this design?
- [x] Coefficients under the fixed updating rule
- [ ] The scoring rule after seeing errors
- [ ] The method selected after each test result
> The protocol allows sequential refitting with newly observed outcomes.

? Why can consecutive seven-day errors be dependent?
- [ ] The word week guarantees statistical independence.
- [x] They may share six future shocks.
- [ ] A longer horizon eliminates all dependence.
> Overlapping future intervals can reuse shocks even when the shocks are independent.
```
