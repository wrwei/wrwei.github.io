---
title: What should one run represent?
part: 1
minutes: 45
needs: Averages and Python lists
lead: Six cameras come back after a class. The equipment desk wants to know whether another inspector would shorten the wait. Define the observations before coding the queue.
goals:
  - Define the boundary and clock
  - Distinguish waiting from time in the system
  - Reconstruct a run from an arrival trace
---

## Draw the observation boundary {#boundary}

Start the clock when the return desk opens empty. A student joins the line, hands over one camera when an inspector is free and stays until inspection ends. Repairs happen elsewhere. Record arrival $a$, start $s$ and finish $f$ in minutes from opening. Waiting is $s-a$, inspection is $f-s$ and the student spends $f-a$ minutes inside. A queue camera alone cannot tell when inspection finishes.

One run covers the arrivals from one class, then drains the queue until the last accepted return leaves. Start empty only if the previous class has cleared. The desk asks for mean wait and the number waiting strictly longer than four minutes. A ten-minute observation cut would miss several outcomes.

## Replay six returns {#replay}

Take one inspector, unlimited space and three minutes per camera. Process in arrival order with ties settled by list order. The next start is the later of the arrival and previous finish. The third student arrives at minute 2 but starts at minute 6.

::: compute Record the complete history
```python
arrivals = [0, 1, 2, 5, 5, 9]
free = 0
waits = []
for job, arrival in enumerate(arrivals, 1):
    start = max(arrival, free)
    free = start + 3
    waits.append(start - arrival)
    print(job, arrival, start, free)
print(waits, round(sum(waits)/len(waits), 2), sum(w > 4 for w in waits))
```
```output
1 0 0 3
2 1 3 6
3 2 6 9
4 5 9 12
5 5 12 15
6 9 15 18
[0, 2, 4, 4, 7, 6] 3.83 2
```
The fourth student also waits four minutes. Only the fifth and sixth exceed the limit. Counting minutes spent in inspection would classify a different set of students.
:::

## Choose the level of detail {#resolution}

For storage planning, an aggregate backlog might suffice. For individual delays and rejected returns, retain each camera as an entity. For predictions about students who leave on seeing a queue, collect evidence on that behaviour first. Replaying the same recorded arrivals assumes the policy does not change who arrives.

## Exercises {#exercises}

:::: exercise Separate the intervals {#ex-1-1} ★
How long does student 5 spend inside?
::: solution
Arrival at 5 and finish at 15 give 10 minutes, seven waiting and three in service.
```check
same(15-5,10)
```
:::
::::

:::: exercise Stop early {#ex-1-2} ★★
At minute 10, how many inspections are complete? What mean wait would those records suggest?
::: solution
Finishes at 3, 6 and 9 give three records. Their waits average two minutes. The unfinished jobs include the longest waits, so the estimate is too low here.
```check
same((0+2+4)/3,2)
```
:::
::::

:::: exercise Carry work in {#ex-1-3} ★★★
The inspector starts with two minutes of work remaining from another class. Recompute the number exceeding four minutes. Exclude the earlier student from the report.
::: solution
Set the initial free time to 2. No idle interval absorbs the delay. Waits become 2, 4, 6, 6, 9, 8 and four exceed the limit.
```check
same(sum(q+2>4 for q in [0,2,4,4,7,6]),4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What ends a run here?
- [ ] Last arrival
- [x] Last departure after arrivals close
- [ ] First idle interval
> The desk follows every accepted return.

? Which time measures waiting?
- [x] $s-a$
- [ ] $f-a$
- [ ] $f-s$
> Inspection starts at $s$.

? Can a student waiting exactly four minutes breach the stated rule?
- [ ] Always
- [ ] Only when last
- [x] No
> The rule uses a strict inequality.
```
