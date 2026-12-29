---
title: White noise and moving averages
part: 1
minutes: 90
needs: Module 1, variance of a sum and geometric series
lead: A seven-day average looks smooth even when the original measurements are independent. Calculate the memory created by overlapping windows.
goals:
  - Separate absence of linear correlation from independence
  - Derive the covariance and long-run variance of a moving average
  - Explain how invertibility resolves a second-order ambiguity
---

## How much randomness is in white noise? {#noise}

Suppose independent measurement errors have mean zero and variance one. A dashboard reports today's average error over the last seven days. Tomorrow's display will reuse six of those errors. If the displayed values move together, have we learned something about the measuring device or about the dashboard? To answer we need to model the raw errors and the filter separately.

Here **white noise** $(\varepsilon_t)$ means a mean-zero process with constant variance $\sigma^2>0$ and zero covariance at distinct times. We say **independent white noise** when the variables are also independent. We will state separately when identical distributions or Gaussian laws are needed. For any deterministic finite weights $a_j,b_j$, expansion eliminates all unmatched indices.

$$
\operatorname{Cov}\!\left(\sum_j a_j\varepsilon_j,\sum_j b_j\varepsilon_j\right)=\sigma^2\sum_j a_j b_j.
$$

This identity is the main tool in linear time series. It controls covariances of linear combinations. Nonlinear transformations can reveal dependence invisible to that calculation.

::: example White noise with dependent squares
Take independent identically distributed $Z_t$ equal to zero with probability $1/2$ and to each of $\pm\sqrt2$ with probability $1/4$. Then $E[Z_t]=0$, $E[Z_t^2]=1$ and $E[Z_t^4]=2$. Define $\varepsilon_t=Z_t Z_{t-1}$. Its mean is zero and its variance is one. Neighbours have zero covariance since $E[Z_t Z_{t-1}^2 Z_{t-2}]=0$. More distant products use disjoint independent inputs.

However $E[\varepsilon_t^2\varepsilon_{t-1}^2]=E[Z_t^2]E[Z_{t-1}^4]E[Z_{t-2}^2]=2$. The product of the separate second moments is one. Observing a nonzero value guarantees one of the factors in the next product is nonzero, changing the distribution of its magnitude.
```check
vals_=[(-sqrt(2),Rational(1,4)),(0,Rational(1,2)),(sqrt(2),Rational(1,4))]
def moment_(r_,s_):
    return sum(pa_*pb_*pc_*(a_*b_)**r_*(b_*c_)**s_ for a_,pa_ in vals_ for b_,pb_ in vals_ for c_,pc_ in vals_)
same(moment_(1,0),0)
same(moment_(2,0),1)
same(moment_(1,1),0)
same(moment_(2,2),2)
```
:::

## A finite filter is a moving average model {#filter}

For fixed real coefficients $b_0,\ldots,b_q$, define

$$
X_t=\mu+\sum_{j=0}^q b_j\varepsilon_{t-j}.
$$

The mean is $\mu$. For $h\ge0$, the input $\varepsilon_{t-j}$ appears with coefficient $b_j$ in $X_t$ and $b_{j+h}$ in $X_{t+h}$ when $j+h\le q$. Matching the common inputs gives

$$
\gamma(h)=\sigma^2\sum_{j=0}^{q-h} b_j b_{j+h}\quad(0\le h\le q),\qquad \gamma(h)=0\quad(h>q).
$$

Use symmetry for negative lags. The expression proves weak stationarity. With independent identically distributed inputs, shifting the entire construction preserves all joint laws, so strict stationarity also holds. Values separated by more than $q$ steps are independent for independent inputs. With white noise alone we can claim zero covariance at those lags.

The statistical **MA(q)** convention often takes $b_0=1$ and writes the other coefficients as $\theta_j$. These values can be negative and need not sum to one. A dashboard smoother is a special linear filter with coefficients chosen deliberately. A fitted moving average model instead interprets the inputs as unobserved shocks.

::: example Seven observations, one day apart
Set $b_0=\cdots=b_6=1/7$. At lag $h$ from zero to six there are $7-h$ shared terms. Thus $\gamma(h)=\sigma^2(7-h)/49$, and $\rho(1)=6/7$. The displayed series has variance $\sigma^2/7$, but adjacent displays contain nearly the same information.
```check
same(7*Rational(1,7)**2,Rational(1,7))
same((6*Rational(1,7)**2)/Rational(1,7),Rational(6,7))
```
:::

## What survives long averaging? {#average}

