---
title: Compare crews on matched classes
part: 3
minutes: 60
needs: Module 5, sample means and standard deviations
lead: The timetable compresses five returns into three minutes. Estimate the effect of adding a second inspector without confusing staffing with a lucky draw of short inspections.
goals:
  - Design paired replications
  - Assign random inputs to entities
  - Quantify Monte Carlo error
---

## Fix the experiment {#design}

For a compressed class use arrivals 0, 1, 2, 3, 3, 9, with a total of three student places. Two inspectors can serve two students in parallel, leaving one waiting place when both are busy. Draw each inspection independently as two or four minutes with equal probability. The outcome is the number of refusals per class. Estimate the mean reduction from one to two inspectors, taking one complete class as a replication. Students within a class share a queue and their outcomes can be dependent.

Generate all six potential durations before either run. If student 4 is refused under one policy, student 5 still gets the fifth draw in both. Drawing only upon service would let different students inherit the same random value. Matching helps precision when the two refusal counts are positively correlated. For one- and two-inspector counts $X$ and $Y$, the paired difference has variance $\operatorname{Var}(X)+\operatorname{Var}(Y)-2\operatorname{Cov}(X,Y)$. Independent runs would lose the covariance term.

## Repeat complete classes {#paired}

With several inspectors, assign each admitted student to the inspector with the earliest available time. The shared line is still served in arrival order. Count future finishes across all inspectors to enforce room capacity.

::: compute Run 2,000 paired replications
```python
from random import Random
from statistics import mean, stdev
from math import sqrt

def refused(crew, durations):
    assert crew in (1, 2) and len(durations) == 6
    free = [0]*crew
    ends = []
    for a,d in zip([0,1,2,3,3,9], durations):
        if sum(f > a for f in ends) >= 3:
            continue
        i = free.index(min(free))
        free[i] = max(a, free[i]) + d
        ends.append(free[i])
    return 6 - len(ends)

rng = Random(728)
diff = []
for _ in range(2000):
    durations = [4 if rng.random() < .5 else 2 for _ in range(6)]
    diff.append(refused(1, durations) - refused(2, durations))
se = stdev(diff)/sqrt(len(diff))
print(min(diff), max(diff))
print(f'{mean(diff):.4f}', f'{se:.4f}')
print(*(f'{mean(diff)+z*se:.4f}' for z in [-1.96,1.96]))
```
```output
0 1
0.4900 0.0112
0.4681 0.5119
```
On average the second inspector prevents 0.49 refusals per class in this sample. The change is either zero or one in any individual class. For paired differences $D_i$, the estimated standard error of their mean is $s_D/\sqrt n$ using the sample standard deviation. The last line gives an approximate 95% interval for the model mean via a large-sample normal approximation. It describes sampling error from finite simulation runs under fixed inputs. It omits uncertainty about the duration law and real arrival pattern.
:::

## Reproduce and challenge {#precision}

A fixed seed reproduces a run. Reusing it at the start of every replication would repeat one class. Preselect the replication count, record the seed and test a second seed. To investigate model uncertainty, change the share of long jobs and rerun the study.

## Exercises {#exercises}

:::: exercise Define the sample {#ex-6-1} ★
How many paired observations arise from 2,000 classes and two crews?
::: solution
There are 4,000 simulations but only 2,000 paired differences. Each difference compares the same class.
```check
same(4000//2,2000)
```
:::
::::

:::: exercise Plan the run count {#ex-6-2} ★★
At similar variance, how many replications should roughly halve the standard error?
::: solution
The square root of the count must double. Use four times as many, about 8,000.
```check
same(2000*2**2,8000)
```
:::
::::

:::: exercise Derive a check without sampling {#ex-6-3} ★★★
Show why the mean reduction should be 0.5 for this arrival pattern.
::: solution nocheck
The first three students fit. By minute 3 the first inspector can have finished only job 1, and only if it was short. A second inspector can also have finished job 2 exactly when it was short. Each extra vacancy admits one of the two arrivals at 3. By 9 at least one place is free under both policies. The gain is therefore one precisely when job 2 is short, with probability 0.5.
:::
::::

## Check yourself {#quiz}

```quiz
? What is paired?
- [ ] Two students at the same desk
- [x] Two policies on the same potential durations
- [ ] Two unrelated random seeds
> Each replication uses one shared input vector.

? What should be used in the standard error?
- [x] Standard deviation of the paired differences
- [ ] Room size
- [ ] The largest observed wait
> The estimator averages paired differences.

? What does a larger run count address directly?
- [ ] Incorrect event rules
- [ ] Unrepresentative arrival data
- [x] Monte Carlo precision
> Repeating a model cannot repair its assumptions.
```
