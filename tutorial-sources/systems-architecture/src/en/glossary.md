---
title: Architecture and interfaces glossary
lead: Read the structural terms alongside the behaviour they are intended to support.
---

## Structure and agreement {#structure}

| English | 中文 | Meaning |
| --- | --- | --- |
| Architecture | 架构 | Major elements, relationships and organising decisions |
| View | 视图 | Representation addressing a particular set of concerns |
| Logical function | 逻辑功能 | Required transformation of inputs into outputs |
| Physical element | 物理要素 | Realised part of the system performing or supporting work |
| Allocation | 分配 | Mapping from required work to its responsible elements |
| Join | 汇合 | Point that requires results from several paths |
| Interface contract | 接口契约 | Agreed conditions governing both sides of an interaction |
| Correlation identifier | 关联标识 | Value tying a reply to its request |
| Idempotence | 幂等性 | Repeating an operation has the same effect as doing it once |

## Timing and availability {#time}

| English | 中文 | Meaning |
| --- | --- | --- |
| Critical path | 关键路径 | Dependency path determining the earliest finish for given durations |
| Budget | 预算 | Allocated allowance for a resource or time |
| Margin | 裕量 | Allowed limit minus predicted or measured use for an upper bound |
| Timeout | 超时 | End of an allowed wait triggering a specified action |
| Transmission time | 传输时间 | Time to put a complete frame onto a link |
| Queueing delay | 排队延迟 | Wait for access to a busy resource |
| Degraded operation | 降级运行 | Retention of a reduced set of functions under adverse conditions |
| Common dependency | 共用依赖 | Element or condition needed by multiple routes |
| Minimal cut set | 最小割集 | Failure set disabling the outcome with no redundant member |
