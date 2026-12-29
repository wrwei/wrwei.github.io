---
title: Conjugacy and posterior prediction
part: 1
minutes: 105
needs: Module 1, elementary integration, conditional means and variances
lead: A batch has a defect probability somewhere between zero and one. Update a continuous prior and predict a new count while preserving the dependence induced by the common unknown probability.
goals:
  - Derive beta–binomial and gamma–Poisson updates with normalising constants
  - Calculate the variance of a predictive count in two ways
  - Distinguish future observations sharing a latent parameter from independent new draws
---

## From two settings to a continuum {#beta}

The two-setting model restricted the batch defect probability to two points. Suppose now that the probability $p$ can lie anywhere in $(0,1)$. Given $p$, model items within a batch as independent Bernoulli draws. A convenient family of priors has two positive shape parameters $a,b$ and density

$$
\pi(p)=\frac{p^{a-1}(1-p)^{b-1}}{B(a,b)},\qquad B(a,b)=\int_0^1u^{a-1}(1-u)^{b-1}\,du.
$$

The integral is finite since each endpoint exponent is greater than $-1$. This defines the **beta distribution**. To calculate moments, split the integrand by inserting $u+(1-u)$ to obtain $B(a,b)=B(a+1,b)+B(a,b+1)$. Integrating the derivative of $u^a(1-u)^b$ gives $aB(a,b+1)=bB(a+1,b)$ because the boundary values vanish. Solving yields

$$
\frac{B(a+1,b)}{B(a,b)}=\frac{a}{a+b},\qquad \frac{B(a,b+1)}{B(a,b)}=\frac{b}{a+b}.
$$

Write $s=a+b$ for the **concentration** and $\mu=a/s$ for the mean. Applying the recursion twice gives $E[p^2]=a(a+1)/(s(s+1))$, so $\operatorname{Var}(p)=\mu(1-\mu)/(s+1)$. At a fixed mean, increasing the concentration reduces the prior variance. It also changes what patterns of inspected items are plausible.

## Which factors survive normalisation? {#conjugacy}

With $K=k$ defects in $n$ inspections, multiply the prior density by the binomial mass. As a function of $p$, the joint density is proportional to $p^{a+k-1}(1-p)^{b+n-k-1}$. Recognising the same density family after normalisation gives

$$
p\mid K=k\sim\operatorname{Beta}(a+k,b+n-k),\qquad P(K=k)=\binom nk\frac{B(a+k,b+n-k)}{B(a,b)}.
$$

The second expression is the integral of the joint density. The binomial coefficient is irrelevant to the posterior for $p$, but essential to the probability of the count. The same prior family being preserved by the update is called **conjugacy**. It makes evaluation convenient. Whether the prior describes plausible probabilities remains a modelling question.

For $n>0$ the posterior mean can be read as a weighted average

$$
E[p\mid K=k]=\frac{a+k}{s+n}=\frac{s}{s+n}\mu+\frac n{s+n}\frac kn.
$$

This identity explains why $s$ is sometimes called a prior sample size. The analogy concerns this mean calculation. The prior can encode judgement or historical information and its parameters need not be integers.

## Predict a second inspection of the same batch {#prediction}

Let $A=a+k$, $B=b+n-k$, $S=A+B$ and $u=A/S$. Write $J$ for the number of defects among $m$ additional items. Given the shared $p$, assume all old and new observations are independent Bernoulli trials with that defect probability. Integrating the new binomial mass against the posterior gives the **posterior predictive** law

$$
P(J=j\mid K=k)=\binom mj\frac{B(A+j,B+m-j)}{B(A,B)}=\binom mj\frac{(A)_j(B)_{m-j}}{(S)_m}.
$$

Here $B(\cdot,\cdot)$ denotes the beta function, distinct from the scalar $B$, and $(z)_r=z(z+1)\cdots(z+r-1)$ with $(z)_0=1$. This rising factorial follows by repeated use of the beta recursion. The resulting law is **beta–binomial**.

