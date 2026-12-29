---
title: Unsupervised learning glossary
lead: Terms for describing ride records, groups and the evidence behind a trial.
---

## Data and grouping {#group}

| English | 中文 | Meaning |
| --- | --- | --- |
| Observation | 观测 | One sampled unit such as a loan |
| Feature | 特征 | A measured or derived attribute |
| Scale | 尺度 | Magnitude used to express one feature unit |
| Centroid | 质心 | Arithmetic mean of group vectors |
| Inertia | 簇内离差平方和 | Sum of squared distances to assigned centroids |
| Linkage | 链接准则 | Rule for measuring separation between clusters |
| Dendrogram | 树状图 | Tree of merges with heights |
| Diameter | 直径 | Greatest pairwise distance in a group |
| Core point | 核心点 | Observation meeting the neighbourhood count threshold |
| Border point | 边界点 | Non-core observation in a core neighbourhood |
| Noise point | 噪声点 | Observation outside all core neighbourhoods |

## Projection and evidence {#evidence}

| English | 中文 | Meaning |
| --- | --- | --- |
| Centring | 中心化 | Subtracting a fitted column mean |
| Principal axis | 主轴 | Unit eigenvector of the covariance matrix |
| Score | 主成分得分 | Coordinate along a fitted axis |
| Residual | 残差 | Original vector minus its reconstruction |
| Silhouette | 轮廓系数 | Relative contrast of within-group and alternative distances |
| Co-membership | 同簇关系 | Two distinct records assigned to the same group |
| Stability | 稳定性 | Persistence under a specified perturbation |
| Coverage | 覆盖率 | Share of eligible rides within a declared tolerance |
