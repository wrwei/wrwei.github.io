---
title: Formula sheet
lead: Match a formula to its assumptions before substituting numbers.
---

## Probabilities and distributions {#laws}

**[Conditioning](module_01_EN.html#bayes).** For $P(B)>0$, $P(A\mid B)=P(A\cap B)/P(B)$. To compute the denominator, sum $P(B\mid H_j)P(H_j)$ over a partition of positive-probability events. Independence gives $P(A\cap B)=P(A)P(B)$.

**[Counts and waiting times](module_02_EN.html#poisson).** Let $k$ be a nonnegative integer and $\lambda>0$.

| Law and assumptions | Mass or tail | Mean | Variance |
|---|---|---|---|
| Binomial, $n$ iid Bernoulli trials, $0\le k\le n$ | $\binom nk p^k(1-p)^{n-k}$ | $np$ | $np(1-p)$ |
| Poisson count in time $t>0$ at rate $\lambda$ | $e^{-\lambda t}(\lambda t)^k/k!$ | $\lambda t$ | $\lambda t$ |
| Exponential wait, $u\ge0$ | $P(T>u)=e^{-\lambda u}$ | $1/\lambda$ | $1/\lambda^2$ |

For nonnegative $X$, $E[X]=\int_0^\infty P(X>t)\,dt$. For a nonnegative integer count replace the integral by $\sum_{k=0}^\infty P(X>k)$.

```check
rate_=symbols("rate_",positive=True)
same(integrate(t**2*rate_*exp(-rate_*t),(t,0,oo))-1/rate_**2,1/rate_**2)
```

## Dependence and sampling {#sampling}

**[Conditional moments](module_03_EN.html#variance).** For square-integrable $X$ and $m(Y)=E[X\mid Y]$,

$$
\begin{aligned}
E[X]&=E[m(Y)],\\
\operatorname{Var}(X)&=E[\operatorname{Var}(X\mid Y)]+\operatorname{Var}(m(Y)).
\end{aligned}
$$

**[Markov chains](module_04_EN.html#hitting).** For a row-stochastic matrix $P$, $\mu_n=\mu_0P^n$ and $\pi P=\pi$ defines stationarity for a probability row vector. Expected hitting times of $A$ satisfy $h_i=0$ on $A$ and $h_i=1+\sum_jP_{ij}h_j$ outside $A$. Check reachability and finiteness before solving. Stationary observations may be dependent.

**[Sample means](module_05_EN.html#sampling).** For iid variables with positive finite variance, the mean has standard error $\sigma/\sqrt n$ and $\sqrt n(\bar X_n-\mu)/\sigma$ converges in distribution to a standard normal. With dependent observations add the covariance terms when computing variance.

## Estimation and testing {#inference}

**[Bernoulli estimation](module_06_EN.html#mle).** With $n>0$ iid trials and $k$ successes the MLE is $k/n$. For $0<p<1$ the Fisher information is $n/[p(1-p)]$. A $\operatorname{Beta}(a,b)$ prior gives posterior mean $(a+k)/(a+b+n)$.

**[Upper-tail test](module_07_EN.html#tests).** For a fixed sample size and $H_0:p\le p_0$, use the p-value $P_{p_0}(K\ge k)$. If the cutoff is $c$, power at $p$ is $P_p(K\ge c)$.

**[Simple regression](module_08_EN.html#prediction).** For a fixed nonconstant design with a linear mean and independent, zero-mean errors of equal positive variance and $n>2$, let $s^2=\sum_i e_i^2/(n-2)$ and $h_0=1/n+(x_0-\bar x)^2/S_{xx}$. The estimated standard errors for slope, fitted mean and prediction of a new independent response are respectively $s/\sqrt{S_{xx}}$, $s\sqrt{h_0}$ and $s\sqrt{1+h_0}$. Exact t intervals in the lesson assume Gaussian errors.
