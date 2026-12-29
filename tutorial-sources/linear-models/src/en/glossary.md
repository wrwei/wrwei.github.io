---
title: Glossary
lead: Follow each term to a worked use of it.
---

## Fitting and precision {#fit}

- **[Design matrix](module_01_EN.html#coding) · 设计矩阵.** Each row specifies the predictors used for one response.
- **[Estimable target](module_01_EN.html#estimable) · 可估目标.** A linear function of coefficients admitting a linear unbiased estimator.
- **[Confounding](module_01_EN.html#confounding) · 混杂.** The design mixes contributions from factors that cannot be separated in the fitted model.
- **[Hat matrix](module_01_EN.html#projection) · 帽子矩阵.** Orthogonal projection taking responses to least-squares fitted values.
- **[Partial slope](module_02_EN.html#partial) · 偏回归系数.** A slope obtained after subtracting the projections of both the response and the predictor onto the space spanned by the other design columns.
- **[Residual degrees of freedom](module_03_EN.html#noise) · 残差自由度.** Dimension of the space perpendicular to the fitted columns.
- **[Prediction interval](module_03_EN.html#prediction) · 预测区间.** A range calibrated to include a new response over repeated samples.
- **[Analysis of variance](module_04_EN.html#anova) · 方差分析.** Comparison of variation explained by different fitted directions with residual variation.
- **[Contrast](module_04_EN.html#contrasts) · 对比.** A linear combination of group means with coefficients summing to zero.
- **[Leverage](module_05_EN.html#leverage) · 杠杆值.** Sensitivity of a row's fitted value to a unit change in its own response.
- **[Cook's distance](module_05_EN.html#influence) · 库克距离.** Scaled change across all fitted values upon deleting a case.
- **[Pure error](module_05_EN.html#replication) · 纯误差.** Variation among independent replicates at identical predictor settings.

## Experimental design {#plan}

- **[Experimental unit](module_06_EN.html#units) · 试验单位.** The smallest unit that can receive a separately assigned treatment.
- **[Potential outcome](module_06_EN.html#potential) · 潜在结果.** The response that one unit would give under a specified assignment.
- **[Block](module_06_EN.html#blocks) · 区组.** A set of similar units randomised internally.
- **[Sharp null](module_06_EN.html#blocks) · 尖锐零假设.** A hypothesis sufficiently specific to recover relevant missing potential outcomes.
- **[Main effect](module_07_EN.html#four) · 主效应.** A comparison averaged across the levels of the other factor.
- **[Interaction](module_07_EN.html#coding) · 交互作用.** The effect of one factor varies with the level of another.
- **[Aliasing](module_07_EN.html#fraction) · 效应混杂.** Several effects share a column up to sign on the selected design rows.
- **[Practical margin](module_08_EN.html#brief) · 实际意义门槛.** The minimum gain of practical interest chosen before inspecting outcomes.
