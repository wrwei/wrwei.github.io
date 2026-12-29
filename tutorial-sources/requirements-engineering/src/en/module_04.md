---
title: How many late responses are too many?
part: 2
minutes: 55
needs: The R1 timing definition and percentages
lead: Nineteen prompt responses and a silent kiosk produce a perfect report if the observer drops the silence. Build a batch rule that preserves every attempt.
goals:
  - Translate a proportion into an integer threshold
  - Handle missing responses without confusing them with missing evidence
  - Explain what a finite acceptance batch establishes
---

## Freeze the batch {#population}

Before a trial issue twenty distinct booking IDs. Keep an independent list of presentations so that a failed card registration cannot silently disappear from the batch. This lab assumes all twenty registrations succeeded. Replay them in the agreed order on one staffed kiosk, one at a time, starting each from the same idle condition. Observe each for at least 5,000 ms using a continuous display recording synchronised to the reader. Define a timely result as a valid first direction at or before 2,000 ms after registration. A confirmed silence for the full observation window is a miss. A broken camera leaves evidence incomplete and blocks the decision until the test team resolves it.

## Round the requirement in the right direction {#count}

For an agreed proportion $p$ and a positive number $n$ of attempts, successes $k$ must satisfy $k/n\ge p$. The least admissible integer is $\lceil pn\rceil$. At 95% the limit is 19 of 20 but 20 of 21. This second batch is a what-if calculation. R1 fixes the actual batch at twenty.

::: compute Distinguish late, silent and unobserved attempts
```python
def assess(readings, limit=2000):
    if set(readings) != set(range(1, 21)):
        return 'incomplete'
    if any(v is not None and (type(v) is not int or v < 0)
           for v in readings.values()):
        return 'invalid'
    times = sorted(float('inf') if v is None else v
                   for v in readings.values())
    rank = (95*len(times) + 99)//100
    count = sum(v <= limit for v in times)
    assert (times[rank-1] <= limit) == (count >= rank)
    return count, times[rank-1], count >= rank

batch = {i: 900 for i in range(1, 19)}
batch[19] = 2000
batch[20] = None
print(assess(batch))
batch[19] += 1
print(assess(batch))
del batch[20]
print(assess(batch))
```
```output
(19, 2000, True)
(18, 2001, False)
incomplete
```
Here `None` means observed silence, represented by infinity in a sorted list. A missing ID means missing evidence. The nearest-rank 95th percentile is the nineteenth smallest time, counting from one. Its comparison with the limit gives the same decision as the count. Interpolating between observations defines a different statistic.
:::

::: widget name=batch-rule
Start with 20 trials, one miss and 95%. Move to 19 trials without changing the miss count. Find the first batch size that tolerates two misses at this target.
:::

## Interpret a pass carefully {#scope}

A pass verifies the agreed finite test under its stated load. It gives no guarantee of 95% for future rush hours. A different question about the underlying success probability needs a sampling design, assumptions about dependence and an uncertainty calculation. Also inspect the slowest case. R1 permits one attempt to wait indefinitely without further requirements.

## Exercises {#exercises}

:::: exercise Nineteen trials {#ex-4-1} ★
How many misses does a 95% target allow among nineteen trials?
::: solution
The product is 18.05. Round up to nineteen successes, leaving zero permitted misses.
```check
same((95*19+99)//100,19)
```
:::
::::

:::: exercise A tempting average {#ex-4-2} ★★
Eighteen times are 500 ms and two are 4,000 ms. Calculate the mean and the R1 verdict.
::: solution
The mean is 850 ms. The nineteenth observation in order is 4,000 ms. Only eighteen are timely, so the batch fails despite a small mean.
```check
same((18*500+2*4000)/20,850)
```
:::
::::

:::: exercise Pooling a failure away {#ex-4-3} ★★★
The first twenty attempts have eighteen timely results. The next twenty are all timely. Does pooling preserve the requirement?
::: solution
Pooling gives 38 of 40 and reaches 95%. The first batch still fails. The word “each” fixes a separate decision for every agreed batch. Preserve batch identifiers and store both verdicts.
```check
same((18+20)*100/40,95)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How should a filmed silence be treated?
- [ ] Remove the trial
- [x] Count a miss
- [ ] Call it a zero time
> Observation confirms the absence of timely direction.

? What blocks an evidence decision?
- [x] A missing recording
- [ ] A response at 2,000 ms
- [ ] A filmed late response
> A missing recording leaves the outcome unknown.

? What does the passing batch establish?
- [ ] A guarantee for every future student
- [ ] A mean latency limit
- [x] Conformance on the agreed batch
> Wider claims need a wider evidence plan.
```
