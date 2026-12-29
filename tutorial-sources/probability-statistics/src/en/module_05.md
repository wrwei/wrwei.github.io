---
title: Sampling, convergence and normal approximation
part: 2
minutes: 80
needs: Modules 2–4 and elementary limits
lead: Decide when collecting four times as many readings halves the standard error. Compare independent draws, copied records and a Markov chain.
goals:
  - Prove a weak law of large numbers by bounding the variance of a mean
  - Standardise a sum and use a continuity correction
  - Quantify the effect of serial correlation on uncertainty
---

## What changes if we repeat the experiment? {#sampling}

Imagine drawing $n$ requests at random with replacement from a large fixed log. For request $i$ write $X_i=1$ if it is late and $0$ otherwise. The late fraction $p$ of the full log is fixed. The sample fraction $\bar X_n=(X_1+\cdots+X_n)/n$ varies from sample to sample. Its distribution over these repetitions is a **sampling distribution**.

More generally, let $X_i$ be independent and identically distributed (iid) with finite mean $\mu$ and finite variance $\sigma^2$. Linearity gives $E[\bar X_n]=\mu$ even without independence. Expanding the variance gives

$$
\operatorname{Var}(\bar X_n)=\frac{1}{n^2}
\left(\sum_i\operatorname{Var}(X_i)+
2\sum_{i<j}\operatorname{Cov}(X_i,X_j)\right).
$$

Under independence, each covariance is zero, so the variance is $\sigma^2/n$. The standard deviation of a statistic is its **standard error**. Here it is $\sigma/\sqrt n$. Four times as many independent observations halve this error.

## A guarantee for each sample size {#lln}

::: theorem Chebyshev's inequality and the weak law
Under the iid finite-variance assumptions, for each fixed $\varepsilon>0$,

$$
P(|\bar X_n-\mu|\ge\varepsilon)
\le\frac{\sigma^2}{n\varepsilon^2}
\longrightarrow0.
$$

This is **convergence in probability** of $\bar X_n$ to $\mu$.
:::

::: proof
For nonnegative $Y$ and $a>0$, $Y\ge a\mathbf1_{\{Y\ge a\}}$. Taking expectations gives Markov's inequality $P(Y\ge a)\le E[Y]/a$. Apply this to $Y=(\bar X_n-\mu)^2$ and $a=\varepsilon^2$. The expectation of $Y$ is the variance computed above. Let $n$ grow.
:::

::: example Planning a sample without knowing the rate
For a Bernoulli variable, $p(1-p)=1/4-(p-1/2)^2\le1/4$. If the probability of an absolute error of at least five percentage points must be at most $0.05$, it suffices to take $1/(4n\cdot0.05^2)\le0.05$, or $n\ge2000$. This conservative guarantee works for every $p$ and may use far more observations than necessary.
```check
same(x*(1-x),Rational(1,4)-(x-Rational(1,2))**2)
same(1/(4*Rational(1,20)**3),2000)
```
:::

### Count the independent units {#blocks}

Suppose each of $m$ independent observations $Z_i$ is recorded $r$ times, so there are $n=mr$ rows. The recorded mean is $(r/n)\sum_i Z_i=m^{-1}\sum_i Z_i$. Its variance is $\sigma^2/m$, a factor $r$ larger than under independence of all rows. The effective sample size here is exactly the number of distinct draws. If copy counts vary, the mean instead weights each draw by its copy count and the variance needs a new calculation.

::: widget name=sampling-copies
Set $p$ to 50% and compare 20 with 80 independent rows. Return to 20 rows and set the tolerance to 20%. Use five rows per independent draw, then fill all 20 rows with the same draw. Compare the probability of absolute error at least $\varepsilon$ with Chebyshev's bound, capped at one. Explain why a tolerance equal to a possible error counts that outcome.
:::

At $p=1/2$ with 20 independent rows and $\varepsilon=0.20$, the tail includes at most six or at least fourteen late requests. Symmetry and the binomial formula give probability about $0.11532$. With five rows per draw there are four independent readings. Now only the outcome of exactly two late readings lies strictly inside the tolerance. The tail rises to $1-\binom42/16=5/8$.
```check
rounds(2*sum(binomial(20,j_) for j_ in range(7))/2**20,"0.11532")
same(1-binomial(4,2)/16,Rational(5,8))
```

## What shape do the errors have? {#clt}

The weak law handles a fixed tolerance. To see the typical error at scale $1/\sqrt n$, standardise the sample mean. The **central limit theorem** (CLT) for iid observations with $0<\sigma^2<\infty$ states that for every fixed real $z$,

$$
P\left(\frac{\sqrt n(\bar X_n-\mu)}{\sigma}\le z\right)
\longrightarrow\Phi(z),\qquad
\Phi(z)=\int_{-\infty}^z \frac{e^{-u^2/2}}{\sqrt{2\pi}}\,du.
$$

