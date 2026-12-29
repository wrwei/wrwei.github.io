---
title: Stationarity and autocovariance
part: 1
minutes: 80
needs: Expectation, covariance and elementary matrix algebra
lead: Two records have exactly the same histogram. One stays high for four consecutive hours and the other alternates every hour. Learn how time order changes what an average tells you.
goals:
  - Distinguish weak stationarity, strict stationarity and the behaviour of a single path
  - Check whether proposed autocovariances can belong to any process
  - Derive the variance of a time average and calculate a sample autocorrelation
---

## Which record would you rather forecast? {#order}

A service measures the number of requests in eight consecutive hours. Look at the two rows before calculating anything. At the end of an hour with many requests, should we prepare for another busy hour?

| Hour | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| A | 8 | 8 | 8 | 8 | 12 | 12 | 12 | 12 |
| B | 8 | 12 | 8 | 12 | 8 | 12 | 8 | 12 |

Both rows have mean ten, the same range and the same empirical distribution. Shuffling the readings preserves all three properties but can change which values follow one another. A **time series** records values in their observation order. Throughout this course a **lag** of one means one sampling interval. If a timestamp is missing, the next row may be several intervals away. Restore the time index before calculating lags.

Use $X_t$ for the random observation at time $t$ and $x_t$ for a realised value. The data are a finite window on a [stochastic process](../stochastic-processes/module_01_EN.html#paths). For theoretical calculations we often imagine a process indexed by all integers, including times before the first recorded reading. This lets us ask whether the model changes under a time shift.

## What can be pooled across times? {#stationary}

A real process is **weakly stationary** if it has finite second moments, $E[X_t]=\mu$ at every time and $\operatorname{Cov}(X_{t+h},X_t)=\gamma(h)$ depending only on the lag. We call $\gamma$ the **autocovariance function**. When $\gamma(0)>0$, the **autocorrelation function** is $\rho(h)=\gamma(h)/\gamma(0)$. Covariance carries squared measurement units. Correlation is dimensionless.

A process is **strictly stationary** if every finite joint law is unchanged by a common integer shift of its time indices. With finite second moments this implies weak stationarity. The reverse holds for Gaussian processes, where joint means and covariances determine every finite-dimensional distribution. For general processes these notions can differ.

::: example A stable covariance with changing marginals
Take independent observations over all times. At even times choose a fair sign. At odd times choose zero with probability $1/2$ and each of $\pm\sqrt2$ with probability $1/4$. Both laws have mean zero and variance one. All nonzero-lag covariances vanish by independence. Yet the chance of zero alternates between zero and $1/2$. The process is weakly stationary and fails strict stationarity already at the level of one observation.
```check
odd_=Matrix([-sqrt(2),0,sqrt(2)])
mass_=Matrix([1,2,1])/4
same(odd_.dot(mass_),0)
same(odd_.applyfunc(lambda a_:a_**2).dot(mass_),1)
```
:::

**Stationarity is a property of a model.** A short series can look calm under a model with changing mean or show long runs under a stationary model. Repeated daily effects also need a decision. A fixed weekday pattern generally changes the mean with weekday. A process might be stationary after removing that known pattern. We will return to this in [Module 7](module_07_EN.html#seasonal).

## Which autocovariance functions are possible? {#positive}

For a weakly stationary process, $\gamma(-h)=\gamma(h)$ by symmetry of covariance. Cauchy–Schwarz gives $\lvert\gamma(h)\rvert\le\gamma(0)$. There is a stronger joint restriction. Every finite linear combination has nonnegative variance. For any real coefficients $a_i$,

$$
\operatorname{Var}\!\left(\sum_{i=1}^m a_iX_i\right)=\sum_{i,j=1}^m a_i a_j\gamma(i-j)\ge0.
$$

The matrix $\Gamma_m=(\gamma(i-j))_{1\le i,j\le m}$ is therefore **positive semidefinite**. Each diagonal parallel to the main diagonal is constant, a structure called **Toeplitz**. Positive semidefiniteness holds for any finite selection of times. Toeplitz structure is guaranteed by equal spacing and can fail for uneven spacing. A single choice of coefficients yielding a negative variance rules out a proposed autocovariance function.

::: example Correlations inside the interval can still be impossible
Suppose $\gamma(0)=1$, $\gamma(1)=0.9$ and $\gamma(2)=-0.9$. For the contrast $X_1-2X_2+X_3$, the variance would be $6-8(0.9)+2(-0.9)=-3$. The adjacent pairs are claimed to agree so closely that the endpoints cannot disagree that strongly.
```check
candidate_=Matrix([[10,9,-9],[9,10,9],[-9,9,10]])/10
contrast_=Matrix([1,-2,1])
same(contrast_.dot(candidate_*contrast_),-3)
```
:::

## How noisy is a time average? {#average}

For $\bar X_n=n^{-1}\sum_{t=1}^n X_t$ under weak stationarity, expand the variance and count pairs with each lag. There are $n$ diagonal pairs and $n-h$ pairs in each direction at distance $h$. Therefore

$$
\operatorname{Var}(\bar X_n)=\frac1n\left[\gamma(0)+2\sum_{h=1}^{n-1}(1-h/n)\gamma(h)\right].
$$

If $\sum_{h\ge1}\lvert\gamma(h)\rvert<\infty$, dominated convergence for the series gives $n\operatorname{Var}(\bar X_n)\to\gamma(0)+2\sum_{h\ge1}\gamma(h)$. This **long-run variance** determines the leading scale when positive. In particular the sample mean converges in mean square to $\mu$. The variance calculation alone does not establish a normal limit.

For a counterexample to time averaging under stationarity alone, draw one fair sign $Z$ and set $X_t=Z$ forever. This process is strictly stationary. Its sample mean is always $Z$ and its autocovariance is one at every lag. No amount of time reveals the ensemble mean zero by averaging this single path. Additional assumptions are needed to infer population properties from one long record.

## Compute a sample autocorrelation carefully {#estimate}

Given $x_1,\ldots,x_n$, let $z_t=x_t-\bar x$. For $0\le h<n$ use the common-denominator convention

$$
\widehat\gamma(h)=\frac1n\sum_{t=h+1}^n z_tz_{t-h},\qquad \widehat\rho(h)=\frac{\widehat\gamma(h)}{\widehat\gamma(0)}.
$$

A constant record gives zero in the denominator, so the ratio has no value. Extend $z_t$ to be zero outside the sample. With this extension the estimated covariance matrix is a matrix of inner products of shifted sequences, divided by $n$, so it is positive semidefinite. A denominator of $n-h$ makes a different estimator, which can violate that property. At a long lag there are few pairs regardless of the convention.

::: compute Compare the two hourly records
Compute the mean, variance with divisor eight and the first three sample autocorrelations. Predict the signs before running the code.
```python
from fractions import Fraction as F

def describe(row):
    n = len(row)
    mean = F(sum(row), n)
    z = [v-mean for v in row]
    acov = [sum(u*v for u, v in zip(z, z[h:]))/n for h in range(4)]
    if acov[0] == 0:
        raise ValueError("constant record")
    print(mean, acov[0], *(v/acov[0] for v in acov[1:]))

describe([8]*4 + [12]*4)
describe([8, 12]*4)
```
```output
10 4 5/8 1/4 -1/8
10 4 -7/8 3/4 -5/8
```
At lag one, the first record has six equal-sign pairs of deviations and one opposite pair. The second has seven opposite pairs. The outputs quantify that contrast. A record of eight observations by itself would be a weak basis for deciding which model will forecast next month.
:::

## Exercises {#exercises}

:::: exercise Count every pair {#ex-1-1} ★
Suppose $\gamma(0)=4$, $\gamma(1)=1$ and $\gamma(h)=0$ for $\lvert h\rvert>1$. Compute $\operatorname{Var}(\bar X_5)$ and compare with five independent observations of variance four.
::: solution
The sum has variance $5(4)+2(4)(1)=28$. Divide by $25$ to obtain $28/25=1.12$. Independence would give $4/5=0.8$. The four neighbouring pairs each contribute twice.
```check
G_=Matrix(5,5,lambda i_,j_:4 if i_==j_ else int(abs(i_-j_)==1))
same((ones(1,5)*G_*ones(5,1))[0]/25,Rational(28,25))
```
:::
::::

:::: exercise A denominator can break a bound {#ex-1-2} ★★
For the record $1,0,-1$, compare the lag-two autocorrelation under the common denominator and under division by the available pair count.
::: solution
The mean is zero and the variance estimate is $2/3$. The single lag-two product is $-1$. Dividing by three gives covariance $-1/3$, whereas dividing by one gives $-1$. Divide each by $2/3$ to obtain correlations $-1/2$ and $-3/2$. The second is outside the admissible population range.
```check
same(-Rational(1,3)/Rational(2,3),-Rational(1,2))
same(-1/Rational(2,3),-Rational(3,2))
```
:::
::::

:::: exercise A random phase {#ex-1-3} ★★★
Let $X_t=\cos(\omega t+\Theta)$, with fixed $\omega$ and a single uniform $\Theta$ on $[0,2\pi)$. Prove strict stationarity and compute the autocovariance.
::: solution
Shifting time by $k$ adds $k\omega$ to the common phase modulo $2\pi$, preserving its uniform law and hence all joint distributions. The mean is zero. The cosine product identity gives $\gamma(h)=\cos(\omega h)/2$ because the term containing twice the phase integrates to zero.
```check
same(integrate(cos(x),(x,0,2*pi)),0)
same(integrate(cos(x)*cos(x+t),(x,0,2*pi))/(2*pi),cos(t)/2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What remains unchanged when the rows of one time series are shuffled?
- [ ] Every sample autocorrelation
- [x] The empirical distribution
- [ ] The order of the timestamps
> A permutation preserves the multiset of values.

? What does weak stationarity require?
- [x] A constant mean and finite covariance depending only on lag
- [ ] Independent consecutive values
- [ ] Identical values at every time
> Covariance may be nonzero at many lags.

? Which condition suffices here for mean-square consistency of the time average?
- [ ] Strict stationarity alone
- [ ] A large number of timestamps alone
- [x] Weak stationarity and absolute summability of autocovariances
> The variance of the mean then tends to zero.
```
