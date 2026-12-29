---
title: 概率论与数理统计
lead: 跟踪繁忙系统中的请求，解释误报、预测等待时间，并判断小规模试验的结果有多可靠。
---

## 要研究的问题 {#start}

监测器报告慢请求过多。单次告警能提供多少证据？如果告警成串出现又该怎么办？完成本系列后，你将能为这些问题建立模型，检验给定的超时率，并设计试验估计额外作业的开销。示例使用模拟数据，便于手算核对。

入门需要分数、集合与代数知识。从模块 2 开始用到基本的[微积分](../calculus/index_ZH.html)，从模块 4 开始还需要少量[线性代数](../linear-algebra/index_ZH.html)。想先复习入门知识，可阅读[数学基础模块 21 至 26](../math/module_21_ZH.html)。

每课包含计算示例、三道附解答的练习和自测。八个交互实验让你分别改变模型的不同部分。可以比较[曾经变慢的概率](module_04_ZH.html#timeline)与当前读数，也可以[修改一次基准试验的响应值](module_08_ZH.html#leverage)，观察预测值怎样变化。[Python 示例](probability-statistics-code.zip)只用到 Python 3.8 及以上版本的标准库。

<!-- modules -->

## 怎样使用本课程 {#resources}

做每道题时，先写下抽样单位、固定条件和随机变化的量。用[公式表](formulas_ZH.html)核对假设，用[术语表](glossary_ZH.html)查找概念，用[常见错误](mistakes_ZH.html)了解看似合理的捷径为什么会失效。

完成[基准试验课题](module_08_ZH.html#diagnostics)时，要解释哪些测量可以算作独立重复。如果改变抽样方案，请在报告区间前重新检查[均值的方差](module_05_ZH.html#dependence)。
