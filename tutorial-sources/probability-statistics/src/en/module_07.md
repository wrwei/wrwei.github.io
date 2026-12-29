---
title: Confidence intervals and hypothesis tests
part: 3
minutes: 85
needs: Modules 5 and 6, binomial probabilities
lead: Build an exact test for an excessive late rate, work out which changes it can detect and invert it to obtain a confidence bound.
goals:
  - Choose a rejection region and prove its false positive guarantee
  - Compute the power against a specified alternative
  - Derive and interpret a one-sided confidence interval
---

## A test designed before the sample {#tests}

A team plans to inspect exactly 20 independent requests at a common late probability $p$. It will flag a problem only if there is evidence that $p$ exceeds 10%. Before inspecting any outcomes, specify a null hypothesis $H_0:p\le0.10$, an alternative $H_1:p>0.10$ and a maximum false positive probability $\alpha=0.05$.

Let $K$ count late requests. Large $K$ favours the alternative. For $K\sim\operatorname{Binomial}(n,p)$ define the upper tail

$$
Q_p(k)=P_p(K\ge k)=\sum_{j=k}^{n}\binom njp^j(1-p)^{n-j}.
$$

Why does the boundary $p=0.10$ control the whole null hypothesis? Generate $n$ independent uniform numbers $U_i$ on $(0,1)$ and count those with $U_i\le p$. Each count has the binomial law at that $p$. For any fixed list of numbers, raising $p$ can only increase the count or leave it unchanged. Thus $Q_p(k)$ is nondecreasing in $p$.

::: example Set the cutoff
At the boundary $Q_{0.10}(4)\approx0.132953$ and $Q_{0.10}(5)\approx0.043174$. Reject at $K\ge5$. The largest probability of rejecting a true null is about 4.32%, below the prescribed 5%. Integer counts make the available thresholds discrete.
```check
def tail_(pp,kk):
    return sum(binomial(20,j)*pp**j*(1-pp)**(20-j) for j in range(kk,21))
rounds(tail_(Rational(1,10),4),"0.132953")
rounds(tail_(Rational(1,10),5),"0.043174")
```
:::

