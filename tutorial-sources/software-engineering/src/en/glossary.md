---
title: Glossary
lead: Use these terms to review a change with another engineer.
---

## Behaviour and testing {#design}

| English | 中文 | Meaning |
| --- | --- | --- |
| Acceptance criterion | 验收条件 | Observable behaviour required for a particular starting condition |
| Invariant | 不变式 | Property that must hold in each committed state |
| Module boundary | 模块边界 | Interface separating callers from internal implementation decisions |
| Atomic operation | 原子操作 | Operation exposed to clients as one indivisible change |
| Contract test | 契约测试 | Reusable check of an implementation against its promised behaviour |
| Test oracle | 测试判定依据 | Procedure or observation used to judge correctness |
| Mutant | 变异体 | Deliberately modified version used to assess tests |

## Changes and operation {#change}

| English | 中文 | Meaning |
| --- | --- | --- |
| Refactoring | 重构 | Internal change preserving specified observable behaviour |
| Backfill | 回填 | Populating a new representation for existing records |
| Idempotence | 幂等性 | Reapplying the same transformation has no further effect |
| Receipt | 回执 | Stored request parameters and decision used for replay |
| Continuous integration | 持续集成 | Frequent combination of changes with repeatable checks |
| Canary release | 金丝雀发布 | Initial exposure of a candidate to limited traffic |
| Error budget | 错误预算 | Allowed number or fraction of bad events under a target |
| Rollback | 回退 | Restoration of an earlier operational state or version |

## Living with the code {#later}

| English | 中文 | Meaning |
| --- | --- | --- |
| Reproduction | 复现 | A small case that fails every time and shows the fault |
| Bisection, binary search | 二分查找 | Finding the change that broke something by testing the middle of what is left |
| Flaky test | 不稳定的测试 | A test that sometimes fails although nothing has changed |
| Characterisation test | 特征测试 | Compares with recorded answers of the old code, whether they are right or not |
| Code review | 代码评审 | Somebody else reads a change before it is used |
| Capture–recapture | 捕获再捕获法 | Estimates hidden faults from the overlap of two independent lists |
| Dependency | 依赖 | A package by somebody else that your program uses |
| Semantic versioning | 语义化版本 | Three numbers that say whether a new version may break something |
| Diamond | 菱形依赖 | Two packages need the same third one, perhaps in different versions |
| Lock file | 锁定文件 | Records the exact versions that were tested |
| Outage | 服务中断 | A time in which users cannot use the service as intended |
| Blameless review, postmortem | 不追责的复盘 | Asks what made a decision look right, and not who made it |
