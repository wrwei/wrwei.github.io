---
title: 贝叶斯统计
lead: 沿着一个模拟质检问题，从两种可能的生产线设置出发，逐步建立批次分层模型，设计算法抽取后验样本，再用留出的数据评价决策。
---

## 你要预测哪一个批次？ {#plan}

检验员从一大批产品中抽取十件，发现两件有缺陷。下一件产品有缺陷的概率是多少？从同一批产品中再取五件，其中至少三件有缺陷的概率是多少？多一次检查是否值得？若车间收到新批次的产品，问题就变了。我们将追踪哪些观测共享同一未知概率，以及答案怎样依赖生产模型。

建议先学习[概率论与数理统计](../probability-statistics/index_ZH.html)和[统计推断](../statistical-inference/index_ZH.html)。一般条件化证明用到[条件期望](../measure-probability/module_04_ZH.html#existence)。学习模拟章节前可复习[有限马尔可夫链](../stochastic-processes/module_03_ZH.html#mixing)。计算示例采用形状参数为正的贝塔分布、形状–速率约定的伽马分布与 Python 标准库。

每课包括推导、三道带解答的练习、简短自测和可复现计算。下载 [Python 示例](bayesian-statistics-code.zip)。先运行 `python module_05.py` 研究最初的缺陷模式，再运行 `python module_06.py` 与 `python module_07.py`，比较修订模型中的精确求和与抽样。

<!-- modules -->

## 将最后一次检查单独留出 {#project}

到模块 5 时，已有八个完整训练批次。在阅读留出结果前，先为[新批次](module_08_ZH.html#brief)写下预测分布和行动。比较训练数据中异常高的缺陷数带来的警示、新批次的预测评分与所选行动的实际损失，解释为何它们未必指向同一方向。

学习时可查阅[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)与[常见误区](mistakes_ZH.html)。
