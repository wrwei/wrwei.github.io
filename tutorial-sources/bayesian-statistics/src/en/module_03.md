---
title: Prior design and sensitivity
part: 1
minutes: 110
needs: Modules 1–2, density transformations and basic differentiation
lead: Two priors agree on the average defect probability and disagree sharply about extreme inspections. Translate beliefs into observable predictions, change coordinates carefully and stress-test the posterior.
goals:
  - Choose beta parameters using moments and observable constraints
  - Transport a prior through a change of variables with its Jacobian
  - Update a mixture prior and quantify the effect of changing its weights
---

## Which prior would produce the batches you expect? {#observable}

An engineer expects the long-run fraction of defective items to be ten percent. Is that because every batch is close to ten percent, or because nearly perfect batches alternate with much worse ones? A mean alone leaves this distinction open. Ask for predictions about a specified future inspection before looking at the data used for inference.

Suppose $p\sim\operatorname{Beta}(a,b)$, with mean $\mu$ and variance $v$. The [moment equations](module_02_EN.html#beta) give

$$
s=\frac{\mu(1-\mu)}v-1,\qquad a=\mu s,\qquad b=(1-\mu)s.
$$

A proper beta law requires $0<\mu<1$ and $0<v<\mu(1-\mu)$. For any law on $[0,1]$, $E[p^2]\le E[p]$ implies $v\le\mu(1-\mu)$. Equality requires all mass at the endpoints, so the inequality is strict for a beta density. A proposed mean and standard deviation can be incompatible before any data enter.

::: example Two priors with one mean
Compare $\operatorname{Beta}(1,9)$ and $\operatorname{Beta}(10,90)$. Their variances are $0.09/11$ and $0.09/101$. Under the first, $P(p>0.3)=0.7^9\approx0.04035$ by integrating the density $9(1-p)^8$. For ten conditionally independent items from a common batch, the probability of zero defects is $(b)_{10}/(a+b)_{10}$ by the beta–binomial formula. It is $9/19\approx0.474$ under the first prior and about $0.365$ under the second.

Both priors predict one defective item on average. The more dispersed prior predicts more exceptionally clean batches as well as more severely affected ones. Ask which frequency of entirely clean inspections is plausible. An answer about ten inspected items is often easier to assess than a numerical variance for an unseen $p$.
```check
same(integrate(9*(1-x)**8,(x,Rational(3,10),1)),Rational(7,10)**9)
rounds(Rational(7,10)**9,"0.04035")
same(rf(9,10)/rf(10,10),Rational(9,19))
rounds(rf(90,10)/rf(100,10),"0.365")
```
:::

The prediction depends on how batches are sampled. A uniformly selected batch and a uniformly selected item need not come from the same distribution of batch qualities if batch sizes vary with quality. The prior must refer to the actual sampling unit. Avoid using the same inspected outcomes both to set a supposedly external prior and to update it as new evidence.

## Flat on which scale? {#scale}

Change from the probability $p$ to log odds $z=\log(p/(1-p))$. The inverse is $p(z)=1/(1+e^{-z})$ and $dp/dz=p(1-p)$. Probability assigned to an interval must be unchanged under a relabelling. Thus the densities satisfy

$$
\pi_Z(z)=\pi_P(p(z))p(z)(1-p(z)).
$$

A uniform prior on the probability gives a logistic density on the log odds. For $L>0$, a uniform prior on $[-L,L]$ in log odds gives density $1/(2Lp(1-p))$ on the corresponding probability interval and zero elsewhere. For a beta prior the transformed density is proportional to $p(z)^a(1-p(z))^b$. The extra powers come from the **Jacobian**.

The likelihood for fixed data merely composes with the inverse parameter map, $L_Z(z)=L_P(p(z))$. It is a density in the observed variable. Transform the parameter density with the Jacobian once. Updating on the probability scale and then transforming gives the same law as transforming the prior and updating on the log-odds scale.

## What can go wrong with a constant prior? {#improper}

A constant positive density on the whole real line of log odds has infinite integral. It defines an **improper prior** with formal probability-scale density $C/[p(1-p)]$ for some arbitrary $C>0$. Multiplying by a binomial likelihood gives the kernel

$$
p^{k-1}(1-p)^{n-k-1}.
$$

It normalises exactly when $0<k<n$. With no defects the integral diverges at zero. With all defective it diverges at one. Even where a posterior can be normalised, the arbitrary factor $C$ persists in the formal marginal likelihood and there is no joint probability model of the kind used in [Module 1](module_01_EN.html#conditioning). One cannot insert such quantities directly into Bayes factors between independently specified models with arbitrary scaling constants.

## Give the model a second plausible explanation {#mixture}

A stable production line may occasionally undergo a change. Before inspection let $Z=0$ describe an ordinary batch with prior $\Pi_0=\operatorname{Beta}(1,9)$ and $Z=1$ a less predictable batch with $\Pi_1=\operatorname{Beta}(1,1)$. Set $P(Z=1)=w$ with $0<w<1$. These two components are a proposed uncertainty model. A posterior weight alone cannot establish the physical cause of an unusual batch.

Let $m_i(k)$ be the prior predictive mass of the observed count in component $i$. Conditioning on the count updates the component probability as well as the beta parameters. If $\Pi_i(\cdot\mid k)$ denotes the updated component law,

$$
w_k=\frac{w m_1(k)}{(1-w)m_0(k)+w m_1(k)},\qquad\Pi(\cdot\mid k)=(1-w_k)\Pi_0(\cdot\mid k)+w_k\Pi_1(\cdot\mid k).
$$

Keeping the original component weights after seeing the data would ignore what the count says about the component. At zero defects in ten, $m_0(0)=9/19$ and $m_1(0)=1/11$. With $w=0.05$ this changes the second weight to $0.01$. At seven defects, the change is much larger and in the other direction.

::: compute A sensitivity table for three possible inspections
Use exact rational arithmetic to vary the prior mixture and the count separately. Report the updated weight of the second component and the overall posterior mean defect probability.
```python
from fractions import Fraction as F
from math import comb, prod

def rising(a, n):
    return prod(range(a, a+n))

def mass(k, a, b, n=10):
    return F(comb(n, k)*rising(a, k)*rising(b, n-k), rising(a+b, n))

for k in (0, 2, 7):
    for w in (F(1, 100), F(1, 20), F(1, 5)):
        left, right = (1-w)*mass(k, 1, 9), w*mass(k, 1, 1)
        updated = right/(left+right)
        mean = (1-updated)*F(1+k, 20)+updated*F(1+k, 12)
        print(f"{k} {float(w):.2f} {float(updated):.4f} {float(mean):.4f}")
```
```output
0 0.01 0.0019 0.0501
0 0.05 0.0100 0.0503
0 0.20 0.0458 0.0515
2 0.01 0.0065 0.1507
2 0.05 0.0332 0.1533
2 0.20 0.1403 0.1640
7 0.01 0.3395 0.4905
7 0.05 0.7282 0.5942
7 0.20 0.9271 0.6472
```
With seven defects, the supposedly rare component can dominate the posterior even from a five percent prior weight. For a decision based on whether the posterior mean exceeds one half, inspect whether changing the prior from one to five percent changes the action. A sensitivity analysis is most useful when it identifies a decision that actually depends on an uncertain assumption.
:::

## A local sensitivity calculation {#derivative}

For a posterior target $g(p)$ integrable in both components, write $u_i=E_i[g(p)\mid k]$ for its two conditional means, holding the observed count fixed. Let $\eta=\log(w/(1-w))$ be the prior log odds. The posterior log odds are $\eta+\log(m_1(k)/m_0(k))$. Differentiating the inverse logit gives

$$
\frac{d}{d\eta}E[g(p)\mid k]=(u_1-u_0)w_k(1-w_k).
$$

Its absolute value is at most $\lvert u_1-u_0\rvert/4$. The effect is large when components disagree about the target and their posterior weights are comparable. A small derivative at one value gives only local reassurance. Repeat the actual decision across a plausible range of priors.

## Exercises {#exercises}

:::: exercise Recover a beta law from two moments {#ex-3-1} ★
A prior mean is $0.2$ and the standard deviation is $0.1$. Find the concentration and shape parameters. What if the standard deviation were $0.5$?
::: solution
With variance $0.01$ the concentration is $0.16/0.01-1=15$, giving $a=3,b=12$. Variance $0.25$ exceeds the maximum $0.16$ for any probability-valued variable with this mean.
```check
same((Rational(1,5)*Rational(4,5))/Rational(1,100)-1,15)
same(Rational(3,15),Rational(1,5))
```
:::
::::

:::: exercise A flat prior on a bounded log-odds interval {#ex-3-2} ★★
If the log odds are uniform on $[-\log 9,\log 9]$, find $P(1/4\le p\le3/4)$. Compare with uniform probability on $[0.1,0.9]$.
::: solution
The inner log-odds interval is $[-\log3,\log3]$, giving probability $\log3/\log9=1/2$. On the original probability scale a uniform density gives $0.5/0.8=5/8$. The two priors have equal support and distinct masses.
```check
same(log(3)/expand_log(log(9),force=True),Rational(1,2))
same(Rational(1,2)/Rational(4,5),Rational(5,8))
```
:::
::::

:::: exercise How much data dependence hides in the weights? {#ex-3-3} ★★★
When $k=2$ and $n=10$, compute the component means and bound the change of the overall posterior mean if prior log odds move by $0.4$, using the derivative inequality.
::: solution
The means are $3/20$ and $3/12$. Their gap is $0.1$. The derivative is bounded by $0.025$ in absolute value, hence the mean value theorem bounds the change by $0.01$. This holds for any starting log odds with the component priors fixed.
```check
same((Rational(3,12)-Rational(3,20))/4*Rational(4,10),Rational(1,100))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does a prior predictive check compare?
- [ ] Two posterior samples
- [ ] The prior mean with the sample mean only
- [x] Possible data patterns under the prior and sampling model with plausible ones
> Prior uncertainty and sampling variation both enter the predictive law.

? Why can a formally normalised posterior coexist with an unusable Bayes factor?
- [x] An arbitrary prior multiplier can cancel in the posterior and remain in the marginal likelihood
- [ ] Every posterior density integrates to zero
- [ ] All beta priors are improper
> Model-specific arbitrary constants make a ratio of marginal likelihoods arbitrary.

? When does the mixture mean respond most strongly to a small change in prior log odds for fixed distinct component means?
- [ ] At posterior weight zero
- [x] At equal posterior weights
- [ ] At equal prior weights in every dataset
> The product of complementary posterior weights is largest at one half.
```
