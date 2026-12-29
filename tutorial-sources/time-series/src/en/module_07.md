---
title: Trend, seasonality and differencing
part: 3
minutes: 100
needs: Modules 2–4, linear filters and recurrences
lead: A rising line and a random walk with drift can look alike. Their forecasts respond very differently to a surprising last observation.
goals:
  - Distinguish a deterministic trend from accumulated random shocks
  - Choose ordinary and seasonal differences and detect excessive differencing
  - Restore forecasts to the original units and propagate dependent errors
---

## Which part of a shock persists? {#two}

Consider two daily records with the same expected line $a+bt$. The first is a deterministic trend plus measurement noise. The second starts at $a$ and accumulates independent shocks. For this comparison use independent centred shocks of variance $\sigma^2>0$ within each model.

$$
X_t=a+bt+\varepsilon_t,\qquad Y_t=a+bt+\sum_{j=1}^t\eta_j,\qquad t=1,2,\ldots
$$

Model $X$ is **trend-stationary** because subtracting its deterministic trend leaves weakly stationary noise. Model $Y$ is a **random walk with drift**, since $Y_t=Y_{t-1}+b+\eta_t$. Its level variance grows with time and its covariance at two times is $\sigma^2\min(s,t)$. The first difference $\Delta Y_t=Y_t-Y_{t-1}=b+\eta_t$ is stationary in the weak sense.

With parameters known, suppose today's observation is ten units above the expected line. The next best squared-error forecast for $X$ goes directly back to tomorrow's trend. The next forecast for $Y$ starts ten units above that trend, because the shock is now part of the level. The difference persists at every horizon.

| Model | Conditional mean at $t+h$ | Forecast error variance |
|---|---|---|
| Deterministic line plus noise | $a+b(t+h)$ | $\sigma^2$ |
| Random walk with drift | $Y_t+bh$ | $h\sigma^2$ |

These are model-based forecasts for future observations. Estimating a line from a finite record introduces additional uncertainty. A single striking plot does not establish a unit root. A stationary autoregression with a coefficient close to one can appear to drift for a long time.

## What does a difference remove? {#difference}

Using the backshift $B$, write $\Delta=1-B$. For a polynomial trend of positive integer degree $d$, the difference $t^d-(t-1)^d$ has degree $d-1$ by binomial expansion. One difference turns a linear trend into a constant. Two differences remove it entirely. But the same operation also changes the noise.

::: example Differencing a trend that could have been subtracted
For the first model, $\Delta X_t=b+\varepsilon_t-\varepsilon_{t-1}$. The centred differences have variance $2\sigma^2$ and lag-one covariance $-\sigma^2$. Hence $\rho(1)=-1/2$. The MA polynomial $1-z$ has a unit root and no stable inverse. If we know the trend, removing it directly would have left independent noise.
```check
f_=Matrix([1,-1])
same(f_.dot(f_),2)
same(f_[0]*f_[1]/f_.dot(f_),-Rational(1,2))
```
:::

A large negative first autocorrelation after differencing is one clue to **overdifferencing**. It is not a proof. Actual negative dependence could also cause it. Compare rival models on the original units and ask whether shocks should be temporary or permanent for the system under study.

An **ARIMA(p,d,q)** model applies an ARMA law to a series differenced $d$ times, for instance $\Phi(B)(1-B)^dY_t=c+\Theta(B)\varepsilon_t$. The integrated component explicitly carries the unit roots. For the usual causal invertible specification, the remaining coprime AR and MA polynomials have all roots outside the closed unit disk. A constant on the differenced scale has to be interpreted on the original scale. For one difference and a pure white-noise residual it produces linear drift.

## A calendar pattern or a seasonal random walk? {#seasonal}

Take a period of $s$ observations, for example $s=7$ for a weekly pattern in daily data. A fixed calendar effect can be written $X_t=a+bt+c_{d(t)}+u_t$, where $d(t)$ labels the day of the week. With an intercept, impose $\sum_j c_j=0$ or omit a reference category to remove the redundancy between the intercept and calendar terms. To estimate all levels and the trend, the training period must include every weekday and at least one weekday twice. Estimate those coefficients using only the training period. A quiet Monday can then have a different baseline from a busy Friday.

The **seasonal difference** $\Delta_s=1-B^s$ compares the same calendar position one season apart. For this model $\Delta_sX_t=bs+u_t-u_{t-s}$. Fixed day effects disappear, but if the residual was independent white noise the new residual has autocorrelation $-1/2$ at lag $s$. Treating all seasonal differences as independent would distort estimates of precision.

A **seasonal random walk** instead assumes $Y_t=Y_{t-s}+\eta_t$, with independent centred innovations of common variance $\sigma^2$, independent of the initial seasonal values. Each calendar position accumulates its own shocks. At horizon $h\ge1$, set $k=\lceil h/s\rceil$. Step back $k$ seasons from the target to the last observed matching position. The forecast and error variance are

$$
\widehat Y_{t+h\mid t}=Y_{t+h-ks},\qquad V(h)=k\sigma^2.
$$

With daily observations and a weekly pattern, forecasts one to seven days ahead each require one unknown shock. At eight days the matching weekday must be advanced by two weeks. The increase in uncertainty is a step function.

A caution about combining filters follows from $1-B^s=(1-B)(1+B+\cdots+B^{s-1})$. Applying both ordinary and seasonal differences introduces **two** zero-frequency differences. This may be appropriate when the seasonal differences themselves still have a stochastic trend. It can be excessive when a single calendar adjustment would have sufficed.

## Add levels back and propagate error {#restore}

