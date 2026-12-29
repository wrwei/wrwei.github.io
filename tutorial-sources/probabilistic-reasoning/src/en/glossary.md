---
title: Probabilistic reasoning glossary
lead: Read each term alongside a question about the fair. Distinguish a probability before an observation from the probability of the observation itself.
---

## Questions and evidence {#questions}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Query | 查询目标 | Variable or event whose distribution or probability we seek. |
| Evidence | 证据 | Observed values, such as a positive umbrella report. |
| Prior | 先验概率 | Probability assigned before incorporating the specified evidence. |
| Likelihood | 似然 | Probability of the fixed observation viewed as a function of the hidden state. |
| Posterior | 后验概率 | Probability conditional on the evidence already incorporated. |
| Odds | 赔率 | Probability of an event divided by that of its complement, for a positive denominator. |

## Structure and computation {#network}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Bayesian network | 贝叶斯网络 | A directed acyclic graph and local conditional distributions specifying a joint distribution. |
| Conditional independence | 条件独立 | Given the conditioning variables, the joint law of two variables factors into their conditional laws. |
| Collider | 碰撞节点 | A node where two arrows along a path point inwards, such as wetness between rain and sprinkler use. |
| Explaining away | 解释消除 | After observing a common effect, confirming one explanation lowers the probability of another. |
| Factor | 因子 | A numerical table indexed by a set of variables called its scope. |
| Marginalisation | 边缘化 | Summing over all values of variables that will be omitted. |
| Variable elimination | 变量消元 | Marginalising one variable at a time using factors that mention it. |
| Normalisation | 归一化 | Dividing nonnegative masses by their positive total to get probabilities. |

## Sampling, time and action {#methods}

| English | 中文 | Meaning in this course |
| --- | --- | --- |
| Rejection sampling | 拒绝采样 | Here, drawing complete assignments and keeping those consistent with the evidence. |
| Likelihood weighting | 似然加权 | Sampling unobserved nodes and weighting the draw by the likelihoods at observed nodes. |
| Transition | 状态转移 | Distribution of the next weather state given the current one. |
| Emission | 发射 | Distribution of a report given its hidden state. |
| Filtering | 滤波 | Inferring the current state from observations through the current interval. |
| Smoothing | 平滑 | Inferring an earlier state using later observations as well. |
| Policy | 策略 | A choice of action for each information set available at decision time. |
| Value of information | 信息价值 | Reduction in optimal expected loss from observing a report before acting, before paying for it. |
