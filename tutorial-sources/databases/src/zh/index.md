---
title: 数据库
lead: 两名工作人员把同一台相机许给了不同的借用人。用 SQLite 设计借用系统，判断数据库能兑现哪些承诺。
---

## 服务台的一天 {#start}

先学习[计算机科学基础模块 12](../cs/module_12_ZH.html)，需要能读懂简单 SQL 查询并运行 Python。先确定一条事实的含义，再从报表理应包含的行追溯到机器必须读取的页。最后探究两名工作人员和一次操作失败后留下的记录能否自洽。

<!-- modules -->

## 在本地运行服务台 {#workshop}

下载[七个实验](databases-code.zip)，使用带标准 sqlite3 模块且开启断言的 Python 3.10 或更高版本。在解压目录中运行 `python module_01.py`。表建在内存或临时文件夹中。先预测结果，包括重复项和缺失值，再改动一条假设重新实验。

准备审计时可查阅[速查表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。接着学习[分布式系统](../distributed-systems/index_ZH.html)，思考响应丢失会怎样。
