---
title: How often could a pattern disappear?
part: 2
minutes: 60
needs: Conditional probability, unions and minimal cut sets
lead: A reviewer adds the probabilities of three cuts and calls the sum the loss probability. Locate the overlap and the missing conditions.
goals:
  - Calculate a conditional top-event probability
  - Bound a union when dependence is uncertain
  - Connect exposure, permission and consequence
---

## Make the conditioning visible {#assume}

**Risk** reasoning asks what can be lost, how consequential the loss is and how likely each scenario is. The club cares more about a unique mosaic than a missed turn. Keep these outcomes separate. A ranking of severity does not tell us how many missed turns equal one lost mosaic.

Retain the [fixed request](module_03_EN.html#top) with incomplete copy. Use invented probabilities to explore sensitivity. The shared event C has probability $c=0.02$. When C is absent, suppose A, B and D are independent and each has probability $q=0.10$. Then B must occur together with A or D. The conditional probability of at least one of A or D is $1-(1-q)^2$ and the top probability is

$$p_T=c+(1-c)q[1-(1-q)^2]=0.03862.$$

## Why the shortcut overcounts {#sum}

For the next calculation extend independence to all four basic events, assigning the same local probabilities even when C occurs. This treats A and B as potential local responses, including when a check is bypassed. The sum of cut probabilities is $c+q^2+q^2=0.04$. It counts ABD twice when C is absent and counts further overlaps when C occurs. Under any dependence, the sum of the **actual** cut probabilities bounds the union from above. Use the smaller of this sum and one. Computing those cut probabilities by multiplication still needs justification.

::: compute Sum disjoint rows of the truth table
```python
from itertools import product
from math import prod, isclose

q, c = 0.1, 0.02
p = 0
for bits in product((False, True), repeat=4):
    a, b, shared, d = bits
    weight = prod(v if bit else 1-v
                  for bit, v in zip(bits, (q, q, c, q)))
    if (a or shared or d) and (b or shared):
        p += weight
print('exact and sum', round(p, 6), round(c + 2*q*q, 6))
print('expected per 1000', round(1000 * 0.2 * p * 0.5, 3))
assert isclose(p, c + (1-c)*q*(1-(1-q)**2))
```
```output
exact and sum 0.03862 0.04
expected per 1000 3.862
```
Each row is a complete assignment. Two different assignments cannot both occur on the same request. That makes their probabilities additive even though cut sets overlap. The excess in the shortcut is $(1-c)q^3+2cq^2=0.00138$. The first term is the extra count for ABD without C. On requests with C, each of AB and BD contributes one extra count whenever it occurs.
:::

::: widget name=mosaic-cuts
Set local probability to zero. What risk remains on incomplete requests? Increase it again and compare the union with the sum of cuts under full independence of basic events.
:::

## Return to all handovers {#loss}

Suppose 20% of all requests lack a complete copy and, given false permission on those requests, half are cleared before correction. Assume this is the only path to L1. The expected count per 1,000 requests is $1000(0.2)p_T(0.5)=3.862$. Conditional multiplication follows the chain of events. The number is an average over repeated batches under these assumptions. Unknown behaviour of the facilitator warrants a range, alongside a separate account of L2.

## Exercises {#exercises}

:::: exercise No shared preview {#ex-4-1} ★
Set $c=0$ and retain independent locals with $q=0.1$. Compute the top probability.
::: solution
The result is $0.1(1-0.9^2)=0.019$. The two local cuts overlap on ABD with probability 0.001.
```check
rounds(0.1*(1-0.9**2),'0.019')
```
:::
::::

:::: exercise Dependence unknown {#ex-4-2} ★★
Only the three cut probabilities 0.02, 0.01 and 0.01 are known. Bound their union.
::: solution
It contains the largest cut event and cannot exceed the sum. Thus $0.02\le p_T\le0.04$. No independence is needed for these bounds.
```check
rounds(0.02+0.01+0.01,'0.04')
```
:::
::::

:::: exercise A changed response {#ex-4-3} ★★★
Suppose the conditional chance of pressing before correction ranges from 0.25 to 0.75. Give the expected loss range per 1,000 at the original top probability. What could invalidate it?
::: solution
Multiply $1000(0.2)(0.03862)$ by the endpoints to obtain 1.931 to 5.793. Another clearing route outside the panel would violate the single-path assumption.
```check
rounds(1000*0.2*0.03862*0.25,'1.931')
rounds(1000*0.2*0.03862*0.75,'5.793')
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which rows are disjoint?
- [ ] Cuts AB and BD
- [x] Distinct complete truth assignments
- [ ] Cuts C and AB
> A complete assignment fixes every input.

? What does 0.03862 describe?
- [x] False permission given incomplete copy
- [ ] Loss on all requests
- [ ] Missing a turn
> A press is still needed for the modelled loss.

? What can severity rank alone establish?
- [ ] An expected cost
- [ ] An exchange rate between losses
- [x] An ordering of consequences
> Ordinal labels carry no numerical spacing.
```
