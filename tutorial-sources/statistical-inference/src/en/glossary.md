---
title: Glossary
lead: Use the linked definitions to separate the data, the target, the rule and the guarantee it offers.
---

## Model and data reduction {#models}

- **[Estimand](module_01_EN.html#model) · 估计目标.** The property of the data-generating law or parameter to be learned.
- **[Identifiability](module_01_EN.html#model) · 可识别性.** Equal laws of the observations force the same target value.
- **[Total variation distance](module_01_EN.html#distinguish) · 全变差距离.** The largest possible absolute discrepancy in probability over events, interpreted as a supremum.
- **[Likelihood](module_02_EN.html#function) · 似然.** The observed density or mass treated as a function of the parameter, with a fixed reference measure.
- **[Sufficiency](module_02_EN.html#sufficient) · 充分性.** A common conditional law of the data given the statistic works throughout the family.
- **[Minimal sufficient statistic](module_02_EN.html#minimal) · 最小充分统计量.** A sufficient summary recoverable from every other sufficient summary, up to null sets.
- **[Natural parameter](module_03_EN.html#form) · 自然参数.** Coefficient of the natural statistic in an exponential family log density.
- **[Log partition function](module_03_EN.html#derivatives) · 对数配分函数.** Logarithm of the integral needed to normalise an exponential tilt.
- **[Completeness](module_03_EN.html#complete) · 完备性.** Every integrable function of the statistic with mean zero throughout the model is almost surely zero under each law.

## Criteria and precision {#estimation}

- **[Risk](module_04_EN.html#loss) · 风险.** Expected loss of a rule over repeated samples at a fixed parameter.
- **[UMVU estimator](module_04_EN.html#improve) · 一致最小方差无偏估计量.** An unbiased estimator of minimum variance among unbiased competitors at every parameter.
- **[Bayes rule](module_04_EN.html#minimax) · 贝叶斯规则.** A rule minimising prior-averaged risk for a specified prior and loss.
- **[Minimax rule](module_04_EN.html#minimax) · 极小极大规则.** A rule minimising the supremum of risk over the parameter space.
- **[Score](module_05_EN.html#score) · 得分.** Derivative or gradient of the log likelihood with respect to the parameter.
- **[Fisher information](module_05_EN.html#score) · 费舍尔信息量.** Expected outer product of the score with itself, equal to its covariance in the regular model.
- **[Nuisance parameter](module_05_EN.html#vector) · 干扰参数.** An unknown parameter needed in the model although the current target concerns another quantity.
- **[Consistency](module_06_EN.html#consistency) · 相合性.** Convergence in probability of an estimator to its target as the sample grows.
- **[Delta method](module_06_EN.html#consequences) · 德尔塔方法.** First-order approximation transferring a limit law through a differentiable transformation.

## Tests and observation designs {#testing}

- **[Size](module_07_EN.html#decision) · 检验大小.** Supremum of the rejection probability over null parameters.
- **[Power function](module_07_EN.html#decision) · 功效函数.** Rejection probability as a function of the parameter.
- **[Pivot](module_07_EN.html#exponential) · 枢轴量.** A function of the sample and parameter with a known law independent of the parameter.
- **[Coverage](module_07_EN.html#invert) · 覆盖率.** Probability that the random set includes the true parameter in repeated experiments.
- **[Right censoring](module_08_EN.html#observed) · 右删失.** A record giving only a lower bound on a lifetime when follow-up ends before failure.
- **[Total exposure](module_08_EN.html#stopping) · 总暴露时间.** Time contributed by all units while under observation and still at risk.
