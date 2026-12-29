---
title: How long until the sky moves again?
part: 2
minutes: 50
needs: Averages and cumulative proportions
lead: A six-minute repair can leave the gallery idle for half an hour. Choose which clock the maintenance team and the curator each need.
goals:
  - Define the restoration task and resources
  - Estimate a maintainability curve and a quantile
  - Separate active work from waiting and checks
---

## Start and stop the clock {#task}

For this study one trained volunteer has the standard recovery kit. Active repair time $X$ starts when the volunteer begins diagnosis and ends when the renderer is ready for a separate playback check. We define **maintainability** under these conditions through $M(t)=P(X\le t)$. If the gallery instead asks about service restoration, measure $D=W+X+V$ from the loss of service, including the wait $W$ and the playback check $V$. These phases do not overlap here.

A six-minute repair with 20 minutes of waiting and a four-minute check takes 30 minutes to restore. Calling either mean “MTTR” without spelling out the start and finish can give two teams different answers from identical observations.

## Sort the completed jobs {#sample}

For five completed jobs, estimate the probability of meeting a ten-minute deadline by counting durations at most ten. Define the empirical 80th percentile as the smallest time by which at least 80% have finished. That is the fourth ordered time here.

::: compute Compare the two clocks in minutes
```python
from math import ceil
from statistics import mean

jobs = [(2, 4, 2), (1, 6, 2), (20, 6, 4), (3, 8, 2), (4, 16, 2)]
active = [x for w, x, v in jobs]
down = [sum(job) for job in jobs]

def describe(values):
    n = len(values)
    return (mean(values), sum(x <= 10 for x in values) / n,
            sorted(values)[ceil(0.8*n)-1])

for values in (active, down):
    print(sorted(values), describe(values))
assert describe(active)[1] == 0.8
assert describe(down)[1] == 0.4
```
```output
[4, 6, 6, 8, 16] (8, 0.8, 8)
[8, 9, 13, 22, 30] (16.4, 0.4, 22)
```
The longest active job takes 16 minutes. The longest outage belongs to a different job. Its 20-minute wait dominates. Improving diagnosis may help both clocks, but moving the kit closer can shorten waiting without changing the active distribution.
:::

## Challenge the sample {#tail}

If a sixth job is still under repair after 40 minutes at closing time, excluding it favours short jobs. Retain its elapsed time and mark it unfinished. It is already known to miss the ten-minute active deadline if all 40 minutes were active work. Its eventual duration remains unknown.

## Exercises {#exercises}

:::: exercise The wait disappears {#ex-4-1} ★
For the third job, remove the wait only. Does service return within ten minutes?
::: solution
Yes. $6+4=10$ and the deadline includes equality. Active time is unchanged.
```check
same(6+4,10)
```
:::
::::

:::: exercise Tied means {#ex-4-2} ★★
Compare active samples (8,8,8,8,8) and (4,6,6,8,16) at ten minutes.
::: solution
Both average eight minutes. All five in the first sample meet the deadline, but only four in the second do. A mean cannot recover the tail.
```check
same((4+6+6+8+16)/5,8)
```
:::
::::

:::: exercise Open job {#ex-4-3} ★★★
Include the unfinished job after 40 active minutes. Which of the ten-minute fraction, 80th percentile and mean can be computed exactly for the eventual six active durations?
::: solution
The fraction is $4/6$. Rank $\lceil0.8(6)\rceil=5$ gives 16 because the unfinished job is already longer. Its unknown final value leaves the mean undetermined.
```check
same(ceiling(Rational(8,10)*6),5)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which clock includes waiting?
- [ ] Active only
- [x] Outage
- [ ] Neither
> The outage starts when service is lost.

? Which statistic uses the fourth ordered duration here?
- [x] Empirical 80th percentile
- [ ] Mean
- [ ] Maximum
> Four out of five meet that time or better.

? What should accompany a maintainability claim?
- [ ] Only a price
- [ ] Only a failure count
- [x] Resources and task boundaries
> Changing the kit or clock can change the result.
```
