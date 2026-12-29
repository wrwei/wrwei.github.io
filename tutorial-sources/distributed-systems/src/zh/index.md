---
title: 分布式系统
lead: 预约响应丢失，客户端能否安全重试？沿着这个问题学习逻辑时钟、法定集合和共识，最后设计能离线工作的售票处。
---

## 每个参与者能看见什么？ {#prepare}

先学习[计算机网络](../computer-networks/index_ZH.html)中的请求、[数据库事务](../databases/module_06_ZH.html)和[并发历史](../concurrency/module_04_ZH.html)。为每个示例分栏记录客户端、服务器与持久存储的状态。只留下客户端一栏，遮住其余各栏。想想客户端还能得出哪些有依据的结论。

<!-- modules -->

## 单机实验室 {#run}

解压 [Python 模拟程序](distributed-systems-code.zip)，使用 Python 3.10 或更高版本运行 `python module_01.py`，无需访问网络。每个脚本聚焦一条协议规则与相应假设。试着删除一条消息或重复一份快照，再把轨迹与预测比较。

用[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)复核最终设计。
