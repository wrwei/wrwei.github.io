---
title: Project — a scheduler meets a page fault
part: 3
minutes: 75
needs: Modules 1–5 and Python queues
lead: A job waits for a page while another has useful work. Build a simulator that separates hidden device time, idle time and delay after wake-up.
goals:
  - Specify simultaneous wake and expiry events
  - Validate a scheduler using per-job and global accounting
  - Test a scheduling claim against alternative fault delays
---

## Define the experiment {#rules}

Two single-threaded processes arrive at zero, with A ahead of B. A executes two CPU units, touches a missing page, blocks for $d$ units of device service, then executes two more CPU units. The delay $d$ is a positive integer. B requires five CPU units and has no faults. Use one core and round robin with positive integer quantum $q$. Charge no switching or fault-entry cost. Device service overlaps CPU work.

Use half-open intervals $[t,t+1)$. A wake appends A to the ready queue without preempting a running slice. At a boundary, append a waking process before requeuing an expired slice. Blocking or finishing takes priority over requeuing. If no work is ready, mark the idle interval with a dot.

## A hand trace to test against {#hand}

::: example A wake in the middle of a slice nocheck
With $q=2,d=3$, A runs from 0 to 2 and wakes at 5. B runs from 2 to 4, then starts another slice. A waits until 6, finishes at 8 and B uses the last unit. The elapsed time is nine although the device worked for three units. Counting the device time twice would predict twelve.
:::

## Save both clocks {#simulate}

::: compute Resume a faulting process
```python
from collections import deque

def run(q, delay):
    if any(not isinstance(n, int) or n < 1 for n in (q, delay)):
        raise ValueError("Quantum and delay must be positive integers")
    left = {'A': 4, 'B': 5}
    ready = deque('AB')
    wake = None
    finish, trace = {}, []
    while len(finish) < 2:
        job = ready.popleft() if ready else '.'
        for _ in range(q if job != '.' else 1):
            trace.append(job)
            now = len(trace)
            if now == wake:
                ready.append('A')
                wake = None
            if job == '.':
                break
            left[job] -= 1
            if left[job] == 0:
                finish[job] = now
                break
            if job == 'A' and left[job] == 2:
                wake = now + delay
                break
        else:
            ready.append(job)
    assert trace.count('A') == 4 and trace.count('B') == 5
    assert len(trace) == 9 + trace.count('.')
    waiting = (finish['A']-4-delay, finish['B']-5)
    assert min(waiting) >= 0
    return ''.join(trace), waiting

for q in [1, 2, 5]:
    for delay in [3, 8]:
        print(q, delay, *run(q, delay))
assert run(2, 3) == ('AABBBBAAB', (1, 4))
assert run(2, 2)[0] == 'AABBAABBB'
```
```output
1 3 ABABBBABA (2, 3)
1 8 ABABBBB....AA (1, 2)
2 3 AABBBBAAB (1, 4)
2 8 AABBBBB...AA (0, 2)
5 3 AABBBBBAA (2, 2)
5 8 AABBBBB...AA (0, 2)
```
Each output row gives the quantum, fault delay, CPU trace and ready waiting times for A and B. The Python `for … else` requeues only when a whole slice ends without a `break`. The last assertion checks an exact tie at time 4. Enqueuing B before waking A would give another trace even with the same total CPU demand.
:::

## Explain a change in policy {#report}

Submit a table for $q=1,2,5$ and $d=1,\ldots,8$. Record both completion times, mean waiting time and the idle count. From the trace, verify A’s turnaround equals four plus blocked time plus ready waiting. For a fixed delay, find two schedules with the same makespan but different mean waits. Which has the lower mean? Then reverse the tie rule for $q=2,d=2$ and identify when the two traces first diverge. Preserve the service assertions for both versions.

## Exercises {#exercises}

:::: exercise Wait after a wake {#ex-7-1} ★
Find A’s ready waiting at $q=5,d=3$.
::: solution
B runs without interruption from 2 to 7. A wakes at 5, so it waits two units. Its completion at 9 also gives $9-4-3=2$.
```check
same(9-4-3,2)
```
:::
::::

:::: exercise A long fault {#ex-7-2} ★★
Predict the idle interval and makespan at $q=2,d=8$.
::: solution
A blocks at 2, wakes at 10. B finishes at 7. Idle time is $[7,10)$, then A needs two units, giving a makespan of 12.
```check
same(9+(10-7),12)
```
:::
::::

:::: exercise Same utilisation, different mean {#ex-7-3} ★★★
Compare mean waiting at $d=3$ for $q=2$ and $q=5$.
::: solution
At 2 the waits are 1 and 4. At 5 they are 2 and 2. Both traces keep the CPU busy for nine units, but the second reduces the mean from 2.5 to 2 by finishing B earlier, at the expense of A.
```check
same(((1+4)/2,(2+2)/2),(2.5,2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What can happen while A waits for a page?
- [x] B can run
- [ ] A uses the same CPU slot
- [ ] The CPU must idle
> The device and CPU can work concurrently.

? If A wakes just as B’s quantum expires with B still runnable, who joins the tail first?
- [ ] Neither job
- [x] Waking job
- [ ] Expired job
> This convention is part of the model.

? Which total stays fixed across all runs?
- [ ] Total elapsed time
- [ ] A’s completion time
- [x] Nine CPU service units
> The assignments of service are fixed in advance.
```
