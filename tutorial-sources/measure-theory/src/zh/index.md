---
title: 测度论
lead: 从只能分辨两类结果的传感器出发，最后证明在什么条件下改变权重就能把一个概率分布变成另一个。
---

## 从这里开始 {#start}

稠密集怎么会长度为零？怎样防止取极限时积分的质量流失？为了回答这些问题，我们从区间覆盖构造长度，利用水平集给函数积分，再用得到的理论说明何时可以交换运算次序。

需要掌握[可数集](../set-theory-logic/module_03_ZH.html#countable)、[基本证明方法](../math/module_04_ZH.html#s2)、[极限](../real-analysis/module_02_ZH.html#limit)与[级数](../real-analysis/module_03_ZH.html#tails)。[实分析](../real-analysis/index_ZH.html)提供完备性与收敛性的论证，也介绍了可作比较的黎曼积分。本课用 $m$ 表示勒贝格测度，用 $\mu,\nu$ 表示一般的正测度。除非另作说明，下标从一开始。

每课有三道练习，建议先独立思考再打开解答。自测既考查计算，也考查定理的条件。[Python 示例](measure-theory-code.zip)可选做，只需标准库。学完模块 6 后，模块 7 和模块 8 可以独立学习。

<!-- modules -->

## 参考资料 {#reference}

[公式表](formulas_ZH.html)列出交换运算的条件。可用[术语表](glossary_ZH.html)重温定义，再用[常见错误](mistakes_ZH.html)练习寻找缺少条件时的反例。
