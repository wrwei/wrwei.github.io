---
title: Scores and information bounds
part: 2
minutes: 110
needs: Modules 1–4, differentiation under an integral, covariance and matrix inversion
lead: What limits the precision of a rate estimate? Derive an information bound from a covariance inequality and use it to allocate measurements between observation and calibration.
goals:
  - Derive the score identities under explicit regularity assumptions
  - Prove the Cramér–Rao bound and analyse when equality is possible
  - Quantify the price of estimating a nuisance parameter and recognise a moving-support failure
---

## How steep is the likelihood at the true parameter? {#score}

Suppose the same parameter $\theta$ generates many independent datasets. At a fixed candidate value the slope of the log likelihood varies from dataset to dataset. At the generating value the slope should, in a regular model, have no preferred direction in expectation. Its variation tells us how strongly the observations respond to small changes in the parameter.

For now $X$ denotes the **whole sample**. Let $\theta$ range over an open interval, with densities $f_\theta$ positive on a common support relative to a fixed measure $\mu$. Assume twice differentiable densities there outside one common null set. Near each parameter suppose the first two density derivatives have integrable dominating functions, so that [dominated convergence](../measure-theory/module_06_EN.html#dct) permits differentiation under the integral. Define the **score** and **Fisher information** by

$$
S_\theta(X)=\partial_\theta\log f_\theta(X),\qquad I(\theta)=E_\theta[S_\theta^2].
$$

Assume $0<I(\theta)<\infty$. Integrating $f'_\theta=f_\theta S_\theta$ gives $E_\theta[S_\theta]=0$, since the integral of the density is always one. Differentiate once more to obtain

$$
f''_\theta=f_\theta\left(S_\theta^2+\partial_\theta^2\log f_\theta\right),\qquad I(\theta)=-E_\theta[\partial_\theta^2\log f_\theta].
$$

Thus information measures both score variance and expected downward curvature. The **observed information** $-\partial_\theta^2\log f_\theta(x)$ uses a particular dataset and may differ from this mean. With independent observations, log likelihoods and scores add. The cross products of different scores have mean zero by independence and centring. Hence information adds, giving $nI_1(\theta)$ for $n$ independent copies of a one-observation model.

## What does the slope force an estimator to do? {#bound}

Let $D$ be an estimator with finite variance and mean function $m(\theta)=E_\theta[D]$. In addition assume $\lvert D f'_\theta\rvert$ has an integrable local envelope. Since $D$ does not depend on the unknown parameter,

$$
m'(\theta)=\int D f'_\theta\,d\mu=E_\theta[D S_\theta]=\operatorname{Cov}_\theta(D,S_\theta).
$$

::: theorem Cramér–Rao inequality
Under the stated hypotheses, Cauchy–Schwarz gives

$$
\operatorname{Var}_\theta(D)\ge\frac{m'(\theta)^2}{I(\theta)}.
$$

Equality at a parameter holds precisely when $D-m(\theta)=m'(\theta)S_\theta/I(\theta)$ almost surely there. Subtract this multiple of the score from the centred estimator and compute the variance of the remainder. It equals the difference between the two sides.
:::

For a rule unbiased for $g(\theta)$ the numerator uses $g'(\theta)^2$. With differentiable bias $b=m-g$, it uses $(g'+b')^2$, and the squared error risk also includes $b^2$. A constant estimator has zero variance. Its mean has zero derivative as well. No positive lower bound on the variance of every conceivable rule could hold.

::: example A bound attained for one target and missed for another
For $n$ independent Poisson counts of mean $\lambda>0$, let $T$ be their sum. The score is $T/\lambda-n$ and information is $n/\lambda$ since $\operatorname{Var}(T)=n\lambda$. The sample mean has variance $\lambda/n$ and attains the bound for $\lambda$. Its centred value is exactly the score divided by information.

For $g(\lambda)=e^{-\lambda}$ the unbiased bound is $\lambda e^{-2\lambda}/n$. For $n\ge2$ the [UMVU rule](module_04_EN.html#quiet) has variance $e^{-2\lambda}(e^{\lambda/n}-1)$, strictly larger by the exponential inequality. Its dependence on the count is nonlinear, whereas equality requires an affine function of the count. The best unbiased rule can miss the bound.
```check
lam_,nn_=symbols('lam_ nn_',positive=True)
logl_=t*log(lam_)-nn_*lam_
same(diff(logl_,lam_),t/lam_-nn_)
same(-diff(logl_,lam_,2).subs(t,nn_*lam_),nn_/lam_)
same(diff(logl_,lam_)/(nn_/lam_),t/nn_-lam_)
same(diff(exp(-lam_),lam_)**2/(nn_/lam_),lam_*exp(-2*lam_)/nn_)
```
:::

## A nuisance parameter changes the bound {#vector}

For a vector parameter in an open subset of Euclidean space, take the column score $S=\nabla\log f$ and matrix $I=E[SS^\top]$. Assume the same differentiation conditions componentwise and positive definite $I$. For a scalar rule with mean $m$, the score covariance vector is $\nabla m$. Subtract $a^\top S$ from the centred estimator. The variance left is

$$
\operatorname{Var}(D)-2a^\top\nabla m+a^\top I a.
$$

Set $a=I^{-1}\nabla m$. Nonnegativity gives $\operatorname{Var}(D)\ge\nabla m^\top I^{-1}\nabla m$. To estimate the first coordinate without bias this uses the first diagonal entry of the **inverse matrix**. Taking the reciprocal of the first diagonal entry of $I$ would treat the other parameters as known.

## How many calibration pulses? {#design}

Return to the [detector](module_01_EN.html#calibration). Observe the total of $n$ independent one-hour counts, $K\sim\operatorname{Poisson}(n\lambda p)$, and independently $C\sim\operatorname{Binomial}(m,p)$ from calibration pulses. Write the parameter as $(\lambda,p)$ with $\lambda>0$ and $0<p<1$. Here $m$ denotes the number of calibration trials. Differentiating the log likelihood gives

$$
S=\begin{pmatrix}(K-n\lambda p)/\lambda\\(K-n\lambda p)/p+(C-mp)/(p(1-p))\end{pmatrix},\qquad I=\begin{pmatrix}np/\lambda&n\\n&n\lambda/p+m/(p(1-p))\end{pmatrix}.
$$

The count alone yields a singular matrix. Adding calibration makes its determinant $nm/(\lambda(1-p))>0$ when both sample sizes are positive. Inverting gives

$$
[I^{-1}]_{11}=\frac{\lambda}{np}+\frac{\lambda^2(1-p)}{mp}.
$$

The first term is the bound for known detection probability. The second is the cost of calibrating. With fixed calibration the second term survives however long we observe.

Here a qualification matters. For fixed finite $m$, no integrable estimator is unbiased for $\lambda$ on the entire model. Hold $r=\lambda p$ fixed. The distribution of $K$ stays fixed. Averaging any rule over the count first leaves a function of the finite calibration count, whose expectation is polynomial in $p$. It cannot equal $r/p$ throughout the interval.

We can still plan for **local unbiasedness** at a nominated design point $(\lambda_0,p_0)$. Require mean $\lambda_0$ and mean gradient $(1,0)^\top$ there. These conditions suffice for the bound at that point. They are attainable by the rule $\lambda_0+e_1^\top I_0^{-1}S_0$, where $e_1=(1,0)^\top$ and both score and matrix are evaluated at the fixed design point. Its score covariance there is $e_1$ and its variance is exactly the bound. Performance away from this point needs separate study.

::: compute Allocate a fixed budget
Suppose an hour of operation and a calibration trial each cost one budget unit. At a proposed rate and detection probability the bound is $A/n+B/m$. For $n+m=N$, minimising over positive real allocations gives $m/n=\sqrt{B/A}$ by differentiation. Check both neighbouring integers and explore sensitivity to the proposed rate.
```python
from math import sqrt

budget, p = 100, 0.75
for rate in (2, 8, 18):
    a, b = rate/p, rate**2*(1-p)/p
    ideal = budget/(1+sqrt(b/a))
    def bound(n):
        return a/n+b/(budget-n)
    best = min(range(1, budget), key=bound)
    print(f"{rate:2} {ideal:.2f} {best} {budget-best} {bound(best):.5f}")
```
```output
 2 58.58 59 41 0.07772
 8 41.42 41 59 0.62174
18 32.04 32 68 2.33824
```
After the rate, the columns show the optimal number of hours before rounding, chosen integer hours, calibration trials and resulting variance bound. The larger the rate, the more expensive a small error in the detection probability becomes.
:::

## What fails for a moving endpoint? {#support}

::: example An estimator below a spurious bound
For $X$ uniform on $(0,\theta]$, the interior log density has derivative $-1/\theta$, with nonzero mean. Naively squaring gives $1/\theta^2$, suggesting variance at least $\theta^2$ for estimating $\theta$ without bias. Yet $2X$ is unbiased with variance $\theta^2/3$. The common-support hypothesis fails. Differentiating $\int_0^\theta (1/\theta)\,dx$ produces an upper-limit term $1/\theta$ which cancels the integrated derivative $-1/\theta$. Ignoring that term broke the score identity.
```check
tt_=symbols('tt_',positive=True)
same(integrate(2*x/tt_,(x,0,tt_)),tt_)
same(integrate((2*x-tt_)**2/tt_,(x,0,tt_)),tt_**2/3)
same(integrate(diff(1/tt_,tt_),(x,0,tt_))+1/tt_,0)
```
:::

## Exercises {#exercises}

:::: exercise Information in the natural parameter {#ex-5-1} ★
For one observation from the scalar exponential family of Module 3, derive the score and information for $\eta$. Apply to a Poisson count with $\eta=\log\lambda$.
::: solution
The score is $T-A'(\eta)$ and information is $A''(\eta)$. For the count the score is $X-e^\eta$ and information is $e^\eta=\lambda$. The rate parameter has information $1/\lambda$ because changing coordinates multiplies the score by $d\eta/d\lambda=1/\lambda$.
```check
same(diff(t*x-exp(t),t),x-exp(t))
same(exp(log(lam_))*diff(log(lam_),lam_)**2,1/lam_)
```
:::
::::

:::: exercise Invert the detector matrix {#ex-5-2} ★★
Compute the determinant and the first diagonal entry of the inverse. Evaluate the latter at $n=m=50,\lambda=8,p=3/4$.
::: solution
The terms $n^2$ cancel in the determinant, leaving $nm/(\lambda(1-p))$. Divide the lower right entry by this determinant to obtain $\lambda/(np)+\lambda^2(1-p)/(mp)$. The two terms give $16/75+32/75=16/25$.
```check
mm_,pp_=symbols('mm_ pp_',positive=True)
info_=Matrix([[nn_*pp_/lam_,nn_],[nn_,nn_*lam_/pp_+mm_/(pp_*(1-pp_))]])
same(info_.det(),nn_*mm_/(lam_*(1-pp_)))
same(info_.inv()[0,0],lam_/(nn_*pp_)+lam_**2*(1-pp_)/(mm_*pp_))
same(info_.inv()[0,0].subs({nn_:50,mm_:50,lam_:8,pp_:Rational(3,4)}),Rational(16,25))
```
:::
::::

:::: exercise A biased estimator can attain its own bound {#ex-5-3} ★★★
For $n$ independent Bernoulli observations with $0<p<1$ and total $K$, study $D_a=(K+a)/(n+2a)$ for fixed $a>0$. Does it attain the bound based on its actual mean?
::: solution
Here $I=n/[p(1-p)]$ and the mean derivative is $n/(n+2a)$. The bound is $np(1-p)/(n+2a)^2$, exactly the variance of this rule. The bias $a(1-2p)/(n+2a)$ still contributes to risk.
```check
aa_=symbols('aa_',positive=True)
mean_=(nn_*pp_+aa_)/(nn_+2*aa_)
same(diff(mean_,pp_)**2/(nn_/(pp_*(1-pp_))),nn_*pp_*(1-pp_)/(nn_+2*aa_)**2)
same(mean_-pp_,aa_*(1-2*pp_)/(nn_+2*aa_))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why do independent score contributions add their information?
- [x] Their cross products have zero expectation
- [ ] Their signs always agree
- [ ] Observed curvature is always constant
> Each score has mean zero under the regularity conditions and the contributions are independent.

? What belongs in the scalar variance bound for a biased estimator?
- [ ] The squared target alone
- [ ] The squared bias alone
- [x] The squared derivative of its actual mean divided by information
> The score covariance identifies the derivative of the mean.

? Why does the uniform endpoint example escape the usual proof?
- [ ] The variance is infinite
- [x] Differentiating the moving boundary contributes a term
- [ ] The density has no interior derivative
> Holding the support fixed misses the mass change at the endpoint.
```
