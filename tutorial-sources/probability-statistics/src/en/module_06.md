---
title: Likelihood, information and estimation
part: 3
minutes: 80
needs: Module 5, logarithms and derivatives
lead: Five of twenty requests were late. Estimate the unknown rate and prove a limit on how precise an unbiased estimate can be.
goals:
  - Distinguish a sampling probability from a likelihood
  - Derive Fisher information and a variance bound for Bernoulli trials
  - Update a beta prior and compare two estimators under squared error
---

## Turn the model around {#mle}

Record $n$ independent, identically distributed binary observations, each late with unknown probability $p\in[0,1]$. Write $K$ for the count of late requests. For fixed $p$ the binomial mass sums to one over the possible counts. Given an observed count $k$, hold that number fixed and compare candidate parameters using the **likelihood**

$$
L(p)=\binom nk p^k(1-p)^{n-k}.
$$

If we retain the order of the observations, the likelihood for that particular sequence lacks the binomial coefficient. Since the coefficient is independent of $p$, the two likelihoods give the same ratios and maximisers. Neither expression needs to integrate to one in $p$.

For $0<k<n$, the log likelihood $\ell=\log L$ has derivatives

$$
\ell'(p)=\frac{k-np}{p(1-p)},\qquad
\ell''(p)=-\frac{k}{p^2}-\frac{n-k}{(1-p)^2}<0.
$$

The unique interior maximum is $k/n$. If $n>0$ and $k=0$, $(1-p)^n$ decreases to zero, so the maximum is at $0$. If $k=n>0$, it is at $1$. Thus for $n\ge1$ the **maximum likelihood estimator** (MLE) is the statistic $\hat p=K/n$. Its realised value is an **estimate**.

::: example Compare two proposed rates
For $k=5,n=20$ the estimate is $1/4$. The ratio $L(0.25)/L(0.10)$ is about $6.34$. It compares how often these two models produce the observed count. Posterior odds would also require prior odds.
```check
L_=x**5*(1-x)**15
same(diff(L_,x).subs(x,Rational(1,4)),0)
rounds(L_.subs(x,Rational(1,4))/L_.subs(x,Rational(1,10)),"6.34")
```
:::

## How much information do the data carry? {#information}

Evaluate the log-likelihood derivative at the true interior parameter before observing $K$. This random variable, the **score**, is $U=(K-np)/[p(1-p)]$. Since $E_p[K]=np$ and $\operatorname{Var}_p(K)=np(1-p)$, the score has mean zero. Its mean square is the **Fisher information**

$$
I_n(p)=E_p[U^2]=\frac{n}{p(1-p)}.
$$

::: theorem A variance bound for unbiased estimation
For any statistic $T$ of the $n$ binary observations such that $E_p[T]=p$ for every $0<p<1$,

$$
\operatorname{Var}_p(T)\ge\frac{1}{I_n(p)}=\frac{p(1-p)}{n}.
$$
:::

::: proof
Write $f_p(s)$ for the probability of sequence $s$. Its log derivative is the same $U(s)$ as for the count. Differentiate the finite sum $E_p[T]=\sum_s T(s)f_p(s)$. The statistic is fixed as $p$ varies, and $\partial_p f_p=f_p U$. Hence $1=E_p[TU]=\operatorname{Cov}_p(T,U)$. By Cauchy–Schwarz the square of the covariance is at most $\operatorname{Var}_p(T)I_n(p)$. Divide by the positive information.
:::

