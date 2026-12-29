---
title: Bayesian models and conditioning
part: 1
minutes: 95
needs: Conditional probability, binomial sampling, likelihoods and elementary integration
lead: Two settings of a production line can both produce a faulty item. Start with a joint probability law, update the odds of the settings and find out why a selective report changes the answer.
goals:
  - Specify a prior and a likelihood as a joint model for observations and unknowns
  - Derive the posterior as a conditional law and interpret a Bayes factor
  - Update sequentially and recognise when the recording process enters the likelihood
---

## A batch arrives without a label {#joint}

Imagine a workshop with two line settings. Under setting $A$ an item is defective with probability $p_A=0.05$. Under $B$ this probability is $p_B=0.20$. A single setting governs the whole batch. Given the setting, the ten inspected items and any further items from this batch have independent defect indicators with the same defect probability. Three quarters of batches are believed to use $A$, so assign $P(A)=3/4$ and $P(B)=1/4$. All workshop records in this course are synthetic.

Let $K$ count the defective items. The **prior** records what is assumed about the setting before these observations. The **sampling model** records what we expect to observe conditional on the setting. For $h\in\{A,B\}$ these two parts determine the joint distribution

$$
P(H=h,K=k)=P(H=h)\binom{10}{k}p_h^k(1-p_h)^{10-k}.
$$

Summing over settings gives the **prior predictive** probability $P(K=k)$. Dividing the joint probability by this marginal yields the **posterior** probability $P(H=h\mid K=k)$. The model uses a probability distribution to represent what is uncertain about this batch. It does not require the setting to change while we inspect the items.

## What exactly did two defects tell us? {#odds}

For two candidates with positive prior masses and positive likelihoods, divide their posterior probabilities. The common normaliser cancels. The result separates the odds before observation from the multiplier supplied by the observation.

$$
\frac{P(B\mid K=k)}{P(A\mid K=k)}=\frac{P(B)}{P(A)}\ \frac{P(K=k\mid B)}{P(K=k\mid A)}.
$$

The last factor is the **Bayes factor** in favour of $B$ against $A$. Here both settings predict a single known probability law. When comparing models that each contain unknown parameters, first integrate the likelihood within each model against its own prior. The ratio of the resulting predictive densities is the Bayes factor. Replacing these integrals with maximised likelihoods would answer another question.

::: example The evidence in two defects
For $K=2$, the factor is $(0.20/0.05)^2(0.80/0.95)^8=16(16/19)^8\approx4.0462$. The prior odds are $1/3$, so the posterior odds are about $1.3487$. Converting odds $o$ to probability $o/(1+o)$ gives $P(B\mid K=2)\approx0.5742$. The count supports the less frequent setting, but much uncertainty remains.

The probability the next item in **this batch** is defective is the posterior average $0.05P(A\mid K=2)+0.20P(B\mid K=2)\approx0.1361$. A fresh, independent batch with a new setting drawn from the original known proportions has first-item probability $0.0875$. The identity of the future unit matters.
```check
bf_=16*Rational(16,19)**8
odds_=bf_/3
post_=odds_/(1+odds_)
rounds(bf_,"4.0462")
rounds(odds_,"1.3487")
rounds(post_,"0.5742")
rounds((1-post_)/20+post_/5,"0.1361")
same(Rational(3,4)/20+Rational(1,4)/5,Rational(875,10000))
```
:::

## A posterior for a continuous parameter {#conditioning}

Let $\Theta$ denote the unknown quantity with probability law $\Pi$. Given $\Theta=\theta$, let $X$ have density $f_\theta(x)$ with respect to a common sigma-finite measure $\mu$, such as counting measure or length. Assume joint measurability and that each density is nonnegative and integrates to one. The joint law is specified by successive integration. Define

$$
m(x)=\int f_\theta(x)\,\Pi(d\theta).
$$

Tonelli's theorem gives $\int m(x)\,\mu(dx)=1$, so $m$ is the density of the observations. It is also called the **marginal likelihood** or **evidence** at the recorded data. On points with $0<m(x)<\infty$, define

$$
\Pi(C\mid x)=\frac{\int_C f_\theta(x)\,\Pi(d\theta)}{m(x)}.
$$

::: theorem Why this is a conditional probability
For every measurable parameter event $C$ and data event $D$, the proposed distribution satisfies

$$
\int_D\Pi(C\mid x)m(x)\,\mu(dx)=\int_C\!\int_D f_\theta(x)\,\mu(dx)\,\Pi(d\theta)=P(\Theta\in C,X\in D).
$$
:::

