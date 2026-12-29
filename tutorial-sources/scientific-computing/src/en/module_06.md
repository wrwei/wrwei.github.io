---
title: Monte Carlo and variance reduction
part: 3
minutes: 90
needs: Expectations, variance, covariance and elementary integration
lead: Estimate an integral three ways with a fixed budget of function evaluations. Work out the uncertainty before looking at a random run.
goals:
  - Derive the variance of an independent sample mean
  - Compare antithetic sampling and control variates at equal cost
  - Estimate a standard error using the correct independent units
---

## An integral as an expectation {#mean}

Imagine uncertain heating strengths in a rod experiment. If a vector $U$ describes a random input and a deterministic program computes a temperature $g(U)$, a natural target is the expected temperature $\mu=\mathbb E[g(U)]$. The dimension of $U$ can be large even when a single output is of interest.

For independent inputs drawn from the same distribution let $X_i=g(U_i)$ have finite variance $\sigma^2$. The Monte Carlo mean is
$$
\widehat\mu_N=\frac1N\sum_{i=1}^N X_i,\qquad
\mathbb E[\widehat\mu_N]=\mu,\qquad
\operatorname{Var}(\widehat\mu_N)=\frac{\sigma^2}{N}.
$$
Linearity gives the expectation, and independence removes the cross covariances in the variance of the sum. The root mean square error is $\sigma/\sqrt N$. To halve it, multiply the sample count by four. The exponent is independent of dimension under these assumptions. The variance and the cost of evaluating each sample can still depend strongly on dimension.

For a checkable experiment use a single $U$ uniform on $[0,1]$ and $X=U^2$. Thus $\mu=\int_0^1 u^2\,\dd u=1/3$ and $\sigma^2=1/5-1/9=4/45$. Although elementary integration solves this case, it also lets us test strategies intended for much more expensive functions.

## Pair the high values with low ones {#antithetic}

Since $1-U$ is uniform too, $Y=g(1-U)$ has the same mean and variance as $X=g(U)$. Form one antithetic observation $W=(X+Y)/2$. Its expectation is $\mu$ and
$$
\operatorname{Var}(W)=\frac{\sigma^2+\operatorname{Cov}(X,Y)}2 .
$$
Two independent evaluations averaged together have variance $\sigma^2/2$. Pairing helps at the same evaluation count precisely when the covariance is negative. For increasing $g$, take an independent copy $V$ of $U$. The product $[g(U)-g(V)][g(1-U)-g(1-V)]$ is nonpositive. Its expectation is twice the covariance, proving the desired sign, with strict improvement when this product is negative with positive probability.

::: example A quadratic integrand
For $g(u)=u^2$, $W=U^2-U+1/2$. Its variance is $\int_0^1(u^2-u+1/6)^2\,\dd u=1/180$. For $2m$ function evaluations compare the means of $2m$ independent outputs and $m$ independent pair averages,
$$
\frac{\operatorname{Var}(\widehat\mu_{\rm plain})}
{\operatorname{Var}(\widehat\mu_{\rm pair})}
=\frac{(4/45)/(2m)}{(1/180)/m}=8 .
$$
The variance drops eightfold. The standard error drops by a factor of $\sqrt8$.
```check
pair = (x**2+(1-x)**2)/2
same(integrate(pair,(x,0,1)),Rational(1,3))
same(integrate((pair-Rational(1,3))**2,(x,0,1)),Rational(1,180))
same((Rational(4,45)/2)/Rational(1,180),8)
```
:::

## Subtract a fluctuation with known mean {#control}

Let $C$ be a cheaper quantity observed alongside $X$, with known mean $c$, finite positive variance and useful correlation with $X$. For a fixed coefficient $\beta$, the control variate observation $Z=X-\beta(C-c)$ still has mean $\mu$. Its variance is
$$
\operatorname{Var}(Z)=\sigma^2-2\beta\operatorname{Cov}(X,C)
+\beta^2\operatorname{Var}(C).
$$
Completing the square gives the optimal $\beta_*=\operatorname{Cov}(X,C)/\operatorname{Var}(C)$ and minimum variance $\sigma^2(1-\rho^2)$ for $\sigma>0$, where $\rho$ is the correlation. In practice a separate independent pilot sample can estimate $\beta_*$, after which the production estimate remains unbiased conditional on the pilot. Fitting and estimating on the same sample requires its own bias analysis.

With $C=U$, $\operatorname{Var}(C)=1/12$ and $\operatorname{Cov}(U^2,U)=1/4-1/6=1/12$, so $\beta_*=1$. The resulting $Z=U^2-U+1/2$ equals the pair average here, using just one evaluation of $g$. With $2m$ evaluations we can now take $2m$ independent observations of this form.