Suppose $D_t=\Delta Y_t$ is modelled directly. At origin $t$, forecast every required difference using the same information set. Linearity of conditional expectation gives

$$
\widehat Y_{t+h\mid t}=Y_t+\sum_{j=1}^h\widehat D_{t+j\mid t}.
$$

If $e_j=D_{t+j}-\widehat D_{t+j\mid t}$, the variance of the level error is $\sum_{j,k=1}^h\operatorname{Cov}(e_j,e_k)$. Adding only the individual variances works when the cross terms sum to zero. Adjacent horizons often share shocks. For conditional variances use the corresponding conditional covariances throughout.

::: example A differenced MA(1) and the shared shocks
Take $D_t=b+\varepsilon_t+\theta\varepsilon_{t-1}$, with $\lvert\theta\rvert<1$ and independent centred shocks of variance $\sigma^2$. Assume the full history of differences is observed, so the current shock is recoverable. Assume also that future shocks are independent of the information at the origin, including the current level. The forecast of the first difference ahead is $b+\theta\varepsilon_t$. Later differences have forecast $b$. Adding gives $\widehat Y_{t+h\mid t}=Y_t+hb+\theta\varepsilon_t$.

In the level forecast error, each of the next $h-1$ shocks appears once directly and once multiplied by $\theta$. Only the last shock appears once. Thus

$$
V(h)=\sigma^2[1+(h-1)(1+\theta)^2].
$$

For $\theta=1/2$, $\sigma^2=4$ and $h=3$, the level error variance is $22$. The three individual difference errors have variances $4,5,5$, which sum to only 14. The missing eight comes from the two adjacent covariances, each counted twice.
```check
C_=Matrix([[1,0,0],[Rational(1,2),1,0],[0,Rational(1,2),1]])
cov_=4*C_*C_.T
same(cov_,Matrix([[4,2,0],[2,5,2],[0,2,5]]))
same(trace(cov_),14)
same(sum(cov_),22)
```
:::

::: compute Compute variances by collecting shock coefficients
Compare the full error calculation with the sum of marginal variances for positive and negative coefficients. Use unit shock variance. The code expands the effect of each future shock separately.
```python
from fractions import Fraction as F

for theta in (F(1, 2), F(-1, 2)):
    for h in (1, 2, 4, 8):
        row_sums = F(0)
        weights = [F(0)]*h
        for j in range(h):
            weights[j] += 1
            row_sums += 1
            if j:
                weights[j-1] += theta
                row_sums += theta**2
        total = sum(w*w for w in weights)
        assert total == 1 + (h-1)*(1+theta)**2
        print(theta, h, total, row_sums)
```
```output
1/2 1 1 1
1/2 2 13/4 9/4
1/2 4 31/4 19/4
1/2 8 67/4 39/4
-1/2 1 1 1
-1/2 2 5/4 9/4
-1/2 4 7/4 19/4
-1/2 8 11/4 39/4
```
Ignoring covariance understates the variance for the positive coefficient and overstates it for the negative one when $h>1$. Forecast intervals require a joint description of the future errors, even if the mean forecasts can be added directly.
:::

## Exercises {#exercises}

:::: exercise A calendar forecast past the first week {#ex-7-1} ★
For a seasonal random walk with period seven, innovation variance four and observations through day 30, forecast day 46. Give the error variance.
::: solution
The horizon is 16, so $k=\lceil16/7\rceil=3$. The latest observed matching day is $46-21=25$. Use $Y_{25}$ with variance of the forecast error $3(4)=12$.
```check
same(ceiling(Rational(16,7)),3)
same(46-7*3,25)
same(3*4,12)
```
:::
::::

:::: exercise Two differences on white noise {#ex-7-2} ★★
For independent unit-variance white noise, find the lag-one and lag-two autocorrelations of $\Delta^2\varepsilon_t$.
::: solution
The coefficients are $(1,-2,1)$. The variance is six. Adjacent products sum to $-4$ and the lag-two product is one, so the correlations are $-2/3$ and $1/6$. The transformation itself has created the pattern.
```check
w_=Matrix([1,-2,1])
same(w_.dot(w_),6)
same((w_[0]*w_[1]+w_[1]*w_[2])/w_.dot(w_),-Rational(2,3))
same(w_[0]*w_[2]/w_.dot(w_),Rational(1,6))
```
:::
::::

:::: exercise How many zero-frequency differences? {#ex-7-3} ★★★
Apply $(1-B)(1-B^7)$ to a quadratic trend $at^2+bt+c$. Which deterministic term remains? What does this imply for a linear trend?
::: solution
The seasonal difference gives $14at-49a+7b$. The ordinary difference then leaves $14a$. A linear trend has $a=0$, so the combined filter removes it completely, while still transforming the noise.
```check
trend_=a*t**2+b*t+c
season_=expand(trend_-trend_.subs(t,t-7))
same(season_,14*a*t-49*a+7*b)
same(season_-season_.subs(t,t-1),14*a)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which model carries an unexpected level shock into all later forecasts with coefficient one?
- [ ] A known deterministic line plus independent noise
- [x] A random walk with drift
- [ ] Independent daily measurements about a fixed mean
> Future increments of the walk accumulate on the latest observed level.

? What does a seasonal difference with period seven compare?
- [ ] Two adjacent days
- [ ] The two most recent annual averages
- [x] Observations seven days apart in daily data
> It subtracts the value at the same position one season earlier.

? What determines the variance after adding dependent forecast errors?
- [x] The full covariance matrix
- [ ] Only the largest individual variance
- [ ] Only the number of horizons
> Every pairwise covariance enters the variance of the sum.
```
