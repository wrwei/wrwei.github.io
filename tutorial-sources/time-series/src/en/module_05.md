---
title: Estimation and residual checks
part: 2
minutes: 95
needs: Modules 1, 3 and 4, least squares and Gaussian densities
lead: Fit an autoregression to consecutive observations. Inspect what the residuals still remember and check a diagnostic by repeating the whole fitting procedure.
goals:
  - Derive conditional least squares and compare conditional and stationary likelihoods
  - Separate fitting identities from genuine predictions of new data
  - Compare residual correlations and calibrate a diagnostic by simulation
---

## Estimate from overlapping pairs {#fit}

An AR(1) model proposes $X_t=c+\phi X_{t-1}+\varepsilon_t$. Given observations $x_1,\ldots,x_n$, form $N=n-1$ pairs $(u_i,v_i)=(x_i,x_{i+1})$. The conditional least-squares fit treats the first observation as given and minimises the sum of one-step squared errors.

$$
S(c,\phi)=\sum_{i=1}^N(v_i-c-\phi u_i)^2.
$$

Differentiate first in $c$. At a fixed slope the minimum occurs at $c=\bar v-\phi\bar u$. Substitute and differentiate the remaining centred quadratic in $\phi$. When the lagged values are nonconstant,

$$
\widehat\phi=\frac{\sum_i(u_i-\bar u)(v_i-\bar v)}{\sum_i(u_i-\bar u)^2},\qquad\widehat c=\bar v-\widehat\phi\bar u.
$$