## Report uncertainty with the estimate {#uncertainty}

For $k\ge2$ independent, identically distributed observations $Z_i$, the sample variance and estimated standard error of their mean are
$$
s_Z^2=\frac{1}{k-1}\sum_{i=1}^k(Z_i-\overline Z)^2,\qquad
\widehat{\operatorname{SE}}=\frac{s_Z}{\sqrt k}.
$$
For paired sampling the independent units are the pair averages. Treating the two members within each pair as independent drops the covariance term, which is nonzero in our quadratic example. With positive finite variance and large $k$, the central limit theorem and consistency of $s_Z$ motivate an approximate $95\%$ interval $\overline Z\pm1.96\,\widehat{\operatorname{SE}}$. Its coverage is a repeated-experiment property and can be poor for small samples or highly skewed outputs.

::: compute Equal function budgets
Use $4096$ evaluations of $g$ for each method. Print the number of independent units, estimate, estimated standard error and theoretical standard error.
```python
from math import sqrt
from random import Random
from statistics import mean, stdev

rng = Random(314159)
n = 4096
def g(u):
    return u*u

plain = [g(rng.random()) for _ in range(n)]
paired = []
for _ in range(n//2):
    u = rng.random()
    paired.append((g(u)+g(1-u))/2)
control = []
for _ in range(n):
    u = rng.random()
    control.append(g(u)-(u-0.5))
for values, variance in ((plain,4/45), (paired,1/180), (control,1/180)):
    k = len(values)
    print(k, f"{mean(values):.6f}", f"{stdev(values)/sqrt(k):.6f}",
          f"{sqrt(variance/k):.6f}")
```
```output
4096 0.337196 0.004688 0.004658
2048 0.334667 0.001620 0.001647
4096 0.333184 0.001154 0.001165
```
The fixed seed makes the example repeatable under the same generator and sampling order. The theoretical comparison concerns many hypothetical runs. One draw from a higher-variance estimator can still land closer to the true value. In a simulation the sampling error is additional to any bias in the deterministic solver of Module 1.
:::

## Exercises {#exercises}

:::: exercise A sample budget {#ex-6-1} ★
For the plain mean of $U^2$, find the minimum number of independent observations to make the theoretical standard error at most $0.001$.
::: solution
Solve $(4/45)/N\le10^{-6}$. Rounding upwards gives $N=88889$. This controls a standard deviation, without guaranteeing a deterministic error bound.
```check
same(ceiling(Rational(4,45)*10**6),88889)
```
:::
::::

:::: exercise A bad pairing {#ex-6-2} ★★
Take $g(u)=(u-1/2)^2$. Compare the variance with antithetic pairing and independent sampling at the same even evaluation budget.
::: solution
Now $g(1-u)=g(u)$. Each pair repeats the same value and has the variance of one observation. At $2m$ evaluations the paired estimator has variance $\sigma^2/m$, twice the independent variance.
```check
g = (x-S.Half)**2
same(g.subs(x,1-x),g)
same((1/m)/(1/(2*m)),2)
```
:::
::::

:::: exercise An inaccurate control mean {#ex-6-3} ★★★
Suppose the control mean is specified as $c+\delta$ instead of $c$, with fixed $\beta$. Find the bias and mean square error of the average of $N$ independent adjusted samples.
::: solution nocheck
The new observation is $Z+\beta\delta$. Its bias is $\beta\delta$ and its variance is unchanged. The mean square error is $\operatorname{Var}(Z)/N+\beta^2\delta^2$. Increasing $N$ cannot remove a fixed nonzero bias.
:::
::::

## Check yourself {#quiz}

```quiz
? For independent draws with the same finite positive variance, what happens to the standard error of the mean when the sample size grows ninefold?
- [ ] It falls by a factor of nine.
- [ ] It stays the same.
- [x] It falls by a factor of three.
> The error scale is proportional to $N^{-1/2}$.

? When independent uniform draws generate separate antithetic pairs, which observations are independent by construction?
- [x] The averages of different pairs
- [ ] The two members of each pair
- [ ] Repeated copies of the same nonconstant random variable
> The two members share a single random draw.

? Why can we subtract $\beta(C-c)$ with fixed $\beta$ and $c=\mathbb E[C]$?
- [ ] Its value is always zero.
- [x] Its expectation is zero.
- [ ] It always makes the variance zero.
> Centring preserves the target mean.
```
