---
title: Sample possible mornings without losing the evidence
part: 2
minutes: 65
needs: The exact rain posterior from Module 4 and Python loops
lead: Imagine extending the fair model until its intermediate tables no longer fit in memory. Test two sampling methods while the original network still gives us an exact answer for comparison.
goals:
  - Generate independent samples from a Bayesian network
  - Implement rejection sampling and likelihood weighting
  - Diagnose rare evidence and concentrated weights separately
---

## Count compatible simulations {#target}

For umbrellas and wet stones, [Module 4](module_04_EN.html) gave $P(r\mid u,w)=134/149$. Hide this number until the code is ready. To draw one possible morning, visit parents before children. Draw rain and the sprinkler from their independent priors, then draw an umbrella report from the rain row and wetness from the row for both parents. The microphone has no observed descendants and is irrelevant to this query, so omit it.

**Rejection sampling** keeps only draws with both observed values. Among the retained draws, count the fraction with rain. Each draw survives with probability 0.149. With 20,000 independent attempts the expected number retained is 2,980. Zero matches would leave the estimate undefined. A larger model can have many possible explanations yet almost no matches to a long list of observations.

## Give each pair of parents a weight {#weights}

In **likelihood weighting**, draw the same two hidden roots and fix the observed values. Give the draw weight $L=P(u\mid R)P(w\mid R,S)$. This is its conditional chance of surviving rejection. The proposal already samples the roots at their prior rates. Multiplying those priors into the weight again would count them twice.

| Rain | Sprinkler | Draw probability | Weight |
| --- | --- | --- | --- |
| 0 | 0 | 0.60 | 0.005 |
| 0 | 1 | 0.20 | 0.060 |
| 1 | 0 | 0.15 | 0.640 |
| 1 | 1 | 0.05 | 0.760 |

Divide the sum of rainy weights by the sum of all weights. Why does this target the right probability? Averaging $L$ under the prior sums the joint masses of the evidence to 0.149. Averaging $RL$ sums just the rainy masses to 0.134. With independent draws the two sample averages converge to those expectations, and the denominator limit is positive. A ratio from a finite run can still be biased.

## Make the record rarer without changing the answer {#rare}

A clerk independently tags each record with probability $q>0$. Now condition on a tag as well. Rejection retains a fraction $0.149q$ on average. In weighting every weight acquires the same factor $q$, which cancels. A real query planner could simply discard this irrelevant observation. We leave it in the rejection test to isolate the cost of matching it.

::: compute Compare both estimators on the same draws
```python
from random import Random

gate = [10, 80]
wet = [[5, 60], [80, 95]]

def compare(n, seed, rate):
    if n <= 0 or not 0 < rate <= 1:
        raise ValueError("Need draws and a possible tag")
    draw = Random(seed).random
    kept = hits = total = rainy = squared = 0
    for _ in range(n):
        r, s = draw() < 0.2, draw() < 0.25
        u, w = draw() < gate[r]/100, draw() < wet[r][s]/100
        tagged = draw() < rate
        if u and w and tagged:
            kept += 1
            hits += r
        weight = gate[r]*wet[r][s]
        total += weight
        rainy += r*weight
        squared += weight**2
    reject = f"{hits/kept:.4f}" if kept else "empty"
    print(seed, rate, kept, reject, f"{rainy/total:.4f}",
          round(total**2/squared))

print(f"{134/149:.4f}")
for seed in (14, 27):
    for rate in (1, 0.01):
        compare(20000, seed, rate)
```
```output
0.8993
14 1 2987 0.8989 0.8987 4874
14 0.01 29 0.8966 0.8987 4874
27 1 2943 0.9093 0.8988 4884
27 0.01 29 0.9655 0.8988 4884
```
Read each row as seed, tag rate, retained count, rejection estimate, weighted estimate and a weight diagnostic. Integer percentages multiply all weights by 10,000, which also cancels. Both rare runs keep 29 records. One gets close to the exact answer by chance, while the other gives 0.9655. Reusing a seed pairs the draws for the two tag rates. Use different seeds to study variation.
:::

## Inspect the concentration of weights {#diagnosis}

The final column is the rounded effective sample size heuristic $(\sum_i L_i)^2/\sum_i L_i^2$. It equals the number of draws for equal positive weights and approaches one when a single weight dominates. It gives no error guarantee for a particular query. Even apparently balanced weights can miss an important region entirely. Inspect repeated runs and check a smaller network exactly. See [Elvira, Martino and Robert on effective sample size](https://arxiv.org/abs/1809.04129) for limitations.

## Exercises {#exercises}

:::: exercise Expected matches {#ex-5-1} ★
How many of 20,000 draws should match on average if the tag rate is 1%?
::: solution
Independence gives $20000(0.149)(0.01)=29.8$. A fractional expectation is compatible with an integer count in every run.
```check
same(20000*Rational(149,1000)/100,Rational(298,10))
```
:::
::::

:::: exercise Two possible mornings {#ex-5-2} ★★
One draw has rain without the sprinkler. The other has the sprinkler without rain. Find their weighted rain estimate.
::: solution
The weights are 0.64 and 0.06. The estimate is $0.64/(0.64+0.06)=32/35$. Counting each once without weighting would give half.
```check
same(Rational(64,64+6),Rational(32,35))
```
:::
::::

:::: exercise The clerk changes the rule {#ex-5-3} ★★★
Suppose a tag is now twice as likely in rain as in dry weather, independently of the other variables given rain state. What posterior should a tagged record with both reports target?
::: solution
The common factor no longer accounts for the whole tag likelihood. Multiply the rain mass by two relative to the dry mass to obtain $268/(268+15)=268/283$. Dropping the tag would change the target.
```check
same(Rational(2*134,2*134+15),Rational(268,283))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which values are sampled in the weighting method here?
- [ ] Both observed reports only
- [ ] The final posterior itself
- [x] Rain and sprinkler states
> Both hidden variables are roots. The observations enter through likelihoods.

? No draws survive rejection. Which estimate is justified?
- [ ] Rain has probability zero.
- [x] The ratio is undefined.
- [ ] Rain has probability one.
> The denominator is the number retained.

? Four draws have equal positive weights. What does the weight diagnostic report?
- [x] 4
- [ ] 1
- [ ] 16
> The common scale cancels, leaving sixteen divided by four.
```
