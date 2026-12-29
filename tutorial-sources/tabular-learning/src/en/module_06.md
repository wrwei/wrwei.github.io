---
title: Can tomorrow's file change today's neighbour?
part: 3
minutes: 65
needs: Range scaling, nearest neighbours and medians
lead: An export loses one file size. Tomorrow a large file arrives. Fit a complete transformation and expose a leak that uses no future labels.
goals:
  - Separate fitted state from transformation
  - Handle missing numerical features consistently
  - Rebuild the entire predictor inside each validation split
---

## Learn the transformation once {#fit}

Suppose job E's file size is lost in this copy of the six records. Keep its five sheets and 14 minutes. Fit a simple imputer on the observed training sizes 100, 400, 450, 800 and 1000. The median 450 replaces missing sizes in training and on later queries. Then fit the two ranges on the completed training rows. Here the median lies inside the observed range, so imputation preserves its endpoints.

Call the imputer, scaling and learner together a **pipeline**. Store the fill value, ranges and training rows for the neighbour model. A query with no reported file size is processed with the same fill value. Missingness could reflect a different submission tool. Compare errors separately for those jobs before trusting a common rule.

## A future row changes the ruler {#leak}

We quote one job at a time and promise to freeze the model for a week. The first query is three sheets and 400 kB. A later file is four sheets and 10,000 kB. For diagnosis only, let that future file influence the preprocessing while keeping every training target fixed.

::: compute Compare two fits on exactly the same query
```python
from statistics import median
from fractions import Fraction as F

jobs = [(1,400,6), (2,100,8), (3,1000,7),
        (4,450,15), (5,None,14), (6,800,16)]

def fit_transform_parameters(features):
    observed = [b for s,b in features if b is not None]
    if not observed:
        raise ValueError('no observed file sizes')
    sheets = [s for s,b in features]
    return (median(observed), max(sheets)-min(sheets),
            max(observed)-min(observed))

def fit(rows):
    rows = tuple(rows)
    params = fit_transform_parameters([(s,b) for s,b,y in rows])
    return rows, params

def nearest(state, query):
    rows, (fill, width, size) = state
    def transform(s,b):
        return (s, fill if b is None else b)
    def dist(row):
        return sum((F(x-y)/r)**2 for x,y,r in zip(
            transform(*row[:2]), transform(*query), (width,size)) if r)
    return min(enumerate(rows), key=lambda entry: (dist(entry[1]), entry[0]))

clean = fit(jobs)
features = [(s,b) for s,b,y in jobs]
leaked = (clean[0], fit_transform_parameters(features + [(4,10000)]))
for state in (clean, leaked):
    pos, row = nearest(state, (3,400))
    print(state[1], 'job', 'ABCDEF'[pos], 'prediction', row[2])
assert nearest(clean, (5,None))[0] == 4
assert nearest(fit(jobs[:3]), (3,400))[1] == jobs[1]
```
```output
(450, 5, 900) job D prediction 15
(625.0, 5, 9900) job C prediction 7
```
Each fitted state stores the eligible neighbours and the preprocessing parameters. The deliberate leak changes only those parameters. The clean geometry selects D. Extending the size range from 900 to 9,900 moves C's squared distance down to $(600/9900)^2$, below D's sheet term $1/25$. C wins even though the later job was never itself a neighbour. The median changed too, but neither C nor D needs filling. The direction of a score change cannot tell us whether the procedure was valid.
:::

## Make the comparison reproducible {#folds}

In a rolling rehearsal first train on week one and validate on week two. Next, train through week two and validate on week three. In the third round include week three in training and predict week four. Recompute the median, both ranges and the stored neighbours at each origin. In the final assertion, fitting on A, B and C alone gives B as the nearest neighbour. D cannot enter that search. Compare candidate neighbourhood sizes on the same validation jobs. When the choice is locked, refit on all available development rows. Keep the final test week out of every fit. For dependent jobs and split design continue with [model evaluation](../model-evaluation/index.html).

## Exercises {#exercises}

:::: exercise A missing size {#ex-6-1} ★
Explain the assertion for a five-sheet query with no size.
::: solution
The query and E both become $(5,450)$. Their distance is zero. E is the fifth row, at zero-based position four.
```check
same((5-5)**2+(450-450)**2,0)
```
:::
::::

:::: exercise Quantify the leak {#ex-6-2} ★★
What is the new fill value when the large file enters the fit? What would happen if all training sizes were missing?
::: solution
The six observed values have middle pair 450 and 800, so the fill becomes 625. With none observed the lab stops. One alternative is to fit a sheet-only rule for that fold and document the fallback in advance.
```check
same((450+800)/2,625)
```
:::
::::

:::: exercise A new template {#ex-6-3} ★★★
The club adds a template name. Explain a problem with coding three names as 1, 2 and 3 in this distance. Design a policy for unseen names.
::: solution nocheck
Those codes place two names twice as far apart as an adjacent pair without evidence. Fit a vocabulary on training names, map unseen ones to a reserved category and use one binary column per category. Give every column in this one-hot block a fixed scale of one, including the reserved column. Its training range is zero, so applying the numerical scaling rule would discard it. With all columns retained, any two distinct categories differ in two coordinates and contribute two to the squared distance before weighting. Choose the weight of this block on validation jobs. Monitor unknowns because the encoding merges them.
:::
::::

## Check yourself {#quiz}

```quiz
? Which quantities belong to the fitted state?
- [x] Training median and ranges
- [ ] Next week's largest file
- [ ] Test outcomes
> The frozen predictor must be usable before those later jobs arrive.

? Why did C move closer?
- [ ] Its duration changed
- [x] The size denominator increased
- [ ] Its sheets changed
> A larger denominator shrinks the scaled difference.

? What should happen when the training window expands?
- [ ] Scale on the final test week
- [ ] Reuse all future ranges
- [x] Refit preprocessing on the expanded training window
> The model may now learn from the additional historical jobs.
```
