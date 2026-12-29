---
title: Fitting a decay rate
part: 2
minutes: 55
needs: Module 2, logarithms and minimising a quadratic
lead: The pump and tank specifications predict a decay rate of 0.05 per minute. A known starting concentration and four later readings give us two ways to check it. The choice of error measure affects the answer.
goals:
  - Derive the least squares estimate with a known initial concentration
  - Explain what changes when fitting on the log scale
  - Check a fitted rate against residuals and a physical prediction
---

## Decide what to treat as known {#data}

Use continuous rinsing with fresh water. Suppose a separate preparation fixes the initial concentration at $C_0=8$ mg/L with negligible error. The first row records that known starting value. Subsequent readings come from a calibrated instrument. For now assume the zero level is correct.

| Time in minutes | Reading in mg/L | Fraction of initial level |
| --- | --- | --- |
| 0 | 8.00 | 1.00 |
| 4 | 6.48 | 0.81 |
| 8 | 5.44 | 0.68 |
| 12 | 4.32 | 0.54 |
| 16 | 3.68 | 0.46 |

The flow and volume labels give $k_0=6/120=0.05$ per minute. A fitted rate is an independent way to describe what the measurements say under the exponential model. We deliberately leave later readings aside until [Module 6](module_06_EN.html).

## A line through the origin {#fit}

For positive observations $Y_i$ write $z_i=-\log(Y_i/C_0)$. The ratio inside the log has no units. If the model were exact, $z_i=kt_i$ for every $i$. The observed ratios disagree slightly about the slope. Choose a slope by minimising

$$
S(k)=\sum_i(z_i-kt_i)^2.
$$

The derivative is $2\sum_i t_i(kt_i-z_i)$. If at least one time is nonzero, the second derivative is strictly positive, so the unique unconstrained minimum occurs at

$$
\hat k=\frac{\sum_i t_i z_i}{\sum_i t_i^2}.
$$

Here the denominator is $480$ min². The estimate is about $0.04947$ per minute. Predicting a drop to a tenth gives $T=\ln(10)/\hat k\approx46.54$ minutes. It is tempting to report the last decimal as precision. The latest measurement so far was at 16 minutes. The calculation extrapolates nearly three times as far as we have observed.

For an unknown initial level, changing $C_0$ shifts all the $z_i$ by the same amount. A fitted intercept on the log scale can absorb such a shift. Treating one noisy reading as exact instead transfers its error into every ratio.

## Two reasonable loss functions {#loss}

A difference of 0.2 mg/L matters equally at levels 8 and 1 when squared errors are measured directly in concentration. On the log scale the same absolute error costs more at low concentrations. For a prediction $m>0$ and a small error $e$ relative to $m$,

$$
\log(m+e)-\log m=\log(1+e/m)\approx e/m.
$$

A device with roughly constant absolute error suggests the original scale. A device with roughly constant percentage error may favour logs. Zero or negative readings after blank subtraction cannot be logged. Silently deleting them preferentially removes downward errors near zero.

::: compute Compare two fits
The grid below is only a search over specified rates on the original scale. Compare the **same** loss between candidates in each column. The numbers in different columns have different units.
```python
from math import exp, log, fsum

data = [(0, 8.00), (4, 6.48), (8, 5.44), (12, 4.32), (16, 3.68)]
points = [(t, -log(y/8)) for t,y in data]
klog = fsum(t*z for t,z in points)/sum(t*t for t,z in points)
def raw_loss(k):
    return fsum((y-8*exp(-k*t))**2 for t,y in data)
def log_loss(k):
    return fsum((z-k*t)**2 for t,z in points)

grid = min((j/100000 for j in range(10001)), key=raw_loss)
for label, k in [("pump", 0.05), ("log", klog), ("grid", grid)]:
    print(label, f"{k:.7f}", f"{raw_loss(k):.7f}", f"{log_loss(k):.7f}")
assert abs(fsum(t*(z-klog*t) for t,z in points)) < 1e-12
print("minutes", round(log(10)/klog, 2))
```
```output
pump 0.0500000 0.0231324 0.0011334
log 0.0494727 0.0226921 0.0009999
grid 0.0496900 0.0222912 0.0010226
minutes 46.54
```
The weighted residual sum $\sum_i t_i(z_i-\hat kt_i)$ is nearly zero by construction. This is useful for checking the implementation. A systematic curve in the residuals could still expose a missing term in the model.
:::

## Exercises {#exercises}

:::: exercise One point moves {#ex-4-1} ★
If $z$ at 16 minutes increases by $0.03$ while the other observations stay fixed, by how much does $\hat k$ change?
::: solution
The denominator stays at 480 and the numerator increases by $16(0.03)=0.48$. The fitted rate rises by $0.001$ per minute. The same error at four minutes has one quarter the effect.
```check
same(16*Rational(3,100)/480,Rational(1,1000))
```
:::
::::

:::: exercise Fit two exact points {#ex-4-2} ★★
With an unknown $C_0$, observations at times 2 and 6 are 6 and 3. Find the decay rate and initial level if both are exact.
::: solution nocheck
The ratio eliminates the initial level. From $e^{-4k}=1/2$ we get $k=\ln2/4$. Then $C_0=6e^{2k}=6\sqrt2$. Two parameters can match both observations exactly, leaving no extra observation to test the model.
:::
::::

:::: exercise A physical constraint {#ex-4-3} ★★★
Prove that minimising the log loss under $k\ge0$ gives $\max(0,\hat k)$. What might an unconstrained negative estimate mean?
::: solution nocheck
Expand about the unconstrained minimiser. The cross term vanishes by the derivative equation, leaving $S(k)=S(\hat k)+(k-\hat k)^2\sum t_i^2$. Pick the closest feasible point. A negative estimate could reflect measurement error, an initial level set too low or an additional source of dye. Clipping alone cannot distinguish these explanations.
:::
::::

## Check yourself {#quiz}

```quiz
? What makes the log fit a line through the origin?
- [ ] There are exactly five measurements
- [ ] All regression lines pass through the origin
- [x] We know the starting level and use it in the ratio
> At time zero the model gives a ratio of one and hence a log of zero.

? Which error matters more in the log fit?
- [ ] Predicting 8 when the reading is 8.2
- [x] Predicting 1 when the reading is 1.2
- [ ] Both have exactly equal loss
> The two errors are equally large in mg/L, but $\log(1.2/1)>\log(8.2/8)>0$. The prediction of 1 gives the larger squared log error.

? What does the near-zero weighted residual sum establish?
- [x] The fitted slope nearly satisfies its normal equation
- [ ] All residuals vanish individually
- [ ] The 46-minute prediction must be accurate
> The normal equation is a consequence of minimising the training loss.
```
