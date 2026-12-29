---
title: 数据库术语表
lead: 用借用实例理解各个术语。
---

## 从事实到报表 {#design}

| English | 中文 | 含义 |
| --- | --- | --- |
| Candidate key | 候选键 | 能唯一标识一行的最小列集 |
| Foreign key | 外键 | 对其他表或同一张表中的键的引用 |
| Functional dependency | 函数依赖 | 决定属性相同则依赖属性也相同 |
| Projection | 投影 | 选择需要的列 |
| Outer join | 外连接 | 可同时保留未匹配行的连接 |
| NULL | 空值 | 信息缺失的标记 |

## 从存储到恢复 {#execution}

| English | 中文 | 含义 |
| --- | --- | --- |
| Selectivity | 选择率 | 通过条件的输入行比例 |
| Index | 索引 | 与数据一同维护的辅助访问结构 |
| Skew | 数据倾斜 | 不同键的频率或负载分布不均 |
| Serialisability | 可串行化性 | 按给定观察标准与某次串行执行等价 |
| Rollback | 回滚 | 撤销中止事务的影响 |
| Checkpoint | 检查点 | 恢复时使用的已记录状态与日志位置 |
