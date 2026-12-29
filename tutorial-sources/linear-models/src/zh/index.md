---
title: 线性模型与试验设计
lead: 从六条胶带的测量出发，逐步开展区组析因试验。推导哪些量可以用最小二乘法估计，判断哪些结论需要随机化。
---

## 什么证据足以支持改变压机设置？ {#start}

一种设置下测得的平均剥离力比另一种高出三牛顿。这是压机造成的差别吗？两种设置是否用在了不同卷材上？若将同一张材料上的每个读数都当作一次单独试验，结论会如何改变？每课都介绍一种方法，帮助我们在下一次试验前提出更精确的问题。全部观测均为模拟数据。

请先熟悉[最小二乘](../linear-algebra/module_08_ZH.html#least-squares)、[回归与预测](../probability-statistics/module_08_ZH.html)以及[检验与置信集](../statistical-inference/module_07_ZH.html)。本课证明矩阵方差及正态理论的结论，再从设计所允许的所有分配方式出发建立另一种推断依据。

每课包含可复现的计算、三道附详细解答的练习及自测。[八个 Python 脚本](linear-models-code.zip)只用标准库。解压后运行 `python module_01.py`。在交互实验中，调节控件前可先预测变化的方向或大小。

<!-- modules -->

## 怎样使用本课 {#routes}

若侧重模型拟合，依次学习模块 1–5，并研究[删行例子](module_05_ZH.html#influence)。若侧重试验设计，先读模块 1、3 和 4，再学习[随机化](module_06_ZH.html#potential)。最后对[24 张材料的试验](module_08_ZH.html#brief)先独立撰写建议，再查看参考分析。

可随时查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)与[常见误区](mistakes_ZH.html)。关于时间上的重复观测，参见[时间序列](../time-series/index_ZH.html)。关于引入先验模型的推断，参见[贝叶斯统计](../bayesian-statistics/index_ZH.html)。
