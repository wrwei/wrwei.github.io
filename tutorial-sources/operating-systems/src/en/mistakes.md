---
title: Common mistakes
lead: Test a claim by tracing one event at a time.
---

## Waiting and running {#runnable}

**A wake-up runs the waiter immediately.** In the fault project the thread wakes at 5 and runs at 6. Eligibility can precede execution.

**A lock around the test prevents lost wake-ups.** A producer can act after unlocking and before registering to sleep. Use an atomic release-and-wait operation.

**Equal utilisation means equal delays.** In the project, alter the quantum at delay three. Both schedules can fill every cycle while giving different mean waits.

## Identity and lifetime {#identity}

**A TLB miss always reads storage.** A resident page may only need a page-table walk. Check the entry first.

**More frames cannot hurt.** The FIFO trace at four frames has one more fault than at three. The inclusion argument assumes LRU.

**A successful in-memory update survives a crash.** Identify which writes are durable at the failure point and which log records recovery can trust.
