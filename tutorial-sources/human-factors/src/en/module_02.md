---
title: Who should handle an exception?
part: 1
minutes: 55
needs: Time intervals, averages and Module 1
lead: Four kiosks share a librarian. The total work fits comfortably into a minute. Can everyone still get help within ten seconds?
goals:
  - Allocate routine and exceptional work explicitly
  - Trace a burst of requests on a time line
  - Separate a time budget from mental workload
---

## Who sees the information? {#allocate}

**Function allocation** gives each necessary function an owner and a means of acting. Let a kiosk compare a barcode with the catalogue. A reader can check whether the displayed title matches the cover. A librarian can inspect a damaged label and correct an association with appropriate authority. For each transfer of responsibility specify the trigger, information handed over and acknowledgement.

Suppose the title is wrong. The visitor requests help and keeps the book. The desk receives the kiosk number, scanned title and time, accepts the case, and the kiosk shows that someone has taken it. If nobody accepts, a separate staffed route must remain available. Assigning the exception to a person creates a demand for their time.

## Two ways to spend forty seconds {#burst}

Four cases arrive in a one-minute observation window, one from each kiosk. Here the librarian accepts a case on starting work. The ten-second limit runs from request to acceptance, so it includes time waiting in the queue. Each occupies one librarian for ten uninterrupted seconds, including travel. The librarian starts free and serves in arrival order. If the next request arrives at $a_i$ and the previous case finishes at $f_{i-1}$, its start is $s_i=\max(a_i,f_{i-1})$. Waiting time is $s_i-a_i$. An arrival exactly at a finish can start then.

::: compute Keep the demand fixed and move the arrivals
```python
def trace(arrivals, staff=1):
    free = [0] * staff
    rows = []
    for t in sorted(arrivals):
        i = min(range(staff), key=free.__getitem__)
        start = max(t, free[i])
        free[i] = start + 10
        rows.append((t, start, free[i], start-t))
    return rows

for times in ([0,15,30,45], [0,1,2,3]):
    for staff in (1,2):
        waits = [r[-1] for r in trace(times, staff)]
        print(staff, waits, sum(w > 10 for w in waits))
```
```output
1 [0, 0, 0, 0] 0
2 [0, 0, 0, 0] 0
1 [0, 9, 18, 27] 2
2 [0, 0, 8, 8] 0
```
A single worker spends forty of the sixty seconds busy in either case. During the burst, the last request starts at second 30, after waiting 27 seconds. The schedule with two workers meets the bound for this trace. A different mix of travel distances or long consultations could change the result.
:::

## What the time line leaves out {#load}

**Mental workload** depends on task demands relative to the resources available to a person. Switching from a damaged label to a disputed return can require reconstructing a case. A time line does not show that effort. In a follow-up trial record interruptions, requests for repeated information, errors and the worker’s own account of effort. Compare similar shifts before attributing changes to the interface.

## Exercises {#exercises}

:::: exercise One more arrival {#ex-2-1} ★
A fifth case arrives at second 30 in the one-worker burst. Does it meet the ten-second limit?
::: solution
The fourth case runs from 30 to 40. The fifth waits exactly ten seconds, which is allowed.
```check
same(40-30,10)
```
:::
::::

:::: exercise Two workers {#ex-2-2} ★★
Trace the last two requests of the burst with two workers.
::: solution nocheck
Workers become free at 10 and 11. Requests arriving at 2 and 3 start at those times. Both wait eight seconds.
:::
::::

:::: exercise An incomplete handover {#ex-2-3} ★★★
The kiosk says “help requested” as soon as it sends a message. What can the reader infer, and how would you test the handover?
::: solution nocheck
Sending establishes no acceptance. Show a separate accepted state tied to the case ID. Withhold the desk acknowledgement and check that the display preserves the pending state and offers another route.
:::
::::

## Check yourself {#quiz}

```quiz
? What stays equal across the two single-worker traces?
- [ ] Maximum wait
- [ ] First idle period
- [x] Busy seconds
> Each trace completes four ten-second jobs.

? When is the ten-second requirement violated?
- [ ] Service lasts ten seconds.
- [x] Help starts more than ten seconds after arrival.
- [ ] Two requests arrive together.
> The clock stops at the start of service.

? What additional observation concerns mental effort?
- [x] The worker describes difficulty resuming interrupted cases.
- [ ] The desk logged four arrivals.
- [ ] The total busy time is forty seconds.
> An account of effort complements time measurements.
```
