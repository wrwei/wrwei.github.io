---
title: Why did a two-hour repair take a day?
part: 2
minutes: 55
needs: Time intervals and the replenishment example in Module 3
lead: A technician is free and a faulty player is waiting. The right part will arrive in five hours. Compare two rules for admitting work to the bench.
goals:
  - Separate active repair time from elapsed turnaround
  - Build a schedule from release times and a priority rule
  - Reconcile the repair log with the number of units out of use
---

## Which clock is running? {#clock}

Start the turnaround clock when a unit leaves service. Stop it when the unit has passed its return test and can be issued again. That interval may contain diagnosis, transport, waiting for a part, waiting for a technician and the work itself. If a technician is busy while a part travels, adding the two waiting times can count the same hour twice.

Here all times are hours from opening. One technician works continuously on a job once started, including the return test. Each job needs its own part. All other delays are zero.

| Unit | Removed | Part ready | Work |
| --- | --- | --- | --- |
| A | 0 | 5 | 2 |
| B | 1 | 1 | 2 |
| C | 2 | 2 | 3 |

## Can a later job go first? {#bench}

Strict arrival order leaves the bench idle until hour five. Alternatively, whenever the technician is free, select the earliest arrival among jobs ready to start. At hour one only B is ready. At hour three C can start. Check who loses by changing the rule.

::: compute Replay two orders, including time off the bench
```python
jobs = {'A':(0,5,2),'B':(1,1,2),'C':(2,2,3)}
def schedule(order):
    free = 0
    span = {}
    for unit in order:
        a, part, work = jobs[unit]
        free = max(a,part,free) + work
        span[unit] = (a,free)
    area = sum(sum(a <= t < f for a,f in span.values())
               for t in range(12))
    assert free <= 12
    assert area == sum(f-a for a,f in span.values())
    print(order, span, area)

schedule('ABC')
schedule('BCA')
```
```output
ABC {'A': (0, 7), 'B': (1, 9), 'C': (2, 12)} 25
BCA {'B': (1, 3), 'C': (2, 6), 'A': (0, 8)} 14
```
A returns one hour later under the second rule. Total time out of use falls from 25 to 14 unit-hours. The technician does seven hours of work either way. A contract with an individual turnaround limit could reverse the preference.
:::

## Read the record in two directions {#area}

Draw one row per unit with a mark for each hour away. Sum along rows to get turnaround times. Sum down columns to get the number absent each hour. Both count the same marks. Dividing by twelve gives the time-average number absent, also equal to completions per hour times mean turnaround for this closed record.

## Exercises {#exercises}

:::: exercise Start of C {#ex-4-1} ★
When can C start in arrival order?
::: solution
At hour 9. B finishes two hours after A returns at hour 7.
```check
same(5+2+2,9)
```
:::
::::

:::: exercise Average units absent {#ex-4-2} ★★
Calculate the time average in the second schedule.
::: solution nocheck
$14/12=7/6$ units. The completion rate is $3/12$ per hour and mean turnaround is $14/3$ hours. Their product agrees.
:::
::::

:::: exercise End the record early {#ex-4-3} ★★★
Stop at hour five in the first schedule, before any finish. What does a completions-only report miss?
::: solution nocheck
All $5+4+3=12$ unit-hours. Clip every absence to the observation window, including unfinished jobs.
:::
::::

## Check yourself {#quiz}

```quiz
? When does the clock stop here?
- [ ] At first diagnosis
- [x] When the unit is available for issue
- [ ] On part arrival
> The clock follows the unit through its test.

? Which job waits longer in the second schedule?
- [x] A
- [ ] B
- [ ] C
> C is still in progress when A becomes ready.

? What does the area under the absent-unit count measure?
- [ ] Parts used
- [ ] Technician headcount
- [x] Unit-hours lost
> Each hour contributes the number of units absent.
```
