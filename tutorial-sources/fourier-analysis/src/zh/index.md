---
title: 傅里叶分析
lead: 方波有无穷多个谐波。从逼近、采样到扩散，一路追踪这些谐波，看看频率信息能够恢复什么，又会遗漏什么。
---

## 从这里开始 {#start}

有一种方波近似在跳跃点旁始终偏高，即使总平方误差趋于零。另一种近似却始终在允许的值域内。热传导也保持这个值域，还能立即抹平跳跃。这些区别来自各个方法赋予不同频率的权重。

开始前请熟悉[积分](../calculus/module_09_ZH.html#definite-integral)、[等比求和](../precalculus/module_08_ZH.html#sum)与[欧拉公式](../complex-analysis/module_02_ZH.html#exponential)。[实分析](../real-analysis/index_ZH.html)可供复习极限与一致收敛。模块 4–8 会用到[测度论](../measure-theory/index_ZH.html)中的勒贝格积分与收敛定理。[泛函分析](../functional-analysis/index_ZH.html)提供正交投影的更多背景。本课复内积对第一变量线性。

按顺序阅读模块 1–4 学习傅里叶级数。模块 5–6 转到实直线，角频率也变为连续变量。模块 7 将这两种情形与离散网格联系起来。最后的热方程用到模块 1–6。每课有三道带解答的练习和自测题。[Python 示例](fourier-analysis-code.zip)仅使用标准库。

<!-- modules -->

## 参考资料 {#reference}

在归一化约定之间切换时请先核对[公式表](formulas_ZH.html)。可用[术语表](glossary_ZH.html)查找证明，重建形状正确但尺度不对时可查看[常见错误](mistakes_ZH.html)。
