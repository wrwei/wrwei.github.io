---
title: AI 系统
lead: 一次训练迭代耗时九秒。增加工作线程、减少内存传输，还是改变 GPU 之间的分工？跟踪一个批次的处理过程，判断哪种改动能缩短耗时。
---

## 从这里开始 {#start}

工作进程准备好一个批次，把它放入队列，等待 GPU 就绪。核函数读取数据，多块 GPU 交换梯度，再进行下一次更新。沿途任何一个环节的延迟都有可能让昂贵的设备闲等。通过八个模块，你将逐段建立模型，再比较用 32 块 GPU 训练同一模型的五种方案。

主线课程只用 CPU 就能完成。解压[八个 Python 实验](ai-systems-code.zip)，在 `ai-systems-code` 目录打开终端，激活 Python 3 虚拟环境。先运行 `python -m pip install numpy`，再运行 `python module_01.py`。下载包包含可以复现的计算。课文另有一些实验需要在本机计时、安装额外软件包或使用 GPU，结果因设备而异。

### 先复习什么

先掌握 Python。学习模块 1–3 时，可以复习[进程与线程](../cs/module_10_ZH.html#s1)，试做[两个线程同时递增计数器的实验](../concurrency/module_01_ZH.html)。进入模块 4 之前，先复习[缓存](../cs/module_09_ZH.html)、[内存带宽](../computer-architecture/module_06_ZH.html)和[矩阵乘法](../ai/module_02_ZH.html)。最后比较训练方案时，会用到 [Transformer](../ai/module_06_ZH.html)、[并行训练](../ai/module_08_ZH.html)和[屋顶线模型](../ai-maths/module_20_ZH.html)。

### 四个浏览器实验

| 实验 | 改变设置之前先预测结果 |
|---|---|
| [让两次更新交错执行](module_02_ZH.html#interleavings) | 在 CAS 循环中让两个线程都读到旧值，哪个线程需要重试？ |
| [跟踪线程束访问的地址](module_04_ZH.html#coalescing) | 将连续读取的起点移动一个字，访问的扇区数会怎样变化？ |
| [比较环形和树形算法](module_07_ZH.html#alpha-beta) | 将延迟加倍，两条耗时曲线的交点会移到哪里？ |
| [选择训练布局](module_08_ZH.html#layouts) | 缩减显存预算后，五种布局中还有哪些能放得下？ |

<!-- modules -->

## 参考资料 {#reference}

随时查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。学完后可以跟踪[数据流水线](../pretrain/module_02_ZH.html)、[测量 Triton 核函数的性能](../triton/module_09_ZH.html)，或学习[语言模型推理服务](../ai/module_10_ZH.html)。也可以返回 [AI 学习路线](../artificial-intelligence/study-path/zh/#systems)。
