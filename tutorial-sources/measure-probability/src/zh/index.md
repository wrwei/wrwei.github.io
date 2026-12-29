---
title: 测度概率论
lead: 研究稀有事件如何影响期望、预测可以利用哪些信息，以及独立随机变量之和在什么条件下收敛。
---

## 同一概率空间上的一系列实验 {#goal}

一个监视器的报警概率不断减小。警报最终会停止吗？一个估计量在每条路径上都趋于零。它的平均误差也必定消失吗？一个模拟器给每条有限二进制记录赋予正概率。它能通过改变权重，重现无限序列上的另一种分布吗？这些问题取决于量词顺序、可用信息或极限类型。

本课衔接[概率论与数理统计](../probability-statistics/index_ZH.html)和[测度论](../measure-theory/index_ZH.html)。请复习[单调收敛](../measure-theory/module_05_ZH.html#mct)、[支配收敛](../measure-theory/module_06_ZH.html#dct)、[乘积测度](../measure-theory/module_07_ZH.html#product)与[密度](../measure-theory/module_08_ZH.html#rn)。模块 7 还会使用初等复指数。

每课包含可自行重构的证明、三道带解答的练习、简短自测和可复现计算。[Python 示例](measure-probability-code.zip)仅用标准库。运行 `python module_08.py`，看看为何一个几乎总能生成成功试验的提议分布仍会给出很差的估计。

<!-- modules -->

## 怎样检查学习进度 {#routes}

阅读截断证明前，先尝试从方差之和有限时的级数收敛性推导强大数定律。学习中心极限定理时，分别指出独立性、二阶矩与候选极限分布在哪里使用。最后的项目比较估计量的精确方差与一次运行所报告的方差。

学习时可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)及[常见误区](mistakes_ZH.html)。若想把这些方法用于首达时间、报警和连续路径，请继续学习[随机过程](../stochastic-processes/index_ZH.html)。
