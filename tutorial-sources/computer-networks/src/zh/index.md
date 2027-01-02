---
title: 计算机网络
lead: 跟踪分组如何跨越链路，以及回复怎样返回发送方。预测排队、路由变化、重传与重新加载页面的成本。
---

## 从哪里开始 {#start}

先学习[计算机科学基础模块 11](../cs/module_11_ZH.html)。课程会用到二进制数、速率、列表与字典。计算最短路由之前可以复习[图的入门知识](../cs/module_07_ZH.html)。

先判断分组在哪里等待、路由器怎样选择下一跳。跟踪网络变化时的转发决策，再判断确认能说明什么。最后的项目把多种缓存与一条持久连接放到同一条时间线上。

<!-- modules -->

## 运行实验 {#resources}

下载[七份 Python 脚本](computer-networks-code.zip)并解压，用 Python 3.10 或更新版本执行 `python module_01.py`。示例只用标准库。

实验完全离线运行，每个实验模拟一条具体规则。先预测丢失一条消息或推迟一个事件的影响，再修改轨迹检验预测。可以继续学习[分布式系统](../distributed-systems/index_ZH.html)，推理多个通信进程的行为。沿途的任何一台计算机都能读取或改写分组，所以[网络安全防御基础模块 3](../cybersecurity/module_03_ZH.html#claim) 会问：这条消息是谁发的？

还可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。
