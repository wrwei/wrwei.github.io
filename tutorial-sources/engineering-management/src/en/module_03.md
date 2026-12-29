---
title: One engineer, two parallel jobs
part: 2
minutes: 55
needs: The network and dates from Module 2
lead: The developer and enclosure designer turn out to be the same person. Rebuild the schedule without double-booking the engineer.
goals:
  - Distinguish effort, duration and availability
  - Compare resource-feasible sequences
  - Justify the best finish under explicit assumptions
---

## Find the overload {#load}

B requires four full engineer-days and C three. Neither can be interrupted or shared. Under the earliest schedule B occupies days 2 to 6 and C days 2 to 5. The overlap $[2,5)$ needs two engineers. A single person cannot supply six engineer-days in three working days. The two report teams are separate and can work while the engineer is busy. They need no support from that engineer after receiving their respective inputs.

A resource order can be represented by one extra dependency. If B precedes C, the latter starts at 6 and ends at 9. D also ends at 9. E then takes two days and controls the route start at 11. This order moves the finish to day 14. The added edge describes an assignment decision and may be removed if a second qualified engineer appears.

## Exhaust the feasible orders {#orders}

::: compute Compare the two assignments
```python
def schedule(order, bench=3, fit=2):
    clock = 2
    slots = {}
    for job in order:
        start = clock
        clock += {'B':4, 'C':3}[job]
        slots[job] = (start, clock)
    d = slots['B'][1] + bench
    e = slots['C'][1] + fit
    return slots, d, e, max(d, e) + 3

for order in ['BC','CB']:
    print(order, *schedule(order))
```
```output
BC {'B': (2, 6), 'C': (6, 9)} 9 11 14
CB {'C': (2, 5), 'B': (5, 9)} 12 7 15
```
For a fixed sequence and fixed durations, deliberate idle time cannot bring either report forward. Both jobs are ready at 2. Starting each as soon as possible minimises the finish for that sequence. Since the jobs cannot overlap or be split, the two orders exhaust the possibilities. The 14-day result is optimal under these assumptions.
:::

::: widget name=crew-order
Lengthen the fit test from two to five days. Which assignment now finishes earlier? Find the durations at which either assignment works equally well.
:::

## Record the assignment {#baseline}

Adopt the B-first plan at the original durations. The earliest unconstrained finish of 12 remains a useful lower bound. For any positive report durations in this model, prioritise the job followed by the longer report. Putting it second leaves all of the longer report until after day 9. Putting it first lets at least part of that report overlap the other engineering job. Equal report durations give a tie. The extra two days in the original comparison are a consequence of known resource limits. Treating them as spare contingency would promise the same time twice. If an engineer works half days, recalculate calendar durations and check availability at each handoff.

## Exercises {#exercises}

:::: exercise Count the load {#ex-3-1} ★
How many engineer-days must B and C share?
::: solution
Four plus three gives seven. Working alone from day 2, the engineer cannot finish both before 9.
```check
same(2+4+3,9)
```
:::
::::

:::: exercise Reverse the order {#ex-3-2} ★★
If the fit report takes five days, compare the finishes with the original three-day bench.
::: solution
B first gives report dates 9 and 14, finishing at 17. C first gives dates 12 and 10, finishing at 15. The longer follow-on work now belongs to C.
```check
same([max(9,14)+3,max(12,10)+3],[17,15])
```
:::
::::

:::: exercise Justify a second engineer {#ex-3-3} ★★★
A second qualified engineer can work on C only from day 3. Can the project still finish at 12 with original test durations? Give an assignment and a bound.
::: solution
Keep B on days 2 to 6. Run C from 3 to 6, then E to 8. D ends at 9 and F and G finish at 12. The unconstrained path via B and D still takes 12, proving optimality.
```check
same(max(2+4+3,3+3+2)+3,12)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What caused the extra edge?
- [x] The shared engineer
- [ ] A change in import format
- [ ] A new handover report
> C does not technically consume B’s result.

? Which is effort?
- [ ] Day 9
- [x] Seven engineer-days
- [ ] One engineer
> Effort combines time with labour input.

? Why are two orders sufficient here?
- [ ] All projects have two orders.
- [ ] The two jobs are identical.
- [x] The only shared jobs are indivisible and both are ready at day 2.
> Waiting cannot advance a successor in this case.
```
