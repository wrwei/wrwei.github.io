---
title: Distributed systems glossary
lead: Check which observations a definition permits.
---

## Observations and order {#observation}

| English | 中文 | Meaning |
| --- | --- | --- |
| Timeout | 超时 | A local waiting deadline elapsed without the expected response |
| Idempotence | 幂等性 | Reapplying the same transition leaves the first result state unchanged |
| Partition | 网络分区 | Communication between groups fails while components may continue running |
| Causal past | 因果过去 | Events with a happened-before path to a given event |
| Vector clock | 向量时钟 | A logical clock whose timestamps record one known event prefix per process |

## Decisions and durability {#agreement}

| English | 中文 | Meaning |
| --- | --- | --- |
| Replica | 副本 | A maintained copy of shared state |
| Quorum | 法定集合 | Set of distinct participants sufficient for a specified protocol step |
| Ballot | 轮次 | Numbered attempt to propose a value for a decision |
| Agreement | 一致性 | All decisions for one instance must have the same value |
| Prepared | 已准备 | Durable commitment to follow either final outcome |
| Convergence | 收敛 | Replicas eventually agree under the stated communication and update assumptions |
| Local rights | 本地额度 | Disjoint authority to spend part of a shared capacity |
