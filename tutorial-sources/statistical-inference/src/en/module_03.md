---
title: Exponential families and completeness
part: 1
minutes: 110
needs: Module 2, moment generating functions, power series and characteristic functions for the general proof
lead: When can two different functions of a sufficient statistic have the same expectation at every parameter? Exponential families give a powerful way to answer.
goals:
  - Identify the natural parameter and the normalising function
  - Derive means and variances by differentiating the log normaliser
  - Prove completeness for a one-parameter exponential family and diagnose a restricted case
---

## What creates the same statistic across sample sizes? {#form}

The Poisson counting problem left us with a sum. Exponential lifetimes lead to another sum, as do normal observations with known variance. A common form of their densities explains why. Relative to a fixed reference measure $\mu$, write a **one-parameter exponential family** as

$$
f_\eta(x)=h(x)\exp\{\eta T(x)-A(\eta)\},\qquad A(\eta)=\log\int h(x)e^{\eta T(x)}\,d\mu(x).
$$

The function $h$ is nonnegative and fixed. The statistic $T$ is finite on its support. The **natural parameter** $\eta$ ranges over values for which the normalising integral is positive and finite. A particular model may restrict that range. The function $A$ is called the **log partition function**. With the support fixed, the [factorisation argument](module_02_EN.html#continuous) makes $T$ sufficient.

For $n$ independent observations with the same natural parameter, multiply densities and collect exponents. The result uses $\sum_{i=1}^n T(X_i)$ and $nA(\eta)$. The number of observations changes the precision, but a single sum still carries the likelihood ratios.

| One observation | $T(x)$ | $\eta$ | $A(\eta)$ | Natural parameter range |
|---|---|---|---|---|
| Bernoulli with $0<p<1$ | $x$ | $\log(p/(1-p))$ | $\log(1+e^\eta)$ | $\mathbb R$ |
| Poisson with mean $\lambda>0$ | $x$ | $\log\lambda$ | $e^\eta$ | $\mathbb R$ |
| Exponential with rate $\lambda>0$ | $x$ | $-\lambda$ | $-\log(-\eta)$ | $(-\infty,0)$ |

The base factors are one on the two Bernoulli outcomes, $1/x!$ on the nonnegative Poisson integers and one on the positive half-line for the exponential density. For the last row, $\int_0^\infty e^{\eta x}\,dx=-1/\eta$ only when $\eta<0$. Changing the support with the parameter generally puts a model outside this fixed-support form.

## Differentiate the normalising identity {#derivatives}

Take $\eta$ in the interior of the natural parameter range. For sufficiently small real $s$, multiplying the density by $e^{sT}$ and integrating gives

$$
E_\eta[e^{sT}]=\exp\{A(\eta+s)-A(\eta)\}.
$$

This moment generating function exists on a neighbourhood of zero. Its first two derivatives at zero give the first two raw moments. Differentiating the right side and subtracting the squared mean yields

$$
E_\eta[T]=A'(\eta),\qquad\operatorname{Var}_\eta(T)=A''(\eta).
$$

Here is the domination behind differentiation. Choose $\delta>0$ with $\eta\pm2\delta$ in the natural range. On $\lvert s\rvert\le\delta$ and for $k=0,1,2$, the function $\lvert T\rvert^k e^{sT}$ is bounded by a constant times $e^{2\delta T}+e^{-2\delta T}$. Exponential growth absorbs each polynomial on the appropriate half-line. The bound has finite expectation under $P_\eta$ by the two shifted normalisers. This justifies differentiation under the integral and implies convexity of $A$ because the second derivative is a variance.

::: example Read an exponential lifetime from the table
For $\eta=-\lambda<0$, the exponential family gives $A'(\eta)=-1/\eta=1/\lambda$ and $A''(\eta)=1/\eta^2=1/\lambda^2$. The mean and standard deviation of one lifetime are equal. With $n$ independent lifetimes and total $S$, the log likelihood in the natural parameter is $\eta S-nA(\eta)$. Its derivative vanishes at $S/n=A'(\eta)$, so for a positive total the rate estimate is $n/S$. Strict convexity of $A$ makes the log likelihood strictly concave.
```check
eta_=symbols('eta_',negative=True)
A_=-log(-eta_)
same(diff(A_,eta_),-1/eta_)
same(diff(A_,eta_,2),1/eta_**2)
same(diff(eta_*s-n*A_,eta_).subs(eta_,-n/s),0)
same(diff(log(1+exp(x)),x,2),exp(x)/(1+exp(x))**2)
```
:::

## When does zero expectation imply a zero statistic? {#complete}

A statistic $T$ is **complete** for a family if every measurable $g$ with $E_\theta[\lvert g(T)\rvert]<\infty$ and $E_\theta[g(T)]=0$ for every $\theta$ satisfies $g(T)=0$ almost surely under every law in the family. Equivalently two integrable functions of $T$ that estimate the same target without bias must agree almost surely. Apply the definition to their difference.

Sufficiency addresses what is retained by conditioning on a statistic. Completeness addresses whether a function of it can fluctuate while having zero expectation throughout the model. A constant statistic is complete even when it is useless for distinguishing parameters. A full data vector is always sufficient and may fail completeness.

::: example A polynomial proof for a binomial count
Let $K\sim\operatorname{Binomial}(n,p)$ for fixed $n\ge1$ and all $0<p<1$. If $E_p[g(K)]=0$, divide the expectation by $(1-p)^n$ and put $z=p/(1-p)$. Then

$$
\sum_{k=0}^n g(k)\binom nk z^k=0\qquad(z>0).
$$

A polynomial vanishing throughout an interval has all coefficients zero. None of the binomial coefficients vanishes, so $g(k)=0$ for all $k$. This proof would work over any nonempty open subinterval of the parameter range. For two or more individual Bernoulli observations the full vector fails completeness since $X_1-X_2$ has zero expectation for every $p$ and can be nonzero.
```check
p_=symbols('p_',positive=True)
same((p_*(1-p_))-(1-p_)*p_,0)
same(sum(binomial(3,k_)*z**k_ for k_ in range(4)),expand((1+z)**3))
```
:::

## A general proof using exponential tilts {#general}

::: theorem Completeness of the natural statistic
For the scalar exponential family above, suppose the allowed natural parameter values contain a nonempty open interval. Then $T$ is complete. For an independent identically distributed sample the same conclusion applies to $\sum_i T(X_i)$, the natural statistic of the joint family.
:::

**Proof.** Suppose $g(T)$ is integrable with zero mean for every allowed parameter. Choose $\eta_0$ and $\delta>0$ so the closed interval $[\eta_0-2\delta,\eta_0+2\delta]$ is allowed. Changing the exponential factor in the density gives

$$
H(s)=E_{\eta_0}[g(T)e^{sT}]=e^{A(\eta_0+s)-A(\eta_0)}E_{\eta_0+s}[g(T)]=0\quad(\lvert s\rvert\le2\delta).
$$

The endpoint integrability assumptions imply $E_{\eta_0}[\lvert g(T)\rvert e^{2\delta\lvert T\rvert}]<\infty$. Define $H(z)$ by the same expectation for complex $z$ in the strip $\lvert\operatorname{Re}z\rvert<2\delta$. Around any imaginary centre $it$, expand $e^{(z-it)T}$ in a power series. On $\lvert z-it\rvert\le\delta$ the sum of absolute terms multiplied by $\lvert g(T)\rvert$ is dominated by the integrable envelope above. Interchanging expectation and series produces a convergent power series for $H$ in each such disk.

All coefficients at zero vanish because $H$ vanishes on a real interval around zero. The disk on which $H$ vanishes contains a neighbourhood of $i\delta/2$, where all derivatives therefore vanish too. Step by $i\delta/2$ and by $-i\delta/2$ to continue the equality along the entire imaginary axis. Thus $E_{\eta_0}[g(T)e^{itT}]=0$ for all real $t$.

Weight the law of $T$ under $P_{\eta_0}$ separately by $g^+(T)$ and $g^-(T)$. These two finite positive measures have equal mass because $H(0)=0$. If the mass is positive, divide both by it. Their characteristic functions coincide, so the [uniqueness argument](../measure-probability/module_07_EN.html#continuity) makes them the same probability measure. But their positive masses lie on disjoint sets $\{g>0\}$ and $\{g<0\}$. Thus the common mass must be zero. This proves $g(T)=0$ almost surely at $\eta_0$ and hence for all parameters by the strictly positive exponential change of weights.

## What changes under a restricted parameter set? {#restrict}

Let $K\sim\operatorname{Binomial}(2,p)$ with only $p=1/4$ and $p=3/4$ permitted. At either value the probability of exactly one success is $3/8$. Thus $g(K)=\mathbf1\{K=1\}-3/8$ has expectation zero in the restricted family while taking two nonzero values. The count remains sufficient but no longer complete. An interval of parameters in the theorem is a substantive hypothesis.

::: compute Test a candidate zero-mean function
Evaluate the same function at several exact success probabilities. Check where the restriction entered the argument.
```python
from fractions import Fraction as F
from math import comb

g = [-F(3, 8), F(5, 8), -F(3, 8)]
for p in (F(1, 8), F(1, 4), F(1, 2), F(3, 4), F(7, 8)):
    mass = [comb(2, k)*p**k*(1-p)**(2-k) for k in range(3)]
    mean = sum(a*w for a, w in zip(g, mass))
    second = sum(a*a*w for a, w in zip(g, mass))
    print(p, mean, second-mean**2)
```
```output
1/8 -5/32 175/1024
1/4 0 15/64
1/2 1/8 1/4
3/4 0 15/64
7/8 -5/32 175/1024
```
At the two permitted values the means vanish and the variances remain positive. At the midpoint the mean no longer vanishes. A single parameter giving a nonzero mean refutes a proposed witness for the full family. A finite scan cannot generally prove a function has zero mean throughout an interval.
:::

## Exercises {#exercises}

:::: exercise Poisson cumulants {#ex-3-1} ★
From $A(\eta)=e^\eta$ recover the mean and variance of a Poisson count and its natural-parameter estimate when $x>0$. What happens for $x=0$?
::: solution
Both derivatives equal $e^\eta=\lambda$. The log likelihood derivative $x-e^\eta$ vanishes at $\widehat\eta=\log x$. For zero data it is negative at every finite parameter, so the supremum lies at the limit $\eta\to-\infty$.
```check
same(diff(exp(t),t,2),exp(t))
same((x-exp(t)).subs(t,log(x)),0)
```
:::
::::

:::: exercise A direct Poisson completeness proof {#ex-3-2} ★★
For $T\sim\operatorname{Poisson}(\lambda)$ with all $\lambda>0$ allowed, prove completeness using a real power series.
::: solution nocheck
Multiply $E_\lambda[g(T)]=0$ by $e^\lambda$. Then $\sum_{k\ge0}g(k)\lambda^k/k!=0$ for every positive $\lambda$. Integrability gives absolute convergence at every positive argument, hence infinite radius. Every coefficient vanishes by uniqueness of the power series.
:::
::::

:::: exercise An open interval in the wrong dimension {#ex-3-3} ★★★
Take two independent $N(\theta,\theta^2)$ observations with $\theta>0$. Show that $S=X_1+X_2$ and $Q=X_1^2+X_2^2$ together are sufficient but incomplete. Test $3Q-2S^2$.
::: solution
The log density depends on the data through $-Q/(2\theta^2)+S/\theta$, giving sufficiency. Since $E[Q]=4\theta^2$ and $E[S^2]=2\theta^2+4\theta^2=6\theta^2$, the test function has mean zero. At $(X_1,X_2)=(1,0)$ we have $S=Q=1$, so $3Q-2S^2=1$. By continuity the function stays positive on a neighbourhood of this sample, which has positive probability. The natural parameter pair $(1/\theta,-1/(2\theta^2))$ follows a curve. A scalar physical parameter has not created the one-statistic family of the theorem.
```check
same(3*(4*theta**2)-2*(2*theta**2+4*theta**2),0)
same((3*(x**2+y**2)-2*(x+y)**2).subs({x:1,y:0}),1)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is $A''(\eta)$ for the scalar family at an interior parameter?
- [ ] The mean of the observation in every parameterisation
- [ ] The reciprocal of the normalising integral
- [x] The variance of the natural statistic
> The second derivative of the log moment generating function at zero gives the variance.

? What does completeness rule out?
- [x] A function of the statistic with mean zero throughout the model that is nonzero with positive probability under some law in the family
- [ ] A sufficient statistic with nonzero variance
- [ ] Any biased estimator
> A function of the statistic with mean zero under every law must vanish almost surely under each law.

? Which restriction can destroy completeness of a binomial count with two trials?
- [ ] Allowing all success probabilities strictly between zero and one
- [x] Allowing just $1/4$ and $3/4$
- [ ] Allowing an open interval of success probabilities
> At the two restricted points the same nonconstant zero-mean function works.
```