This is a **Cramér–Rao bound** in a finite model. The sample proportion attains it by [Module 5](module_05_EN.html#sampling). The proof relies on an interior parameter and unbiasedness over the family. A biased estimator may have smaller mean squared error for some values of $p$.

## From a prior to a prediction {#bayesian}

A Bayesian model gives $p$ a prior density. Take a beta density proportional to $p^{a-1}(1-p)^{b-1}$ with $a,b>0$. Its normalising integral over $(0,1)$ is $B(a,b)$. Bayes' rule multiplies the prior density by the likelihood and divides by the integral of that product. Adding the exponents gives

$$
p\mid K=k\sim\operatorname{Beta}(a+k,b+n-k).
$$

For a $\operatorname{Beta}(u,v)$ distribution, $E[p]=B(u+1,v)/B(u,v)=u/(u+v)$. To see the ratio, split the integral for $B(u,v)$ using $1=p+(1-p)$. Integrating the derivative of $p^u(1-p)^v$ from 0 to 1 gives $uB(u,v+1)=vB(u+1,v)$ since the endpoints vanish. Combine the two identities.

Conditional on $p$, suppose the next trial is independent of the data with success probability $p$. Averaging that probability over the posterior gives $(a+k)/(a+b+n)$. With a uniform prior ($a=b=1$), our five late requests give a predictive rate of $6/22=3/11$.

### Average or peak? {#mode}

Write $A=a+k$ and $B=b+n-k$. For $A,B>1$, the derivative of the posterior log density is $(A-1)/p-(B-1)/(1-p)$. It vanishes at the **mode** $(A-1)/(A+B-2)$. The density increases up to this point and decreases afterwards. With $A=1<B$ its continuous extension peaks at zero, with $B=1<A$ at one and with $A=B=1$ the density is constant. If either shape parameter is below one, the density is unbounded near the corresponding endpoint (zero for $A<1$, one for $B<1$). The posterior mode and predictive mean can differ. Neither endpoint has positive probability under these continuous priors.

::: widget name=rate-posterior
Start with five late and fifteen on-time requests under a uniform prior. Keep the total at twenty by moving the counts to zero and twenty. Compare the two curve heights using their own scales, and the positions of the posterior mode and mean. What would remain if both observed counts were zero?
:::

The shaded interval leaves $2.5\%$ posterior probability on either side. For positive integer shapes the beta CDF at $u$ is $\sum_{j=A}^{A+B-1}\binom{A+B-1}{j}u^j(1-u)^{A+B-1-j}$. Differentiate the sum. Adjacent terms cancel, leaving the beta density, and both CDFs start at zero. The experiment inverts this formula by bisection. The resulting [credible interval](../bayesian-statistics/module_04_EN.html#sets) describes posterior probability under a prior. The next module checks a different guarantee under repeated sampling at a fixed true rate.
```check
cdf_=sum(binomial(21,j_)*x**j_*(1-x)**(21-j_) for j_ in range(6,22))
same(diff(cdf_,x),6*binomial(21,6)*x**5*(1-x)**15)
same(cdf_.subs(x,0),0)
same(cdf_.subs(x,1),1)
```

## Compare risks under repeated sampling {#risk}

For any estimator, expand the square around its sampling mean to get $E_p[(T-p)^2]=\operatorname{Var}_p(T)+(E_p[T]-p)^2$. The second term is squared bias. For $T=(K+1)/(n+2)$ the bias is $(1-2p)/(n+2)$ and the variance is $np(1-p)/(n+2)^2$.

::: compute Average over all possible counts
Compare the exact squared-error risks of $K/n$ and $(K+1)/(n+2)$ at three fixed rates.
```python
from fractions import Fraction as F
from math import comb

n = 20
for p in (F(1, 10), F(1, 2), F(9, 10)):
    risk = [0, 0]
    for k in range(n+1):
        mass = comb(n, k) * p**k * (1-p)**(n-k)
        for i, estimate in enumerate((F(k, n), F(k+1, n+2))):
            risk[i] += mass * (estimate - p)**2
    print(p, *risk)
```
```output
1/10 9/2000 61/12100
1/2 1/80 5/484
9/10 9/2000 61/12100
```
Moving the estimate towards $1/2$ helps at the centre. At $p=0.1$ the bias costs more than the variance reduction saves.
:::

## Exercises {#exercises}

:::: exercise A boundary maximum {#ex-6-1} ★
For ten trials and no late requests, find the MLE and the posterior predictive rate under a uniform prior.
::: solution
The likelihood $(1-p)^{10}$ is largest at zero. The posterior is $\operatorname{Beta}(1,11)$, giving a predictive rate of $1/12$.
```check
same(integrate(x*(1-x)**10,(x,0,1))/integrate((1-x)**10,(x,0,1)),Rational(1,12))
```
:::
::::

:::: exercise Check the information another way {#ex-6-2} ★★
Calculate $E_p[-\ell''(p)]$ for $0<p<1$.
::: solution
Substitute $E_p[K]=np$ and $E_p[n-K]=n(1-p)$. We get $n/p+n/(1-p)=n/[p(1-p)]$, agreeing with the score calculation.
```check
same(n*x/x**2+n*(1-x)/(1-x)**2,n/(x*(1-x)))
```
:::
::::

:::: exercise A smoother with equal risk {#ex-6-3} ★★★
Try $T_c=(K+c)/(n+2c)$, $c>0$. Choose $c$ so the squared-error risk is independent of $p$.
::: solution
The numerator of the risk over $(n+2c)^2$ is $np(1-p)+c^2(1-2p)^2=c^2+(n-4c^2)p(1-p)$. Set $c=\sqrt n/2$. The risk becomes $1/[4(\sqrt n+1)^2]$.
```check
nn_=symbols("nn_",positive=True)
same((nn_*x*(1-x)+nn_/4*(1-2*x)**2)/(nn_+sqrt(nn_))**2,1/(4*(sqrt(nn_)+1)**2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What stays fixed when plotting the likelihood?
- [ ] The parameter
- [x] The observations
- [ ] The score
> We compare parameter values for one observed sample.

? Which assumption in the variance bound excludes the smoothed rule $(K+1)/(n+2)$?
- [ ] Finite sample size
- [ ] Independence of trials
- [x] Unbiasedness for all interior rates
> The bias vanishes only at the centre.

? With a beta prior, what is the predictive probability of a one?
- [x] The posterior mean of $p$
- [ ] The posterior mode in every case
- [ ] The likelihood at its peak
> Average the conditional success probability over the posterior.
```