::: example Two defects in ten inspections, revisited
Start from $\operatorname{Beta}(1,9)$. Its mean is $0.1$ and its concentration is ten. Two defects update it to $\operatorname{Beta}(3,17)$ with mean $0.15$. For the next five items, the probability of no defect is

$$
\frac{(17)_5}{(20)_5}=\frac{969}{2024}\approx0.47875.
$$

Setting $p$ to its posterior mean in a binomial law would give $0.85^5\approx0.44371$. For one future item the mean gives the correct probability. For several future items uncertainty about the common defect probability changes the joint law.
```check
same(Rational(1+2,10+10),Rational(3,20))
same(rf(17,5)/rf(20,5),Rational(969,2024))
rounds(rf(17,5)/rf(20,5),"0.47875")
rounds(Rational(17,20)**5,"0.44371")
```
:::

## Two sources of predictive variation {#spread}

Conditional on the old count, the predictive mean is $m\,u$. The law of total variance gives

$$
\begin{aligned}\operatorname{Var}(J\mid K)&=E[mp(1-p)\mid K]+\operatorname{Var}(mp\mid K)\\&=m\,u(1-u)+(m^2-m)\frac{u(1-u)}{S+1}\\&=m\,u(1-u)\frac{S+m}{S+1}.\end{aligned}
$$

The first line separates randomness of the new items at a fixed probability from uncertainty about that probability. To obtain the second line use $E[p^2\mid K]=u^2+\operatorname{Var}(p\mid K)$. The extra variation vanishes at $m=1$, as it should for a single binary outcome.

There is another derivation. Each predictive indicator has variance $u(1-u)$. Two distinct indicators have covariance $E[p^2\mid K]-u^2=u(1-u)/(S+1)$. Summing $m$ variances and $m(m-1)$ ordered covariances gives the same expression. Independently drawing a fresh $p$ from the posterior for every item would erase this covariance. To simulate more items from this batch, draw one probability from its posterior and use it for all the additional items.

::: compute Compare every probability in the two predictions
Compute the beta–binomial and the fixed-probability binomial distributions with the same mean using exact arithmetic. Check both total mass and variance.
```python
from fractions import Fraction as F
from math import comb, prod

def rising(a, j):
    return prod(range(a, a+j))

a, b, m = 3, 17, 5
u = F(a, a+b)
mixed, fixed = [], []
for j in range(m+1):
    mixed.append(F(comb(m,j)*rising(a,j)*rising(b,m-j), rising(a+b,m)))
    fixed.append(comb(m,j)*u**j*(1-u)**(m-j))
    print(j, f"{float(mixed[-1]):.6f} {float(fixed[-1]):.6f}")
for law in (mixed, fixed):
    assert sum(law) == 1
    mean = sum(j*w for j, w in enumerate(law))
    var = sum((j-mean)**2*w for j, w in enumerate(law))
    print(mean, var)
```
```output
0 0.478755 0.443705
1 0.341968 0.391505
2 0.136787 0.138178
3 0.035997 0.024384
4 0.005999 0.002152
5 0.000494 0.000076
3/4 85/112
3/4 51/80
```
Compare the probabilities of three or more defects by summing the last three entries in each distribution. A decision triggered by an unusually bad count can be sensitive to the extra variation even when the predictive means agree.
:::

## A second conjugate pair for exposure data {#rate}

Let counts $K_i$ be conditionally independent Poisson variables with means $\lambda t_i$ for known positive exposures $t_i$. Write $k=\sum_i K_i$ and $t=\sum_i t_i$. In the **shape–rate** convention the gamma prior with $\alpha,\beta>0$ has density

$$
\pi(\lambda)=\frac{\beta^\alpha}{\Gamma(\alpha)}\lambda^{\alpha-1}e^{-\beta\lambda},\qquad\lambda>0.
$$

