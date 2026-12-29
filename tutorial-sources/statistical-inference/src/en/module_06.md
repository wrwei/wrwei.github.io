---
title: Likelihood asymptotics
part: 3
minutes: 115
needs: Modules 2 and 5, Taylor expansion, the law of large numbers and the central limit theorem
lead: Why is the inverse information a useful error scale even when an estimator is biased? Prove a likelihood limit theorem and measure how accurate its intervals are at small sample sizes.
goals:
  - Give conditions that force a likelihood maximiser towards the true parameter
  - Derive asymptotic normality, the delta method and the likelihood ratio limit
  - Assess actual coverage for two approximate intervals and diagnose nonregular examples
---

## The peak has to be in the right place {#consistency}

Let $X_1,\ldots,X_n$ be independent draws from a scalar model at $\theta_0$. Write $l_\theta(x)=\log f_\theta(x)$ for one observation and $\ell_n(\theta)=\sum_i l_\theta(X_i)$ for the full log likelihood. A maximum likelihood estimate $\widehat\theta_n$ is a measurable choice of a global maximiser when one exists. It need not solve a derivative equation at a boundary. Even in the interior, a zero derivative by itself says little about which peak we found.

Here is one sufficient path to **consistency**. Work on a compact parameter interval, with common positive support and identifiable laws. Assume $l_\theta(X)$ is integrable under the true law at one parameter value. Assume also that, outside a single null set, all parameter pairs satisfy

$$
\lvert l_\theta(X)-l_\eta(X)\rvert\le L(X)\lvert\theta-\eta\rvert,\qquad E_{\theta_0}L(X)<\infty.
$$

The limiting criterion $M(\theta)=E_{\theta_0}l_\theta(X)$ is finite and continuous. By $\log u\le u-1$ applied to the density ratio,

$$
M(\theta)-M(\theta_0)=E_{\theta_0}\log\frac{f_\theta}{f_{\theta_0}}\le E_{\theta_0}\left[\frac{f_\theta}{f_{\theta_0}}-1\right]=0.
$$

Equality forces equal densities almost everywhere and hence equal parameters. On the closed region a fixed distance $\epsilon>0$ or more from the truth, if nonempty, compactness gives a strictly positive gap below the maximum.

