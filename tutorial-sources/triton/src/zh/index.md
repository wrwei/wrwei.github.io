---
title: 用 Triton 编写 GPU kernel
lead: 用 Triton 编写 GPU kernel，证明它们正确，读懂编译器把它们变成了什么，并知道它们能有多快。
---

## 从这里开始 {#start}

AI 系统解释了为什么分块、融合和 FlashAttention 能让 GPU 变快；预训练实战把它们打开。本系列动手编写它们。第 1 部分讲授 Triton 的编程模型：在张量的各个块上运行的程序网格、归约、编译器生成的代码，以及在张量核心上做矩阵乘法。第 2 部分编写训练 Transformer 所需的 kernel：反向传播、从不同时保存全部 logits 的融合交叉熵，以及 FlashAttention 的前向和反向传播。第 3 部分在 GPU 上测量 kernel，把它们接入 PyTorch 和 `torch.compile`，处理低精度和新硬件，最后用你自己写的 kernel 加速预训练实战中的 124M 模型。

每个经过核对的示例都能在一台普通计算机上运行。Triton 的解释器在 CPU 张量上运行与 GPU 相同的 kernel 源代码，所以每个 kernel 都在这里对照 PyTorch 测试；Triton 还能在没有 GPU 的情况下为指定的 GPU（A100、H100、Blackwell）编译每个 kernel，所以各课可以阅读并核对它生成的指令、寄存器和共享内存。速度来自统计 kernel 所需的字节和算术，以及已发表的测量结果，从不来自本机上的秒表。每个模块都有数值经过核对的例题、三道附解答的练习和一个简短的自测。

你需要会 Python 和 PyTorch，并学过 [AI 系统](../ai-systems/index.html)（至少是模块 4 到 6）或[预训练实战，模块 3](../pretrain/module_03_ZH.html)。不要求会 CUDA C++。

<!-- modules -->

## 参考资料 {#reference}

做练习时可以参考[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误指南](mistakes_ZH.html)。
