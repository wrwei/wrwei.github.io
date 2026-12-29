---
title: How much does one missing job matter?
part: 2
minutes: 60
needs: Decision stumps, fractions and sampling with replacement
lead: Remove the only four-sheet example and a nearby prediction jumps across a split. Average several refitted trees and inspect the disagreement that remains.
goals:
  - Distinguish resampling rows from perturbing predictions
  - Combine regression predictions and class votes
  - Identify which models can give an out-of-bag prediction
---

## Learn from perturbed tables {#draw}

In **bagging**, fit separate predictors to bootstrap samples and aggregate their outputs. For a sample of six jobs draw six times independently with replacement, each original row equally likely on every draw. Duplicates act as repeated weight. Keep features and target together. Sampling columns independently would create fictitious jobs.

The first recorded draw is A, B, B, D, E, F. C is absent and the first three durations average $22/3$. The gap between two and four sheets now has midpoint 3. Asking about four sheets still leads right. In the second draw D is absent and the gap runs from three to five. At the new midpoint 4, equality leads left.

## Average after fitting {#aggregate}

Replay three possible draws, written in sorted order for inspection. They illustrate the calculation. To run a larger experiment, replace each string with six independent choices from the job IDs and record the draws. Include a constant fallback when all sampled sheet counts coincide.

::: compute Refit a stump for each draw
```python
from fractions import Fraction as F

jobs = dict(zip('ABCDEF', enumerate([6,8,7,15,14,16], 1)))

def centre(group):
    return F(sum(group), len(group))

def fit(ids):
    rows = [jobs[i] for i in ids]
    xs = sorted({x for x,y in rows})
    ys = [y for x,y in rows]
    m = centre(ys)
    best = sum((y-m)**2 for y in ys)
    model = (None, m, m)
    for a,b in zip(xs,xs[1:]):
        t = F(a+b,2)
        u = centre([y for x,y in rows if x <= t])
        v = centre([y for x,y in rows if x > t])
        cost = sum((y-(u if x <= t else v))**2 for x,y in rows)
        if cost < best:
            best, model = cost, (t,u,v)
    return model

draws = ['ABBDEF', 'AABCEF', 'AABDDF']
votes, omitted = [], []
for ids in draws:
    t,u,v = fit(ids)
    y = u if t is None or 4 <= t else v
    print(ids, str(t), str(y))
    votes.append(y)
    if 'D' not in ids:
        omitted.append(y)
out_of_bag = centre(omitted) if omitted else None
print('bag', str(centre(votes)), 'out of bag', str(out_of_bag))
assert fit('AAAAAA') == (None, 6, 6)
```
```output
ABBDEF 3 15
AABCEF 4 27/4
AABDDF 3 46/3
bag 445/36 out of bag 27/4
```
For a new four-sheet job the average is $(15+27/4+46/3)/3=445/36$, about 12.36 minutes. For a check on training job D itself, use only fits whose draw omitted D. This **out-of-bag** estimate uses a single model here. Some rows, including A, have no such prediction. If every draw contains D, the program reports `None` for D as well. Exclude unavailable predictions from the error calculation. Report coverage before summarising errors.
:::

## When averaging helps {#agreement}

Write the mean prediction as $m$. Applying the squared error identity to the predictions gives average individual loss against a common truth $y$ equal to $(m-y)^2$ plus the mean squared deviation around $m$. Diversity creates a saving relative to the average individual loss. A shared bias remains. The ensemble can still lose to its best member. For class predictions specify whether to combine hard votes or average scores before deciding.

## Exercises {#exercises}

:::: exercise Predict D without D {#ex-5-1} ★
What is the absolute error of the out-of-bag estimate for D?
::: solution
Only the second draw qualifies. The left mean is $27/4$ and D actually took 15. The absolute error is 8.25 minutes.
```check
same(15-27/4,8.25)
```
:::
::::

:::: exercise Missing a row {#ex-5-2} ★★
Find the chance a specified job is absent from one random draw of six and the expected number of distinct jobs.
::: solution
Each pick misses it with probability $5/6$. Independence gives $(5/6)^6$. Sum the six inclusion probabilities to obtain $6(1-(5/6)^6)$, about 3.99. The inclusion indicators need not be independent.
```check
same(round(6*(1-(5/6)**6),2),3.99)
```
:::
::::

:::: exercise Two kinds of vote {#ex-5-3} ★★★
Three classifiers score long jobs at 0.51, 0.51 and 0.03 for the same query. Use a cutoff of 0.5. Can the aggregation order reverse the decision?
::: solution
Thresholding first yields two positive votes and one negative. The mean score is 0.35, giving a negative decision. The first rule discards the strength of each score. Compare both rules on validation data before choosing.
```check
same((51+51+3)/3,35)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What stays together on each draw?
- [ ] All jobs of one class
- [x] A job's features and target
- [ ] All six job IDs
> Resample complete rows.

? What if every draw contains A?
- [x] No out-of-bag estimate for A
- [ ] A has zero error
- [ ] Every tree is identical
> Every fitted tree has seen A.

? What persists if every tree overpredicts by two minutes?
- [ ] Errors cancel
- [ ] The mean doubles the error
- [x] The mean also overpredicts by two
> Averaging preserves a common offset.
```
