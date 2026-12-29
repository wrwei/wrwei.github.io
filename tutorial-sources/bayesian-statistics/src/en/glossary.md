---
title: Glossary
lead: Follow a term to the first calculation that uses it or to its derivation.
---

## Probability models {#learning}

- **[Prior](module_01_EN.html#joint) · 先验.** Probability law of the unknowns before conditioning on the current observations.
- **[Prior predictive distribution](module_01_EN.html#joint) · 先验预测分布.** Law of the data after averaging the sampling model over the prior.
- **[Posterior](module_01_EN.html#conditioning) · 后验.** Conditional probability law of the unknowns given the observed data.
- **[Marginal likelihood](module_01_EN.html#conditioning) · 边缘似然.** Data density integrated over a model's parameter prior, evaluated at the observed record.
- **[Bayes factor](module_01_EN.html#odds) · 贝叶斯因子.** Ratio of marginal likelihoods evaluated for two models on the same observed data.
- **[Conjugacy](module_02_EN.html#conjugacy) · 共轭性.** A prior family remains within that family after the specified likelihood update.
- **[Posterior predictive distribution](module_02_EN.html#prediction) · 后验预测分布.** Conditional law of a future observation given the current record.
- **[Predictive variance](module_02_EN.html#spread) · 预测方差.** Variation of a future outcome, accounting for both sampling and parameter uncertainty.
- **[Jacobian factor](module_03_EN.html#scale) · 雅可比因子.** Absolute determinant of the inverse transformation derivative used to transform a density.
- **[Improper prior](module_03_EN.html#improper) · 非正常先验.** A prior measure with infinite total mass that cannot itself define a probability law.
- **[Sensitivity analysis](module_03_EN.html#derivative) · 敏感性分析.** Study of changes in conclusions under variations of the modelling assumptions.

## Reporting and decisions {#decisions}

- **[Credible set](module_04_EN.html#sets) · 可信集.** Parameter set with at least a stated posterior probability conditional on the record.
- **[Highest posterior density set](module_04_EN.html#sets) · 最高后验密度集.** Set formed from the highest posterior density levels on a specified scale.
- **[Posterior expected loss](module_04_EN.html#actions) · 后验期望损失.** Average cost of choosing an action under the conditional law of the target.
- **[Expected value of sample information](module_04_EN.html#information) · 样本信息期望价值.** Expected reduction in optimal loss when allowed to observe an extra sample before acting.
- **[Posterior predictive check](module_05_EN.html#replicate) · 后验预测检验.** Comparison of an observed feature with its distribution in data replicated from a fitted model.
- **[Held-out sample](module_05_EN.html#validation) · 留出样本.** Data kept outside fitting and model revision to assess predictive performance.

## Hierarchies and simulation {#computing}

- **[Hyperparameter](module_06_EN.html#hierarchy) · 超参数.** Parameter of a population distribution for lower-level unknown quantities.
- **[Exchangeability](module_06_EN.html#hierarchy) · 可交换性.** Invariance of the joint probability law under permutations of labels.
- **[Partial pooling](module_06_EN.html#shrink) · 部分汇聚.** Combining information within groups with information shared through a population model.
- **[Monte Carlo standard error](module_07_EN.html#independent) · 蒙特卡洛标准误.** Standard deviation of a numerical estimator over repeated simulations for fixed data.
- **[Detailed balance](module_07_EN.html#mh) · 细致平衡.** Equality of stationary probability flows in both directions for each pair of states.
- **[Effective sample size](module_07_EN.html#errors) · 有效样本量.** Equivalent independent sample size for the variance of a particular estimated average.
- **[Strictly proper loss](module_08_EN.html#score) · 严格恰当损失.** A predictive loss whose expectation is uniquely minimised by reporting the true distribution.
