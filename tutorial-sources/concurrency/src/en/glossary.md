---
title: Concurrency glossary
lead: Match each guarantee with the question it answers.
---

## Shared state {#sharing}

| English | 中文 | Meaning |
| --- | --- | --- |
| Atomic step | 原子步骤 | An indivisible transition in the model |
| Interleaving | 交错执行 | A merge of steps respecting the required order |
| Mutex | 互斥锁 | A lock with at most one owner at a time |
| Condition variable | 条件变量 | A mechanism for releasing the mutex while waiting and reacquiring it before rechecking the shared state |
| Deadlock | 死锁 | A set of workers each waiting for an action that only a blocked member of that set can perform |
| Starvation | 饥饿 | A participant is indefinitely denied progress |

## Correctness and cost {#reasoning}

| English | 中文 | Meaning |
| --- | --- | --- |
| Linearisation point | 线性化点 | Instant during a call chosen to represent its effect |
| Compare-and-swap | 比较并交换 | Atomic update conditional on the expected old value |
| Lock-free | 无锁 | System-wide progress even if a particular participant stalls |
| Barrier | 屏障 | A point that requires all participants in a group to arrive before proceeding |
| Span | 跨度 | Length of the longest chain of dependent operations |
| Exclusive scan | 排他扫描 | Prefix computation omitting the current element |
