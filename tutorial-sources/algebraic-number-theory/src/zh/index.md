---
title: 代数数论
lead: 在某个二次整数环里，六有两种不同的不可约元分解。沿着这个例子，从元素范数出发，证明理想的唯一分解定理并计算理想类群。
---

## 一个域，两种分解 {#start}

$$
6=2\cdot3=(1+\sqrt{-5})(1-\sqrt{-5}).
$$

这个域里哪些数算整数？会不会有一个未被发现的单位，使两个因子其实互为相伴元？模块 1–4 回答这两个问题，证实唯一性确实失效。模块 5–7 考虑每个元素的全部倍数，得到唯一的一列素理想。模块 8 利用复平面上的圆盘给出各类所需理想代表的范数上界。由此算出的类群解释了开头等式中素理想的两种配对。

全程研究二次域，直接证明其完整整数环中的理想唯一分解定理。建议温习[单位与整环](../abstract-algebra/module_06_ZH.html#units)、[理想与商环](../abstract-algebra/module_07_ZH.html#ideals)以及[最小多项式](../galois-theory/module_01_ZH.html#minimal)。论证还用到同余、初等整数整除性、二阶行列式和平面面积。

<!-- modules -->

## 学习资料 {#materials}

学习时可对照[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。每次计算先写下整数基。将域范数和理想指数分栏记录。[八个 Python 实验](algebraic-number-theory-code.zip)彼此独立，仅用标准库。