Here $\Phi$ is the standard normal CDF. The [characteristic function proof](../measure-probability/module_07_EN.html#clt) explains why the second moment suffices. This convergence in distribution concerns a rescaled statistic. Individual measurements can stay binary forever. At finite $n$ the normal law gives an approximation whose accuracy depends on the distribution and the event.

::: example At least fourteen successes
For $K\sim\operatorname{Binomial}(20,1/2)$, the mean is 10 and variance 5. The exact probability of $K\ge14$ is $2^{-20}\sum_{j=14}^{20}\binom{20}{j}\approx0.057659$. Associate each integer $j$ with a unit-width cell centred on that integer. The first included cell begins at $13.5$. The **continuity correction** gives $1-\Phi((13.5-10)/\sqrt5)\approx0.058762$.
```check
rounds(sum(binomial(20,j_) for j_ in range(14,21))/2**20,"0.057659")
rounds(erfc(Rational(7,2)/sqrt(10))/2,"0.058762")
```
:::

::: compute Exact and approximate tails
The columns after the sample size are the exact probability of at least 70% successes, the uncorrected normal estimate and the corrected estimate.
```python
from math import comb, sqrt
from statistics import NormalDist

for n in (10, 20, 50, 100):
    k = 7*n // 10
    exact = sum(comb(n, j) for j in range(k, n+1)) / 2**n
    normal = NormalDist(n/2, sqrt(n)/2)
    values = exact, 1-normal.cdf(k), 1-normal.cdf(k-0.5)
    print(n, *(round(v, 6) for v in values))
```
```output
10 0.171875 0.102952 0.171391
20 0.057659 0.036819 0.058762
50 0.0033 0.002339 0.003605
100 3.9e-05 3.2e-05 4.8e-05
```
The threshold in standard deviations grows like $0.4\sqrt n$. This is a moving tail. Tiny absolute errors can coexist with large relative errors. The fixed-$z$ CLT gives no relative-error guarantee here.
:::

## How many independent readings is a chain worth? {#dependence}

Start the [service chain](module_04_EN.html#stationarity) in its stationary distribution and let $I_i$ indicate a slow reading. Then $p=1/3$ and $\sigma^2=2/9$. The recursion in Module 4 gives $P(I_{i+h}=1\mid I_i=1)=p+(1-p)4^{-h}$. Multiplying by $p$ and subtracting $p^2$ gives covariance $\sigma^2 4^{-h}$. There are $n-h$ pairs at lag $h$. Hence

$$
\frac{\operatorname{Var}(\bar I_n)}{\sigma^2/n}
=1+2\sum_{h=1}^{n-1}(1-h/n)4^{-h}
\longrightarrow1+2\sum_{h=1}^\infty4^{-h}=\frac53.
$$

The omitted tail is geometric and the correction involving $h/n$ vanishes since $\sum h4^{-h}$ is finite. For this mean, $n$ successive readings have roughly the precision of $3n/5$ independent ones when $n$ is large. This factor depends on the observable and the chain.

## Exercises {#exercises}

:::: exercise A mean and its standard error {#ex-5-1} ★
Each independent reading has mean 7 and variance 9. What are the mean and standard error of the average of 36 readings?
::: solution
Averaging the means gives 7. The variance of the average is $9/36$, hence the standard error is $1/2$.
```check
same(sqrt(Rational(9,36)),Rational(1,2))
```
:::
::::

:::: exercise Copied observations {#ex-5-2} ★★
Make $n$ exact copies of one Bernoulli draw with $p=1/2$. Use the covariance expansion to compute the variance of the mean.
::: solution
Every pair has covariance $1/4$. The numerator is $n/4+n(n-1)/4=n^2/4$, so dividing by $n^2$ leaves $1/4$. The mean equals the original draw.
```check
same((n/4+n*(n-1)/4)/n**2,Rational(1,4))
```
:::
::::

:::: exercise The cost of adjacent readings {#ex-5-3} ★★★
For exactly three readings of the stationary service chain, compute the variance inflation factor relative to three iid readings. Compare with the limiting factor.
::: solution
Two pairs have lag one and one pair has lag two. The factor is $1+(2/3)(2/4+1/16)=11/8$, below $5/3$. With a short record only a few correlated pairs can contribute.
```check
same(1+Rational(2,3)*(Rational(2,4)+Rational(1,16)),Rational(11,8))
same(1+2*summation(Rational(1,4)**k,(k,1,oo)),Rational(5,3))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which scale describes the variance of an iid mean with fixed positive finite variance?
- [ ] $1/\sqrt n$
- [x] $1/n$
- [ ] $n$
> The variance of the mean is $\sigma^2/n$, so its standard error is $\sigma/\sqrt n$.

? What does Chebyshev's inequality supply?
- [ ] An exact tail probability
- [ ] A normal density
- [x] An upper bound
> Different distributions with the same variance can have different tails.

? Where does the continuous region for $K\le8$ end after correction?
- [x] 8.5
- [ ] 8
- [ ] 7.5
> The region includes the entire cell centred at 8.
```
