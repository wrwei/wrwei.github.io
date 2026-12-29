---
title: Statistical models and identifiability
part: 1
minutes: 85
needs: Probability laws, Poisson and binomial variables, expectation and variance
lead: A counter misses an unknown fraction of events. Determine which quantities the records identify, what a longer run can fix and which extra measurement changes the experiment.
goals:
  - Specify the laws of the observed data and the target of inference
  - Prove or disprove identifiability of a parameter or a function of it
  - Use two competing laws to bound unavoidable estimation error
---

## Begin with the data that can actually be recorded {#model}

A detector reports six events during a one-hour run. The underlying mechanism generates events at an unknown rate. The detector occasionally misses an event. If we can afford a thousand more hours, will we learn the true arrival rate? The question comes before any choice of estimator. We must first specify how an arrival becomes a record.

A **statistical model** is a family of probability measures $\{P_\theta:\theta\in\Theta\}$ on a common observation space $(\mathcal X,\mathcal A)$. The parameter $\theta$ indexes the possible laws. An observation $X$ follows one of them, and the realised data are $x$. An **estimand** $g(\theta)$ is the quantity we wish to learn. An **estimator** $T(X)$ is a measurable function of the data, specified without knowing which law generated them. Its observed value $T(x)$ is the estimate.

Examples of estimands for the same detector include the physical event rate, the expected number of recorded events in the next hour and the probability that the next record is empty. The data may determine some of these in principle while leaving others unresolved. A parameter needed to describe the observation law but outside the immediate target is called a **nuisance parameter**.

## Which law belongs to the observed count? {#thinning}

Let the physical count $N$ in one hour have a Poisson distribution of mean $\lambda>0$. Each event is detected independently with probability $p\in(0,1)$, independent of the physical process. We record the detected count $K$ alone. Conditional on $N=n$, $K$ has a binomial distribution with parameters $n,p$. Sum over the unobserved values of $N$. For integers $k\ge0$,

$$
\begin{aligned}P_{\lambda,p}(K=k)&=\sum_{n=k}^\infty e^{-\lambda}\frac{\lambda^n}{n!}\binom nk p^k(1-p)^{n-k}\\&=e^{-\lambda}\frac{(\lambda p)^k}{k!}\sum_{j=0}^\infty\frac{(\lambda(1-p))^j}{j!}\\&=e^{-\lambda p}\frac{(\lambda p)^k}{k!}.\end{aligned}
$$

