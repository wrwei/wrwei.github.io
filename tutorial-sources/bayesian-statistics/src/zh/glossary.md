---
title: 术语表
lead: 点击术语查看相关计算或推导。
---

## 概率模型 {#learning}

- **[先验](module_01_ZH.html#joint) · Prior**　在给定当前观测之前，未知量的概率分布。
- **[先验预测分布](module_01_ZH.html#joint) · Prior predictive distribution**　将抽样模型对先验取平均后得到的数据分布。
- **[后验](module_01_ZH.html#conditioning) · Posterior**　给定观测数据后未知量的条件概率分布。
- **[边缘似然](module_01_ZH.html#conditioning) · Marginal likelihood**　在实际观测记录处，将数据密度按模型的参数先验积分所得的值。
- **[贝叶斯因子](module_01_ZH.html#odds) · Bayes factor**　两个模型对相同观测数据给出的边缘似然之比。
- **[共轭性](module_02_ZH.html#conjugacy) · Conjugacy**　先验分布族经指定似然更新后仍属于该族的性质。
- **[后验预测分布](module_02_ZH.html#prediction) · Posterior predictive distribution**　给定当前记录后未来观测的条件分布。
- **[预测方差](module_02_ZH.html#spread) · Predictive variance**　未来结果的波动，包含抽样与参数不确定性。
- **[雅可比因子](module_03_ZH.html#scale) · Jacobian factor**　变换密度时使用的逆变换的雅可比行列式的绝对值。
- **[非正常先验](module_03_ZH.html#improper) · Improper prior**　总质量无穷、不能直接给出概率分布的先验测度。
- **[敏感性分析](module_03_ZH.html#derivative) · Sensitivity analysis**　研究建模假设变化如何改变结论。

## 报告与决策 {#decisions}

- **[可信集](module_04_ZH.html#sets) · Credible set**　给定记录后，后验概率至少达到指定水平的参数集合。
- **[最高后验密度集](module_04_ZH.html#sets) · Highest posterior density set**　在指定尺度上取后验密度最高的区域形成的集合。
- **[后验期望损失](module_04_ZH.html#actions) · Posterior expected loss**　按目标量的条件分布平均后，选择某行动的代价。
- **[样本信息期望价值](module_04_ZH.html#information) · Expected value of sample information**　行动前允许额外观测一个样本时，最优损失的预期降低量。
- **[后验预测检验](module_05_ZH.html#replicate) · Posterior predictive check**　将观测特征与拟合模型生成的复制数据中的该特征分布比较。
- **[留出样本](module_05_ZH.html#validation) · Held-out sample**　为评价预测表现而保留、不参与拟合和修改模型的数据。

## 分层与模拟 {#computing}

- **[超参数](module_06_ZH.html#hierarchy) · Hyperparameter**　较低层未知量所属总体分布的参数。
- **[可交换性](module_06_ZH.html#hierarchy) · Exchangeability**　联合概率分布在置换标签后保持不变的性质。
- **[部分汇聚](module_06_ZH.html#shrink) · Partial pooling**　将组内信息与经由总体模型共享的信息结合。
- **[蒙特卡洛标准误](module_07_ZH.html#independent) · Monte Carlo standard error**　在观测数据固定时，重复模拟时数值估计量的标准差。
- **[细致平衡](module_07_ZH.html#mh) · Detailed balance**　每对状态在平稳分布下的双向概率流量相等。
- **[有效样本量](module_07_ZH.html#errors) · Effective sample size**　针对某个估计平均值的方差所对应的等效独立样本量。
- **[严格恰当损失](module_08_ZH.html#score) · Strictly proper loss**　报告真实分布才能唯一最小化其期望的预测损失。
