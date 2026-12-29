---
title: 推荐系统术语表
lead: 以下定义采用速写社的统计单位。同一位成员多次收藏同一张卡片，仍然只贡献一个已观察到的组合。
---

## 请求时的记录 {#inputs}

| English | 中文 | 在速写社中的含义 |
| --- | --- | --- |
| User | 用户 | 接收个性化名单的成员 |
| Item | 物品 | 带固定编号、可以推荐的速写卡 |
| Explicit feedback | 显式反馈 | 主动表达的评价，如评分 |
| Implicit feedback | 隐式反馈 | 用来推测兴趣的行为，如收藏卡片 |
| Interaction matrix | 交互矩阵 | 以成员为行、卡片为列，每对组合对应一格的矩阵 |
| Sparsity | 稀疏性 | 可能的组合中只有较少一部分记录过交互 |
| Eligibility | 候选资格 | 卡片是否已发布、可用且此前未被该成员收藏 |
| Candidate generation | 候选生成 | 选出后续打分阶段能够排序的物品 |
| Popularity baseline | 热门基线 | 按收藏过卡片的不同成员人数排序 |

## 给卡片打分的方法 {#methods}

| English | 中文 | 在速写社中的含义 |
| --- | --- | --- |
| Collaborative filtering | 协同过滤 | 利用不同成员的行为规律进行推荐 |
| Item neighbourhood | 物品近邻 | 按选定度量，与当前卡片交互列相似的其他卡片 |
| Cosine similarity | 余弦相似度 | 两个非零向量的点积除以长度之积 |
| Matrix factorisation | 矩阵分解 | 学习成员和卡片向量，用点积给出预测分数 |
| Latent factor | 潜在因子 | 两组向量共享的一个学得的维度 |
| Confidence weight | 置信权重 | 控制一对成员与卡片对拟合误差影响的乘数 |
| Regularisation | 正则化 | 本课指限制向量长度过大的惩罚项 |
| Cold start | 冷启动 | 新用户或新物品缺少交互历史 |
| Content-based filtering | 基于内容的过滤 | 用成员兴趣匹配卡片本身的特征 |
| Jaccard similarity | Jaccard 相似度 | 交集大小除以非空并集大小 |
| Hybrid recommender | 混合推荐系统 | 结合近邻相似度、标签等多种信号的系统 |

## 评估与曝光 {#audit}

| English | 中文 | 在速写社中的含义 |
| --- | --- | --- |
| Temporal leakage | 时间泄漏 | 决策用到了回放时点尚不可得的信息 |
| Recall at K | 前 K 项召回率 | 前 K 位命中的合格目标卡片占全部合格目标卡片的比例 |
| Macro average | 宏平均 | 在可计分成员之间等权平均各人的分数 |
| Pooled recall | 汇总召回率 | 总命中数除以各成员目标数之和 |
| Catalogue coverage | 目录覆盖率 | 一批名单中至少展示过一次的物品占目录的比例 |
| Exposure bias | 曝光偏差 | 成员看见哪些物品的机会有差异，导致用行为推测偏好时出现偏差 |
| Logging policy | 日志策略 | 生成已有展示记录的分配规则 |
| Target policy | 目标策略 | 希望评估的另一种分配规则 |
| Propensity | 倾向得分 | 给定已记录情境时，某个展示动作被选中的概率 |
| Support | 支持条件 | 目标策略可能选择的动作在相同情境下也有机会被日志策略选中 |
| Importance weight | 重要性权重 | 目标策略选择该动作的概率除以日志策略的对应概率 |
