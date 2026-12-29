---
title: 术语表
lead: 用每个术语对实现提出一个具体问题。
---

## 数据与代价 {#data}

| English | 中文 | 含义 |
| --- | --- | --- |
| Invariant | 不变式 | 初始成立且每步保持的性质 |
| Amortised cost | 摊还代价 | 为各次操作分摊的代价，对任意操作序列，其总和都不小于实际总代价 |
| Load factor | 负载因子 | 每个槽平均存放的键数 |
| Rank | 秩 | 集合中严格较小的键数 |
| Rotation | 旋转 | 保持中序遍历顺序的局部换根操作 |
| Binary heap | 二叉堆 | 每条父子边都满足顺序约束的完全二叉树 |

## 图与决策 {#choice}

| English | 中文 | 含义 |
| --- | --- | --- |
| Relaxation | 松弛 | 经相邻顶点能缩短路径时更新距离标号 |
| Cut | 割 | 将顶点划分为两侧 |
| Representative | 代表元 | 标识一个集合的指定成员 |
| Exchange argument | 交换论证 | 在保持最优值的前提下修改方案，使其包含指定的选择 |
| Dynamic programming | 动态规划 | 组合已保存的重叠子问题的答案 |
| Oracle | 测试预言机 | 提供预期结果的参考过程 |
