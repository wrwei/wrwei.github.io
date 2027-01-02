---
title: 泛函分析
lead: 在函数空间中度量误差，通过迭代求解方程，再看无穷维怎样改变逼近与求逆问题。
---

## 从这里开始 {#start}

两条误差曲线可以有相同的总面积，峰值却相差很大。先选一个能反映所关心误差的范数。以后会发现，这个选择会影响哪些测量连续、逼近是否有极限以及逆问题会把噪声放大多少。

本课始终使用实向量空间。可以先复习线性代数中的[基](../linear-algebra/module_04_ZH.html#basis)、[核](../linear-algebra/module_05_ZH.html#four-spaces)和[正交性](../linear-algebra/module_07_ZH.html#projection)，再复习实分析中的[完备性](../real-analysis/module_02_ZH.html#cauchy)、[级数](../real-analysis/module_03_ZH.html#tails)、[一致收敛](../real-analysis/module_08_ZH.html#uniform)与[积分](../real-analysis/module_07_ZH.html#sums)。主要的无穷维例子是数列空间与连续函数空间。[测度论](../measure-theory/index_ZH.html)为继续学习可积函数空间提供背景。

前三个模块建议依次阅读。模块 4–6 发展对偶理论与希尔伯特空间几何。模块 7 直接用到前三个模块。最后一课通过含噪重建问题把两条线索合起来。每个模块都有附解答的练习、自测和可选的计算实验。[Python 示例](functional-analysis-code.zip)只需标准库。

<!-- modules -->

## 参考资料 {#reference}

估计误差时可查阅[公式表](formulas_ZH.html)，学习记号时可查看[术语表](glossary_ZH.html)，阅读[常见错误](mistakes_ZH.html)则能了解有限维直觉在哪里可能失效。
