---
title: Randomisation, blocking and replication
part: 3
minutes: 100
needs: Modules 1 and 4, sampling without replacement and elementary counting
lead: Six independent coin tosses, one per pair of sheets, can support a causal comparison. Sixty readings from the same two press runs cannot supply the missing replication. Work out which assignments the experiment could actually have produced.
goals:
  - Define a causal effect for a fixed set of experimental units
  - Derive the variance of a completely randomised comparison
  - Use blocking and the actual assignment rule for a randomisation test
---

## What was independently assigned? {#units}

A technician selects one press setting for an entire sheet. After pressing, the sheet is cut into ten strips and each is tested. The **experimental unit** is the sheet, the smallest unit to which the setting can be assigned separately. Ten strips help measure that sheet. If only one sheet received each setting, any difference between the sheets is inseparable from the observed setting difference.

Consider a simple measurement model $Y_{ij}=\mu+U_i+e_{ij}$ with independent mean-zero sheet effects of variance $\tau^2$ and independent mean-zero strip errors of variance $\sigma^2$, all mutually independent. With $r$ independent sheets and $m$ strips per sheet under a common setting, averaging gives

$$
\operatorname{Var}(\bar Y)=\frac{\tau^2}{r}+\frac{\sigma^2}{rm}.
$$

Each sheet effect appears $m$ times in the numerator of the overall average. Increasing $m$ leaves the first variance term untouched. Treating every strip as independently assigned is **pseudoreplication**. In what follows use one response per experimental unit. A response can itself be the average of several subsamples.

## Randomise the assignment, hold the units fixed {#potential}

For each of $N$ sheets define two **potential outcomes** $Y_i(1)$ and $Y_i(0)$, the responses under the new and reference settings. Assume the settings have well-defined versions, the recorded outcome equals the potential outcome for the assigned setting, and one sheet's response is unaffected by the settings assigned to other sheets. Residual heat from one run to the next could violate that last assumption. Include a reset period if needed.

The individual effect $\tau_i=Y_i(1)-Y_i(0)$ cannot be observed directly because each sheet receives only one setting. The target here is the finite-population average $\bar\tau=N^{-1}\sum_i\tau_i$. Hold every potential outcome fixed. In **complete randomisation**, draw a uniformly random set of $n_1$ sheets for treatment, leaving $n_0=N-n_1$ for control, with both sizes positive. Let $Z_i$ indicate treatment.

$$
\hat\tau=\frac{1}{n_1}\sum_i Z_iY_i(1)-\frac{1}{n_0}\sum_i(1-Z_i)Y_i(0).
$$

