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
