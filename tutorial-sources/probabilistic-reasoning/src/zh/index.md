---
title: 概率推理
lead: 社区集市的院子湿了，大厅里还是干的。刚才下雨了，还是开过喷淋？用贝叶斯网络梳理几条观测，再判断园丁的记录值多少。
---

## 从一个十分钟时段开始 {#start}

需要分数、[简单代数](../precalculus/module_01_ZH.html#domain)和 Python [循环](../cs/module_03_ZH.html#s2)、[列表、字典](../cs/module_03_ZH.html#s3)的基础。可以先复习[概率论与数理统计](../probability-statistics/index_ZH.html)。本课的概率、观测和损失都来自一个虚构的集市。我们从已知的局部概率表出发，推断隐藏事件。若想学习怎样从数据中推断未知参数，可以参考[贝叶斯统计](../bayesian-statistics/index_ZH.html)。

每个问题单独记一行。哪个事件尚未查明？实际观察到了什么？还要对哪些变量求和？在[院子实验](module_03_ZH.html#lab)中，每次揭示一条观测前，先预测答案会怎样变化。

<!-- modules -->

## 运行七个实验 {#lab}

解压 [Python 示例](probabilistic-reasoning-code.zip)。使用 Python 3.10 或更高版本运行 `python module_01.py`，保持断言开启。每个脚本都可独立运行，只用标准库。在[模块 5](module_05_ZH.html#rare)中试着换个随机种子。在[结课项目](module_07_ZH.html#brief)中改变一个转移概率，再说明新选择的理由。可随时查阅[速查表](formulas_ZH.html)、[双语术语表](glossary_ZH.html)和[常见错误](mistakes_ZH.html)。想把同一种滤波器用在会移动的东西上，可以继续学习[机器人学模块 5](../robotics/module_05_ZH.html#belief)。

## 延伸阅读 {#reading}

通用算法可参阅 Poole 和 Mackworth 的 *Artificial Intelligence: Foundations of Computational Agents* 第三版。书中的[信念网络](https://artint.info/3e/html/ArtInt3e.Ch9.S3.html)、[精确推理](https://artint.info/3e/html/ArtInt3e.Ch9.S5.html)、[序列模型](https://artint.info/3e/html/ArtInt3e.Ch9.S6.html)、[模拟](https://artint.info/3e/html/ArtInt3e.Ch9.S7.html)和[信息价值](https://artint.info/3e/html/ArtInt3e.Ch12.S4.html)各节进一步介绍了本课使用的方法。完整的方案比较案例可继续学习[工程决策与方案权衡](../decision-analysis/index_ZH.html)。
