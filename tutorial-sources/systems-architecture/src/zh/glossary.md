---
title: 架构与接口术语表
lead: 把结构术语和它们要支持的行为放在一起理解。
---

## 结构与约定 {#structure}

| English | 中文 | 含义 |
| --- | --- | --- |
| Architecture | 架构 | 主要要素、关系与组织决策 |
| View | 视图 | 针对一组特定关注点的表示 |
| Logical function | 逻辑功能 | 所需的输入到输出的转换 |
| Physical element | 物理要素 | 执行或支持工作的实际系统组成部分 |
| Allocation | 分配 | 从必要工作到负责要素的映射 |
| Join | 汇合 | 需要多条路径结果的节点 |
| Interface contract | 接口契约 | 约束交互双方的约定条件 |
| Correlation identifier | 关联标识 | 将回复与请求对应起来的值 |
| Idempotence | 幂等性 | 重复操作与执行一次具有相同效果 |

## 时序与可用性 {#time}

| English | 中文 | 含义 |
| --- | --- | --- |
| Critical path | 关键路径 | 给定耗时下决定最早完成时刻的依赖路径 |
| Budget | 预算 | 为资源或时间分配的额度 |
| Margin | 裕量 | 对上限而言，允许值减去预计值或实测值 |
| Timeout | 超时 | 允许等待结束并触发规定动作 |
| Transmission time | 传输时间 | 将完整帧送入链路的时间 |
| Queueing delay | 排队延迟 | 等待使用繁忙资源的时间 |
| Degraded operation | 降级运行 | 不利条件下保留部分功能的运行方式 |
| Common dependency | 共用依赖 | 多条路径都需要的要素或条件 |
| Minimal cut set | 最小割集 | 使目标失效且不含冗余成员的故障集合 |
