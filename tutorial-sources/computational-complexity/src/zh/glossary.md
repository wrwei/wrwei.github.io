---
title: 术语表
lead: 阅读每个定义时都要对应到具体判定问题或资源。
---

## 实例与机器 {#language}

| English | 中文 | 含义 |
| --- | --- | --- |
| Instance | 实例 | 一个问题的某个编码输入 |
| Decision problem | 判定问题 | 把实例分为肯定和否定两类的问题 |
| Certificate | 证书 | 随实例提供、供检验的证据 |
| Soundness | 可靠性 | 对否定实例，所有允许的证书都无法通过验证 |
| Completeness | 完备性 | 每个肯定实例都有符合限制且能通过验证的证书 |
| Configuration | 格局 | 输入固定时的机器状态、读写头位置和工作存储内容 |

## 转换与搜索 {#tools}

| English | 中文 | 含义 |
| --- | --- | --- |
| Literal | 文字 | 布尔变量或其否定 |
| Clause | 子句 | 文字的析取 |
| Reduction | 归约 | 此处指在所有输入上有定义，且保持肯定和否定答案的多项式时间转换 |
| NP-hard | NP 困难 | 每个 NP 语言都可以归约到此问题 |
| NP-complete | NP 完全 | 属于 NP 且具有 NP 困难性 |
| Matching | 匹配 | 两两没有公共端点的边的集合 |
| Maximal matching | 极大匹配 | 无法再加入任何边的匹配 |
| Approximation ratio | 近似比 | 对于最小化问题，近似比 $\rho$ 表示算法保证所给方案的代价不超过最优代价的 $\rho$ 倍 |
