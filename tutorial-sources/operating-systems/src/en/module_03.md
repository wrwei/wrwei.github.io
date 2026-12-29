---
title: Blocking without losing a wake-up
part: 2
minutes: 55
needs: Module 1 and Python functions
lead: A producer has put work in a queue. Its only consumer is asleep. Reconstruct a schedule that leaves the work stranded and repair the sleep protocol.
goals:
  - Distinguish persistent state from a notification
  - Identify the gap between testing and sleeping
  - Justify a condition-variable loop under a mutex
---

## A legal interleaving {#race}

The consumer may remove an item only when the shared queue is nonempty. The producer appends an item and sends a notification. Assume sequential consistency and a notification that wakes a current waiter but is discarded if nobody is waiting. An empty queue is a fact about data. A notification is an event that can pass.

::: example The missing waiter nocheck
C checks the empty queue, releases its lock and is preempted before it registers to sleep. P acquires the lock, adds an item and notifies nobody. C resumes and sleeps based on its earlier observation. Even if both queue accesses were individually protected, C may now sleep forever if no more items arrive.
:::

## Enumerate the producer’s positions {#model}

::: compute Insert one indivisible production step
```python
def trial(order):
    full = stale_empty = asleep = False
    for event in order:
        if event == 'C':
            stale_empty = not full
        elif event == 'W':
            asleep = stale_empty
        elif event == 'P':
            full, asleep = True, False
    return full and asleep

orders = ['PCW', 'CPW', 'CWP']
for schedule in orders:
    print(schedule, trial(schedule))
assert [s for s in orders if trial(s)] == ['CPW']
```
```output
PCW False
CPW True
CWP False
```
C checks the queue, W decides whether to sleep using that saved result, and P adds an item and notifies any waiter. The model stops before any item is removed. The predicate returned is “work exists and the consumer sleeps”. If P cannot occur between C and W, neither remaining order ends in this state. This enumeration is exhaustive only for these three events.
:::

## Preserve the queue invariant {#condition}

Use a mutex, a lock with at most one holder, for every test and change to the queue. A condition variable’s wait operation makes the transition from holding the mutex to waiting and releasing it atomic with respect to producers taking that mutex. A waking thread must reacquire it before returning from the wait. Here is pseudocode for an unbounded buffer.

| Producer holding mutex | Consumer holding mutex |
| --- | --- |
| `queue.append(item)` | `while empty(queue): wait(cv, mutex)` |
| `notify_one(cv)` | `item = queue.pop_front()` |

Unlock after the column’s final step and process the item outside the critical section. Another consumer might remove the only item before a woken thread reacquires the mutex. The loop rechecks the real predicate, also covering spurious wake-ups. Mutual exclusion and the loop ensure safe removal. Progress still depends on future production, notification and scheduling.

## Exercises {#exercises}

:::: exercise Count the schedules {#ex-3-1} ★
For the three-event model, how many orders preserve C before W, and how many strand work?
::: solution
P has three insertion positions in CW. Only the middle one strands work. This says nothing about the probabilities of schedules.
```check
same(3*2//2,3)
```
:::
::::

:::: exercise Why release during a wait? {#ex-3-2} ★★
A consumer waits on an empty queue while retaining the only mutex needed by the producer. Can another core fix it?
::: solution nocheck
The producer still needs the held lock to change the predicate. A spare core may run it up to the lock request, but no further. The consumer depends on an event that its lock prevents.
:::
::::

:::: exercise Make a bounded buffer {#ex-3-3} ★★★
Capacity is three. Add a condition for producers and state a safety invariant and the notifications needed.
::: solution nocheck
Maintain $0\le \mathrm{size}\le3$ under one mutex. Use separate condition variables for space and data. Producers wait in a loop while full. Consumers wait in a loop while empty. Each removal notifies a producer waiting for space and each insertion notifies a consumer waiting for data. The guarded single-step changes preserve both bounds.
:::
::::

## Check yourself {#quiz}

```quiz
? A producer appends an item and notifies with no waiter. If nothing is removed, what remains true?
- [ ] The queue is empty
- [x] The item is in the queue
- [ ] A wake-up is stored
> The data persists even if the event is lost.

? What must be checked after reacquiring the mutex?
- [x] The queue predicate
- [ ] Core count
- [ ] How long the producer ran
> Another thread can change the state before lock acquisition.

? What follows from guarding every removal by nonemptiness under one lock?
- [ ] No consumer ever waits
- [x] No removal from an empty queue
- [ ] Every thread runs soon
> Safety leaves scheduling open.
```
