---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Concurrency {#concurrency}

| Term | Meaning |
|---|---|
| Process | A running program with its own memory. |
| Thread | A sequence of instructions scheduled within a process, sharing the process's memory. |
| Global interpreter lock (GIL) | The lock a CPython thread must hold to run Python bytecode, so that one thread runs Python code at a time. |
| Free-threaded build | An optional CPython build, since Python 3.13, without the GIL. |
| asyncio | Python's library for running many tasks in one thread; each task gives up control at an `await`. |
| Event loop | The loop that resumes whichever asyncio task is ready to continue. |
| Speed-up | The time on one worker divided by the time on $p$ workers. |
| Amdahl's law | The speed-up of a fixed problem, limited by the part that cannot be shared. |
| Gustafson's law | The scaled speed-up when the problem grows with the number of workers. |
| Interleaving | One order in which the steps of several threads can run. |
| Race condition | A result that depends on the interleaving. |
| Lost update | An update overwritten by another thread that loaded the old value. |
| Atomic operation | An operation that no other thread can observe half done. |
| Compare-and-swap (CAS) | An atomic instruction that writes a new value only if the location still holds the expected one. |
| Fetch-and-add | An atomic instruction that adds to a location and returns its old value. |
| Lock-free | Progressing without locks, so that a paused thread cannot stop the others. |
| Store buffer | A queue in which a core holds its stores while later loads go ahead. |
| Memory model | The rules for when one thread's writes become visible to another. |
| Happens-before | The ordering, created by locks, atomics and thread start and join, that guarantees visibility. |
| Hogwild! | Lock-free asynchronous gradient descent that accepts occasional lost updates. |
| Producer and consumer | The thread or task that makes items, and the one that uses them. |
| Bounded queue | A queue with a maximum size, whose `put` blocks when full. |
| Backpressure | The slowing of a producer by a full queue, travelling back along a pipeline. |
| Pipeline | Stages joined by queues, all working at once on different items. |
| Bottleneck | The slowest stage, which sets a pipeline's throughput. |
| Throughput | Items completed per unit of time. |
| Latency | The time one item takes from entering to leaving. |
| Little's law | In steady state, items in the system equal their arrival rate times the time each spends there. |
