---
title: An event calendar for a small room
part: 2
minutes: 60
needs: The arrival history and the difference between work and people
lead: A student turns up exactly as another leaves. The room has three places. Which event gets the last place?
goals:
  - Schedule arrivals and departures
  - Specify priorities at equal timestamps
  - Compute occupancy and rejection counts
---

## Describe the state {#state}

One inspector serves the first student in line. The room has three student places **including** the one at the inspection station. The inspector does not use a student place. A student who finds it full leaves and does not retry in this run. The state consists of the current job, an ordered waiting list and a calendar of future events. Between events the head count is constant.

A departure releases its place first. At equal times process departures, then arrivals by student number. At minute 5 students 2 and 3 are inside. Number 4 takes the last place and 5 is turned away. At minute 9 student 3 departs before 6 arrives.

## Jump to the next event {#calendar}

::: compute Schedule a finish only when service starts
```python
from collections import deque
from heapq import heapify, heappop, heappush

arrivals = [0, 1, 2, 5, 5, 9]
calendar = [(t, 1, j) for j,t in enumerate(arrivals, 1)]
heapify(calendar)
line = deque()
current = None
missed = []
while calendar:
    time, kind, job = heappop(calendar)
    if kind == 0:
        assert job == current
        current = None
    elif len(line) + (current is not None) < 3:
        line.append(job)
    else:
        missed.append(job)
    if current is None and line:
        current = line.popleft()
        heappush(calendar, (time + 3, 0, current))
    print(time, 'out' if kind == 0 else 'in', job, current, list(line))
print('missed', missed)
```
```output
0 in 1 1 []
1 in 2 1 [2]
2 in 3 1 [2, 3]
3 out 1 2 [3]
5 in 4 2 [3, 4]
5 in 5 2 [3, 4]
6 out 2 3 [4]
9 out 3 4 []
9 in 6 4 [6]
12 out 4 6 []
15 out 6 None []
missed [5]
```
The heap returns the smallest tuple, comparing time, event kind and job in order. Kind 0 wins a tie. The printed arrival label means an attempt. Check both the job in service and the waiting list to see whether the student entered. At the last departure both the server and the queue are empty.
:::

::: widget name=return-room
Set the room capacity to two. At five minutes per inspection, which student takes the vacancy at minute 5? Increase the duration to six minutes and check how many students now leave without service.
:::

## Count time at each level {#area}

Multiply the occupancy immediately after each event by the time until the next. Same-time events contribute zero between them. The resulting person-minutes must equal the sum of accepted students’ times inside over a complete run. Each student contributes one to the count for exactly that interval. We will use this identity to verify the implementation.

## Exercises {#exercises}

:::: exercise Read the log {#ex-3-1} ★
Who starts service at minute 6 with three places?
::: solution nocheck
Student 2 leaves and the oldest waiting job, student 3, starts. Student 4 remains in line.
:::
::::

:::: exercise Count person-minutes {#ex-3-2} ★★
How much occupancy accumulates on $[0,3)$?
::: solution
The one-minute intervals have counts 1, 2 and 3. Their total is six person-minutes.
```check
same(1+2+3,6)
```
:::
::::

:::: exercise Change the priority {#ex-3-3} ★★★
Reduce capacity to two. Which students are refused under the stated rule? What if arrivals precede departures at minute 9?
::: solution nocheck
Student 3 finds 1 and 2 inside. At 5, student 4 joins 2, filling the room before 5 arrives. Student 4 finishes at 9 and frees a place for 6. Even with reversed priority there is already one spare place just before 9. Both rules refuse only 3 and 5. To expose a difference, try one place with arrivals at 0 and 3.
:::
::::

## Check yourself {#quiz}

```quiz
? What occupies a place?
- [ ] Only a waiting student
- [ ] Only the student in service
- [x] Either student
> Capacity counts all students inside.

? When is a departure scheduled?
- [x] At service start
- [ ] At every arrival attempt
- [ ] At the end of the run
> A rejected job never enters service.

? What is the time integral of the head count measured in?
- [ ] Students per minute
- [x] Person-minutes
- [ ] Cameras
> Multiply a count by elapsed time.
```
