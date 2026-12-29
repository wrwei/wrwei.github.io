---
title: 交换代数
lead: 环能够揭示一点的哪些信息？从素理想出发，逐点考察一个模的局部性质，再利用有限扩张找回尖点曲线上缺失的函数。
---

## 通过环研究一条曲线 {#route}

参数化 $t\mapsto(t^2,t^3)$ 给 $y^2=x^3$ 的每个点都配上了唯一的参数。这个参数本身能否在原点附近写成正则函数？为了回答这一问题，需要比较曲线上的函数环与直线上更大的多项式环。

模块 1–2 引入素理想与模。模块 3–4 把分母变成系统检验正合性的工具。模块 5–6 证明两条有限性结论，并用商向量空间计算局部生成元数。模块 7–8 将首一方程与有限生成模联系起来，并通过计算正规化、导子与纤维环完成尖点曲线项目。

建议复习[理想与商环](../abstract-algebra/module_07_ZH.html#ideals)、向量空间的基和行列式。我们用[佐恩引理](../set-theory-logic/module_05_ZH.html#zorn)保证合适的理想存在。各例所需的交换代数在本课程中逐步建立。几何方面可参看[用子环描述尖点曲线](../algebraic-geometry/module_03_ZH.html#cusp)及[有理逆映射](../algebraic-geometry/module_04_ZH.html#birational)。

<!-- modules -->

## 学习资料 {#materials}

[公式表](formulas_ZH.html)将假设列在各判据旁边。[双语术语表](glossary_ZH.html)可用于查阅术语，[常见错误](mistakes_ZH.html)可用于练习寻找反例。[八个 Python 实验](commutative-algebra-code.zip)仅需标准库，每个都能独立运行。

进一步阅读可选 M. F. Atiyah 与 I. G. Macdonald 的 *Introduction to Commutative Algebra*，继续学习准素分解与维数。David Eisenbud 的 *Commutative Algebra with a View Toward Algebraic Geometry* 则深入讨论与几何的联系。
