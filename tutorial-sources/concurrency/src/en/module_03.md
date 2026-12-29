---
title: Wake up and check again
part: 2
minutes: 55
needs: Critical sections and mutexes from Module 2
lead: A queue accepts two jobs and then fills. How can a producer wait without preventing a consumer from making space? Decide what happens when the last job has been sent.
goals:
  - State the predicates that allow a put or a take
  - Explain why a wait must release its mutex
  - Design a bounded queue that lets consumers drain pending jobs after closure
---

## What can a worker wait for? {#capacity}

A producer inserts numbered frames. A consumer removes the oldest frame. With capacity $C>0$ and occupancy $n$ maintain $0\le n\le C$. Whenever the consumer falls behind, making a producer wait limits memory growth. This is **backpressure**. If a producer waits for space by repeatedly checking the queue while holding its mutex, the consumer cannot acquire the mutex to remove anything.

A **condition variable** lets a worker check a predicate under a lock, then atomically start waiting and release that lock. On returning it has reacquired the lock. Changing the state and notifying under that same lock closes the gap in which a notification might otherwise arrive before the waiter joins the wait set. The queue records the state. A notification sent when nobody is waiting is lost, so test the state before going to sleep.

## Two sleepers and one job {#wake}

Consumers A and B sleep. The producer adds one job and wakes both. B wins the mutex and removes it. When A reacquires the lock the queue is empty again. Checking only once with `if` would let A attempt a removal from the empty queue. Recheck in a loop, including after a wake-up with no change.

## A complete close protocol {#shutdown}

While the queue is open, a producer can put a job if $n<C$ and a consumer can take one if $n>0$. Closing forbids future puts and wakes everyone. A consumer may still remove a buffered job. Only a closed, empty queue means end of stream. Reserve `None` for that result.

::: compute Run with one producer and one consumer
```python
from collections import deque
from threading import Condition, Thread

cv, jobs, received = Condition(), deque(), []
closed = False

def put(frame):
    if frame is None:
        raise ValueError('reserved')
    with cv:
        while len(jobs) == 2 and not closed:
            cv.wait()
        if closed:
            raise RuntimeError('closed')
        jobs.append(frame)
        cv.notify_all()

def take():
    with cv:
        while not jobs and not closed:
            cv.wait()
        if not jobs:
            return None
        frame = jobs.popleft()
        cv.notify_all()
        return frame

def drain():
    for frame in iter(take, None):
        received.append(frame)

worker = Thread(target=drain)
worker.start()
for number in range(6):
    put(number)
with cv:
    closed = True
    cv.notify_all()
worker.join()
print(received)
assert received == list(range(6))
```
```output
[0, 1, 2, 3, 4, 5]
```
The producer is the main thread. Both types of worker share a wait set. `notify_all()` lets each waiter recheck its own condition once it reacquires the lock. Check that it exits the protected block before waiting for the worker to finish. With one consumer, processing order agrees with removal order. Multiple consumers could finish processing out of order even with perfectly ordered removals. Progress here assumes each runnable worker gets time.
:::

## Exercises {#exercises}

:::: exercise One place left {#ex-3-1} ★
For capacity two, a queue contains [4]. Which operations are allowed before closing?
::: solution nocheck
Either put or take can proceed. The lock serialises them. A second consecutive put must wait after the first fills the queue.
:::
::::

:::: exercise Close with work left {#ex-3-2} ★★
Predict three takes immediately after closing [4,5].
::: solution nocheck
4, then 5, then `None`. Testing closed before looking for jobs would discard accepted work.
:::
::::

:::: exercise Wait for the worker inside the lock {#ex-3-3} ★★★
Move `worker.join()` into the close block. Find a failing schedule.
::: solution nocheck
The worker sleeps in `take`. The main thread sets closed, signals and waits while holding the mutex. The worker must reacquire it to return. Each waits for the other.
:::
::::

## Check yourself {#quiz}

```quiz
? What can change before a woken thread runs?
- [x] Another consumer can take the job.
- [ ] The thread automatically owns the job.
- [ ] The mutex stops protecting state.
> A wake-up grants a chance to recheck.

? What does the wait release?
- [ ] Every lock in the process
- [ ] The contents of the queue
- [x] The associated mutex
> Other workers can now change the predicate.

? Which state ends the stream?
- [ ] Full
- [x] Closed and empty
- [ ] Open and empty
> Closing leaves buffered jobs available.
```