The likelihood contributes $\lambda^k e^{-\lambda t}$ times a factor independent of the rate. The posterior is $\operatorname{Gamma}(\alpha+k,\beta+t)$ with mean $(\alpha+k)/(\beta+t)$. The rate parameter of this gamma distribution has units of exposure. If a library uses scale, pass the reciprocal of the rate.

For a future exposure $v>0$, put $a_*=\alpha+k$, $b_*=\beta+t$. Multiply the posterior density by the future Poisson mass and integrate in $\lambda$. The integral uses $\int_0^\infty x^{r-1}e^{-sx}\,dx=\Gamma(r)/s^r$ for $r,s>0$ and gives a negative binomial predictive law

$$
P(J=j\mid K)=\frac{\Gamma(a_*+j)}{\Gamma(a_*)j!}\left(\frac{b_*}{b_*+v}\right)^{a_*}\left(\frac{v}{b_*+v}\right)^j,\qquad j=0,1,\ldots.
$$

The same update applies to the [censored exponential likelihood](../statistical-inference/module_08_EN.html#observed) with failures in place of counts and total observed time in place of exposure. The predictive law depends on what will be observed next. For a single new lifetime, its survival beyond $v$ has probability $E[e^{-\lambda v}\mid K]=(b_*/(b_*+v))^{a_*}$.

## Exercises {#exercises}

:::: exercise The chance of two more defects {#ex-2-1} ★
For the $\operatorname{Beta}(3,17)$ posterior, find the probability the next two items are both defective and compare it with the product of their marginal probabilities.
::: solution
The joint probability is $E[p^2\mid K]=3\cdot4/(20\cdot21)=1/35$. The marginal product is $(3/20)^2=9/400$. Their difference $17/2800$ is the posterior variance of $p$.
```check
same(rf(3,2)/rf(20,2),Rational(1,35))
same(Rational(1,35)-Rational(3,20)**2,Rational(17,2800))
```
:::
::::

:::: exercise A predictive count with extra variation {#ex-2-2} ★★
A gamma prior has shape two and rate five. After three events in fifteen hours, find the posterior mean rate and the predictive mean and variance for ten more hours.
::: solution
The posterior is $\operatorname{Gamma}(5,20)$ with mean $1/4$ and variance $5/20^2$. Total expectation gives a count mean $10/4=2.5$. Total variance adds $10^2(5/20^2)=1.25$ to that value, giving $3.75$.
```check
same(Rational(2+3,5+15),Rational(1,4))
same(10*Rational(5,20)+100*Rational(5,20**2),Rational(15,4))
```
:::
::::

:::: exercise Why does a uniform prior give uniform counts? {#ex-2-3} ★★★
Take the beta prior with $a=b=1$. Prove that every count $0,\ldots,n$ is equally likely before inspection. Does that make every ordered binary sequence equally likely?
::: solution
The rising factorial formula gives $\binom nk k!(n-k)!/(n+1)!=1/(n+1)$. An individual sequence with $k$ defects has probability $1/((n+1)\binom nk)$. For $n\ge2$ the sequences are not all equally likely. The all-zero sequence is $n$ times as likely as a specified sequence with one defect. Counts $k$ and $n-k$ do give the same probability per sequence by symmetry.
```check
for kk_ in range(7):
    same(binomial(6,kk_)*factorial(kk_)*factorial(6-kk_)/factorial(7),Rational(1,7))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which factors give the prior predictive probability of a defect count under the beta–binomial model?
- [ ] Only the posterior mean
- [x] The binomial coefficient and the ratio of updated to original beta integrals
- [ ] Only the shape corresponding to defects
> The count aggregates all orderings with that many defects.

? How should one simulate five new items sharing an unknown batch probability?
- [x] Draw one probability from the posterior and use it for all five
- [ ] Redraw the probability independently for each item
- [ ] Use the posterior variance as a probability
> The shared draw preserves the predictive dependence.

? What does a gamma prior rate accumulate under Poisson sampling?
- [ ] Number of observed events
- [ ] Reciprocal exposure
- [x] Total exposure
> The exponential terms combine by adding their coefficients of the unknown intensity.
```
