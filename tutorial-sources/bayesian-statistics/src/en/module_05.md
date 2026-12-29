---
title: Posterior predictive checks
part: 2
minutes: 110
needs: Modules 1–4, conditional probability and binomial coefficients
lead: The average defect count fits the model beautifully. A single batch contains half the recorded defects. Use replicated data and an exact conditional calculation to examine what the average concealed.
goals:
  - Design a replication that respects the observation process
  - Compare prior, posterior and conditional predictive checks for one discrepancy
  - Explain double use of data and protect a future evaluation sample
---

## Can one probability account for every batch? {#record}

A workshop inspects twenty items from each of eight batches. The recorded defect counts in order are

$$
y=(0,1,0,2,0,8,1,4).
$$

These synthetic observations will be the training data through the final project. A further batch will be kept aside. Assume the inspection size is fixed in advance and there is no reporting threshold. Our first model gives all $160$ items the **same** defect probability $p$, with conditional independence and prior $\operatorname{Beta}(1,9)$. Write $Y_i$ for each batch count and $S=\sum_iY_i$ for the total.

::: example The excellent fit of the total
Sixteen defects give $p\mid y\sim\operatorname{Beta}(17,153)$. Its posterior mean $17/170=0.1$ agrees with the overall fraction $16/160$. Another eight batches under this fitted model have expected total $160(0.1)=16$. Yet a model with a common probability would have given the identical posterior for eight counts of two. Which feature of the original data could distinguish those records?

The observed maximum is eight. Three batches contain no defects and the squared deviations from two sum to $54$. All three features describe how the total was allocated. They survive in the original record even though the total is sufficient for estimating $p$ under the first model.
```check
obs_=[0,1,0,2,0,8,1,4]
same(sum(obs_),16)
same(sum((j_-2)**2 for j_ in obs_),54)
same(Rational(1+sum(obs_),10+160),Rational(1,10))
```
:::

## What does a repeated experiment mean? {#replicate}

A **posterior predictive check** compares a chosen feature of the observed record with that feature in replicated records $Y^{\mathrm{rep}}$. Under our common-probability model, first draw **one** $p$ from $\operatorname{Beta}(17,153)$. Then draw eight conditionally independent $\operatorname{Binomial}(20,p)$ counts. A fresh posterior draw per batch would change the model. The inspection sizes stay fixed because they were fixed in the observation plan.

Suppose a quality engineer is concerned about exceptionally bad batches and specifies $T(y)=\max_i y_i$. If unusually large maxima are the concern, report the predictive tail area

$$
p_{\mathrm{rep}}=P(T(Y^{\mathrm{rep}})\ge T(y)\mid y)=\int P_p(T(Y^{\mathrm{rep}})\ge T(y))\,\Pi(dp\mid y).
$$

This is a probability of replicated records conditional on the data and model. It cannot establish the probability that the model is correct, and a test using it requires its own calibration. A small value identifies a feature the model has difficulty reproducing. An unexpectedly small maximum would need the opposite tail. If one chooses the most surprising feature after examining many, describe the search and check it on fresh data.

For a fixed $p$, let $F_p(r)=P_p(Y_1\le r)$ be the binomial CDF for one batch. Conditional independence gives $P_p(T<8)=F_p(7)^8$. Integrating that power over the posterior is different from raising the posterior mean of $F_p(7)$ to the eighth power. The latter would mix independently for each batch.

## Isolate allocation from the overall rate {#exact}

Conditional on $S=s$, each set of $s$ defective positions among the $160$ positions has the same probability. Each configuration had mass $p^s(1-p)^{160-s}$ before conditioning. Thus for nonnegative counts $y_i\le20$ with sum $s$,

$$
P_p(Y=y\mid S=s)=\frac{\prod_{i=1}^8\binom{20}{y_i}}{\binom{160}{s}}.
$$

This distribution is independent of $p$. It asks whether a total of sixteen would usually be as clustered as the observed sixteen. A **conditional check** targets the allocation assumption specifically. It cannot test whether the total itself is plausible.

For exact computation define the polynomial $G(z)=\sum_{j=0}^{7}\binom{20}j z^j$. Choosing a term for each batch counts only allocations with every count below eight. The coefficient $c_s$ of $z^s$ in $G(z)^8$ counts the allowed configurations with total $s$. Hence

$$
P(T<8\mid S=s)=\frac{c_s}{\binom{160}s}.
$$

The same conditional probability works under any beta mixing law. Weight by a beta–binomial distribution for the total, using either the original prior or the posterior, to recover the corresponding unconditional replication law. For totals above the polynomial degree, set the coefficient to zero.