**Proof.** Outside a set of predictive probability zero the denominator is finite and positive. There it cancels. On the exceptional set choose any fixed probability law as a version. Exchanging the remaining nonnegative integrals proves the identity. These are the [conditional expectation tests](../measure-probability/module_04_EN.html#existence) for the indicator of $C$. We can condition on a recorded continuous value even though its singleton has probability zero. The identity specifies the conditional law up to predictive null sets.

If the prior has density $\pi(\theta)$, the posterior density is proportional to $f_\theta(x)\pi(\theta)$ as a function of $\theta$. This is the source of the rule to multiply a prior by a likelihood. A set assigned zero prior probability retains zero posterior probability wherever this formula applies. The model cannot discover an excluded setting by ordinary updating.

## Updating one record at a time {#sequence}

For observations $x_1,x_2$, factor their joint density given $\theta$ into $f_\theta(x_1)f_\theta(x_2\mid x_1)$. Updating the prior using the first observation and then multiplying by the second conditional likelihood gives the same posterior as one joint update. The first normaliser is constant in $\theta$ and cancels in the next step. Conditional independence permits the shorter second factor $f_\theta(x_2)$.

The items within one batch are independent **given the setting**. Before conditioning, two defect indicators $X_1,X_2$ have covariance $E[p_H^2]-E[p_H]^2=\operatorname{Var}(p_H)>0$ under the joint model. They share the same hidden setting. Using the marginal defect probability as if it were fixed at every step would miss this dependence.

::: compute A sequence with two defects
Track the posterior probability of setting B through ten observations. Compare the result with the update from the count and change the order of the records.
```python
from fractions import Fraction as F
from math import comb

pa, pb = F(1, 20), F(1, 5)
data = [0, 0, 1, 0, 0, 0, 0, 1, 0, 0]
def update(seq):
    odds = F(1, 3)
    path = []
    for x in seq:
        odds *= pb/pa if x else (1-pb)/(1-pa)
        path.append(odds/(1+odds))
    return path

def mass(p):
    k, n = sum(data), len(data)
    return comb(n, k)*p**k*(1-p)**(n-k)

whole = mass(pb)/(3*mass(pa)+mass(pb))
for seq in (data, sorted(data, reverse=True)):
    path = update(seq)
    print(" ".join(f"{float(x):.3f}" for x in path))
    assert path[-1] == whole
print(f"{float(whole):.6f}")
```
```output
0.219 0.191 0.486 0.443 0.401 0.361 0.322 0.655 0.616 0.574
0.571 0.842 0.818 0.791 0.761 0.728 0.693 0.655 0.616 0.574
0.574241
```
The sequences lead to different intermediate assessments and identical final probabilities. In this model the count is [sufficient](../statistical-inference/module_02_EN.html#sufficient). If the line can switch settings midway through a batch, the order may provide important evidence.
:::

## What if a report was selected? {#selection}

Suppose the workshop first chooses the setting with the given prior weights and **then**, within that setting, randomly selects one ten-item report among reports known to contain at least one defect. This design samples a truncated binomial law. For $k\ge1$,

$$
P(K=k\mid H=h,K\ge1)=\frac{\binom{10}{k}p_h^k(1-p_h)^{10-k}}{1-(1-p_h)^{10}}.
$$

The denominator depends on the setting. The Bayes factor for two defects is now multiplied by $[1-(1-p_A)^{10}]/[1-(1-p_B)^{10}]$. Drawing a random batch first and observing its count of two already implies at least one defect. Repeating that fact adds no evidence. A third design draws from a pooled archive of all nonzero batches. Its setting weights among selected reports are proportional to $P(H=h)[1-(1-p_h)^{10}]$, which cancel the truncation denominators. The same displayed count can arise under distinct selection mechanisms.

## Exercises {#exercises}

:::: exercise What are the prior predictive chances of a quiet inspection? {#ex-1-1} ★
Calculate the probability of zero defects in ten inspections under the original two-setting mixture. Compare it with using the average defect probability as a constant.
::: solution
The mixture gives $(3/4)(0.95)^{10}+(1/4)(0.80)^{10}\approx0.4759$. The constant model gives $(1-0.0875)^{10}\approx0.4002$. The convex function $(1-p)^{10}$ has a larger mean under the mixture than its value at the mean probability.
```check
rounds(3*Rational(19,20)**10/4+Rational(4,5)**10/4,"0.4759")
rounds((1-Rational(875,10000))**10,"0.4002")
```
:::
::::

:::: exercise Recompute the selected-report posterior {#ex-1-2} ★★
Under selection within each setting, compute the posterior probability of $B$ for a report of two defects.
::: solution
The odds are $(1/3)\,16(16/19)^8(1-0.95^{10})/(1-0.80^{10})$. Converting to probability gives about $0.3775$. A positive count becomes less surprising within the low-defect setting after selecting a positive report.
```check
new_odds_=odds_*(1-Rational(19,20)**10)/(1-Rational(4,5)**10)
rounds(new_odds_/(1+new_odds_),"0.3775")
```
:::
::::

:::: exercise Stopping at a second defect {#ex-1-3} ★★★
An inspector observes independent items under one setting until the second defect. Only the total number of inspections is recorded. For a total of ten, compare the posterior setting odds with the fixed-sample result.
::: solution
A second defect on item ten requires one defect in the first nine followed by a defect. The probability is $9p^2(1-p)^8$. For two defects in a fixed ten the probability is $45p^2(1-p)^8$. The ratio $1/5$ does not depend on the setting, so with the same prior the posterior is unchanged. This conclusion uses the actual stopping and reporting rules.
```check
same(binomial(9,1)/binomial(10,2),Rational(1,5))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which distribution averages the sampling model before observing a batch?
- [x] Prior predictive
- [ ] Posterior
- [ ] Conditional sampling model at a fixed setting
> Integrating the likelihood against the prior gives the prior predictive density.

? What converts a Bayes factor into posterior odds?
- [ ] Sample size
- [ ] The posterior mean
- [x] Multiplication by prior odds in the same direction
> The numerator model must be the same throughout the odds identity.

? When does the order of the ten records carry no extra information about the setting?
- [ ] When the setting can change after every defect
- [x] When the records are conditionally independent with one fixed common probability
- [ ] Whenever there are ten observations
> The likelihood then factors through the defect count.
```
