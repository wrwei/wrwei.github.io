---
title: 矩阵李群
lead: 旋转矩阵和单位四元数可以表示同一个旋转，角速度场则描述这个旋转如何随时间变化。学习在这些表示之间转换，观察不可交换的运动怎样产生李括号，并恢复螺旋运动的轴线。
---

## 从单位元出发 {#start}

模块 1–2 对矩阵约束求微分，利用幂级数从生成元得到群元素。模块 3–4 由左不变向量场导出李括号，并证明群同态怎样作用于指数曲线。模块 5–8 将这些工具用于旋转、同一旋转的两种四元数表示、相机朝向与刚体运动。最后的项目从给定的刚体位移反推出一个恒定的生成元。

建议温习[群作用](../abstract-algebra/module_05_ZH.html#actions)、[正则值](../smooth-manifolds/module_03_ZH.html#regular)、[向量场括号](../smooth-manifolds/module_04_ZH.html#bracket)与[覆叠](../algebraic-topology/module_04_ZH.html#cover)。还会用到收敛幂级数、复共轭、点积和叉积。全程使用实光滑流形，即使矩阵元素为复数也是如此。

<!-- modules -->

## 学习资料 {#materials}

我们对列向量作主动变换。相乘之前先写下作用次序。学习时可对照[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。[八个 Python 实验](lie-groups-code.zip)彼此独立，仅用标准库。
