---
title: 预训练实战
lead: 在 CPU 上训练小型解码器，从故障中恢复作业，再利用测量结果规划更大规模的训练。
---

## 从这里开始 {#start}

假设训练作业在深夜中断了。重新启动后，怎样知道模型接下来会读到哪些词元？我们分三个阶段搭建训练器。每个阶段都有一个可以检验的结果。

1. **单设备，模块 1–4。** [移植 NumPy 解码器](module_01_ZH.html#tensors)，检查梯度，保存数据加载器状态，用相同的词元对照两次训练。接着测量一步训练的开销，给小模型调参。
2. **多设备，模块 5–8。** 把数据、参数或计算分给不同的工作进程。[人为引入故障](module_08_ZH.html)，对照恢复后的模型和全程未中断的模型。
3. **完整训练流程，模块 9–12。** 制定预算，排查异常批次，在留出文本上评估模型。[综合项目](module_12_ZH.html)要规划一个约有 1.24 亿个参数的模型。先验证它的初始损失，再用小模型演练训练、恢复和发布流程。

**先修知识。** 需要会写 Python，熟悉[解码器](../llm/module_04_ZH.html)和[训练循环](../llm/module_05_ZH.html#training)。[人工智能第 8 模块](../ai/module_08_ZH.html)提供了简短的入门介绍。学习调度、数值稳定性和现代解码器时，可回顾[《基础模型与预训练》](../llm/index_ZH.html)的模块 11、12 和 17。估算 GPU 和通信开销时，可参考[《AI 系统》](../ai-systems/index_ZH.html)。

**运行实验。** 把 [Python 脚本和数据](pretrain-code.zip)一起解压，按 `README.txt` 安装依赖，在解压目录中运行 `python module_01.py`。模块 5–8 和 12 在 CPU 上启动多个进程，使用 Gloo 和本地回环网络。详见 [Linux 和 macOS 运行说明](module_07_ZH.html#mac-launch)。另附的 GPU 和集群示例用于说明部署方式。每个模块都有例题、三道附解答的练习和自测题。

<!-- modules -->

## 参考资料 {#reference}

做练习时可随时查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误指南](mistakes_ZH.html)。沿着[人工智能学习路线](../artificial-intelligence/study-path/zh/#train)可以继续学习评估和部署。
