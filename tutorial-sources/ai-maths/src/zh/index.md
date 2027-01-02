---
title: AI 与大语言模型的数学基础
lead: 从下一个词元的概率出发，学习训练损失、梯度更新与舍入误差，再进入生成模型、后训练、注意力与模型服务背后的数学。
---

## 从这里开始 {#start}

前八个模块从为词元序列分配概率讲起，再介绍如何拟合模型，以及如何在有限精度下可靠地计算结果。例题使用小词表和线性预测器，便于手算。开始前需要掌握分数、[求和](../math/module_01_ZH.html#s5)与[对数](../precalculus/module_07_ZH.html#log)。模块 2 用到[对数函数的导数](../calculus/module_06_ZH.html#logarithms)，从模块 5 开始还要用到[向量](../linear-algebra/module_01_ZH.html#vectors)和[梯度](../calculus/module_17_ZH.html#gradient)。

模块 9 到 20 讲解[人工智能系列](../ai/index_ZH.html)后面各模块所依赖的数学：变分下界、扩散与对比学习；策略梯度、PPO 与 DPO；注意力缩放、旋转位置编码、卷积与图；以及比较、训练和部署模型时用到的统计与算术。它们以前八个模块为基础，每个模块最后都链接到 AI 系列中用到它的章节。

刚接触条件概率，可以从模块 1 开始。已经学过概率，可以先做模块 3 的练习，再继续学习优化和数值计算。每个模块末尾都有自测和练习解答。[Python 示例](ai-maths-code.zip)仅使用标准库。

<!-- modules -->

## 参考资料 {#reference}

解题时可以查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。[数学基础](../math/index_ZH.html)教程进一步讲解概率分布、统计推断和数值分析。[人工智能系列](../ai/index_ZH.html)介绍这些数学方法在机器学习和语言建模中的应用。
