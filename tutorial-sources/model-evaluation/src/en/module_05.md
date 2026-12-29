---
title: Does a score of 0.75 mean three in four?
part: 2
minutes: 55
needs: Fractions, squares and the rankings from Module 3
lead: A supplier offers to make every prediction more confident while keeping the queue order. Check whether those new numbers deserve to be called probabilities.
goals:
  - Compare forecast groups with observed frequencies
  - Compute the binary Brier score
  - Explain the limits of a small calibration table
---

## Read a probability as a repeated claim {#groups}

For requests assigned probability $p$, a calibrated forecaster should see a fraction $p$ of missing titles in the population. With continuous scores there may be few repeated values. Group nearby forecasts using intervals chosen in advance, then compare the mean prediction within each group with its observed event fraction. Report the count in each group.

Here each of two scores occurs four times. In the low group one title is missing. In the high group three are missing. Model A assigns 0.25 and 0.75. Model B assigns zero and one to the same groups. Both put every high case ahead of every low one and keep exactly the same ties.

## Score the probabilities directly {#score}

The binary **Brier score** here is the mean of $(p-y)^2$ over requests with labels $y\in\{0,1\}$. Smaller is better. Confident errors cost more than hesitant ones. Predicting exactly one for a present title contributes one to the sum.

::: compute Compare the forecasts with a constant baseline
```python
labels = [1,0,0,0, 1,1,1,0]
def evaluate(low,high):
    pred = [low]*4 + [high]*4
    groups = []
    for p in sorted(set(pred)):
        ys = [y for q,y in zip(pred,labels) if p == q]
        groups.append((p,len(ys),sum(ys)/len(ys)))
    score = sum((p-y)**2 for p,y in zip(pred,labels))/len(labels)
    print(groups, score)

evaluate(0.25,0.75)
evaluate(0,1)
evaluate(0.5,0.5)
```
```output
[(0.25, 4, 0.25), (0.75, 4, 0.75)] 0.1875
[(0, 4, 0.25), (1, 4, 0.75)] 0.25
[(0.5, 8, 0.5)] 0.25
```
A improves on both B and a constant forecast of 0.5. The constant also matches the observed frequency in its only group. It cannot distinguish requests. Even perfect agreement in this sample leaves substantial uncertainty about the next batch.
:::

## Why does honest forecasting help? {#why}

For a fixed request type with true chance $q$, expected squared loss is $q(1-p)^2+(1-q)p^2=q(1-q)+(p-q)^2$. The first term cannot be changed by the forecast. The second vanishes only at $p=q$. This argument concerns expected loss. Fitting a separate value to each observed outcome would give zero training loss and no rule for new cases.

## Exercises {#exercises}

:::: exercise One confident error {#ex-5-1} ★
For a high-group case with label zero, what does A contribute before averaging?
::: solution
$0.75^2=0.5625$. B contributes one.
```check
same(0.75**2,0.5625)
```
:::
::::

:::: exercise Same order {#ex-5-2} ★★
Why does ROC area fail to separate A and B?
::: solution nocheck
Every positive-negative comparison, including ties, has the same outcome on both scales. The score differences matter to squared error.
:::
::::

:::: exercise Hide a discrepancy {#ex-5-3} ★★★
Merge both of B’s groups. What can a single row conceal?
::: solution nocheck
Both mean prediction and observed rate are 0.5. The low group underpredicts by 0.25 and the high group overpredicts by 0.25. These cancel in the merged row.
:::
::::

## Check yourself {#quiz}

```quiz
? What belongs in a calibration table?
- [ ] Only the number of correct decisions
- [ ] Only pairwise ranks
- [x] Mean prediction, event rate and count per group
> Group size matters when interpreting a frequency.

? Which value minimises expected squared loss?
- [ ] The most frequent class label
- [x] The true event probability
- [ ] The chosen decision threshold
> Any deviation adds its square.

? What has eight-case agreement established?
- [x] Agreement on these observed groups
- [ ] Exact calibration for all future requests
- [ ] Equal costs at all thresholds
> Small groups can change appreciably with one more case.
```
