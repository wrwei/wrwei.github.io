---
title: 术语表
lead: 使用这些术语与另一位工程师一起评审变更。
---

## 行为与测试 {#design}

| English | 中文 | 含义 |
| --- | --- | --- |
| Acceptance criterion | 验收条件 | 给定初始条件下要求的可观察行为 |
| Invariant | 不变式 | 每个已提交状态都必须满足的性质 |
| Module boundary | 模块边界 | 将调用者与内部实现决策隔开的接口 |
| Atomic operation | 原子操作 | 对客户端表现为不可分割的一次变化的操作 |
| Contract test | 契约测试 | 按承诺行为检查实现的可复用测试 |
| Test oracle | 测试判定依据 | 用于判断正确性的过程或观察 |
| Mutant | 变异体 | 为评估测试而刻意修改的版本 |

## 变更与运行 {#change}

| English | 中文 | 含义 |
| --- | --- | --- |
| Refactoring | 重构 | 保持规定可观察行为的内部变更 |
| Backfill | 回填 | 为已有记录补充新的表示 |
| Idempotence | 幂等性 | 再次应用相同变换不会产生额外效果 |
| Receipt | 回执 | 用于重放的已存请求参数与决定 |
| Continuous integration | 持续集成 | 频繁整合变更并执行可重复检查 |
| Canary release | 金丝雀发布 | 先让候选版本处理有限流量 |
| Error budget | 错误预算 | 目标允许的不合格事件数量或比例 |
| Rollback | 回退 | 恢复先前的运行状态或版本 |