Every sheet has probability $n_1/N$ of treatment. Substituting these probabilities proves $E[\hat\tau]=\bar\tau$. The difference in observed group means is also the reference-coded coefficient of [Module 1](module_01_EN.html#coding). Here the assignment mechanism gives it a causal interpretation for these units. Generalisation to other rolls requires an additional sampling argument.

## How much can assignments change the answer? {#precision}

Use finite-population variances with divisor $N-1$. Write $S_1^2,S_0^2,S_\tau^2$ for the variances of the two potential outcomes and their differences. The exact randomisation variance is

$$
\operatorname{Var}(\hat\tau)=\frac{S_1^2}{n_1}+\frac{S_0^2}{n_0}-\frac{S_\tau^2}{N}.
$$

**Proof.** Write $p=n_1/N$. Then $\operatorname{Var}(Z_i)=p(1-p)$ and all distinct pairs have equal covariance by symmetry. Since $\sum_i Z_i$ is fixed, its covariance with $Z_j$ is zero. Hence the off-diagonal covariance is $-p(1-p)/(N-1)$. For fixed values $a_i$ this gives

$$
\operatorname{Var}\!\left(\sum_i Z_i a_i\right)=p(1-p)\frac{N}{N-1}\sum_i(a_i-\bar a)^2.
$$

Set $a_i=Y_i(1)/n_1+Y_i(0)/n_0$. Subtracting the constant $\sum_iY_i(0)/n_0$ from the weighted sum gives $\hat\tau$. Expand the variance and use $S_\tau^2=S_1^2+S_0^2-2S_{10}$, where $S_{10}$ is the finite-population covariance. This gives the claimed formula.

The observed sample variances $s_1^2,s_0^2$ are unbiased for the corresponding population variances when each group contains at least two units. Each group is a simple random sample from its potential-outcome list. The joint list of pairs is unavailable, so we generally cannot estimate $S_\tau^2$ without more assumptions. Dropping its subtraction gives $s_1^2/n_1+s_0^2/n_0$, conservative **in expectation** for the variance. A particular observed estimate can still be too small.

## Compare sheets within each roll {#blocks}

If different rolls have very different baseline strengths, take two sheets from each of $b$ rolls. Within each roll toss a fresh fair coin to decide which receives treatment. A roll is a **block**, a set of similar units within which the assignment is randomised. Each observed within-roll difference $D_j$ is unbiased for that pair's average causal effect by the preceding argument. With equal block sizes the overall estimator is $\sum_jD_j/b$.

Under an additive model with a separate intercept for each roll and one treatment indicator, [partial regression](module_02_EN.html#partial) subtracts the roll means. The treatment residuals are $-1/2,1/2$ in control-treatment order. The response residuals after subtracting roll means are $-D_j/2,D_j/2$. Taking their dot product and dividing by the squared predictor length gives the same average difference.

::: compute An exact test using the possible assignments
The **sharp null** says each unit has identical potential outcomes under both settings. Under this hypothesis we know the response each unit would have shown for the other assignment. Swapping labels within a roll changes only the sign of its difference. With six rolls all $2^6$ assignments are equally likely. Test using the absolute value of the sum of differences, including ties.
```python
from itertools import product
from fractions import Fraction

differences = [2, 1, 3, 2, 4, 1]
observed = abs(sum(differences))
totals = [sum(s*d for s, d in zip(signs, differences))
          for signs in product((-1, 1), repeat=len(differences))]
extreme = sum(abs(t) >= observed for t in totals)
print(extreme, len(totals), Fraction(extreme, len(totals)))
```
```output
2 64 1/32
```
Only the two unanimous sign patterns attain the observed absolute sum. A zero **average** effect allows positive and negative individual effects to cancel. It would not justify filling in each pair's two missing potential outcomes as though swapping labels left the responses fixed. The sharp null supplies that stronger information.
:::

## Exercises {#exercises}

:::: exercise How many replicates? {#ex-6-1} ★
Four independently processed sheets each supply five strips. With $\tau^2=4,\sigma^2=1$ in the measurement model, find the variance of the average. Compare it with treating all strips as independent.
::: solution
The correct value is $4/4+1/20=1.05$. Independence of twenty equally variable readings would give $(4+1)/20=0.25$. Strips on the same sheet share the sheet effect.
```check
same(Rational(4,4)+Rational(1,20),Rational(105,100))
same(Rational(5,20),Rational(1,4))
```
:::
::::

:::: exercise A common additive effect {#ex-6-2} ★★
With ten units per group, $S_1^2=S_0^2=9$ and a constant treatment effect, find the randomisation variance.
::: solution
The constant difference has $S_\tau^2=0$. The variance is $9/10+9/10=1.8$ and the usual two-sample variance estimate is unbiased.
```check
same(2*Rational(9,10),Rational(9,5))
```
:::
::::

:::: exercise A design with coarse p-values {#ex-6-3} ★★★
For five pairs randomised by independent fair coin tosses, can the two-sided absolute-sum randomisation test reject at 5%? Assume every allocation and its sign reversal are both included.
::: solution
There are $2^5=32$ assignments. The observed pattern and its complete reversal tie, so the p-value is at least $2/32=0.0625$. No outcome reaches the required threshold for this nonrandomised decision rule.
```check
holds(Rational(2,2**5)>Rational(5,100))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which source of randomness is used in the finite-population proof?
- [x] The treatment assignment
- [ ] Gaussian measurement noise alone
- [ ] A random sample of possible factories
> The potential outcomes are fixed throughout.

? When is swapping labels within every pair justified for the exact sharp-null test?
- [ ] When only the grand mean is zero
- [ ] Whenever observations are continuous
- [x] When the sharp null fixes outcomes and independent fair swaps form the actual assignment rule
> The reference distribution must reproduce the design.

? Which change creates more independent sheet-level replication?
- [ ] Take more strips from each sheet.
- [x] Process additional independently assigned sheets.
- [ ] Measure each strip twice.
> Subsampling cannot replace a new assignment.
```
