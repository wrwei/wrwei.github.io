---
title: Evaluation glossary
lead: Use the English and Chinese terms when reading a model report.
---

## Data and decisions {#data}

| English | 中文 | Meaning |
| --- | --- | --- |
| Label | 标签 | Recorded outcome used as the reference. |
| Feature | 特征 | Information presented to a predictor. |
| Leakage | 信息泄漏 | Use of information unavailable under the intended evaluation or deployment conditions. |
| Validation set | 验证集 | Data used to choose between candidate rules. |
| Test set | 测试集 | Held-out data for assessing a frozen choice. |

## Performance {#measure}

| English | 中文 | Meaning |
| --- | --- | --- |
| Precision | 精确率 | Positive fraction among flags. |
| Recall | 召回率 | Flagged fraction among positives. |
| Threshold | 阈值 | Score boundary for taking an action. |
| ROC curve | 受试者工作特征曲线 | True positive rate against false positive rate as the threshold varies. |

## Evidence {#risk}

| English | 中文 | Meaning |
| --- | --- | --- |
| Calibration | 校准 | Agreement of forecast probabilities with conditional event frequencies. |
| Brier score | 布里尔分数 | Here, the mean squared error of binary probability forecasts. |
| Inclusion probability | 入样概率 | Chance that a particular record enters the audit sample under the design. |
