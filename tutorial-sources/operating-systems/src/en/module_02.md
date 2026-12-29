---
title: Scheduling a single core
part: 1
minutes: 45
needs: Ready and blocked states from Module 1
lead: A long calculation arrives alongside two short jobs. Can we start the short jobs sooner without reducing the processor time available to the long one?
goals:
  - Draw a round-robin execution timeline
  - Compute first response, waiting and turnaround separately
  - Derive the effect of one scheduling decision on a mean
---

## Three clocks per job {#measure}

Let arrival be $a$, first dispatch $s$, completion $c$ and required CPU service $b$. **Response time** $s-a$ records the first opportunity to run. **Turnaround** $c-a$ measures time to finish. For a job that never blocks, waiting is $c-a-b$. If the job blocks, subtract its blocked intervals too when measuring time eligible but waiting.

Three jobs arrive at time 0 in order A, B, C with demands 6, 2, 1. Assume one core, no blocking and no overhead. First come, first served runs each job to completion. First start times are 0, 6, 8 and finish times 6, 8, 9. C spends eight times its service demand waiting.

## Share the front of the queue {#slices}

**Round robin** takes the first ready job and runs it for up to $q$ time units. This time quantum is a positive integer here. If the job still has work left, it rejoins the tail of the queue. A short job releases the CPU as soon as it finishes. With $q=2$, the running jobs and durations are A2, B2, C1, A2, A2. Total service stays nine. The final two slices can run without changing threads.

::: compute Record first dispatch and completion
```python
from collections import deque

def schedule(q):
    if not isinstance(q, int) or q <= 0:
        raise ValueError("The time quantum must be a positive integer")
    ready = deque(zip('ABC', [6, 2, 1]))
    start, end = {}, {}
    now = 0
    while ready:
        job, left = ready.popleft()
        start.setdefault(job, now)
        used = min(left, q)
        now += used
        if left > used:
            ready.append((job, left-used))
        else:
            end[job] = now
    assert now == 9
    return [(j, start[j], end[j]) for j in 'ABC']

for q in (1, 2, 6):
    print(q, schedule(q))
```
```output
1 [('A', 0, 9), ('B', 1, 5), ('C', 2, 3)]
2 [('A', 0, 9), ('B', 2, 4), ('C', 4, 5)]
6 [('A', 0, 6), ('B', 6, 8), ('C', 8, 9)]
```
Raising the quantum from 1 to 2 lets B finish at 4 instead of 5, but delays C’s finish from 3 to 5. The smallest quantum need not finish every short job earliest. In practice even the bookkeeping for each expired slice costs time.
:::

::: widget name=slice-order
Change A’s demand and the quantum. Which choices minimise mean response for this queue? The small ticks mark dispatches, including consecutive slices of A.
:::

## Why shorter jobs first? {#exchange}

For a different objective, minimise mean turnaround among nonpreemptive orders when all jobs are available at zero and lengths are known. Compare adjacent lengths $x>y$ starting at $t$. Their completion sum is $2t+2x+y$. Swapping reduces it by $x-y$, leaving later completions unchanged. Repeated swaps lead to shortest job first. Different arrival times may make a swap infeasible. If service times are unknown, the result still gives a benchmark, but the scheduler cannot always tell which job is shortest.

## Exercises {#exercises}

:::: exercise Find A’s wait {#ex-2-1} ★
At quantum 2 how long does A wait despite starting at zero?
::: solution
Finish 9 minus service 6 gives 3. B and C consume that time between A’s first and second slices.
```check
same(9-6,3)
```
:::
::::

:::: exercise A different objective {#ex-2-2} ★★
Find the smallest nonpreemptive mean turnaround here.
::: solution
Order C, B, A gives completions 1, 3, 9. The exchange proof establishes the mean $13/3$ is optimal under these assumptions.
```check
same((1+3+9)/3,13/3)
```
:::
::::

:::: exercise Account for switches {#ex-2-3} ★★★
Charge one unit each time a different job takes over, with no initial cost. Find the finish time of the last job for quanta 1 and 2.
::: solution
At 1, the order begins A, B, C, A, B, A and remains A, giving five changes. At 2 the compressed order A, B, C, A gives three. Add to 9 for 14 and 12 respectively.
```check
same((9+5,9+3),(14,12))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which measure stops at first dispatch?
- [ ] Turnaround
- [ ] Service
- [x] Response
> Later interruptions do not change that first instant.

? Where does a runnable job go when its quantum expires?
- [ ] Blocked list
- [x] Tail of the ready queue
- [ ] Head of the queue
> The job is still runnable and waits its turn.

? Which assumption lets the exchange proof rearrange jobs freely?
- [x] All ready at zero
- [ ] Different release times
- [ ] Unbounded switching cost
> An unreleased shorter job cannot run yet.
```
