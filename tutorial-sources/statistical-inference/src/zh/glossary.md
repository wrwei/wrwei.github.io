---
title: 术语表
lead: 借助下列定义区分数据、目标、规则以及规则提供的保证。
---

## 模型与数据简化 {#models}

- **[估计目标](module_01_ZH.html#model) · Estimand**　希望从数据中了解的分布性质或参数属性。
- **[可识别性](module_01_ZH.html#model) · Identifiability**　观测分布相同时，目标值必然相同。
- **[全变差距离](module_01_ZH.html#distinguish) · Total variation distance**　对所有事件的概率差绝对值取上确界。
- **[似然](module_02_ZH.html#function) · Likelihood**　相对于固定参考测度，将观测处的密度或质量视为参数的函数。
- **[充分性](module_02_ZH.html#sufficient) · Sufficiency**　给定该统计量后，同一条件分布适用于整个模型族。
- **[最小充分统计量](module_02_ZH.html#minimal) · Minimal sufficient statistic**　除零测集外，可由其他任意充分统计量恢复的充分统计量。
- **[自然参数](module_03_ZH.html#form) · Natural parameter**　指数族对数密度中自然统计量的系数。
- **[对数配分函数](module_03_ZH.html#derivatives) · Log partition function**　为指数倾斜归一化所用积分的对数。
- **[完备性](module_03_ZH.html#complete) · Completeness**　统计量的可积函数若在整个模型中均值为零，就在各分布下几乎必然为零。

## 准则与精度 {#estimation}

- **[风险](module_04_ZH.html#loss) · Risk**　固定参数处按重复抽样计算的规则期望损失。
- **[一致最小方差无偏估计量](module_04_ZH.html#improve) · UMVU estimator**　在每个参数值处，方差都不超过任何其他无偏估计量的无偏估计量。
- **[贝叶斯规则](module_04_ZH.html#minimax) · Bayes rule**　在给定先验和损失下最小化先验平均风险的规则。
- **[极小极大规则](module_04_ZH.html#minimax) · Minimax rule**　在参数空间上最小化风险上确界的规则。
- **[得分](module_05_ZH.html#score) · Score**　对数似然对参数的导数或梯度。
- **[费舍尔信息量](module_05_ZH.html#score) · Fisher information**　得分列向量与其转置相乘所得矩阵的期望，在正则模型中等于得分的协方差矩阵。
- **[干扰参数](module_05_ZH.html#vector) · Nuisance parameter**　模型中需要、但并非当前目标的未知参数。
- **[相合性](module_06_ZH.html#consistency) · Consistency**　样本量增长时估计量依概率收敛到目标。
- **[德尔塔方法](module_06_ZH.html#consequences) · Delta method**　通过一阶近似将极限分布传递到可微变换后的方法。

## 检验与观测设计 {#testing}

- **[检验大小](module_07_ZH.html#decision) · Size**　对原假设参数下的拒绝概率取上确界。
- **[功效函数](module_07_ZH.html#decision) · Power function**　将拒绝概率表示为参数的函数。
- **[枢轴量](module_07_ZH.html#exponential) · Pivot**　由样本与参数构成、具有已知且不依赖参数的分布的量。
- **[覆盖率](module_07_ZH.html#invert) · Coverage**　重复实验中随机集合包含真实参数的概率。
- **[右删失](module_08_ZH.html#observed) · Right censoring**　失效前结束跟踪时，记录只给出寿命下界。
- **[总暴露时间](module_08_ZH.html#stopping) · Total exposure**　所有设备在被观测且仍可能失效期间贡献的时间总和。