::: compute Evaluate three checks without simulation error
The coefficient list is built by multiplying one batch polynomial at a time. The last calculation fixes the total at the observed value. All sums use rational numbers until printing.
```python
from fractions import Fraction as F
from math import comb, prod

data = [0, 1, 0, 2, 0, 8, 1, 4]
m, threshold = 20, max(data)
n, s = m*len(data), sum(data)
coeff = [1]
for _ in data:
    new = [0]*(len(coeff)+threshold-1)
    for j, c in enumerate(coeff):
        for r in range(threshold):
            new[j+r] += c*comb(m, r)
    coeff = new
coeff += [0]*(n+1-len(coeff))

def rising(a, r):
    return prod(range(a, a+r))

def report(a, b):
    base = rising(a+b, n)
    mass = [F(comb(n,k)*rising(a,k)*rising(b,n-k), base)
            for k in range(n+1)]
    assert sum(mass) == 1
    below = sum(w*F(coeff[k], comb(n,k)) for k, w in enumerate(mass))
    print(a, b, f"{float(sum(mass[s:])):.6f} {float(1-below):.6f}")

report(1, 9)
report(1+s, 9+n-s)
print("conditional", f"{float(1-F(coeff[s],comb(n,s))):.6f}")
```
```output
1 9 0.399220 0.100694
17 153 0.508679 0.007695
conditional 0.000804
```
After each parameter pair come the probabilities of a total at least sixteen and a maximum at least eight. The prior predictive distribution can produce large maxima by drawing a high probability for every batch. The posterior has less room to do that after observing the total. Fixing the total leaves only the unusual allocation. These three numbers answer different questions.
:::

## Why the posterior tail area need not be uniform {#calibration}

The same observation influences both the fitted predictive distribution and the discrepancy to beat. A simple continuous example separates this effect from discreteness. Suppose $\theta\sim N(0,1)$ and $X\mid\theta\sim N(\theta,1)$. Complete the square in the joint density. Since $\theta^2+(x-\theta)^2=2(\theta-x/2)^2+x^2/2$, we get

$$
\theta\mid x\sim N(x/2,1/2),\qquad X^{\mathrm{rep}}\mid x\sim N(x/2,3/2).
$$

The second law follows by adding an independent standard normal error. The predictive upper-tail probability is $1-\Phi(x/\sqrt6)$ for the standard normal CDF $\Phi$. Under the prior predictive law $X\sim N(0,2)$, the argument $X/\sqrt6$ has variance $1/3$. If it were standard normal this tail area would be uniform. Its smaller variance concentrates the tail area towards one half. Applying a universal five percent threshold to posterior checks has no general five percent false-alarm guarantee.

## What would a better model have to explain? {#validation}

Batch heterogeneity could produce the observed pattern. So could correlated defects on a single production run, changing inspection standards or a transcription error. First verify what the records mean. Next specify an alternative that makes a testable prediction, such as allowing the defect probability to vary by batch. [Module 6](module_06_EN.html#hierarchy) constructs that model.

Keep the next complete batch out of both fitting and revision. A held-out item from a batch that was used for fitting would evaluate prediction **within** a known batch. Our project needs prediction for a **new** batch. Preserve that distinction when choosing how to split the data.

## Exercises {#exercises}

:::: exercise A smaller allocation calculation {#ex-5-1} ★
Six items in two batches of three have independent defect indicators with a common probability $0<p<1$. Given a total of two defects, find the probability they are both in the same batch.
::: solution
Of $\binom62=15$ possible position pairs, $2\binom32=6$ are within one batch. Thus the conditional probability is $2/5$. The result holds for every common probability strictly between zero and one.
```check
same(2*binomial(3,2)/binomial(6,2),Rational(2,5))
```
:::
::::

:::: exercise Why can the total fail to diagnose allocation? {#ex-5-2} ★★
Give the posterior distribution for the alternative record consisting of eight counts of two. What would the maximum-based predictive tail area be relative to that of the original record?
::: solution nocheck
The posterior remains $\operatorname{Beta}(17,153)$ because both totals are sixteen. The predictive law of a replicate is unchanged. The threshold drops from eight to two, so the upper-tail probability increases strictly because the intervening maxima have positive probability. A check for an unusually small maximum could be informative for this new pattern.
:::
::::

:::: exercise Quantify concentration near the middle {#ex-5-3} ★★★
In the normal example find the prior predictive probability that the posterior upper-tail area is less than $0.05$. Write it using the standard normal quantile $z_{0.95}$ and compare with $0.05$.
::: solution
The event is $X/\sqrt6>z_{0.95}$. Since $X/\sqrt2$ is standard normal, the probability is $1-\Phi(\sqrt3 z_{0.95})$, strictly smaller than $0.05$. The factor $\sqrt3$ comes from the variance ratio.
```check
same(sqrt(6)/sqrt(2),sqrt(3))
same(theta**2+(x-theta)**2,2*(theta-x/2)**2+x**2/2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which replicated dataset matches the original common-probability model?
- [ ] One with a new probability for every item
- [ ] One with a fixed number of defects in every batch
- [x] One with a shared posterior draw and eight conditional counts
> The original model has one common probability for all items.

? What does conditioning on the total remove?
- [ ] Variation in the allocation
- [x] Dependence on the common probability in the allocation law
- [ ] Every possible model failure
> Every configuration with the specified total has the same probability under the common model.

? Why hold out an entire new batch?
- [x] To assess prediction for an unseen batch
- [ ] To guarantee model correctness
- [ ] To estimate the first eight counts exactly
> The evaluation unit should match the intended prediction unit.
```
