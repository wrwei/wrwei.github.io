---
title: 数据库
lead: 两名工作人员把同一台相机许给了不同的借用人。用 SQLite 设计借用系统，判断数据库能兑现哪些承诺。
---

## 服务台的一天 {#start}

建议先学习[计算机科学基础模块 12](../cs/module_12_ZH.html)，掌握简单的 SQL 查询读法和 Python 程序的运行方法。本课程先明确每行数据记录的事实，再从报表应有的内容推导出计算机必须读取哪些数据页。最后检查两人同时办理借用或借出操作中途失败时，记录能否保持一致。

<!-- modules -->

## 在本地运行服务台 {#workshop}

下载[七个实验](databases-code.zip)，使用带标准 sqlite3 模块且开启断言的 Python 3.10 或更高版本。在解压目录中运行 `python module_01.py`。表建在内存或临时文件夹中。先预测结果，包括重复项和缺失值，再改动一条假设重新实验。

准备审计时可查阅[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。接着学习[分布式系统](../distributed-systems/index_ZH.html)，思考响应丢失会怎样。如果借用人姓 O’Neil，又会怎样？答案在[网络安全防御基础模块 4](../cybersecurity/module_04_ZH.html#quote)。
