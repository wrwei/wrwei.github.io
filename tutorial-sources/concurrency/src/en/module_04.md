---
title: Did the calls behave like a queue?
part: 2
minutes: 55
needs: FIFO queues, recursion and permutations
lead: A later call returns first. Decide whether the history is still correct by looking for a legal sequential explanation that respects real time.
goals:
  - Distinguish overlapping and ordered calls
  - Find a linearisation point for a protected queue
  - Check short complete histories by enumeration
---

## Specify a sequential object first {#contract}

Use an initially empty FIFO queue. `put(v)` appends an integer and returns success. `poll()` removes and returns the first value, or returns `None` without changing an empty queue. Unlike [the blocking take](module_03_EN.html#shutdown), poll can report an empty open queue. Record every invocation, response and result. Here all calls complete, each thread makes at most one call at a time, and event numbers give the exact order of invocations and responses.

A history is **linearizable** if its operations can be arranged into a legal sequential history preserving each result, with A before B whenever A returned before B began. Intuitively each call takes effect at one instant between invocation and response. Overlapping calls have no such real-time edge between them, although their results can still constrain their order.

## A call overtakes its neighbour {#orders}

Put A inserts 4 during events 1 to 6. Put B inserts 9 during 2 to 3. Poll C runs from 4 to 5. B must precede C. A overlaps both. If C returns 4, order ABC works. If C returns 9, BCA works. Returning empty cannot work because B has finished and nothing else removes a value.

::: compute List all explanations for each return value
```python
from itertools import permutations

interval = {'A':(1,6), 'B':(2,3), 'C':(4,5)}
values = {'A':4, 'B':9}

def explains(order, answer):
    for i, first in enumerate(order):
        for later in order[i+1:]:
            if interval[later][1] < interval[first][0]:
                return False
    queue = []
    for call in order:
        if call in values:
            queue.append(values[call])
        elif (queue.pop(0) if queue else None) != answer:
            return False
    return True

for reply in [4, 9, None]:
    print(reply, [''.join(p) for p in permutations('ABC')
                  if explains(p, reply)])
```
```output
4 ['ABC']
9 ['BAC', 'BCA']
None []
```
The inner test rejects a candidate if a call placed later had already returned before the earlier one started. The replay checks the sequential specification independently. There are six permutations even for three calls. For longer traces prune the search as soon as a required predecessor is absent or a result is impossible.
:::

## From one history to an implementation {#point}

In a single-mutex implementation, choose the append, the removal or the empty observation inside the protected section as the **linearisation point**. The mutex orders these points. By induction the protected list after each point equals the sequential queue after that many operations. Each point lies inside its call, so the order respects every non-overlap edge. The proof needs every access to follow this discipline. Progress is a separate question.

## Exercises {#exercises}

:::: exercise Real-time edges {#ex-4-1} ★
Which edge would disappear if C began before B returned and still ended after B began?
::: solution nocheck
B before C. The calls would overlap. If C returns 9, B must still take effect before C because only B inserts 9.
:::
::::

:::: exercise Count the witnesses {#ex-4-2} ★★
How many legal orders give C the value 9? Explain each.
::: solution
BAC and BCA both put 9 first. In BAC the 4 is behind it. In BCA the 4 is appended after removal.
```check
same(len([p for p in ['ABC','BAC','BCA'] if p[0]=='B']),2)
```
:::
::::

:::: exercise One check, two removals {#ex-4-3} ★★★
Two polls overlap on a queue containing only 4. Both return 4 and no other operation runs. Could either order work?
::: solution nocheck
No. Whichever poll is first consumes the sole 4. The second must return empty. A faulty implementation might read the front value outside the lock and return that stale value even after another caller removes it.
:::
::::

## Check yourself {#quiz}

```quiz
? What must any witness preserve?
- [ ] Completion order of overlapping calls
- [x] Results and non-overlap order
- [ ] Equal durations
> The effect can precede a delayed response.

? Where can an empty poll take effect?
- [x] At a protected observation of emptiness
- [ ] Before the call begins
- [ ] After the call ends
> The observation lies inside its interval.

? What does a successful finite replay establish?
- [ ] Every future history is correct.
- [ ] No thread can starve.
- [x] This history has an explanation.
> Other schedules need proof or separate analysis.
```