We must control the random criterion over **all** candidates, since the fitted point depends on the sample. On a finite grid of mesh at most $\delta$, the largest discrepancy between $\ell_n/n$ and $M$ at grid points tends to zero almost surely by the [strong law](../measure-probability/module_06_EN.html#truncate). Between grid points the extra discrepancy is at most $\delta(\bar L_n+E_{\theta_0}L)$, with $\bar L_n=n^{-1}\sum_i L(X_i)$. The latter average converges almost surely. Taking a countable sequence of meshes tending to zero gives

$$
\sup_\theta\left\lvert\ell_n(\theta)/n-M(\theta)\right\rvert\longrightarrow0\qquad\text{a.s.}
$$

Once that supremum is below one third of the gap, a maximiser must lie within $\epsilon$ of the truth. Applying this argument to $\epsilon=1/j$ proves almost sure consistency. Compactness is one convenient device. An explicit formula can give consistency on a larger parameter space.

## The score near the true value {#local}

::: theorem Normal limit for an interior maximum
Suppose $\theta_0$ is interior, $\widehat\theta_n\to\theta_0$ in probability and, with probability tending to one, the estimate is an interior maximiser. Assume the [regularity conditions](module_05_EN.html#score) of Module 5 near the truth for one observation, with $I_0=I_1(\theta_0)\in(0,\infty)$. Also assume log densities have three continuous derivatives in that neighbourhood and $\lvert\partial_\theta^3 l_\theta(X)\rvert\le H(X)$ there with $E_{\theta_0}H<\infty$. Then

$$
\sqrt n(\widehat\theta_n-\theta_0)\ \xrightarrow{d}\ N(0,I_0^{-1}).
$$
:::

**Proof.** At the true parameter the score is the sum of centred independent terms with variance $I_0$ each. By the [central limit theorem](../measure-probability/module_07_EN.html#clt), $\ell_n'(\theta_0)/\sqrt n\to N(0,I_0)$ in distribution. Meanwhile $-\ell_n''(\theta_0)/n$ converges to $I_0$ in probability by the law of large numbers and the curvature identity. Let $B_n$ be the segment joining the fitted value to the truth. The third derivative bound gives

$$
\sup_{\theta\in B_n}\frac{\lvert\ell_n''(\theta)-\ell_n''(\theta_0)\rvert}{n}\le\lvert\widehat\theta_n-\theta_0\rvert\frac1n\sum_i H(X_i)
$$

whenever the fitted point is in that neighbourhood. The right side tends to zero in probability because the estimation error tends to zero in probability and the sample average has a finite limit. Thus the curvature estimate remains valid along the whole segment. The score vanishes at the interior maximiser. Taylor's theorem for the score now gives, at an intermediate point $\widetilde\theta_n$,

$$
\sqrt n(\widehat\theta_n-\theta_0)=\frac{\ell_n'(\theta_0)/\sqrt n}{-\ell_n''(\widetilde\theta_n)/n}.
$$

The denominator converges in probability to a positive constant. By Slutsky's theorem the ratio has the asserted limit. To see why replacing the denominator works, the numerator stays in a bounded interval with arbitrarily high probability for large $n$ by its distributional limit. On such an interval the replacement error vanishes in probability. Events on which the interior calculation fails have probability tending to zero and cannot change the limit.

This is a claim about distributions. Convergence of variances or mean squared errors requires further [tail control](../measure-probability/module_03_EN.html#tails).

## Two ways to use the same expansion {#consequences}

For $g$ differentiable at $\theta_0$, write the transformed difference as the original difference times a quotient tending to $g'(\theta_0)$ in probability. Define that quotient by the derivative when the two points coincide. This **delta method** gives

$$
\sqrt n(g(\widehat\theta_n)-g(\theta_0))\ \xrightarrow{d}\ N\left(0,\frac{g'(\theta_0)^2}{I_0}\right).
$$

If the derivative vanishes, this limit is a point mass and the first-order scale can be uninformative. When it is nonzero and $I_1$ and $g'$ are continuous at the truth, replace them by fitted values in the asymptotic standard error $\lvert g'(\theta_0)\rvert/\sqrt{nI_0}$. Adding and subtracting a standard normal quantile times that error gives an approximate **Wald interval**.

Alternatively, expand $\ell_n(\theta_0)$ around the fitted point, where the first derivative vanishes. At another intermediate point $\theta_n^*$ we get

$$
2\{\ell_n(\widehat\theta_n)-\ell_n(\theta_0)\}=\frac{-\ell_n''(\theta_n^*)}{n}\big[\sqrt n(\widehat\theta_n-\theta_0)\big]^2\xrightarrow{d}\chi^2_1.
$$

This **likelihood ratio limit** follows since the limiting product is the square of a standard normal variable. It compares a specified true value with the best fit of one free scalar parameter. Parameter boundaries or loss of identifiability can change the limit.

## Are the normal approximations accurate? {#rate}

::: example Rate or log rate?
For independent exponential lifetimes of rate $\lambda>0$ with total $S$, the log likelihood is $n\log\lambda-\lambda S$. Hence $\widehat\lambda=n/S$ and $I_1(\lambda)=1/\lambda^2$. Consistency follows directly from $S/n\to1/\lambda$ by the strong law. On any compact positive neighbourhood the density derivatives are bounded by integrable polynomials times a decreasing exponential and the log density third derivative is bounded. The local theorem applies.

With $z$ the standard normal 97.5th percentile, the direct and log-scale approximate 95 percent intervals for the rate are respectively

$$
\widehat\lambda(1\pm z/\sqrt n),\qquad\widehat\lambda\exp(\pm z/\sqrt n).
$$

For the second, apply the delta method with $g(\lambda)=\log\lambda$, whose derivative cancels the rate in the standard error, then exponentiate both endpoints. Both formulas have asymptotic coverage 95 percent. The log-scale interval always has positive endpoints.
```check
la_,nn_,ss_=symbols('la_ nn_ ss_',positive=True)
ll_=nn_*log(la_)-la_*ss_
same(diff(ll_,la_).subs(la_,nn_/ss_),0)
same(-diff(ll_,la_,2)/nn_,1/la_**2)
same(diff(log(la_),la_)**2/(1/la_**2),1)
same(diff(ll_,la_,3)/nn_,2/la_**3)
```
:::

::: compute Integrate the sampling law to evaluate coverage
The scaled sum $Y=\lambda S$ is a sum of $n$ independent unit-rate exponentials. By the [arrival time formula](../stochastic-processes/module_04_EN.html#arrivals), its distribution function at $y\ge0$ is $1-e^{-y}\sum_{j=0}^{n-1}y^j/j!$. An interval $[\widehat\lambda a,\widehat\lambda b]$ covers the rate exactly when $na\le Y\le nb$. The probability therefore needs no simulation and does not depend on the true rate.
```python
from math import exp, sqrt
from statistics import NormalDist

def cdf(n, y):
    if y <= 0:
        return 0.0
    term = total = exp(-y)
    for j in range(1, n):
        term *= y/j
        total += term
    return 1-total

z = NormalDist().inv_cdf(0.975)
for n in (2, 5, 25, 100):
    w = z/sqrt(n)
    for name, a, b in (("direct", 1-w, 1+w), ("log", exp(-w), exp(w))):
        left = cdf(n, n*a)
        right = 1-cdf(n, n*b)
        print(f"{n:3} {name:6} {left:.4f} {right:.4f} {1-left-right:.4f}")
```
```output
  2 direct 0.0000 0.0489 0.9511
  2 log    0.0903 0.0030 0.9067
  5 direct 0.0004 0.0433 0.9562
  5 log    0.0603 0.0075 0.9322
 25 direct 0.0129 0.0348 0.9523
 25 log    0.0383 0.0153 0.9464
100 direct 0.0192 0.0302 0.9506
100 log    0.0312 0.0198 0.9491
```
After the method come the lower and upper tail probabilities of the scaled sum outside the acceptance interval, then coverage. A plausible total coverage can hide unequal tail errors. Positive endpoints alone do not guarantee accurate coverage. The next lesson constructs an exact interval for this model.
:::

## A different speed of convergence {#endpoint}

For a uniform sample on $(0,\theta]$, the maximum $M_n$ has $P_\theta(M_n\le t)=(t/\theta)^n$ for $0\le t\le\theta$. For fixed $y\ge0$ and $n>y$,

$$
P_\theta\left(\frac{n(\theta-M_n)}{\theta}>y\right)=(1-y/n)^n\longrightarrow e^{-y}.
$$

The limiting law is exponential and the error has scale $1/n$. This moving endpoint already broke the mean score identity in [Module 5](module_05_EN.html#support). The apparent extra precision lies outside the regular theorem.

## Exercises {#exercises}

:::: exercise A fitted interval {#ex-6-1} ★
With $n=25,S=50$ use $z=1.96$ to compare the direct and log-scale rate intervals.
::: solution
The fitted rate is $0.5$ and the relative half-width on the direct scale is $0.392$. The direct interval is $[0.304,0.696]$. Exponentiating gives the log-scale interval approximately $[0.338,0.740]$.
```check
width_=Rational(196,100)/sqrt(25)
same((1-width_)/2,Rational(304,1000))
same((1+width_)/2,Rational(696,1000))
rounds(exp(-width_)/2,"0.338")
rounds(exp(width_)/2,"0.740")
```
:::
::::

:::: exercise When the derivative vanishes {#ex-6-2} ★★
For independent $N(\theta,1)$ observations estimate $\theta^2$ by $\bar X^2$. At $\theta=0$ what scales give a nontrivial limit and a degenerate one?
::: solution nocheck
At zero $\sqrt n\bar X$ is standard normal for every sample size. Thus $n\bar X^2$ has the $\chi_1^2$ law exactly, while $\sqrt n\bar X^2$ converges to zero in probability. The derivative of squaring at zero vanishes.
:::
::::

:::: exercise A boundary changes the likelihood ratio {#ex-6-3} ★★★
For the same normal model constrain $\theta\ge0$. At the true value zero, derive the law of twice the maximised log likelihood gain over zero.
::: solution
The log likelihood up to a constant is $-n(\theta-\bar X)^2/2$, so the fit is $\max(0,\bar X)$. The statistic is zero for a nonpositive mean and $n\bar X^2$ otherwise. Symmetry makes the sign of a centred normal independent of its magnitude. Thus the law puts half its mass at zero and mixes in $\chi_1^2$ with weight one half. The true parameter is on the boundary.
```check
loss_=-nn_*(theta-x)**2/2
same(2*(loss_.subs(theta,x)-loss_.subs(theta,0)),nn_*x**2)
same(integrate(exp(-x**2/2)/sqrt(2*pi),(x,0,oo)),Rational(1,2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why control the likelihood over a grid and the gaps between grid points?
- [ ] To force unbiasedness
- [ ] To compute a prior
- [x] Because the candidate maximiser depends on the data
> Pointwise convergence at each fixed parameter alone need not control a random maximiser.

? What is the limit of twice the regular scalar log likelihood gain over the true interior value?
- [ ] Standard normal
- [x] Chi-square with one degree of freedom
- [ ] Exponential with rate one
> The local quadratic expansion produces a squared standard normal.

? What does the uniform endpoint example illustrate?
- [x] Changing support can alter both rate and shape of the limit
- [ ] All maxima have normal errors
- [ ] Every consistent estimator has the same speed
> The scaled endpoint gap tends to an exponential law.
```
