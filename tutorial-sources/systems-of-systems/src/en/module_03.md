---
title: When does the connection disappear?
part: 2
minutes: 55
needs: Time conventions in Module 2 and minima
lead: A three-minute delay turns into a fifteen-minute delay at the theatre. Follow one passenger across two timetables.
goals:
  - Find a time-respecting path through separate services
  - Separate transfer margin from margin at the destination
  - Test a proposed hold against commitments to other travellers
---

## Use one time axis {#clock}

Count minutes from 19:00 on the theatre clock. A train reaches the interchange at minute 6. Walking to the shuttle takes four minutes. A ferry passenger reaches the same shuttle stop directly at minute 13. Shuttles depart at minutes 12, 27 and 42 and take ten minutes. Admission processing takes three minutes and must finish strictly before minute 30. All times are deterministic for now.

A passenger ready at departure may board. Train passengers therefore have two minutes of transfer margin. The first shuttle gives completion at minute 25, five minutes before closing. These margins protect different events. Giving away the full five minutes at the interchange would miss the shuttle.

## The next feasible departure {#step}

For ready time $r$, choose the earliest listed departure $d\ge r$. This works here because trips have equal durations, seats are available and no later departure can overtake an earlier one. Report a missing service explicitly.

::: compute Change one arrival without moving the timetable
```python
def journey(ready, hold=0):
    for dep in [12+hold,27,42]:
        if dep >= ready:
            finish = dep + 10 + 3
            return dep, finish, finish < 30
    return None

for delay in (0,2,3,33):
    print(delay, journey(6+delay+4))
print("ferry", journey(13), journey(13,1))
```
```output
0 (12, 25, True)
2 (12, 25, True)
3 (27, 40, False)
33 None
ferry (27, 40, False) (13, 26, True)
```
The third minute of delay jumps a gap in the timetable. At minute 43 no shuttle remains. A one-minute hold lets the ferry passenger finish at minute 26. It makes the passengers already on board one minute later too.
:::

## Who can offer a hold? {#negotiate}

The shuttle operator also promises to deliver a performer to a side door by minute 22 inclusive. The normal ten-minute ride just meets this promise. Moving the first departure requires renegotiating it or arranging another ride. A feasible path for a single passenger can conflict with other missions.

## Exercises {#exercises}

:::: exercise Last train arrival {#ex-3-1} ★
What is the latest train arrival for the unmodified first shuttle?
::: solution
Minute 8. Four minutes of walking leave the passenger at the stop exactly at departure.
```check
same(12-4,8)
```
:::
::::

:::: exercise Hold limit {#ex-3-2} ★★
Ignoring the performer, what is the longest whole-minute hold consistent with admission on the first shuttle?
::: solution nocheck
Four minutes. A five-minute hold gives completion exactly at closing and fails.
:::
::::

:::: exercise Add an express {#ex-3-3} ★★★
A different service departs at 15 and takes five minutes. Can a ferry passenger enter, and does the earliest departure always give earliest arrival now?
::: solution nocheck
Yes, completion is at 23. A passenger ready by 12 could also arrive earlier by waiting for the express. Compare feasible arrival times.
:::
::::

## Check yourself {#quiz}

```quiz
? What happens for a train delay of two minutes?
- [x] The first shuttle is caught.
- [ ] The first shuttle is missed.
- [ ] The theatre closes early.
> Boarding at the instant of departure is allowed.

? Which inequality governs completion?
- [ ] Finish at or before 30
- [ ] Depart after 30
- [x] Finish strictly before 30
> The end of the admission window is excluded.

? Who is delayed by holding the shuttle?
- [ ] Only the ferry passengers still walking to the stop
- [x] Passengers already aboard
- [ ] Only travellers who miss the held service
> Other commitments belong in the decision.
```
