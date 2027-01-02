---
title: 操作系统
lead: 内核如何共享处理器、内存和持久存储？跟踪一次缓慢读取背后的决策，观察另一个可运行作业能隐藏哪些延迟。
---

## 从哪里开始 {#start}

先学习[计算机科学基础模块 10](../cs/module_10_ZH.html)。若不熟悉程序计数器的保存，可复习[寄存器和指令执行](../computer-architecture/module_02_ZH.html)。实验会用到 Python 字典、循环和队列。

前两课讨论谁可以运行。接着学习等待中的线程如何唤醒、如何根据虚拟地址找到页面，以及内存满时应该逐出哪一页。最后两课恢复中断的文件更新，并把 CPU 调度和设备等待结合起来。

<!-- modules -->

## 运行实验 {#resources}

下载[七份 Python 脚本](operating-systems-code.zip)并解压，用 Python 3.10 或更新版本执行 `python module_01.py`。示例只用标准库。

每份脚本都在内存中模拟一种策略。先在纸上标出各个事件，预测改变一条规则最早会在哪一步影响轨迹。若想深入学习协调机制，可继续学习[并发与并行计算](../concurrency/index_ZH.html)。如果结果正确但来得太晚也算失败，可以接着学习[嵌入式与实时系统](../embedded-systems/index_ZH.html)。

还可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。
