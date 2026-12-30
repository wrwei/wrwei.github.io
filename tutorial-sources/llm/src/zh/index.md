---
title: 基础模型与预训练
lead: 训练一个小型语言模型，检验它学到了什么，再用固定预算规划更大规模的训练。
---

## 从这里开始 {#start}

读到“The small cat near some dogs …”，接下来应该用 *sees* 还是 *see*？一个模型即使能很好地预测大多数词，也可能根据最近的名词选择动词形式。试着[训练两个小型解码器](module_05_ZH.html#training)，测量它们分别给正确单复数形式的动词分配了多少概率，再与平均损失对照。

基础模型从广泛的数据中学习，之后可以适配多种任务。这里从一种已知语法的语言入手。在[模块 1](module_01_ZH.html#floor) 中，你可以算出信源的熵率，它给出了长期平均期望损失的下界。短样本的结果会有波动。之后用同一种语言分别考察重复数据、来源配比、模型架构和训练收尾方式的影响。

可以先复习[概率与对数](../ai-maths/index_ZH.html)，或阅读[数学基础](../math/index_ZH.html)的模块 21–23，再复习[向量与矩阵](../linear-algebra/index_ZH.html)的模块 1–4。学习模块 4 和 5 前，建议先了解[神经网络](../ai/module_02_ZH.html)与[梯度下降](../ai-maths/module_05_ZH.html)。每课都有例题、三道附解答的练习和三道自测题。

下载 [20 个 NumPy 实验](llm-code.zip)，解压后在 `llm-code` 目录打开终端。激活 Python 3 虚拟环境，依次运行 `python -m pip install numpy` 和 `python module_01.py`。先将输出与课文对照，再尝试修改参数。数值库不同，训练结果可能略有差异。

如果不熟悉数组运算，可以先复习 [NumPy 基础](../math/numpy_primer_ZH.html#arrays)。在选修的 [NumPy 批量计算实验](../math/numpy_batches_ZH.html)中，从输入切片开始，跟踪四次下一词元预测，一直算到输出矩阵的梯度。

| 浏览器实验 | 先预测，再调整参数 |
|---|---|
| [合并词元](module_03_ZH.html#bpe) | 在 `aaaa` 中，一步合并能替换多少个相互重叠的相邻对？ |
| [寻找近似重复](module_08_ZH.html#minhash) | 哪些设置会让更多相似度较低的文档对入选？ |
| [分配算力](module_10_ZH.html#beyond) | 固定计算量，如果模型规模翻倍，能训练的词元数会怎样变化？ |
| [扩展上下文](module_19_ZH.html#rope-window) | 增大 RoPE 基数时，哪些坐标对受影响最大？ |
| [安排检查点](module_20_ZH.html#checkpoint-lab) | 保存变慢会怎样影响最优间隔？ |

<!-- modules -->

## 参考资料 {#reference}

学习时可查阅[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误指南](mistakes_ZH.html)。[人工智能系列](../ai/index_ZH.html)还介绍后训练和部署。选择下一个项目时，可以参考 [AI 学习路线](../artificial-intelligence/study-path/zh/#train)和[预训练实战](../pretrain/index_ZH.html)。
