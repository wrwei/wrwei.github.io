---
title: Verify a queue two ways
part: 2
minutes: 55
needs: Module 3 and sums over intervals
lead: A calendar can print plausible events while silently admitting a fourth student. Build checks that can distinguish different implementation faults.
goals:
  - Distinguish verification from validation
  - Construct a second calculation for a restricted case
  - Design a test that reveals a tie error
---

## Verify a rule before trusting a result {#verify}

**Verification** asks whether the implementation follows the specified model. **Validation** asks whether that model serves its intended use at the real desk. Testing the code against hand calculations addresses the first question. Observing how desk staff actually handle ties addresses the second.

For the one-inspector, arrival-order model, we can assign a future finish as soon as a job is admitted. Use a list of nonnegative arrival times sorted in ascending order, retaining student order for ties. No later arrival can push ahead of an admitted job. Count previous finishes strictly later than this arrival to recover occupancy. This avoids both the event heap and the explicit queue. It would need revision if urgent jobs could jump the line.

## Compare histories and totals {#oracle}

::: compute Test room limits and timing independently
```python
def reference(arrivals, places):
    assert places >= 1 and all(t >= 0 for t in arrivals)
    assert arrivals == sorted(arrivals)
    admitted, refused = [], []
    for j,a in enumerate(arrivals, 1):
        occupied = sum(f > a for _,_,f in admitted)
        if occupied >= places:
            refused.append(j)
            continue
        start = max(a, admitted[-1][2] if admitted else 0)
        admitted.append((j,a,start+3))
    return admitted, refused

assert reference([], 1) == ([], [])
assert reference([0, 3], 1) == ([(1,0,3),(2,3,6)], [])
assert reference([0, 0], 1)[1] == [2]
jobs, refused = reference([0,1,2,5,5,9], 3)
assert refused == [5]
assert [f for _,_,f in jobs] == [3,6,9,12,15]
stop = max((f for _,_,f in jobs), default=0)
levels = [sum(a <= t < f for _,a,f in jobs) for t in range(stop)]
assert max(levels) <= 3
assert sum(levels) == sum(f-a for _,a,f in jobs)
print(jobs, refused)
print(levels, sum(levels))
```
```output
[(1, 0, 3), (2, 1, 6), (3, 2, 9), (4, 5, 12), (6, 9, 15)] [5]
[1, 2, 3, 2, 2, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1] 28
```
Each level is occupancy during a whole minute. This works because every boundary here is an integer. Compare the finish list and refused IDs against the [calendar trace](module_03_EN.html#calendar). The level sum and the sum of individual durations both give 28 person-minutes.
:::

## Make a test fail on purpose {#fault}

Replace `f > a` by `f >= a` in a copy. The two-student test with one place at times 0 and 3 must fail. The six-student case can still pass because it has spare capacity just before minute 9. Restore the rule and add two arrivals at the same instant as a departure. Record the expected IDs before running.

## Exercises {#exercises}

:::: exercise Count vacant places {#ex-4-1} ★
How many people are inside just after minute 6 events?
::: solution nocheck
Students 3 and 4 remain. One place is vacant because student 5 never entered.
:::
::::

:::: exercise Compare two averages {#ex-4-2} ★★
Find mean occupancy over the complete 15-minute run and mean duration per admission.
::: solution
Divide 28 person-minutes by 15 minutes to get about 1.87 people. Divide by five accepted students to get 5.6 minutes per person.
```check
rounds(Rational(28,15),'1.87')
same(Rational(28,5),Rational(56,10))
```
:::
::::

:::: exercise An invisible identity swap {#ex-4-3} ★★★
One place, arrivals at 0, 3, 3. A bug reverses the two tied arrivals. Which checks survive and what catches it?
::: solution nocheck
The count, peak level, finish times and area all agree. The correct trace admits 1 and 2 and rejects 3. Compare the ordered IDs or the refused list, which now contains 2.
:::
::::

## Check yourself {#quiz}

```quiz
? Which is a verification test?
- [x] Compare departures with a hand trace.
- [ ] Interview staff about their priorities.
- [ ] Measure demand next term.
> The hand trace implements the specified rules.

? Why use strict inequality on earlier finishes?
- [ ] Avoid floating-point arithmetic
- [x] Equal-time departures already freed places.
- [ ] Keep the room full
> This encodes the priority rule.

? Which change invalidates assigning all finishes on admission?
- [ ] A larger room
- [ ] A longer opening interval
- [x] Later jobs can overtake waiting jobs.
> A waiting job’s future start can then move.
```
