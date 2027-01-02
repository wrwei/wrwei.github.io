---
title: 科学计算
lead: 从划分第一张网格到预测未参与拟合的传感器读数，逐步构建并检验数值实验。
---

## 从这里开始 {#start}

一组实测温度对应细杆内部怎样的发热量？许多热源分布都能预测出相近温度。我们先构建误差已知的正向求解器，再探讨如何存储数据、并行计算和对求解过程求导。最后的项目将揭示哪些信息在测量过程中得以保留。

可在数值分析中学习[舍入](../numerical-analysis/module_01_ZH.html#rounding)、[条件数](../numerical-analysis/module_02_ZH.html#conditioning)与[离散化](../numerical-analysis/module_06_ZH.html#differences)的背景，在线性代数中复习[内积](../linear-algebra/module_01_ZH.html#dot)和[特征值](../linear-algebra/module_09_ZH.html#eigenpairs)。模块 6 用到[重复抽样](../probability-statistics/module_05_ZH.html#sampling)，模块 7 用到[多元链式法则](../calculus/module_17_ZH.html#chain-rule)。

模块 1–4 构建求解器与检验方法。模块 5–6 研究归约和随机采样。模块 7–8 用梯度核查反问题。[Python 示例](scientific-computing-code.zip)仅用标准库即可独立运行。每个模块都有带解答的练习与自测。运行实验前，请先写下哪些量应该改变、哪些量应该保持不变。

<!-- modules -->

## 参考资料 {#reference}

可随时用[公式表](formulas_ZH.html)查阅误差界与更新规则，借助[术语表](glossary_ZH.html)理解概念，并在检验失败时查看[常见错误](mistakes_ZH.html)。
