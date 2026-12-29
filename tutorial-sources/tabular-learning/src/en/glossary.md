---
title: Tabular learning glossary
lead: Read each term as an operation on the print log.
---

## Rows and rules {#rows}

| English | 中文 | Meaning |
| --- | --- | --- |
| Feature | 特征 | Input available when making the prediction |
| Target | 目标变量 | Outcome to predict for a job |
| Regression | 回归 | Predicting a numerical quantity such as minutes |
| Classification | 分类 | Predicting a category such as long or short |
| Baseline | 基准 | Reference rule against which a candidate is compared |
| Loss | 损失 | Penalty for the discrepancy between prediction and outcome |
| Neighbour | 近邻 | Stored example close to a query under a chosen distance |
| Imputation | 缺失值填补 | Supplying a value when a field is missing |

## Fitting and checking {#fit}

| English | 中文 | Meaning |
| --- | --- | --- |
| Decision stump | 决策树桩 | Tree with a single split |
| Leaf | 叶节点 | Terminal node supplying a prediction |
| Split gain | 划分收益 | Reduction in the chosen cost from separating children |
| Overfitting | 过拟合 | Learning sample details that harm prediction on fresh examples |
| Bootstrap sample | 自助样本 | Rows drawn with replacement from the original table |
| Bagging | 装袋法 | Combining predictors fitted on bootstrap samples |
| Out-of-bag prediction | 袋外预测 | Estimate from fits that omitted a given training row |
| Pipeline | 流水线 | Ordered transformations and prediction rule fitted together |
| Leakage | 信息泄漏 | Using information excluded by the intended prediction protocol |
| Validation set | 验证集 | Separate examples used to choose a procedure |
| Test set | 测试集 | Reserved examples for checking the locked choice |
