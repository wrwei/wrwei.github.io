---
title: 预训练实战
lead: 用真实团队使用的工具运行一次预训练：从一台设备到许多台设备，从预算到模型卡。
---

## 从这里开始 {#start}

基础模型与预训练讲解预训练做什么、为什么这样做；本系列讲如何动手去做。一个项目贯穿全系列：一个几百行的训练器，从基础模型与预训练中的玩具解码器逐步成长为一个约 1.24 亿参数的 GPT-2 small 级模型。第 1 部分在一台设备上工作：用 PyTorch 实现模型，把数据存成词元（token）并精确地读回，让设备跑得快的几个手段，以及用一次扫描（sweep）和一个学习率调度训练的现代解码器。第 2 部分把工作分散到许多设备上：数据并行，用 ZeRO 和 FSDP 做分片，张量并行、流水线并行和上下文并行，以及运行它们的集群和作业。第 3 部分是训练本身：根据预算做计划，运行并调控训练，评估和发布模型，最后是作为综合项目（capstone）的一份从预算到模型卡的配方（recipe）。

本系列用 Python、NumPy、tokenizers 和 CPU 版 PyTorch 运行数值实验。一个 CPU 上的几个进程代替几块 GPU，因此数据并行、分片并行、张量并行和流水线并行都以玩具规模真实地运行，并测量它们的内存和通信。同样的脚本配置成面向 GPU 和集群的版本，与它们并列给出，旁边附有已发表的训练所报告的数字。每个模块都有数值经过核对的例题、三道附解答的练习和一个简短的自测。

**多进程实验的运行环境。** 模块 5–8 和 12 的下载脚本使用 `fork` 启动子进程，建议在支持 Gloo 和本地回环通信的 Linux 环境中运行。Windows 不提供 `fork`，而 [Python 文档](https://docs.python.org/zh-cn/3/library/multiprocessing.html#contexts-and-start-methods)指出在 macOS 上使用它可能导致子进程崩溃。使用 Mac 的读者可以按[模块 7 的启动说明](module_07_ZH.html#mac-launch)复现该模块的实验。

你需要学过[基础模型与预训练](../llm/index.html)，至少是模块 4、5、11、12 和 17，或者 [AI 系列模块 8](../ai/module_08_ZH.html)，还需要会 Python。[AI 系统](../ai-systems/index.html)讲解 GPU、通信和一个训练步的构成，从第 2 部分开始会有帮助。

<!-- modules -->

## 参考资料 {#reference}

做练习时可以参考[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误指南](mistakes_ZH.html)。
