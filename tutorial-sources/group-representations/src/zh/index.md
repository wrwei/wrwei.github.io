---
title: 有限群表示论
lead: 在旋转作用下，立方体上的八个读数如何分解成各自独立的模式？先移动三角形的三个顶点，逐步建立特征标理论，再用它预测并构造立方体旋转群作用下的四个分量。
---

## 从置换到线性映射 {#route}

有限集上的群作用使标号移动。给每个标号配上一个基向量，就能叠加测量结果、向不变子空间投影，甚至在换基以后识别重复出现的模式。全程研究有限群和有限维复向量空间。

模块 1–3 证明马施克定理与舒尔引理。模块 4–6 用迹确定重数，说明正则表示包含所有不可约类型，并构造明确的投影算子。模块 7–8 介绍张量积，计算立方体旋转群的完整特征标表并写出八个具体的基函数。

建议复习[置换](../abstract-algebra/module_01_ZH.html#triangle)、[同态](../abstract-algebra/module_04_ZH.html#maps)与[群作用](../abstract-algebra/module_05_ZH.html#actions)。线性代数方面需要掌握基、核、行列式、特征值与内积。证明舒尔引理时会用到代数学基本定理。张量积在课程内介绍。

<!-- modules -->

## 学习资料 {#materials}

计算特征标时可查[公式表](formulas_ZH.html)。[双语术语表](glossary_ZH.html)可供查阅术语，[常见错误](mistakes_ZH.html)列出简短的反例。[八个 Python 实验](group-representations-code.zip) 都只用标准库且能独立运行。

进一步阅读可选 Jean-Pierre Serre 的 *Linear Representations of Finite Groups*，继续学习诱导表示及其特征标。William Fulton 与 Joe Harris 的 *Representation Theory: A First Course* 还讨论了更多对称群的内容及其与李理论的联系。
