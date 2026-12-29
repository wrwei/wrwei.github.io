---
title: How many referrals can the desk accept?
part: 2
minutes: 60
needs: The six validation requests in Module 3
lead: The desk has three free slots. Taking the top three requires a tie rule, but the current software only supports a score threshold. Choose a rule the desk can run.
goals:
  - Separate a fixed threshold from a fixed number of reviews
  - Minimise loss over feasible decisions
  - Derive a cost threshold for a calibrated probability
---

## Enumerate the possible queues {#candidates}

Keep the six requests in [Module 3](module_03_EN.html). Select every request scoring at least the threshold. A score of ten selects nobody in this batch. Lowering to nine selects A, then eight adds B and seven adds C and D together. All other thresholds either yield the same queues or include E or both E and F. List one threshold for each distinct queue.

Each missed title costs $c$ and each unnecessary review costs one. Define loss as $c\,FN+FP$, with $FN$ the number missed and $FP$ the number of false alarms. Every referral uses a slot. Reject a queue over the limit before comparing losses. Break equal losses by using fewer slots.

## Pay for errors, reserve for all referrals {#choose}

::: compute Compare thresholds under three limits
```python
cases = [(9,1),(8,0),(7,1),(7,0),(4,1),(2,0)]
def choose(limit, c):
    plans = []
    for t in [10,9,8,7,4,2]:
        batch = [y for v,y in cases if v >= t]
        hits = sum(batch)
        cost = c*(3-hits) + len(batch)-hits
        if len(batch) <= limit:
            plans.append((cost,len(batch),t))
    return min(plans)

for k in [3,4,5]:
    print(k, choose(k,5))
assert choose(0,5) == (15,0,10)
```
```output
3 (10, 1, 9)
4 (7, 4, 7)
5 (2, 5, 4)
```
Each tuple reports cost, slots used and threshold. With three slots, choosing just A costs ten. Adding B consumes another slot and raises cost to eleven. A fourth slot makes the tied pair accessible and reduces the best cost to seven. With five slots only two false alarms remain.
:::

::: widget name=queue-cut
Vary the number of slots with the cost of a miss fixed at five. Then set the cost to two. Which thresholds now tie at four available slots?
:::

## A different rule for probabilities {#probability}

Suppose instead that $p$ is the true conditional probability of a missing title for a request. Expected loss is $1-p$ for referral and $cp$ for automatic lookup. Without a capacity constraint refer when $p>1/(1+c)$ and use either action at equality. A score of seven points need not mean a probability of 0.7. [Module 5](module_05_EN.html) checks probability claims.

## Exercises {#exercises}

:::: exercise Resolve the tie {#ex-4-1} ★
At cost two and four slots, compare thresholds nine and seven.
::: solution
Both cost four. Threshold nine wins the tie with one slot instead of four.
```check
same(2*2,2+2)
```
:::
::::

:::: exercise Predict the cheaper action {#ex-4-2} ★★
At $p=0.2$ and $c=5$ without a limit, what should happen?
::: solution nocheck
Refer. Expected losses are 0.8 for referral and one for automatic lookup.
:::
::::

:::: exercise A surprise queue {#ex-4-3} ★★★
Does choosing nine guarantee at most three reviews in tomorrow’s batch?
::: solution nocheck
No. Four requests could score nine. Add an explicit overflow rule and evaluate that complete policy on a fresh batch.
:::
::::

## Check yourself {#quiz}

```quiz
? Which threshold selects four cases?
- [ ] 8
- [x] 7
- [ ] 4
> Both sevens qualify.

? Which items consume capacity?
- [x] All referrals
- [ ] Only false positives
- [ ] Only misses
> Each referral enters the queue.

? Where should this choice be evaluated after tuning?
- [ ] On just the referrals used to pick the rule
- [ ] On training errors alone
- [x] On untouched test data
> Reuse of the selection batch can flatter the choice.
```
