---
title: Minutes or a long-job flag?
part: 1
minutes: 45
needs: Averages, squares and Python lists
lead: A games club prints prototype cards. At submission, the organiser wants a duration estimate and a warning about long jobs. Build the simplest defensible predictor for each.
goals:
  - Define a prediction time and a row of evidence
  - Derive a constant predictor for squared loss
  - Explain why predicting a class changes the baseline
---

## Freeze the information at submission {#row}

One row describes one completed print job at the fictional club. Each used the same printer and paper. At submission the file tells us the sheet count and size in kilobytes (kB). After printing we learn the **target**, minutes from the start of printing to completion. Queueing before the start is outside this target. The letters identify records and never enter a distance or a split.

| Job | Sheets | kB | Minutes |
| --- | --- | --- | --- |
| A | 1 | 400 | 6 |
| B | 2 | 100 | 8 |
| C | 3 | 1000 | 7 |
| D | 4 | 450 | 15 |
| E | 5 | 200 | 14 |
| F | 6 | 800 | 16 |

In **supervised learning** we use rows with known outcomes to choose a rule for new rows. The available inputs are features. Predicting minutes is regression. Predicting whether a job lasts at least 15 minutes is binary classification. D and F are positive. If someone exports a column called “total ink used” from the completion log, exclude it even if it predicts perfectly. It is unavailable at the instant of prediction.

## A baseline with a reason {#constant}

Give each job equal weight. For a constant $c$ the sum of squared errors is $\sum_i(y_i-c)^2$. Insert the sample mean $\bar y$ and expand. The cross term vanishes because deviations from the mean sum to zero.

$$
\sum_i(y_i-c)^2=\sum_i(y_i-\bar y)^2+n(c-\bar y)^2.
$$

For $n>0$ the unique minimum occurs at the mean. If the loss is one per wrong class, the best constant class is the most frequent one, with either choice allowed in a tie. The fraction of positives is a third possible output, useful when we want a score.

::: compute Price two kinds of mistake
```python
from statistics import mean

minutes = [6, 8, 7, 15, 14, 16]
long = [int(y >= 15) for y in minutes]
for c in (10, mean(minutes), 12):
    print(c, sum((y-c)**2 for y in minutes))
for label in (0, 1):
    print('class', label, 'errors', sum(y != label for y in long))
print('long share', round(mean(long), 3))
assert sum(minutes) == 66 and sum(long) == 2
```
```output
10 106
11 100
12 106
class 0 errors 2
class 1 errors 4
long share 0.333
```
A one-minute move away from 11 adds six squared minutes. Always predicting short misses two jobs. Notice that a job of exactly 15 minutes counts as long. Both calculations describe the fitting rows. Reserve later jobs before claiming a performance improvement.
:::

## Do the answers agree? {#meaning}

Consider three more durations of 8, 9 and 31 minutes. Their mean is 16 even though two are short. Thresholding the mean would predict long. For a warning evaluated by counting errors the majority predicts short. Ask which loss the organiser actually wants before turning a duration into a warning.

## Exercises {#exercises}

:::: exercise A different quote {#ex-1-1} ★
What is the squared error sum for a fixed 13 minutes?
::: solution
The best sum is 100. Moving two minutes adds six times four, giving 124.
```check
same(100+6*(13-11)**2,124)
```
:::
::::

:::: exercise A costly missed warning {#ex-1-2} ★★
A missed long job costs three points and a false warning costs one. Which constant warning wins?
::: solution
Always short costs six and always long costs four. Choose long under this rule. The labels have not changed.
```check
same(min(2*3,4),4)
```
:::
::::

:::: exercise Repeated snapshots {#ex-1-3} ★★★
F appears four times because a progress log repeats its final duration. What mean would the export produce? Repair the unit of analysis.
::: solution
Three extra copies add 48 to the total and three to the count. The result is $114/9$, about 12.67. Group by job ID, check the outcomes agree and retain one submission snapshot and one outcome per job. Equal durations alone do not identify duplicates.
```check
same(66+3*16,114)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which input is available at prediction time?
- [ ] Final ink consumption
- [x] Submitted file size
- [ ] Actual finish time
> A feature must be obtainable when the organiser asks.

? Which constant minimises squared error?
- [x] Mean duration
- [ ] Most frequent class
- [ ] Longest duration
> Moving away from the mean adds a positive squared term.

? Which claim follows from two missed warnings on these six rows?
- [ ] Exactly one third of future jobs will be long
- [ ] The printer needs replacing
- [x] The constant short rule makes two training errors
> Future jobs still need an independent check.
```
