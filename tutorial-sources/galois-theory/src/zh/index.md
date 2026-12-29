---
title: 域扩张与伽罗瓦理论
lead: 多项式的根之间隐藏着一个对称群。学习找出这个群，由它的子群恢复中间域，再用域的扩张次数证明某些尺规作图不可能完成。
---

## 跟着同一个三次式学习 {#start}

从 $t^3-2$ 的实根开始。模块 1–3 先在一个三次扩域中计算，再添加缺失的根，使扩张次数翻倍。模块 4–5 把共轭根的每种选择变成一种可能的嵌入。模块 6–7 利用分裂域的六个对称找回所有中间域。最后的项目回到几何问题。用直尺和圆规能作出最初的那个根吗？

建议先复习抽象代数中的[多项式商环](../abstract-algebra/module_08_ZH.html#irreducible)、[群作用](../abstract-algebra/module_05_ZH.html#actions)与[陪集](../abstract-algebra/module_03_ZH.html#partition)。还需要基、线性无关与齐次方程组消元的知识。本系列始终在 $\mathbb C$ 内工作，引用代数学基本定理，并在这个特征零的设定下证明有限伽罗瓦对应。

<!-- modules -->

## 学习资料 {#materials}

画出域塔，并在每次计算次数时标明基域。对每个群元素，先追踪它在生成元上的作用。阅读证明时可对照[公式表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)与[常见错误](mistakes_ZH.html)。[八个 Python 实验](galois-theory-code.zip)仅使用标准库。
