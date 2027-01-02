---
title: 计算机体系结构
lead: 从逻辑门出发，跟踪程序在流水线上的执行。预测何时算术能力翻倍能提高性能，何时改变访存顺序更重要。
---

## 从哪里开始 {#start}

先学习[计算机科学基础模块 9](../cs/module_09_ZH.html)。你需要掌握[二进制位权](../cs/module_02_ZH.html#s1)、Python [循环](../cs/module_03_ZH.html#s2)和[列表](../cs/module_03_ZH.html#s3)。先构造字节加法器和指令解释器，再对带缓存的流水线处理器建立执行成本模型。

这里特意选用小型机器。注意区分指令集保证的行为与具体实现付出的代价。项目通过同一幅图像的两种扫描方式检验这一区别。

<!-- modules -->

## 运行实验 {#resources}

下载[七份 Python 脚本](computer-architecture-code.zip)并解压，用 Python 3.10 或更新版本执行 `python module_01.py`。示例只用标准库。

先手算前三次状态变化。改变一个操作数、延迟或布局，预测哪些观察结果必须保持不变。接着学习[操作系统](../operating-systems/index_ZH.html)，了解内核如何共享这些资源。

还可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。