These are the familiar [regression equations](../probability-statistics/module_08_EN.html#least-squares). What changes is the interpretation. Each response except the last is the next predictor. Conditioning on the entire vector of predictors would already reveal most responses. Independent-error calculations conditional on a fixed design cannot be imported wholesale. The one-step conditional model provides a different justification.

::: example A short record with two different means
For $1,3,2,5,4,5$, the predictors average three and the responses average $19/5$. The centred product sum is two and the predictor sum of squares is ten. Thus $\widehat\phi=1/5$ and $\widehat c=16/5$. The fitted stationary mean is four and the next prediction is $16/5+(1/5)5=21/5$.

The residuals are $(-2,-9,7,-1,5)/5$, with squared sum $32/5$. Their sum is zero and their inner product with the predictors is zero. These two checks verify the minimisation, even if the process in the next month changes completely.
```check
row_=[1,3,2,5,4,5]
Z_=Matrix([[1,i_] for i_ in row_[:-1]])
Y_=Matrix(row_[1:])
coef_=(Z_.T*Z_).inv()*Z_.T*Y_
err_=Y_-Z_*coef_
same(coef_,Matrix([16,1])/5)
same(err_,Matrix([-2,-9,7,-1,5])/5)
same(err_.dot(err_),Rational(32,5))
same(Z_.T*err_,zeros(2,1))
same(coef_[0]/(1-coef_[1]),4)
same(coef_[0]+coef_[1]*5,Rational(21,5))
```
:::

## What did we condition on? {#likelihood}

Assume the shocks are independent $N(0,\sigma^2)$ with $\sigma^2>0$, independent of the initial value. Factor the joint conditional density of $x_2,\ldots,x_n$ given $x_1$ into successive one-step densities. Each factor uses the observed preceding value as its conditional predictor. The conditional log likelihood is

$$
\ell_c(c,\phi,\sigma^2)=-\tfrac N2\log(2\pi\sigma^2)-\frac{S(c,\phi)}{2\sigma^2}.
$$

For fixed variance, maximising this likelihood reproduces least squares. When the residual sum of squares is positive, the unconstrained variance estimate is $\widehat\sigma^2=S(\widehat c,\widehat\phi)/N$. This is a likelihood estimate. An unbiased finite-sample correction would need its own derivation for dependent regressors. If stationarity is imposed and $\lvert\widehat\phi\rvert\ge1$, the unrestricted fit violates the parameter constraint.

For a **stationary Gaussian likelihood**, include the density of the first value under $\mu=c/(1-\phi)$ and variance $\sigma^2/(1-\phi^2)$ for $\lvert\phi\rvert<1$. The extra term in the log likelihood is

$$
-\tfrac12\log\!\left(\frac{2\pi\sigma^2}{1-\phi^2}\right)-\frac{(1-\phi^2)(x_1-\mu)^2}{2\sigma^2}.
$$

The term varies with all parameters. The two optimisations can give different answers, especially in short records or when persistence is strong. Record the choice when comparing software outputs.

## When does a time average estimate the model? {#moments}

The population AR(1) equation gives $\phi=\gamma(1)/\gamma(0)$ for a causal process of positive variance. A moment estimator replaces both covariances by [sample autocovariances](module_01_EN.html#estimate). Its common overall mean and endpoint conventions differ from the two sample means in regression. For the short record this gives $11/120$, compared with $1/5$ from least squares.

Here is one precise consistency argument. For a stationary Gaussian AR(1) with $\lvert\phi\rvert<1$, let $Y_t=X_t-\mu$. The autocovariances decay geometrically, so the sample mean is consistent in mean square by Module 1. At each fixed lag $h\ge0$, the product series $D_t=Y_tY_{t+h}$ is stationary with mean $\gamma(h)$. Its covariance is

$$
\operatorname{Cov}(D_t,D_{t+k})=\gamma(k)^2+\gamma(k+h)\gamma(k-h).
$$

To derive the identity, expand the fourth moment of four centred Gaussian coordinates. In the moment generating function $\exp(s^\top\Sigma s/2)$ the coefficient of $s_1s_2s_3s_4$ comes from the squared quadratic term. It sums the three products of covariances formed by pairing the four indices. The pairing within each $D$ cancels the product of means, leaving the two displayed terms. This argument works even with repeated coordinates.

The covariance of $D_t$ is absolutely summable. Its time average therefore converges in mean square to $\gamma(h)$. Replacing $\mu$ by the sample mean changes the estimate by terms converging to zero in probability, as seen by expanding the centred product. Omitting finitely many endpoints also changes these averages by terms tending to zero in probability. With $\gamma(0)>0$, taking ratios proves consistency of both slope estimates in this model. This argument uses stationarity and decay of dependence beyond the identities from fitting.

## What do the residuals remember? {#diagnostics}

After fitting, inspect residuals in order, autocorrelations of residuals and of their squares, and changes in scale across time. A correlation near zero at lag one leaves many ways for a model to fail. Under white noise with dependent squares even every population residual autocorrelation away from zero can vanish. A repeatable seasonal pattern may first appear at lag seven or twenty-four.

::: compute Omit a lag and then restore it
Generate a synthetic AR(2) with coefficients $0.5,0.3$. Discard the early values to reduce dependence on the arbitrary initial state. Fit both models to the same 500 responses, with an intercept in each. Print the intercept, two lag coefficients, residual correlations at lags one through four and the mean squared residual.
```python
from random import Random
from statistics import mean

def gram(a, b):
    ma, mb = mean(a), mean(b)
    return sum((x-ma)*(y-mb) for x, y in zip(a, b))

def acf(a, k):
    m = mean(a)
    return sum((v-m)*(w-m) for v, w in zip(a, a[k:]))/gram(a, a)

rng = Random(802)
series = [0.0, 0.0]
for _ in range(650):
    series.append(0.5*series[-1] + 0.3*series[-2] + rng.gauss(0, 1))
series = series[150:]
u, v, y = series[1:-1], series[:-2], series[2:]
a, b, d = gram(u, u), gram(u, v), gram(v, v)
r, s = gram(u, y), gram(v, y)
det = a*d - b*b
assert det > 0
for f, g in ((r/a, 0.0), ((r*d-s*b)/det, (s*a-r*b)/det)):
    c = mean(y)-f*mean(u)-g*mean(v)
    e = [z-c-f*p-g*q for p, q, z in zip(u, v, y)]
    correlations = [acf(e, k) for k in range(1, 5)]
    mse = mean(w*w for w in e)
    print(*(round(x, 4) for x in (c, f, g, *correlations, mse)))
```
```output
0.0624 0.75 0.0 -0.2201 0.2088 -0.0395 0.1326 1.0992
0.0457 0.5306 0.2919 0.0139 0.0191 -0.05 0.0265 1.0054
```
The omitted second lag leaves a conspicuous pair of residual correlations. Fitting the second lag reduces both in this record. The smaller fitting loss by itself offers little evidence. The AR(2) model contains the AR(1) as the special case of zero second coefficient, so its minimum loss on the same pairs cannot be larger.
:::

## Calibrate a statistic after fitting {#calibration}

For a preselected maximum lag $m<N$, a common diagnostic is the **Ljung–Box statistic** on $N$ residuals with sample correlations $\widehat r_k$. It aggregates discrepancies over several lags.

$$
Q_m=N(N+2)\sum_{k=1}^m\frac{\widehat r_k^2}{N-k}.
$$

How large is surprising? Fitted residuals are affected by parameter estimation. For a specific reference model, simulate whole records of the same length, refit each record and recompute the statistic. With known generating parameters this gives a Monte Carlo comparison under that reference. Substituting estimated parameters gives a **parametric bootstrap** approximation whose accuracy depends on the model and estimation regime. A small statistic cannot certify independence, Gaussian tails or useful forecasts.

::: compute Refitting changes the reference distribution
Generate records from a fixed AR(1) with coefficient $0.7$, mean zero and unit innovation variance. In each repeat compare $Q_6$ on the true shocks with $Q_6$ on the residuals from fitting an intercept and slope. Use the same number of values for both statistics.
```python
from math import sqrt
from random import Random

def centre(xs):
    m = sum(xs)/len(xs)
    return [x-m for x in xs]

def dot(xs, ys):
    return sum(x*y for x, y in zip(xs, ys))

def statistic(xs):
    z = centre(xs)
    n = len(z)
    total = dot(z, z)
    return n*(n+2)*sum((dot(z, z[h:])/total)**2/(n-h)
                       for h in range(1, 7))

rng = Random(317)
true, fitted = [], []
for _ in range(600):
    row = [rng.gauss(0, 1/sqrt(1-0.7**2))]
    noise = [rng.gauss(0, 1) for _ in range(120)]
    for shock in noise:
        row.append(0.7*row[-1]+shock)
    x, y = centre(row[:-1]), centre(row[1:])
    slope = dot(x, y)/dot(x, x)
    errors = [b-slope*a for a, b in zip(x, y)]
    true.append(statistic(noise))
    fitted.append(statistic(errors))

for values in (true, fitted):
    print(round(sum(values)/len(values), 3), round(sorted(values)[569], 3))
```
```output
6.006 12.607
5.036 11.102
```
Each row gives a Monte Carlo mean and the 570th ordered value, an estimate of the 95th percentile. The first row treats the parameters as known. The second includes estimation on each record. For this diagnostic a threshold selected from the first row can make a fitted model look unusually good. Quantiles computed from 600 repeats also have simulation error.
:::

To make an actual forecast comparison, reserve later observations and decide the lag range, transformations and selection rule using only earlier data. [Module 8](module_08_EN.html#origins) implements this procedure at multiple origins.

## Exercises {#exercises}

:::: exercise Estimate the innovation variance {#ex-5-1} ★
Using the six observations above, find the conditional Gaussian estimate of $\sigma^2$. Why use five in the denominator?
::: solution
There are five one-step conditional densities. Differentiating the log likelihood in the variance gives $S/N=(32/5)/5=32/25$. The sixth observed value contributes as the last response. The first value is conditioned on.
```check
same(err_.dot(err_)/5,Rational(32,25))
```
:::
::::

:::: exercise Recover the moment estimate {#ex-5-2} ★★
Use a single mean for all six observations and calculate the first sample autocorrelation.
::: solution
The mean is $10/3$. The sum of centred squares is $40/3$ and the sum of adjacent centred products is $11/9$. Their ratio is $11/120$. Regression uses separately centred vectors of length five.
```check
z_=[x_-Rational(sum(row_),6) for x_ in row_]
same(sum(z_),0)
same(sum(q_**2 for q_ in z_),Rational(40,3))
same(sum(q_*p_ for q_,p_ in zip(z_,z_[1:])),Rational(11,9))
same(Rational(11,9)/Rational(40,3),Rational(11,120))
```
:::
::::

:::: exercise Why can a residual correlation survive? {#ex-5-3} ★★★
In a centred stationary AR(2) with $\phi_1=0.5$, $\phi_2=0.3$, find the best linear slope using only the previous observation. Explain why it differs from the coefficient in the full model.
::: solution
The lag-one projection slope is $\rho(1)=\phi_1/(1-\phi_2)=5/7$. The omitted predictor is correlated with the included one, so the fitted first lag absorbs part of its effect. Orthogonality to that first lag says nothing about whether a second lag can explain the remaining error.
```check
same(Rational(1,2)/(1-Rational(3,10)),Rational(5,7))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which equality follows automatically after least squares with an intercept?
- [x] Residuals sum to zero.
- [ ] The residual variance is one.
- [ ] Residuals at every lag are uncorrelated.
> The derivative in the intercept gives the first equality.

? Which density is included in a stationary Gaussian AR(1) likelihood beyond the conditional likelihood?
- [ ] A second copy of every transition
- [ ] Only the distribution of the last observation
- [x] The stationary density of the first observation
> The initial state carries parameter information.

? When simulating a fitted-residual diagnostic, what should each repeat include?
- [ ] Only an independent draw of residuals
- [x] The same record length, fitting step and diagnostic rule
- [ ] A new rule selected after seeing each result
> Refitting reproduces the effect of parameter estimation.
```
