---
title: Where does the queue move?
part: 2
minutes: 55
needs: Capacity and paths from Modules 1 and 3
lead: Rail passengers divert to a ferry. Expanding it from 60 to 70 places brings ten more people to the theatre, yet no more get in. Track the passengers through the common gate.
goals:
  - Conserve passengers across a diversion
  - Bound throughput using a shared resource
  - Trace how a late surge can affect the next performance
---

## Keep the original passengers {#split}

In one admission window 60 people intended to arrive by rail and 40 by ferry. Rail capacity falls to 30. The ferry has 60 places, gives priority to its existing 40 and can take up to 20 of the displaced 30. Suppose diversion is possible in time and there is no other route. Count unserved passengers once, at the first point where they stop.

All remaining passengers pass the same admission desk. It can handle 75 entries in the window. The sum of independent route capacities bounds transport, but every route crosses the desk too. Admitted passengers cannot exceed the smaller bound. In this example all arrivals are ready before desk processing begins.

## Follow a hundred people {#balance}

::: compute Separate people stranded upstream from people waiting at the door
```python
def balance(ferry, gate):
    regular = min(40,ferry)
    diverted = min(30,ferry-regular)
    arrived = 30 + regular + diverted
    admitted = min(gate,arrived)
    counts = (100-arrived, arrived-admitted, admitted)
    assert min(counts) >= 0 and sum(counts) == 100
    return counts

for ferry in (40,60,70):
    print(ferry, balance(ferry,75), balance(ferry,90))
```
```output
40 (30, 0, 70) (30, 0, 70)
60 (10, 15, 75) (10, 0, 90)
70 (0, 25, 75) (0, 10, 90)
```
With 60 ferry places ten are stranded, fifteen wait at the door and 75 get in. Adding ten more places sends ten more to the door, with no extra admissions. Increasing the desk to 90 alone would admit all 90 arrivals with the original 60-place ferry.
:::

## Specify what carries over {#spill}

Under one recovery policy each person left at the door needs a rebooking before the next show. Suppose each rebooking uses one of the next window’s 75 service slots and takes priority. With 65 fresh arrivals and fifteen rebookings only 60 fresh entries fit. Five more people now need rebooking. The rail disruption has propagated into a later window.

For $q$ old requests, $a$ fresh arrivals and $c$ service slots the next backlog is $\max(0,q+a-c)$ under these assumptions. Rebooking via a separate office would change the recurrence.

## Exercises {#exercises}

:::: exercise Spare places {#ex-4-1} ★
Why can the 60-place ferry take only twenty more passengers?
::: solution
Forty places already serve its regular passengers.
```check
same(60-40,20)
```
:::
::::

:::: exercise Recover the queue {#ex-4-2} ★★
How many slots clear fifteen rebookings and all 65 new arrivals?
::: solution nocheck
Eighty slots in total, five above the scheduled capacity.
:::
::::

:::: exercise Challenge the count {#ex-4-3} ★★★
Gate capacity is 90 but 30 arrivals reach it only after closure. Will the larger desk still suffice for all 90?
::: solution nocheck
No. At most 60 arrive in time. Combine the time windows in [Module 3](module_03_EN.html) with the capacity calculation.
:::
::::

## Check yourself {#quiz}

```quiz
? What remains constant in each row?
- [ ] The length of the door queue
- [x] The total population of 100
- [ ] The number admitted
> Each person has one outcome in the window.

? Which resource do both routes use?
- [x] The admission desk
- [ ] The railway platform
- [ ] The ferry deck
> Adding routes cannot bypass this common step.

? What connects successive windows here?
- [ ] Unused gate slots saved from earlier windows
- [ ] Ferry seats reserved for the previous group
- [x] Unfinished work carried forward
> Rebooking takes future capacity.
```
