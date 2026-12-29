---
title: 统计推断
lead: 研究样本能识别什么、估计量可以避免哪些误差，以及观测规则怎样改变检验。
---

## 两种不完整记录 {#aim}

探测器报告每小时六个事件，却会漏掉未知比例的到达。延长运行时间能否揭示实际强度？实验室报告四次失效，失效设备的总运行时间为十小时。是否应发出警报？探测器需要校准实验，实验室也许需要找回仍在运行的设备记录。两个问题的第一步都是计算所记录数据的概率分布。

本课衔接[概率论与数理统计](../probability-statistics/index_ZH.html)。证明用到[测度概率论](../measure-probability/index_ZH.html)中的[条件期望](../measure-probability/module_04_ZH.html#tools)、收敛与中心极限定理，以及微积分和初等矩阵代数。初读时可以先完成二项与泊松分布的完备性证明，再回到一般指数族的论证。

每课提供推导示例、三道带解答的练习、简短自测与计算。[Python 示例](statistical-inference-code.zip)只使用标准库。读完最后案例后，分别运行 `python module_07.py` 和 `python module_08.py`，解释相同的四个时刻为什么能与不同的结论相容。

<!-- modules -->

## 应该能够说明哪些理由 {#practice}

面对新问题，先说明估计目标、观测与抽样假设。寻找会给出相同分布的不同参数。提出估计量时，明确比较范围和损失。报告区间时，说明在哪种重复实验下讨论覆盖率，以及结论是精确的还是渐近的。尝试先为[固定截止时间的寿命实验](module_08_ZH.html#observed)写出这些陈述，再阅读解答。

学习时可利用[公式表](formulas_ZH.html)、[术语表](glossary_ZH.html)和[常见误区](mistakes_ZH.html)核对假设。伽马分布与独立等待时间的联系见[随机过程](../stochastic-processes/module_04_ZH.html#arrivals)。