This is the [Poisson splitting calculation](../stochastic-processes/module_04_EN.html#split) viewed from the observer's side. The model for the record involves $\lambda$ and $p$ only through $r=\lambda p$. It would be incorrect to treat $N$ as an observed sample size in this experiment.

::: theorem Identifiability of a target
The model is **identifiable** if $P_\theta=P_{\theta'}$ implies $\theta=\theta'$. A target $g$ is identifiable if $P_\theta=P_{\theta'}$ implies $g(\theta)=g(\theta')$. Equality of laws means agreement on every measurable event.
:::

::: example A detector reporting an average of six
The pairs $(\lambda,p)=(8,3/4)$ and $(12,1/2)$ both give a Poisson record of mean six. Neither physical rate nor detection probability is identifiable. The product $r$ is identifiable since the probability of no record is $e^{-r}$, a one-to-one function of $r$. The next hour's expected recorded count and zero-count probability are both identifiable under the same observation conditions.
```check
r1_=8*Rational(3,4)
r2_=12*Rational(1,2)
same(r1_,6)
same(r2_,6)
for k_ in range(6):
    same(exp(-r1_)*r1_**k_/factorial(k_),exp(-r2_)*r2_**k_/factorial(k_))
```
:::

## Can more records resolve the ambiguity? {#repeat}

For $n$ independent hours with unchanged parameters the joint probability is a product of the same single-hour probabilities. Equal one-hour laws remain equal for every $n$. The [strong law](../measure-probability/module_06_EN.html#truncate) gives $\bar K_n\to r$ almost surely. The sample average estimates the recorded rate with increasing precision. No statistic can tell which of the two physical-rate models above generated the data, even as the number of hours grows.

A **consistent estimator** of $g$ satisfies $P_\theta(\lvert T_n-g(\theta)\rvert>\varepsilon)\to0$ for each fixed $\theta$ and $\varepsilon>0$. Suppose the same sequence were consistent for the physical rate under both models. The probability that $T_n$ lies in $[7,9]$ would tend to one under the first law. The probability that it lies in $[11,13]$ would tend to one under the second law. Since the laws coincide and the intervals are disjoint, their probabilities cannot both tend to one.

The same logic forbids an unbiased estimator at both parameter pairs. Its expectation under identical observation laws must be the same. Identifiability is therefore necessary for either guarantee across the full model. It alone does not give a finite-sample accuracy guarantee.

::: compute Compare likelihoods for one record
For the record $K=6$, compare the probability assigned by several models. For each value of the physical rate, the code lists the detection probability, the implied recorded rate and the mass assigned to six.
```python
from math import exp, factorial

for rate, detection in [(8, 0.75), (10, 0.6), (12, 0.5),
                        (15, 0.4), (12, 0.75), (8, 0.5)]:
    r = rate*detection
    mass = exp(-r)*r**6/factorial(6)
    print(rate, detection, r, f"{mass:.6f}")
```
```output
8 0.75 6.0 0.160623
10 0.6 6.0 0.160623
12 0.5 6.0 0.160623
15 0.4 6.0 0.160623
12 0.75 9.0 0.091090
8 0.5 4.0 0.104196
```
Four different pairs assign the same probability to six detections. Equality at a single observation alone would be insufficient to prove nonidentifiability. The earlier calculation establishes equality for every possible count.
:::

## Close observation laws force errors {#distinguish}

Two distinct identifiable models can still be hard to distinguish from a short record. For any two laws $P_0,P_1$, define their **total variation distance** by $d=\sup_A\lvert P_0(A)-P_1(A)\rvert$. A decision rule selecting model one on event $A$ and model zero otherwise has sum of error probabilities

$$
P_0(A)+P_1(A^c)=1-[P_1(A)-P_0(A)]\ge1-d.
$$

If the target values are $g_0,g_1$ with gap $\Delta=\lvert g_1-g_0\rvert>0$, turn any estimator $T$ into a decision by choosing the closer target, breaking ties deterministically. A wrong decision requires estimation error at least $\Delta/2$. Thus for squared-error risks $R_i=E_i[(T-g_i)^2]$,

$$
\max(R_0,R_1)\ge\frac{R_0+R_1}{2}\ge\frac{\Delta^2}{8}(1-d).
$$

This is a **two-point lower bound**. Its strength comes from holding for every estimator, including biased and randomised ones. For randomised decisions add the independent randomising variable to the observation space. Integrating over that variable leaves the same total variation bound.

When the laws are identical, we can do better. For any numerical estimate $t$, expand around the midpoint $m=(g_0+g_1)/2$ to get $[(t-g_0)^2+(t-g_1)^2]/2=(t-m)^2+\Delta^2/4$. Integrate under the common law. For the detector pair every procedure has worst risk at least four. Returning ten every time achieves that bound for this **two-point submodel**. It need not perform well over all possible rates.

## Change the observation rule {#calibration}

Suppose the lab can also send $m\ge1$ known reference pulses, each detected independently with the same probability $p$, independently of the run. Record their detected count $C$. Then $C\sim\operatorname{Binomial}(m,p)$ identifies $p$ through $E[C]/m$. Once $p>0$ is identified, the recorded rate gives $\lambda=r/p$. The joint experiment is identifiable.

With both $n$ and $m$ tending to infinity, the ratio $\bar K_n/(C/m)$ is consistent by the strong law and continuity at a positive denominator. Assign any fixed finite value on the exceptional data event $C=0$, whose probability $(1-p)^m$ vanishes. If $m$ stays fixed while $n$ grows, calibration uncertainty remains. A long run can measure the product precisely and still leave poor information about the physical rate.

## Exercises {#exercises}

:::: exercise Identify a consequence of the recorded rate {#ex-1-1} ★
Which of $P(K\ge1)$, $P(N\ge1)$ and the mean number missed per hour are identifiable from detected counts alone?
::: solution
Only the first, which equals $1-e^{-r}$. The physical event probability is $1-e^{-\lambda}$ and the expected missed count is $\lambda(1-p)=\lambda-r$. At the two parameter pairs with $r=6$, the missed means are two and six.
```check
same(8-r1_,2)
same(12-r2_,6)
```
:::
::::

:::: exercise A lower bound from one bit {#ex-1-2} ★★
One Bernoulli observation has success probability $1/4$ or $3/4$. Compute total variation and use the two-point bound to estimate the unavoidable worst squared error in estimating that probability.
::: solution
The singleton probabilities differ by one half, while the empty and full events give no difference. Thus $d=1/2$ and $\Delta=1/2$. The bound gives $(1/2)^2(1-1/2)/8=1/64$. It need not be sharp.
```check
same(Rational(1,2)**2*(1-Rational(1,2))/8,Rational(1,64))
same(((x-8)**2+(x-12)**2)/2,(x-10)**2+4)
```
:::
::::

:::: exercise A fixed calibration sample {#ex-1-3} ★★★
For the two detector parameter pairs, prove that holding the number of calibration attempts fixed at $m$ prevents consistent estimation of the physical rate at both pairs, even with arbitrarily many independent one-hour records.
::: solution nocheck
Consider $C=0$. Under each pair this has a fixed positive probability. Conditional on it the recorded data have the same law by independence. If the unconditional error probability at tolerance one tended to zero under each pair, the conditional error probabilities would also tend to zero, since each is bounded above by its unconditional error probability divided by the fixed positive probability of $C=0$. That contradicts the disjoint interval argument above.
:::
::::

## Check yourself {#quiz}

```quiz
? Which object is a statistic?
- [ ] The unknown physical event rate
- [x] The observed sample average as a function of the records
- [ ] The unobserved number of missed events
> A statistic must be computed from the available data.

? What establishes nonidentifiability of a target?
- [ ] Two models assign the same probability to a single observed outcome.
- [ ] A small sample has high variance.
- [x] Two different target values give the same complete observation law.
> No observable event can separate the two laws.

? Why does the reference experiment help?
- [x] Known attempts give information about detection independently of the physical rate.
- [ ] It forces every event to be detected.
- [ ] It changes all recorded counts into exact arrival counts.
> It introduces a separate observable law for the detection probability.
```
