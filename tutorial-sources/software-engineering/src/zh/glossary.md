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
| Atomic operation | 原子操作 | 在客户端看来一次完成、不可分割的操作 |
| Contract test | 契约测试 | 检查实现是否符合约定行为的可复用测试 |
| Test oracle | 测试判定依据 | 用于判断结果是否正确的过程或观测值 |
| Mutant | 变异体 | 为评估测试而刻意修改的版本 |

## 变更与运行 {#change}

| English | 中文 | 含义 |
| --- | --- | --- |
| Refactoring | 重构 | 改变内部结构，同时保持约定的可观察行为 |
| Backfill | 回填 | 为已有记录补充新的表示 |
| Idempotence | 幂等性 | 再次应用相同变换不会产生额外效果 |
| Receipt | 回执 | 为重试而保存的原始请求参数和处理结果 |
| Continuous integration | 持续集成 | 频繁整合变更并执行可重复检查 |
| Canary release | 金丝雀发布 | 先让候选版本处理有限流量 |
| Error budget | 错误预算 | 目标允许的不合格事件数量或比例 |
| Rollback | 回退 | 恢复先前的运行状态或版本 |

## 长期维护 {#later}

| English | 中文 | 含义 |
| --- | --- | --- |
| Reproduction | 复现 | 造出一个每次都失败、能暴露故障的小用例 |
| Bisection, binary search | 二分查找 | 每次测试剩余部分的中间，找出弄坏东西的那次改动 |
| Flaky test | 不稳定的测试 | 什么都没有改，却时而通过、时而失败的测试 |
| Characterisation test | 特征测试 | 与旧代码记录下来的答案作比较，不管那些答案对不对 |
| Code review | 代码评审 | 改动投入使用之前，由另一个人读一遍 |
| Capture–recapture | 捕获再捕获法 | 根据两份独立清单的重叠部分，估计隐藏的故障 |
| Dependency | 依赖 | 你的程序所使用的、别人写的软件包 |
| Semantic versioning | 语义化版本 | 用三个数说明新版本是否可能弄坏东西 |
| Diamond | 菱形依赖 | 两个软件包都需要第三个软件包，而且可能是不同的版本 |
| Lock file | 锁定文件 | 记录测试过的确切版本 |
| Outage | 服务中断 | 用户无法按预期使用服务的一段时间 |
| Blameless review, postmortem | 不追责的复盘 | 问是什么让一个决定看上去没问题，而不问是谁作的决定 |
