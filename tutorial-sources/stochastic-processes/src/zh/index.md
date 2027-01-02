---
title: 随机过程
lead: 跟踪有限缓冲区中的数据包，研究信号越界的概率，再设计满足时限要求的排队系统。
---

## 一条记录能告诉我们什么？ {#start}

一个缓冲区当前为空。它可能在接下来的一分钟内至少装满一次，也可能恰在一分钟后处于满状态。两者的概率可以相差很大。为了弄清原因，我们将从三状态转移矩阵出发，研究连续路径、随机观测时刻，最终在两个相互制约的目标之间权衡，确定系统容量。

开始前请熟悉[条件概率](../math/module_21_ZH.html#s3)、[条件期望](../probability-statistics/module_03_ZH.html#variance)、[矩阵乘法](../linear-algebra/module_03_ZH.html#composition)和基本[微积分](../calculus/index_ZH.html)。模块 3 使用强大数定律。证明中用到的积分结论可参阅[测度论](../measure-theory/index_ZH.html)。我们把布朗运动的存在性作为起点，推导例子中使用的穿越公式。

每课都有交互实验、可复现的计算、三道带解答的练习和自测题。可以试试[阈值报警](module_06_ZH.html#tradeoff)或[读数之间的隐蔽越界](module_07_ZH.html#intervals)。[Python 示例](stochastic-processes-code.zip) 只用标准库。解压后运行 `python module_01.py`，比较截至某时刻曾经装满的概率与当时处于满状态的概率。

<!-- modules -->

## 选择路线 {#routes}

若以排队项目为目标，请依次学习模块 1–5 和[模块 8](module_08_ZH.html#brief)。若关注监测与首次穿越，先学习模块 1–2 和 4，再研究[停时](module_06_ZH.html#stopping)和[布朗桥](module_07_ZH.html#bridge)。学完八课可以看出相同论证在不同情形下的用法。

可随时查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见误区](mistakes_ZH.html)。作答时说明初始分布、可以利用的信息，以及用步数、实际时间还是事件次数计时。
