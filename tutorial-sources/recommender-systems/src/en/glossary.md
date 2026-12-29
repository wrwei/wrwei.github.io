---
title: Recommender systems glossary
lead: These definitions use the club’s unit of analysis. One member can save the same card several times and still contribute only one observed pair.
---

## Records at request time {#inputs}

| English | 中文 | Meaning in the club |
| --- | --- | --- |
| User | 用户 | Member receiving a personalised list |
| Item | 物品 | A recommendable sketch card with a stable ID |
| Explicit feedback | 显式反馈 | An expressed judgement such as a rating |
| Implicit feedback | 隐式反馈 | An action such as saving a card used as evidence of interest |
| Interaction matrix | 交互矩阵 | Member rows and card columns with one entry per pair |
| Sparsity | 稀疏性 | A small share of possible pairs has recorded interactions |
| Eligibility | 候选资格 | Whether a card is released, available and absent from prior saves |
| Candidate generation | 候选生成 | Selecting the items a later scorer may rank |
| Popularity baseline | 热门基线 | Order cards by the number of distinct members who saved them |

## Ways to score a card {#methods}

| English | 中文 | Meaning in the club |
| --- | --- | --- |
| Collaborative filtering | 协同过滤 | Using patterns of behaviour across members to make suggestions |
| Item neighbourhood | 物品近邻 | Other cards with similar interaction columns under a chosen measure |
| Cosine similarity | 余弦相似度 | Dot product divided by the product of two nonzero vector lengths |
| Matrix factorisation | 矩阵分解 | Learning member and card vectors whose dot products give predicted scores |
| Latent factor | 潜在因子 | A learned dimension shared by the two sets of vectors |
| Confidence weight | 置信权重 | Multiplier setting a pair’s influence on the fitting error |
| Regularisation | 正则化 | Here, a penalty discouraging excessively large vectors |
| Cold start | 冷启动 | Insufficient interaction history for a new user or item |
| Content-based filtering | 基于内容的过滤 | Matching member interests against the card’s features |
| Jaccard similarity | Jaccard 相似度 | Size of the intersection divided by the size of the nonempty union |
| Hybrid recommender | 混合推荐系统 | A system combining signals such as neighbour similarity and tags |

## Evaluation and exposure {#audit}

| English | 中文 | Meaning in the club |
| --- | --- | --- |
| Temporal leakage | 时间泄漏 | A decision uses information unavailable at the time being replayed |
| Recall at K | 前 K 项召回率 | Fraction of eligible target cards recovered in the first K positions |
| Macro average | 宏平均 | Average of member scores with equal weight per scored member |
| Pooled recall | 汇总召回率 | Total hits divided by the sum of member target counts |
| Catalogue coverage | 目录覆盖率 | Fraction of the catalogue shown at least once in a batch of lists |
| Exposure bias | 曝光偏差 | Differences in what members could see distort observed behaviour as evidence of preference |
| Logging policy | 日志策略 | Assignment rule that produced the observed displays |
| Target policy | 目标策略 | Alternative assignment rule being evaluated |
| Propensity | 倾向得分 | Probability of a display action given the logged context |
| Support | 支持条件 | Every action the target might take was possible for the logger in that context |
| Importance weight | 重要性权重 | Target action probability divided by the logging probability |