Sum the autocovariances over positive and negative lags. Each pair of coefficients $b_j,b_k$ occurs exactly once at lag $k-j$. Thus the [long-run variance](module_01_EN.html#average) is

$$
\sum_{h=-q}^q\gamma(h)=\sigma^2\left(\sum_{j=0}^q b_j\right)^2.
$$

For the seven-day display the sum of coefficients is one. Averaging a long sequence of displays has the same leading variance as averaging the original daily errors, because the reduction in variance for a single day is offset by positive dependence. The endpoints of the observation window create a finite correction.

For a first difference $X_t=\varepsilon_t-\varepsilon_{t-1}$ the sum of coefficients is zero. The sample mean telescopes to $(\varepsilon_n-\varepsilon_0)/n$ and its variance is $2\sigma^2/n^2$. A zero long-run variance can coexist with substantial short-term movement.

::: compute Count overlapping weights directly
Set the innovation variance to one. Compute the exact variance of the mean of $n$ seven-day displays in two ways. First collect each raw error's coefficient in the final average. Then use the lag formula. The last column gives the variance one would obtain by treating the displays as independent.
```python
from collections import Counter
from fractions import Fraction as F

for n in (1, 7, 14, 70):
    count = Counter(t-j for t in range(n) for j in range(7))
    direct = sum(F(c, 7*n)**2 for c in count.values())
    pairs = sum((n-h)*(7-h) for h in range(1, min(7, n)))
    by_lag = F(7*n + 2*pairs, 49*n*n)
    assert direct == by_lag
    print(n, direct, float(n*direct), F(1, 7*n))
```
```output
1 1/7 0.14285714285714285 1/7
7 33/343 0.673469387755102 1/49
14 41/686 0.8367346938775511 1/98
70 237/17150 0.9673469387755103 1/490
```
The third column approaches one. Multiplying the independence calculation by $n$ would always give $1/7$. Reusing daily errors hides how strongly adjacent displays overlap.
:::

## Which shock process is recoverable? {#invert}

Consider $X_t=\varepsilon_t+\theta\varepsilon_{t-1}$. Then $\gamma(0)=(1+\theta^2)\sigma^2$ and $\gamma(1)=\theta\sigma^2$. For nonzero $\theta$, replacing $\theta$ by $1/\theta$ and $\sigma^2$ by $\theta^2\sigma^2$ preserves both quantities. Higher lags vanish in either case. With jointly Gaussian inputs the entire output laws coincide. A second-order method cannot distinguish these two parameterisations.

A practical way to choose is **invertibility**. We ask for a stable reconstruction of the shock from current and past observations by an absolutely summable linear filter. Substitute $\varepsilon_{t-1}=X_{t-1}-\theta\varepsilon_{t-2}$ repeatedly to get

$$
\varepsilon_t=\sum_{j=0}^{m}(-\theta)^j X_{t-j}+(-\theta)^{m+1}\varepsilon_{t-m-1}.
$$

When $\lvert\theta\rvert<1$, the last term tends to zero in mean square and the coefficients are absolutely summable. The reconstruction uses only information available by time $t$. At the boundary $\lvert\theta\rvert=1$ this stable inverse fails. For $\lvert\theta\rvert>1$ this expansion magnifies an unknown past shock. A stable causal inverse would have to satisfy the same coefficient recursion, so no such inverse exists.

More generally, an infinite filter $\sum_{j\ge0} b_j\varepsilon_{t-j}$ exists as a mean-square limit whenever $\sum_j b_j^2<\infty$. The variance of a tail is $\sigma^2$ times its sum of squared coefficients, so the partial sums are Cauchy in the complete space $L^2$. This is the construction behind the next lesson's autoregressions.

## Exercises {#exercises}

:::: exercise One positive and one negative weight {#ex-2-1} ★
For $X_t=\varepsilon_t-\varepsilon_{t-1}/2$ with $\sigma^2=4$, compute the variance, lag-one autocorrelation and long-run variance.
::: solution
We have $\gamma(0)=4(1+1/4)=5$ and $\gamma(1)=-2$, giving $\rho(1)=-2/5$. The long-run variance is $5+2(-2)=1$, which agrees with $4(1-1/2)^2$.
```check
same(4*(1+Rational(1,4)),5)
same(4*(1-Rational(1,2))**2,1)
```
:::
::::

:::: exercise Two fits for the same autocovariances {#ex-2-2} ★★
Find the two MA(1) representations matching $\gamma(0)=5$ and $\gamma(1)=2$. Which is invertible?
::: solution
Solve $\theta/(1+\theta^2)=2/5$ to get $\theta=1/2$ or $\theta=2$. The respective input variances are four and one. The smaller coefficient gives the stable inverse.
```check
same_set(solve(2*x**2-5*x+2,x),[Rational(1,2),2])
same(4*(1+Rational(1,2)**2),1+2**2)
same(4*Rational(1,2),2)
```
:::
::::

:::: exercise Is this an MA(1) correlation? {#ex-2-3} ★★★
A proposed population autocorrelation has $\rho(1)=0.7$ and is zero at all higher lags. Could it arise from a real MA(1)? Can any weakly stationary process have these correlations?
::: solution
For an MA(1), $2\lvert\theta\rvert\le1+\theta^2$ forces $\lvert\rho(1)\rvert\le1/2$. For any stationary process with these proposed correlations, the alternating sum of four consecutive values would have variance $\gamma(0)[4-2(3)(0.7)]<0$. That rules out the entire proposal.
```check
holds(4-6*Rational(7,10)<0)
same(expand((1-x)**2),1+x**2-2*x)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does zero autocorrelation at nonzero lags guarantee here?
- [ ] All nonlinear functions are independent.
- [ ] The noise is Gaussian.
- [x] Distinct observations are uncorrelated.
> Their squares can still depend on one another.

? How many raw errors do consecutive seven-day trailing averages share?
- [ ] Seven
- [x] Six
- [ ] One
> One old value leaves and one new value enters.

? Which MA(1) coefficient permits a stable inverse using current and past observations?
- [x] $0.6$
- [ ] $1$
- [ ] $2$
> The inverse coefficients have magnitudes $\lvert\theta\rvert^j$.
```