For five late requests the one-sided **p-value** is the largest probability under the null of observing at least five, $0.043174$ to six decimal places. Compare this number with the chosen level. It describes what a specified family of models might generate. To assign a probability to the hypothesis itself would require a model for $p$, such as the prior in [Module 6](module_06_EN.html#bayesian).

## Power and missed changes {#power}

The **power function** gives the probability that the test rejects at each true $p$. Here it equals $Q_p(5)$. For an alternative value $p>0.10$ the chance of missing the change, a type II error, is $1-Q_p(5)$.

::: example A change the test often misses
If the rate doubles from 10% to 20%, the power is only $0.370352$ to six decimal places. In repeated samples at 20%, nearly 63% would fail to trigger an alarm. A silent test offers little reassurance against that change. At 40%, the same test has power about $0.949$.
```check
rounds(tail_(Rational(1,5),5),"0.370352")
rounds(tail_(Rational(2,5),5),"0.949")
```
:::

The observed rate $5/20=0.25$ is 15 percentage points above the benchmark. Report this difference with uncertainty. If detecting a doubling matters, compare candidate sample sizes using the same tail calculation, recomputing each cutoff to control the false positive probability.

## Invert the family of tests {#intervals}

A lower confidence bound asks which small rates are inconsistent with the count. For each possible benchmark $p_0$, apply the same upper-tail logic to $p\le p_0$. Keep the values satisfying $Q_{p_0}(k)\ge\alpha$, including equality so that the interval is closed. For $k>0$ its left endpoint $L(k)$ solves $Q_{L(k)}(k)=\alpha$. For $k=0$ take $L(0)=0$.

::: theorem Coverage
For every fixed $p\in[0,1]$, the random interval $[L(K),1]$ covers $p$ with probability at least $1-\alpha$.
:::

::: proof
The interval misses $p$ exactly when $Q_p(K)<\alpha$. At fixed $p$, the tail decreases or stays constant as the count increases. If there is a smallest count $c$ with $Q_p(c)<\alpha$, the miss probability is $P_p(K\ge c)=Q_p(c)<\alpha$. If there is no such count, a miss is impossible.
:::

::: compute Solve for the lower endpoint
Use bisection because the tail is continuous and increasing in $p$ for $1\le k\le n$. At each step retain the half containing the target tail probability.
```python
from math import comb

def tail(p, k, n=20):
    return sum(comb(n, j)*p**j*(1-p)**(n-j)
               for j in range(k, n+1))

def lower(k, alpha=0.05):
    if k == 0:
        return 0.0
    lo, hi = 0.0, 1.0
    for _ in range(50):
        mid = (lo + hi) / 2
        if tail(mid, k) < alpha:
            lo = mid
        else:
            hi = mid
    return hi

for k in (0, 4, 5, 8, 20):
    print(k, round(lower(k), 6))
```
```output
0 0.0
4 0.071354
5 0.104081
8 0.217069
20 0.860892
```
With five late requests the one-sided 95% interval is approximately $[0.104081,1]$. Its lower endpoint barely clears the benchmark. The 95% describes the procedure's long-run coverage under the model.
:::

### What if we use a normal approximation? {#wald}

A common two-sided 95% approximation is $\hat p\pm1.96\sqrt{\hat p(1-\hat p)/n}$, called the Wald interval. It estimates its own standard error from the sample and collapses to a point at counts zero and $n$. At small positive $p$ this can miss frequently. A conservative alternative from Hoeffding's inequality for independent Bernoulli trials uses radius $\sqrt{\log(2/\alpha)/(2n)}$.

For a concrete failure of the Wald interval, set $p=0.05,n=20$. Observing zero successes has probability $0.95^{20}\approx0.3585$. On every such sample the interval is $[0,0]$. Its true coverage at this parameter is at most $1-0.95^{20}\approx0.6415$, even before considering any misses at other counts.
```check
rounds(Rational(19,20)**20,"0.3585")
rounds(1-Rational(19,20)**20,"0.6415")
```

::: widget name=coverage-audit
At $n=20$ and true $p=5\%$, inspect the interval for zero late requests. Compare the two-sided Wald and Hoeffding intervals. Then select the one-sided exact lower limit from the preceding proof. The dashed line marks the fixed true rate. Each row has weight $P_p(K=k)$ in the coverage calculation.
:::

All displayed intervals are intersected with $[0,1]$. This leaves coverage unchanged because the parameter is known to lie in this range. A selected count greater than $n$ has probability zero and no corresponding row. Changing the highlighted count leaves coverage unchanged. Changing the true rate moves the dashed line **and** changes the probability weights. The one-sided interval answers a directional question, so compare methods serving the same purpose when judging interval length.

::: pitfall
Repeatedly inspecting a growing sample and stopping at the first small p-value changes the sampling plan. A fixed-sample guarantee does not automatically cover that procedure.
:::

## Exercises {#exercises}

:::: exercise A near miss {#ex-7-1} ★
Four requests were late. At the planned level, what is the decision and what remains uncertain?
::: solution
The p-value is about $0.133$, so we do not reject. The point estimate is still $0.20$ and the test has low power at that rate. The data cannot establish compliance with a 10% benchmark.
```check
rounds(tail_(Rational(1,10),4),"0.133")
same(Rational(4,20),Rational(1,5))
```
:::
::::

:::: exercise All twenty are late {#ex-7-2} ★★
Derive the one-sided 95% lower bound when $k=20$.
::: solution
Only one term survives in the tail. Solve $L^{20}=0.05$ to get $L=0.05^{1/20}\approx0.860892$.
```check
rounds(Rational(1,20)**Rational(1,20),"0.860892")
```
:::
::::

:::: exercise Several services {#ex-7-3} ★★★
Twenty services are tested once each. How can we keep the probability of at least one false alarm at or below 5%, regardless of dependence between services?
::: solution
Use level $0.05/20=0.0025$ per service. The probability of a union of false alarms is bounded by the sum over true nulls, at most $20(0.0025)=0.05$. This Bonferroni correction can reduce power.
```check
same(Rational(5,100)/20,Rational(25,10000))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which direction was specified by the alternative?
- [ ] Unusually few late requests
- [x] Unusually many late requests
- [ ] Both tails equally
> The alternative is $p>0.10$.

? What is the power at $p=0.2$?
- [x] About 37%
- [ ] About 63%
- [ ] About 5%
> Power counts rejections under the specified rate.

? What varies when checking frequentist coverage at fixed $p$?
- [ ] The true parameter
- [ ] The nominal level
- [x] The sample and hence the interval
> Repeat the procedure on a fresh sample at the same rate.
```
