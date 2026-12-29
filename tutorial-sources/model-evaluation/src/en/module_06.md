---
title: How many errors never reach the desk?
part: 3
minutes: 65
needs: The missing labels in Module 1 and combinations
lead: Staff have time to audit only one in ten automatic lookups. Use the sampling plan to estimate missed titles and assess a day with no observed errors.
goals:
  - Estimate a total under unequal sampling rates
  - Distinguish a count estimate from a ratio estimate
  - Calculate the chance of missing every error in a finite batch
---

## Freeze the population {#design}

In a new batch the library sends 100 requests to staff and 900 to automatic lookup. Inspect all 100 referrals. Sixty are missing titles. Before seeing the remaining labels, select 90 distinct automatic requests uniformly without replacement. Two are missing. Each automatic request had inclusion probability $90/900=0.1$. Each referral had inclusion probability one.

If a missed title is sampled, give it weight ten. Otherwise it contributes zero. For each actual miss the expected contribution is $0.1(10)=1$. Adding across misses gives an unbiased estimate of the total missed in this fixed batch. The estimated count here is twenty. A convenient sample of the first ninety requests lacks this justification.

## Restore the correct weights {#ratio}

Dividing 60 by 62 counts all known hits but only sampled misses. Using estimated totals gives recall $60/(60+20)=0.75$. Report it as an estimate. An unbiased denominator estimate does not generally make its reciprocal unbiased. Precision here is known exactly for the referrals, because all were inspected.

::: compute Estimate recall and examine a possible zero-error audit
```python
from math import comb
from fractions import Fraction

N, n = 900, 90
missed = Fraction(2*N,n)
print(missed, 60/(60+missed))

def zero(m):
    return Fraction(comb(N-m,n),comb(N,n))

for m in (0,10,20,27,28):
    print(m,round(float(zero(m)),4))
print(max(m for m in range(N+1) if zero(m) >= Fraction(1,20)))
```
```output
20 3/4
0 1.0
10 0.3467
20 0.1187
27 0.0556
28 0.0499
27
```
The second calculation asks a different question. If the population contains $m$ misses, how often would a sample find **none**? All samples are equally likely. Exactly $\binom{900-m}{90}$ contain only correct automatic lookups, out of $\binom{900}{90}$ possible samples.
:::

## Interpret an empty error log {#zero}

Suppose tomorrow has the same counts and sampling plan but zero sampled misses. With 28 or more actual misses this result has probability below 5%. A predeclared test can reject those counts at that level. This is a statement about sampling with a fixed count. It gives no probability distribution for tomorrow’s unknown number of errors. The calculation for zero does not apply to today’s sample of two.

## Exercises {#exercises}

:::: exercise Known precision {#ex-6-1} ★
What is precision for the referred requests?
::: solution
$60/100=0.6$. No weighting is needed within this fully inspected group.
```check
same(60/100,0.6)
```
:::
::::

:::: exercise Double the sample {#ex-6-2} ★★
What if 180 automatic requests were drawn uniformly and four misses were found?
::: solution nocheck
The inclusion probability is 0.2. Each sampled miss represents five, giving the same estimate of twenty.
:::
::::

:::: exercise Skip the busiest hour {#ex-6-3} ★★★
A script samples only morning requests. Can inverse weights recover the day’s total without further assumptions?
::: solution nocheck
No. Afternoon requests have zero inclusion probability. Sample both periods or explicitly narrow the claim to the morning.
:::
::::

## Check yourself {#quiz}

```quiz
? Which group needs a weight of ten?
- [x] Sampled automatic lookups
- [ ] All referrals
- [ ] Only correctly referred titles
> The inverse sampling fraction is ten.

? What does the denominator in the zero calculation count?
- [ ] Only samples with an error
- [ ] All sequences of repeated draws
- [x] All possible samples of size 90
> The sample is an unordered subset.

? Why is the estimated recall uncertain?
- [ ] The referral count was sampled.
- [x] Only some automatic outcomes were observed.
- [ ] The sample size is unknown.
> Misses are estimated from the sample.
```
