---
title: 广义函数与索伯列夫空间
lead: 从收缩热源在广义函数意义下的极限出发，研究边值问题，最后完成一个有精确误差公式的有限元计算。
---

## 从这里开始 {#start}

点热源位于两个温度传感器之间。网格上所有节点温度都可能完全准确，计算结果却漏掉了真实峰值。为了理解原因，需要描述没有密度的源、折角处的导数，以及只在几乎处处意义下定义的函数的边界值。

请在[测度论](../measure-theory/index_ZH.html)复习积分与收敛。本课使用实值函数与勒贝格测度。学习模块 5 和 6 前，请在[泛函分析](../functional-analysis/index_ZH.html)复习弱收敛、表示定理与压缩映射。[偏微分方程](../partial-differential-equations/index_ZH.html)给出守恒与扩散的例子。[变分法](../calculus-of-variations/module_06_ZH.html#point)则从能量极小化的角度研究同一个点载荷。

模块 1–3 从局部测量构建广义函数理论。模块 4 判定哪些导数有有限能量。模块 5–6 说明点值何时在弱问题中有意义。模块 7–8 求解复合杆问题并作离散化。每课都有附解答的练习、自测与实验。[Python 示例](distributions-sobolev-code.zip)仅需标准库。

<!-- modules -->

## 参考资料 {#reference}

用[公式表](formulas_ZH.html)核对符号与假设，用[术语表](glossary_ZH.html)定位定义，用[常见错误](mistakes_ZH.html)查找意外奇异项和网格误差的原因。
