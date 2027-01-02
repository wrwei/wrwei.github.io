---
title: 偏微分方程
lead: 追踪波的传播，平衡通量，重建稳态温度。每个问题都要弄清哪些数据决定解，哪些估计能保证结果可靠。
---

## 从这里开始 {#start}

保持初始形状不变，换一个方程。输运可以原样搬动这条曲线。波动可以把它分成两个行波。扩散使它变得光滑。达到平衡时，边界值可以影响整个内部。这四种行为需要不同的数据、证明方法和数值检查。

先用[微积分](../calculus/index_ZH.html)复习链式法则、积分和多元函数求导。还需要会求解[初等线性常微分方程](../differential-equations/module_02_ZH.html#factor)。模块 4–6 的模态展开可参考[傅里叶分析](../fourier-analysis/index_ZH.html)。模块 7 用到[测度论](../measure-theory/index_ZH.html)和[泛函分析](../functional-analysis/index_ZH.html)中的实希尔伯特空间方法。模块 5 之后可直接阅读模块 8。

每遇到一个方程，都把定义域、边界数据与微分算子写在一起。当公式不再可微时，检查相应的积分恒等式是否仍成立。每课都有带解答的练习、自测和仅使用标准库的 [Python 实验](partial-differential-equations-code.zip)。

<!-- modules -->

## 参考资料 {#reference}

通过[公式表](formulas_ZH.html)核对符号、波速与步长，查阅[术语表](glossary_ZH.html)复习定义，再用[常见错误](mistakes_ZH.html)检查候选解是否符合给定数据。
