---
title: When should a warning interrupt?
part: 2
minutes: 55
needs: Conditional fractions and counts in a table
lead: A sensor flags nearly every case missing a disc. Most of its warnings interrupt a perfectly ordinary return. Both observations can be true.
goals:
  - Build a table of hits, misses and false alarms
  - Distinguish sensitivity from the fraction of warnings that are correct
  - Compare two thresholds using explicit consequences
---

## Start with the actual condition {#rates}

A kiosk estimates whether an inserted case is missing a disc. A librarian independently opens every case in a trial, including those that raised no warning. Treat that inspection as the reference. A warning on an incomplete case is a **hit**. Silence on that case is a **miss**. A warning on a complete case is a **false alarm**.

| Reference | Warn | Stay silent | Total |
| --- | --- | --- | --- |
| Missing | 18 | 2 | 20 |
| Complete | 49 | 931 | 980 |

**Sensitivity** is $18/20=0.90$. The false alarm rate among complete cases is $49/980=0.05$. A librarian facing a warning asks a different question. Only $18/67$ of warnings identify a missing disc. Conditioning on the warning changes the denominator.

## Price the consequences {#threshold}

Compare the current setting with a stricter one giving 14 hits and 10 false alarms on the same cases. Suppose each interruption costs one unit of staff time, including a correct warning. Each missed case adds a later search costing $c$ units. Ignore other differences. The total is warnings plus $c$ times misses. These units express a local decision model.

::: compute Locate the switch in preference
```python
def burden(hits, false, cost):
    assert 0 <= hits <= 20 and 0 <= false <= 980
    return hits + false + cost*(20-hits)

for c in (5,10,11,20):
    print(c, burden(18,49,c), burden(14,10,c))
assert 67 + 2*10.75 == 24 + 6*10.75
```
```output
5 77 54
10 87 84
11 89 90
20 107 144
```
Equating $67+2c$ with $24+6c$ gives $c=43/4$. Above that value the four extra misses outweigh the 43 interruptions saved. A change in the mix of returns can also change the decision.
:::

::: widget name=warning-mix
Keep sensitivity at 90% and the false alarm rate at 5%. At which slider setting do hits first outnumber false alarms in 1,000 returns?
:::

## A signal is only the first step {#response}

With 40 incomplete cases the model gives 36 hits and 48 false alarms. At 60 it gives 54 and 47. The slider moves in steps of twenty. Its first qualifying setting describes this grid of examples.

Ask whether the message identifies the case, explains the next action and allows correction. Observe how many warnings are noticed and acted upon. A detector trial alone cannot show that repeated alerts change attention. Checking only alerted cases also hides misses, making sensitivity impossible to estimate from that subset alone.

## Exercises {#exercises}

:::: exercise Count the quiet cases {#ex-3-1} ★
How many silent cases are incomplete? What fraction of silent cases does that represent?
::: solution
Two are incomplete among 933 silent cases. The fraction is $2/933$.
```check
same(931+2,933)
```
:::
::::

:::: exercise Change the mix {#ex-3-2} ★★
At the original rates, what happens if 100 of 1,000 cases are incomplete?
::: solution nocheck
Expect 90 hits and 45 false alarms. Two thirds of warnings now correspond to missing discs. The calculation assumes both conditional rates transfer.
:::
::::

:::: exercise Include a hard constraint {#ex-3-3} ★★★
The desk can handle 30 alerts per batch and permits at most three missed cases on this trial. Which setting qualifies?
::: solution nocheck
Neither. The current setting exceeds the alert limit. The stricter setting misses six cases. Ranking by total time cannot rescue an infeasible setting.
:::
::::

## Check yourself {#quiz}

```quiz
? Which denominator gives sensitivity?
- [x] All incomplete cases
- [ ] All warnings
- [ ] All complete cases
> It asks how many actual problems were detected.

? What does the stricter setting reduce here?
- [ ] Misses
- [ ] The number of missing discs in the batch
- [x] False alarms
> The underlying cases stay fixed.

? Why inspect some silent cases in a field study?
- [ ] To increase the number of recorded warnings
- [x] To look for misses
- [ ] To eliminate sampling uncertainty completely
> A representative sample can reveal problems outside the alert stream.
```
