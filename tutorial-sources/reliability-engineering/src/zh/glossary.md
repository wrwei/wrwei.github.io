---
title: 可靠性术语表
lead: 区分失效事件、故障状态与恢复耗时。
---

## 任务度量 {#failure}

| English | 中文 | 含义 |
| --- | --- | --- |
| Failure | 失效 | 丧失规定功能 |
| Reliability | 可靠度 | 规定任务期间连续提供所需服务的概率 |
| Hazard rate | 失效率 | 给定存活条件下的瞬时失效率 |
| Mean time to failure | 平均失效前时间 | 首次失效前运行寿命的期望 |
| Common cause | 共因 | 影响多个功能或副本的同一原因 |
| Right censoring | 右删失 | 观察结束时寿命尚未结束 |
| Exposure | 暴露量 | 处于失效风险下的累计运行时间 |

## 恢复度量 {#restore}

| English | 中文 | 含义 |
| --- | --- | --- |
| Availability | 可用度 | 指定时刻能够提供服务的概率 |
| Maintainability | 维修度 | 规定条件下在期限内完成指定维修的概率 |
| Mean time between failures | 平均故障间隔时间 | 本课程按相邻失效之间的平均运行时间计 |
| Downtime | 停机时间 | 规定服务不可用的时长 |
| Restoration | 恢复 | 回到能够提供规定服务的状态 |
| Empirical quantile | 经验分位数 | 达到给定累积比例的最小观测时长 |
| Changeover | 切换 | 将服务转移给另一单元 |
