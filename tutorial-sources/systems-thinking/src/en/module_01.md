---
title: Whose clock measures success?
part: 1
minutes: 40
needs: Fractions and basic Python lists
lead: A faster locker has a worse morning. Follow a class of ten students to see how the university could buy a better machine and deliver a poorer service.
goals:
  - Define a mission in terms of an observable outcome
  - Separate equipment performance from service effectiveness
  - Compare two designs on a common population
---

## What must be true before class? {#mission}

A university lends field recording kits. A department proposes to halve the time taken by each locker door. Ask what the purchase is meant to achieve. The lecturer wants every booked student to start a recording exercise at 09:00. A student who collects a kit without a microphone is still unable to start.

A **system** is a set of interacting elements considered together for a purpose. Include people, procedures and equipment when explaining this outcome. A technician prepares a kit, a clerk assigns it and a student collects and tries it. The first successful recording at or before the deadline is our observable proxy for readiness. It also depends on the student's actions. Agree to use a common scripted trial before comparing designs.

## Keep the denominator visible {#measure}

A **measure of performance** describes an element's behaviour, such as seconds from an accepted command to an open door. A **measure of effectiveness** tests achievement of the mission. Use the same ten students for both trials, with one booking each. Freeze the list before testing and divide the count of students ready by ten. A student who never receives a kit stays in this denominator. Keep the two measures side by side to diagnose losses.

| Trial | Allotted a kit | Opened | Recorded on time | Seconds per opening |
| --- | --- | --- | --- | --- |
| A | 10 | 9 | 8 | 4 |
| B | 8 | 8 | 7 | 2 |

::: compute Reconstruct both trials by booking
```python
def report(allocated, opened, ready):
    cohort = set(range(1, 11))
    assert ready <= opened <= allocated <= cohort
    losses = [cohort - allocated, allocated - opened, opened - ready]
    print([sorted(group) for group in losses])
    print(f'{len(ready)/len(cohort):.0%}', 'ready')

all_ids = set(range(1, 11))
report(all_ids, all_ids - {5}, all_ids - {5, 9})
report(all_ids - {2, 4}, all_ids - {2, 4}, all_ids - {2, 4, 7})
```
```output
[[], [5], [9]]
80% ready
[[2, 4], [], [7]]
70% ready
```
In B both missing allocations occur before the door could help. The nested sets encode the agreed sequence. The assertion would flag a student counted as ready without opening a locker. Investigate an alternative collection route before discarding such a record.
:::

## What can the numbers support? {#decision}

Door success rose from 9 out of 10 allocations to 8 out of 8. Readiness fell by ten percentage points. These trials show a ranking reversal. They cannot attribute the decline to the new doors. Check the preparation roster and arrival pattern, then repeat with the same prepared stock and release schedule. If preparation is the limiting step, shortening door travel may have little effect.

## Exercises {#exercises}

:::: exercise Count the missing students {#ex-1-1} ★
How many students did A lose after allocation, and at which steps?
::: solution
Two. Booking 5 never opened a door and booking 9 opened one but failed to record by the deadline. The two sets do not overlap.
```check
same((10-9)+(9-8),2)
```
:::
::::

:::: exercise Repair a flattering report {#ex-1-2} ★★
The supplier quotes 87.5% for B and compares it with A's 80% readiness. Reconstruct the first percentage and make a fair comparison.
::: solution
Seven of eight recipients recorded on time. Reintroduce bookings 2 and 4 to obtain 70% across all bookings. On this measure A leads by ten percentage points.
```check
same(7*100/8,87.5)
```
:::
::::

:::: exercise A spare at the desk {#ex-1-3} ★★★
Booking 2 receives a spare directly and records on time in B. How should the program and the verdict change?
::: solution nocheck
Track a separate set for desk handovers. Require readiness to be a subset of the union of door and desk recipients. Take a union of successful booking IDs too, in case somebody uses both. B reaches 8 out of 10 and ties A. Its door count stays at eight.
:::
::::

## Check yourself {#quiz}

```quiz
? Which directly measures the agreed outcome?
- [ ] Commands accepted
- [x] Timely successful recordings per booking
- [ ] Shortest opening time
> The lecturer needs the class to start equipped.

? Where did B lose two bookings at once?
- [ ] After recording
- [ ] During opening
- [x] Before allocation completed
> Only eight received an allocation.

? Which check would help isolate the door effect?
- [x] Match prepared stock
- [ ] Drop late students
- [ ] Count retries as new bookings
> Preparation can change the number reaching the door.
```
