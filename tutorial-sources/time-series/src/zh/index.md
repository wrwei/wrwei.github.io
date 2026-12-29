---
title: 时间序列
lead: 研究改变采样间隔会保留哪些信息，怎样利用有限历史作预测，以及如何在不偷看未来的情况下比较方法。
---

## 面对每条记录先问两个问题 {#start}

昨天的信息有助于预测明天吗？真正做预测时，是否已经掌握这些信息？从两条直方图相同的短记录出发，推导描述持续性、季节规律和随机水平变化的模型。最后的实验用模拟服务负载记录比较提前一天与提前一周的预测。

请先熟悉[概率论与数理统计](../probability-statistics/index_ZH.html)、基本[线性代数](../linear-algebra/index_ZH.html)和几何级数。[随机过程](../stochastic-processes/index_ZH.html)介绍样本路径。最优预测的论证可参考[条件期望](../measure-probability/module_04_ZH.html#prediction)，频率计算可参考[离散傅里叶变换](../fourier-analysis/module_07_ZH.html#dft)。

每个模块包含算例、三道带解答的练习和自测题。[Python 示例](time-series-code.zip)仅依赖标准库，在本地生成所有数据。先运行 `python module_01.py`。保持时间戳原有顺序，在查看输出前先预测相关系数的符号。

<!-- modules -->

## 构造可以评估的预测 {#practice}

可随时查阅[公式表](formulas_ZH.html)与[术语表](glossary_ZH.html)。若某个估计看似过于精确或季节预测好得出奇，请重读[常见误区](mistakes_ZH.html)。对每个方法都记录预测步长、各起点可用信息、训练窗口、评分规则和分母。

在[结课项目](module_08_ZH.html#experiment)中，按同一组日期运行三种候选方法。改变一个建模假设，解释比较结果为什么可能变化。既报告实验说明了什么，也说明部署团队还需测量哪些量。
