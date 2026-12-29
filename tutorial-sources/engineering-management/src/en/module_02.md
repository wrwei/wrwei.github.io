---
title: Find the path that sets the date
part: 1
minutes: 55
needs: The seven work packages in Module 1
lead: The route trial needs both reports. Adding the duration of every package would count parallel work twice in elapsed time. Compute the earliest finish and the room to move.
goals:
  - Construct a finish-to-start network
  - Run forward and backward passes
  - Interpret total float and multiple critical paths
---

## Mark boundaries between days {#network}

Day 0 is the opening boundary. A two-day job starting at 0 occupies $[0,2)$ and releases its result at 2. Every edge here means the predecessor must finish before or exactly when the successor starts. Assume constant working days, no extra lag and enough people for independent packages.

A takes 2 days. After A, firmware B needs 4 and enclosure C needs 3. Bench D follows B for 3 days. Fit E follows C for 2. Route F needs both D and E, then takes 2. Handover G follows F for 1. The branches arrive at F on days 9 and 7, so F starts on day 9.

## Compute both bounds {#passes}

The earliest start is the **maximum** predecessor finish. For latest dates hold the earliest project finish fixed. Each package must finish by the **minimum** latest start among its successors. Subtract its duration to get its latest start. The dictionary lists each predecessor before its successors. The example requires that order. If its assertion fails, check for a missing package or a misplaced row before concluding that the network contains a cycle.

::: compute Print earliest start, finish, latest start and float
```python
days = dict(A=2, B=4, C=3, D=3, E=2, F=2, G=1)
pred = dict(A='', B='A', C='A', D='B', E='C', F='DE', G='F')
early, end, late = {}, {}, {}
for j in days:
    assert set(pred[j]) <= end.keys(), (j, 'check dependency order')
    early[j] = max((end[i] for i in pred[j]), default=0)
    end[j] = early[j] + days[j]

finish = max(end.values())
for j in reversed(days):
    bound = min((late[k] for k in days if j in pred[k]), default=finish)
    late[j] = bound - days[j]

for j in days:
    print(j, early[j], end[j], late[j], late[j]-early[j])
```
```output
A 0 2 0 0
B 2 6 2 0
C 2 5 4 2
D 6 9 6 0
E 5 7 7 2
F 9 11 9 0
G 11 12 11 0
```
The zero-float path A–B–D–F–G lasts 12 days. C may start as late as day 4. Moving it there forces E to start at 7, its own latest start. The branch has two days of flexibility shared between its jobs.
:::

## Check a claimed saving {#critical}

If D takes one day, both branches reach F at 7. Both paths are critical. Eliminating the last day of D alone would leave F waiting for E. Recompute after changes to the controlling path. A cycle such as making A depend on F would leave the original plan without a valid order.

## Exercises {#exercises}

:::: exercise Read a finish {#ex-2-1} ★
When can the bench test finish at the earliest?
::: solution
A and B together take six days. D then takes three, finishing at day 9.
```check
same(2+4+3,9)
```
:::
::::

:::: exercise Consume float {#ex-2-2} ★★
C starts on day 3 and takes four days. When can F start?
::: solution
C ends at 7 and E at 9. D also ends at 9. F starts at 9 with no remaining branch float.
```check
same(max(3+4+2,2+4+3),9)
```
:::
::::

:::: exercise A shorter commitment {#ex-2-3} ★★★
Impose a finish at 11 on the original network. What do the backward dates say for A and C?
::: solution
Move each latest start one day earlier. A would have to start at −1 and C at 3. A has negative float relative to the commitment. With day 0 fixed, at least one day must be saved on the controlling path.
```check
same([11-12,11-(3+2+2+1)],[-1,3])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation handles a join in the forward pass?
- [ ] Sum
- [ ] Minimum
- [x] Maximum
> Every input must be ready.

? Which package follows both reports?
- [x] F
- [ ] D
- [ ] E
> Route testing needs bench and fit evidence.

? Can C and E each spend two extra days without a slip?
- [ ] Yes, their floats add.
- [x] No, the branch shares two days.
- [ ] Yes, because C starts first.
> Delays accumulate along the same path.
```
