---
title: 并发与并行计算
lead: 两个闸口漏记了一位访客，转账一直在等待，先完成的线程把靠后的帧放到了前面。逐步追踪这些故障，写出保持用户预期次序的程序。
---

## 学习准备 {#start}

需要掌握 Python [列表](../cs/module_03_ZH.html#s3)和[函数](../cs/module_03_ZH.html#s4)、[图](../graph-theory/module_01_ZH.html#layers)的基础知识与[操作系统入门](../cs/module_10_ZH.html)。学习时建议分栏记录共享状态、私有值和用户已观察到的结果。先试闸口模拟器，再读完整的历史清单。

<!-- modules -->

## 计时之前先预测 {#run}

解压 [Python 示例](concurrency-code.zip)，使用 Python 3.10 或更高版本运行 `python module_01.py`。多数实验显式控制调度。模块 3、7 使用真实线程。无论哪个线程先完成，都要检查结果是否符合约定。有关计时与缓存，参见[计算机体系结构](../computer-architecture/index_ZH.html)。如果生产者不能停下来等待空位，参见“嵌入式与实时系统”中的[环形缓冲区](../embedded-systems/module_06_ZH.html#ring)。

用[速查表](formulas_ZH.html)查阅界限，用[术语表](glossary_ZH.html)核对概念，再用[常见错误](mistakes_ZH.html)检验修复方案。
