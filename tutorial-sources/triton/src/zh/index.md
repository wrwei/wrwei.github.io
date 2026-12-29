---
title: 用 Triton 编写 GPU kernel
lead: 编写核函数，用 PyTorch 核对计算结果，再读懂编译器为指定 GPU 生成的代码。
---

## 从这里开始 {#start}

假设片上空间放不下整行 softmax 输入。能否把这一行分块处理，同时保持每个概率不变？先做[两块合并实验](module_02_ZH.html#online-lab)，再把同一思路用于 [FlashAttention](module_07_ZH.html)，省去将整张分数矩阵写回显存的开销。最后在[综合项目](module_12_ZH.html)中推算，为什么单独运行更快的核函数反而可能拖慢整个训练步。

你需要掌握 Python 和 PyTorch，并对张量的形状和步幅有所了解。可以复习 [AI 系统](../ai-systems/index_ZH.html)的模块 4–6，或回顾[一次训练步的开销](../pretrain/module_03_ZH.html)。无需学过 CUDA C++。[AI 学习路线](../artificial-intelligence/study-path/zh/#systems)介绍了这些课程之间的关系。

## 运行示例 {#setup}

浏览器中的实验无需安装软件。要运行 [Python 实验](triton-code.zip)，请解压后按照 `README.txt` 中的说明操作。脚本已经在 Linux 上通过测试，所用版本为 Python 3.12、NumPy 2.4.6、CPU 版 PyTorch 2.16.0 和 [Triton 3.9.0](https://pypi.org/project/triton/3.9.0/)。请在新进程中运行每个脚本，确保[解释器设置](module_01_ZH.html#testing)在导入前生效。先运行 `python module_01.py`。

解释器在 CPU 上依次执行各个程序实例。离线编译能显示针对目标设备生成的指令和资源用量。不同 CPU 的数值结果可能略有差异。这两种检查都无法确定 GPU 上并行写入的相互影响或核函数的实际耗时。[模块 9](module_09_ZH.html)介绍如何在实机上计时。

<!-- modules -->

## 参考资料 {#reference}

做练习时可随时查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。
