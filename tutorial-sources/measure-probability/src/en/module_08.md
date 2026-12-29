---
title: Changing probability measures
part: 3
minutes: 100
needs: Modules 4–7, Radon–Nikodym densities and binomial probabilities
lead: Estimate a rare probability by generating the event more often. Then ask how a valid likelihood ratio on every finite record can fail on an infinite one.
goals:
  - Orient a density ratio correctly and derive a conditional change-of-law formula
  - Design and evaluate an importance sampling estimator using its second moment
  - Explain the gap between finite-record equivalence and singularity on infinite paths
---

## Which distribution pays for which event? {#direction}

A fair coin is tossed twenty times. We want the probability of at least sixteen heads. Direct simulation has few successes. Suppose we can deliberately toss a biased coin in the simulator. Can those results still estimate the fair-coin probability? The answer depends on which paths the simulator can generate and how we weight the observed ones.

On the same measurable space let $P$ be the target law and $Q$ the law used for simulation. Assume $P\ll Q$, so every $Q$-null event is also $P$-null. The [Radon–Nikodym theorem](../measure-theory/module_08_EN.html#rn) gives a density $L=dP/dQ$ satisfying

$$
L\ge0,\qquad E_Q[L]=1,\qquad E_P[f]=E_Q[Lf].
$$

The expectation identity holds for nonnegative measurable $f$ or $P$-integrable $f$. It follows by testing indicators, extending to simple functions and using monotone convergence. On a finite space the weight at a sampled outcome is $P(\{\omega\})/Q(\{\omega\})$ whenever the denominator is positive. The law generating the observations goes in the denominator. Large weights arise precisely where that law underrepresents the target.

## What if only partial information is available? {#conditional}

Let $\mathcal G$ be the observed sigma-algebra. The law of the observed events has density $L_{\mathcal G}=E_Q[L\mid\mathcal G]$ on this smaller space, because testing it on any $A\in\mathcal G$ gives $E_Q[L_{\mathcal G}\mathbf1_A]=P(A)$. The event $\{L_{\mathcal G}=0\}$ has $P$-probability zero even if it has positive $Q$-probability.

::: theorem Conditional change of law
For $P$-integrable $X$, on the set where $L_{\mathcal G}>0$,

$$
E_P[X\mid\mathcal G]=\frac{E_Q[LX\mid\mathcal G]}{E_Q[L\mid\mathcal G]}\qquad P\text{-a.s.}
$$
:::

**Proof.** Let $H$ denote the ratio and take it to be zero where the denominator vanishes. On that event $L=0$ almost surely under $Q$ by nonnegativity. Hence the numerator also vanishes there almost surely. For any nonnegative $\mathcal G$-measurable $g$, the density on the smaller space gives $E_P[g]=E_Q[gL_{\mathcal G}]$. Applying this to $\lvert H\rvert$ bounds its $P$-expectation by $E_Q[L\lvert X\rvert]<\infty$. Finally for $A\in\mathcal G$,

$$
E_P[H\mathbf1_A]=E_Q[HL_{\mathcal G}\mathbf1_A]=E_Q[LX\mathbf1_A]=E_P[X\mathbf1_A].
$$

The [conditional expectation test](module_04_EN.html#partition) proves the claim. The denominator normalises the weights within the observed group. Using unconditional normalisation alone would generally give the wrong group mean.

## Estimate a probability by changing the law {#sample}

Let $A$ be a rare event and $p=P(A)$. Generate independent paths $\omega_1,\ldots,\omega_N$ under $Q$. The **importance sampling** estimator and its variance, when the second moment is finite, are

$$
\widehat p_N=\frac1N\sum_{j=1}^N L(\omega_j)\mathbf1_A(\omega_j),\qquad \operatorname{Var}_Q(\widehat p_N)=\frac{E_Q[L^2\mathbf1_A]-p^2}{N}.
$$

The change-of-law identity proves unbiasedness. The [strong law](module_06_EN.html#truncate) gives almost sure convergence even if the second moment is infinite, because $E_Q[L\mathbf1_A]=p\le1$. For a normal approximation using [Module 7](module_07_EN.html#clt) we need finite positive variance and independent identically distributed weighted outcomes. Ordinary Bernoulli error bars no longer describe these values.

By Cauchy–Schwarz, $p^2\le Q(A)E_Q[L^2\mathbf1_A]$. The event must occur often enough for small variance, and weights on the event should be stable. A proposal that makes a few important paths extremely unlikely can be much worse than direct simulation.

## Choose a bias and compute the exact cost {#coin}

Let $K$ count heads in twenty tosses and $A=\{K\ge16\}$. Under the target $P$ the tosses are independent and fair. Under $Q_q$ they remain independent with head probability $0<q<1$. Every path with $k$ heads has the same weight. The binomial coefficient counts possible paths and cancels from the density ratio.

$$
L(k)=\frac{2^{-20}}{q^k(1-q)^{20-k}},\qquad p=2^{-20}\sum_{k=16}^{20}\binom{20}k=\frac{1549}{262144}.
$$

::: example When the proposal makes the event too likely
Take $q=0.8$, so the expected count under simulation is sixteen. Compute the one-path second moment by summing $P(K=k)^2/Q_q(K=k)$ over $16\le k\le20$. Subtract $p^2$ to obtain a variance near $0.00006893$. Direct simulation gives $p(1-p)\approx0.00587405$. At equal path counts the variance ratio is about $85.22$ in favour of the proposal. The standard error improves by its square root.

For $q=0.99$ almost all simulations exceed the threshold, but paths with exactly sixteen heads contain four very rare tails. Their weights inflate the one-path variance to about $0.51872$. The event frequency alone would suggest the wrong choice.
```check
prob_=sum(binomial(20,i_) for i_ in range(16,21))/2**20
same(prob_,Rational(1549,262144))
def var_(q_):
    return sum(binomial(20,i_)*Rational(1,2)**40/(q_**i_*(1-q_)**(20-i_)) for i_ in range(16,21))-prob_**2
base_=var_(Rational(1,2))
cheap_=var_(Rational(4,5))
same(base_,prob_*(1-prob_))
rounds(base_,"0.00587405")
rounds(cheap_,"0.00006893")
rounds(base_/cheap_,"85.22")
rounds(var_(Rational(99,100)),"0.51872")
rounds(20000*binomial(20,16)*Rational(99,100)**16*Rational(1,100)**4,"0.8251")
```
:::

::: compute Screen proposals without drawing a single path
In this small problem enumeration gives a benchmark for any simulation. Compute the probability of the event under the proposal, the weighted mean and the one-path variance. Verify that the weighted mean is independent of the choice of proposal.
```python
from fractions import Fraction as F
from math import comb

def mass(k, q):
    return comb(20, k)*q**k*(1-q)**(20-k)

for q in (F(1, 2), F(7, 10), F(4, 5), F(19, 20), F(99, 100)):
    event = mean = second = F(0)
    for k in range(16, 21):
        proposal = mass(k, q)
        weight = mass(k, F(1, 2))/proposal
        event += proposal
        mean += proposal*weight
        second += proposal*weight**2
    assert mean == F(1549, 262144)
    print(q, *(f"{float(x):.8f}" for x in (event, mean, second-mean**2)))
```
```output
1/2 0.00590897 0.00590897 0.00587405
7/10 0.23750778 0.00590897 0.00014652
4/5 0.62964826 0.00590897 0.00006893
19/20 0.99742606 0.00590897 0.00158700
99/100 0.99999863 0.00590897 0.51872157
```
Compare the final column, the exact variance of one weighted contribution, with the sample variance in the next experiment. A simulation run that contains no examples of an important count can badly underestimate the variance.
:::

::: compute Check the actual frequency of the high-weight paths
Use the two biased coins in separate runs. Report the number of times the count was exactly sixteen, the estimated target probability and the sample variance of a single weighted contribution.
```python
from random import Random
from statistics import mean, variance

for seed, q in ((872, 0.8), (873, 0.99)):
    rng = Random(seed)
    values = []
    edge = 0
    for _ in range(20000):
        k = sum(rng.random() < q for _ in range(20))
        edge += k == 16
        if k < 16:
            values.append(0.0)
        else:
            values.append(2**-20 / (q**k * (1-q)**(20-k)))
    print(q, edge, round(mean(values), 7), round(variance(values), 7))
```
```output
0.8 4385 0.0059347 6.91e-05
0.99 0 0.0013983 0.0013443
```
Even 20,000 paths may represent the four-tail contribution poorly when $q=0.99$. Check the expected number of such paths, $20000\binom{20}{16}(0.99)^{16}(0.01)^4$, before interpreting a small empirical error bar. It is about $0.8251$. The second run missed this count entirely and produced a misleadingly low sample variance.
:::

## An infinite record changes the question {#infinity}

Now consider an infinite sequence of binary observations. Under $P$ the observations are independent fair bits. Under $Q$ they are independent bits with success probability $4/5$. Both laws can be realised by [independent uniforms](module_02_EN.html#construction) mapped to the binary sequence space. Let $\mathcal F_n$ record the first $n$ outcomes and $K_n$ count their successes. On this finite information set, the ratio of the two restricted laws is

$$
L_n=(5/8)^{K_n}(5/2)^{n-K_n}.
$$

Under $Q$, the next multiplier has mean $(4/5)(5/8)+(1/5)(5/2)=1$, independent of the past. Thus $L_n$ is a nonnegative martingale with mean one. Yet under $Q$ the strong law gives

$$
\frac1n\log L_n\to\tfrac45\log(5/8)+\tfrac15\log(5/2)<0.
$$

Strict concavity of the logarithm gives the strict inequality since the multiplier varies and has mean one. Consequently $L_n\to0$ almost surely under $Q$. Each mean is one, yet the limit has mean zero. This is precisely the lack of [uniform integrability](module_03_EN.html#tails) seen in martingale convergence.

Let $D=\{\lim_n K_n/n=1/2\}$. The strong law gives $P(D)=1$ and $Q(D)=0$. The full laws are **mutually singular**, concentrated on disjoint measurable sets. Every finite binary record still has positive probability under both. A global density $dP/dQ$ would give $P(D)=0$, a contradiction. We never assumed such a density when constructing the finite ratios.

## Make a defensible proposal {#project}

A report should identify which law generated each observation, the quantity being estimated, the event support, the density ratio, the independence assumptions and a variance check. In a larger simulation, use a pilot run to choose a proposal and evaluate that fixed choice on fresh independent data. Reporting a small observed variance after no important paths were sampled is as misleading as reporting certainty from zero observed failures.

## Exercises {#exercises}

:::: exercise Bias from missing support {#ex-8-1} ★
Suppose the simulator always returns twenty heads. If we give this one path its target probability as weight, what expectation do we obtain?
::: solution
The result is $2^{-20}$, missing all contributions from counts sixteen through nineteen. The omitted probability is $p-2^{-20}=6195/1048576$. The target is not absolutely continuous with respect to this simulator law.
```check
same(prob_-Rational(1,2**20),Rational(6195,1048576))
```
:::
::::

:::: exercise Condition after reweighting {#ex-8-2} ★★
Let $Q$ be uniform on four outcomes and $L=(1/2,1/2,1,2)$. The observation says the outcome is third or fourth. Find its conditional probability of being fourth under $P$.
::: solution
Within that group $E_Q[L\mid\mathcal G]=3/2$, and $E_Q[L\mathbf1_{\{4\}}\mid\mathcal G]=1$ there. Dividing gives $2/3$, agreeing with direct normalisation of the weights one and two.
```check
weights_=Matrix([1,1,2,4])/2
same(sum(weights_)/4,1)
same(weights_[3]/(weights_[2]+weights_[3]),Rational(2,3))
```
:::
::::

:::: exercise When could the variance vanish? {#ex-8-3} ★★★
For a target event with $0<p<1$, consider the proposal $Q(B)=P(B\cap A)/p$. Explain which absolute continuity assumption fails and how a zero-variance estimator nevertheless arises for the single event integral.
::: solution nocheck
We have $Q(A^c)=0$ but $P(A^c)>0$, so no global $dP/dQ$ exists. For this integral alone the measure $B\mapsto P(B\cap A)$ suffices. It has density $p$ with respect to $Q$, giving a constant estimator. Constructing that density already requires the target probability. This is a theoretical benchmark for proposals, with no general computational shortcut.
:::
::::

## Check yourself {#quiz}

```quiz
? Which ratio estimates a target expectation under draws from $Q$?
- [ ] $dQ/dP$
- [x] $dP/dQ$
- [ ] The reciprocal of the sample size alone
> The denominator is the sampling law.

? A proposal makes the rare event almost certain. What must still be checked?
- [ ] Only the count of simulation runs
- [ ] Only whether a seed was recorded
- [x] Support coverage and the weighted second moment
> A few poorly represented paths can dominate the variance.

? What proves singularity of the two infinite coin laws?
- [x] Distinct almost sure limiting frequencies
- [ ] One particular record has probability zero.
- [ ] Every finite record has positive probability.
> The disjoint full-probability sets are identified by the strong law.
```
