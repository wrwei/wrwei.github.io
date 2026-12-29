---
title: Hierarchical models and partial pooling
part: 3
minutes: 115
needs: Modules 2, 3 and 5, laws of total expectation and variance
lead: Allow batches to differ while learning their common population. Derive partial pooling, estimate population uncertainty and distinguish the next item in a known batch from an item in a new one.
goals:
  - Specify a hierarchical model with conditionally exchangeable batches
  - Integrate out batch probabilities and calculate a finite hyperparameter posterior
  - Derive different predictive laws for an observed batch and a fresh batch
---

## A middle ground between two rigid assumptions {#hierarchy}

Return to the [eight inspections](module_05_EN.html#record), each with twenty items. A common defect probability predicted too little concentration of defects in one batch. Giving each batch an independent unrelated parameter would allow arbitrary differences but let the first seven batches teach us nothing about the eighth. A **hierarchical model** lets information move between batches by learning a common population distribution.

Let $h=(\mu,\kappa)$ with $0<\mu<1$ and $\kappa>0$. These **hyperparameters** govern a distribution of batch probabilities. Put $a_h=\mu\kappa$ and $b_h=(1-\mu)\kappa$. Specify the sampling sequence from top to bottom.

- Draw $h$ from a probability law $H$, called the hyperprior.
- Given $h$, draw independent batch probabilities $p_i\sim\operatorname{Beta}(a_h,b_h)$.
- Given the probabilities, inspect $n_i$ items in batch $i$, with all inspection sizes fixed. Generate independent Bernoulli indicators with success probability $p_i$ for items in batch $i$. Summing within batches gives independent counts $Y_i\sim\operatorname{Binomial}(n_i,p_i)$ conditional on the probabilities.

Given $h$, the mean batch probability is $\mu$ and its variance is $\mu(1-\mu)/(\kappa+1)$. A small $\kappa$ allows large batch differences. For equal inspection sizes, permuting batch labels leaves the joint law unchanged. This **exchangeability** assumption expresses the absence of a systematic time trend or known group effects in the model. If some batches come from a different line, one should consider that information explicitly.

## What exactly is being pooled? {#shrink}

Fix $h$ for a moment. Conditional independence and the [beta update](module_02_EN.html#conjugacy) give $p_i\mid h,y\sim\operatorname{Beta}(a_h+y_i,b_h+n_i-y_i)$. The posterior mean is

$$
m_i(h)=\frac{\kappa\mu+y_i}{\kappa+n_i}=\frac{\kappa}{\kappa+n_i}\mu+\frac{n_i}{\kappa+n_i}\frac{y_i}{n_i}\qquad(n_i>0).
$$

Each batch's raw rate moves towards the population mean. The more items observed in a batch, the less weight the population receives. This is **partial pooling** or shrinkage. If no item has been observed from a batch its mean is simply $\mu$. With an uncertain $h$, use the average of $m_i(h)$ under the hyperparameter posterior. Other batches enter through that posterior.

::: example How far does eight out of twenty move?
Set $\mu=0.1$ and $\kappa=10$. A batch with eight defects in twenty gives $\operatorname{Beta}(9,21)$ and mean $9/30=0.3$. A zero-defect batch gives $\operatorname{Beta}(1,29)$ and mean $1/30$. Both means move one third of the distance from their raw proportions to the population mean. A batch with forty defects in a hundred has the same raw proportion as the first batch but posterior mean $41/110\approx0.373$.
```check
same(Rational(1+8,10+20),Rational(3,10))
same(Rational(1,30),Rational(1,3)*Rational(1,10))
rounds(Rational(41,110),"0.373")
```
:::

For two different items in the same batch, conditional on $h$ alone the covariance of the defect indicators equals $\operatorname{Var}(p_i\mid h)$. Each indicator has variance $\mu(1-\mu)$, so their **intraclass correlation** is $1/(\kappa+1)$. Items from different batches are independent given $h$. Integrating over uncertain population parameters can induce additional dependence between batches.

## Learn about the population from all eight counts {#marginal}

The count in each batch follows a beta–binomial law given $h$. Integrating out the separate $p_i$ now gives independent factors because they were drawn independently given $h$. Put

$$
b_i(h)=\binom{n_i}{y_i}\frac{B(a_h+y_i,b_h+n_i-y_i)}{B(a_h,b_h)},\qquad L(h)=\prod_i b_i(h).
$$

One common beta–binomial count for the grand total would correspond to a different model with just one shared probability. In our model the factors use every batch's count and exposure separately. Two records with equal grand totals and different allocations can lead to different posterior concentrations.

For this course use a deliberately finite hyperprior with equal mass at each of the 24 pairs in

$$
\mu\in\{0.025,0.05,0.10,0.15,0.20,0.30\},\qquad \kappa\in\{3,10,30,100\}.
$$

These points define the model. Equal weights on unevenly spaced points are a particular prior choice. To approximate a continuous prior instead, one would need appropriate cell weights and a refinement study. The next two lessons use the finite model so that a sampling algorithm can be checked against an exact sum.

For prior masses $w_h$, Bayes' rule gives $w_h^*=w_h L(h)/\sum_v w_v L(v)$. To avoid multiplying many small numbers, compute log weights $l_h=\log w_h+\sum_i\log b_i(h)$ on the positive prior support, subtract their maximum and exponentiate. The subtraction rescales all unnormalised weights by a common factor. Evaluate log beta by

$$
\log B(a,b)=\log\Gamma(a)+\log\Gamma(b)-\log\Gamma(a+b).
$$

To verify the identity, write $\Gamma(a)\Gamma(b)$ as the product integral over $x,y>0$ and substitute $r=x+y,u=x/(x+y)$. The inverse $x=ru,y=r(1-u)$ has absolute Jacobian $r$. The transformed integral factors as $\Gamma(a+b)B(a,b)$. Positivity justifies changing the integration order.

::: compute Calculate every posterior mass
The binomial coefficients and equal prior masses cancel across candidates. Print the marginal distribution of the concentration and the posterior mean probabilities for selected batches. The population mean predicts the first item in a new batch.
```python
from itertools import product
from math import exp, fsum, lgamma

data = [0, 1, 0, 2, 0, 8, 1, 4]
means = (0.025, 0.05, 0.1, 0.15, 0.2, 0.3)
strengths = (3, 10, 30, 100)

def logbeta(a, b):
    return lgamma(a)+lgamma(b)-lgamma(a+b)

def loglike(u, s):
    a, b = u*s, (1-u)*s
    return fsum(logbeta(a+k, b+20-k)-logbeta(a,b) for k in data)

logs = {h: loglike(*h) for h in product(means, strengths)}
offset = max(logs.values())
raw = {h: exp(L-offset) for h, L in logs.items()}
z = fsum(raw.values())
post = {h: v/z for h, v in raw.items()}

for s in strengths:
    mass = fsum(post[u,s] for u in means)
    print(s, f"{mass:.5f}")
for k in (0, 2, 8):
    q = fsum(w*(s*u+k)/(s+20) for (u,s), w in post.items())
    print("batch", k, f"{q:.5f}")
print("new", f"{fsum(u*w for (u,s), w in post.items()):.5f}")
```
```output
3 0.50124
10 0.41578
30 0.07410
100 0.00889
batch 0 0.02729
batch 2 0.10170
batch 8 0.32495
new 0.11605
```
The posterior places most of its mass on the two smaller concentrations. The eight-defect batch remains riskier than a randomly selected new batch. The zero-defect batch retains a positive predicted defect probability. All items inspected in that new batch will share a single fresh draw of the batch probability.
:::

## Which batch will we inspect next? {#predict}

Write $\operatorname{BB}(m,a,b)$ for the beta–binomial distribution of the defect count in $m$ inspections. Given a fixed $h$, the predictive laws are

| Future items | Probability law of the count given $h,y$ |
|---|---|
| More from observed batch $i$ | $\operatorname{BB}(m,a_h+y_i,b_h+n_i-y_i)$ |
| From one entirely new batch | $\operatorname{BB}(m,a_h,b_h)$ |
| One item from each of $m$ new independent batches | $\operatorname{Binomial}(m,\mu)$ |

In every row, average the distribution over $w_h^*$ to account for population uncertainty. In the last row different items have independent batch probabilities given $h$. In the second they all share one new draw. The last two designs give the same expected count. For $m>1$ their count variances differ, so the risks of unusually many defects can differ too.

For one new batch, the predictive variance separates into two terms by total variance. All expectations below use the hyperparameter posterior.

$$
\operatorname{Var}(J\mid y)=E\left[m\mu(1-\mu)\frac{\kappa+m}{\kappa+1}\ \middle|\ y\right]+m^2\operatorname{Var}(\mu\mid y).
$$

The first term includes both within-batch randomness and heterogeneity across batches. The second term reflects uncertainty in the population mean. Replacing both hyperparameters by single fitted values can suppress this second source and alter the first.

## Exercises {#exercises}

:::: exercise Match the shrinkage weight {#ex-6-1} ★
For $\kappa=30$, how many observations from a batch make the raw rate and population mean equally weighted? For $n_i=10$ what is the population weight?
::: solution
Equal weights require $n_i=\kappa=30$. With ten observations the population weight is $30/(30+10)=3/4$. This conditional calculation treats the hyperparameters as fixed.
```check
same(Rational(30,30+30),Rational(1,2))
same(Rational(30,30+10),Rational(3,4))
```
:::
::::

:::: exercise One batch or two? {#ex-6-2} ★★
With $\mu=0.1,\kappa=3$, find the probability of two defects when taking two items from one new batch and when taking one from each of two new batches, conditional on the given hyperparameters.
::: solution
Within one batch it is $E[p^2\mid h]=\mu^2+\mu(1-\mu)/(\kappa+1)=0.0325$. Across two independent batches it is $\mu^2=0.01$. This difference reflects latent batch heterogeneity.
```check
same(Rational(1,10)**2+Rational(1,10)*Rational(9,10)/4,Rational(325,10000))
```
:::
::::

:::: exercise Can a large batch identify the concentration by itself? {#ex-6-3} ★★★
Consider one batch and a finite hyperprior with positive mass at all pairs used above. Suppose even its exact latent probability $p_1\in(0,1)$ were revealed. Would every hyperparameter pair except one be excluded?
::: solution nocheck
The likelihood contribution is now the beta density of that exact value given each pair. It is positive and finite for every pair at an interior probability. Every pair retains positive posterior mass. Observing more items from that same batch can teach us its probability very precisely. Learning the distribution of batch probabilities calls for repeated batches.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantity controls within-batch indicator correlation at fixed population mean?
- [x] The concentration
- [ ] The grand total of items in the study
- [ ] The name of the batch
> The correlation is $1/(\kappa+1)$.

? Why integrate the batch probabilities separately?
- [ ] To require identical counts
- [ ] To remove all heterogeneity
- [x] They are independent given the hyperparameters
> Conditional independence gives a product of beta–binomial factors.

? How should a new batch be predicted?
- [ ] Use the highest previous defect count as its batch probability
- [x] Average its conditional population predictive law over the hyperparameter posterior
- [ ] Assign every item an unrelated posterior from an old batch
> The new batch has no observations of its own yet.
```
