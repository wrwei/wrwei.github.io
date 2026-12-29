---
title: 无监督学习术语表
lead: 描述行程记录、分组和试点证据时使用的术语。
---

## 数据与分组 {#group}

| English | 中文 | 含义 |
| --- | --- | --- |
| Observation | 观测 | 一个抽样单位，例如一笔借车记录 |
| Feature | 特征 | 测量得到或推导出的属性 |
| Scale | 尺度 | 定义特征一个单位所用的量值 |
| Centroid | 质心 | 组内向量的算术平均值 |
| Inertia | 簇内离差平方和 | 各点到所属簇质心的距离平方和 |
| Linkage | 链接准则 | 计算簇间距离的规则 |
| Dendrogram | 树状图 | 标有合并高度的树 |
| Diameter | 直径 | 组内最大两两距离 |
| Core point | 核心点 | 邻域点数达到阈值的观测 |
| Border point | 边界点 | 位于核心点邻域内的非核心观测 |
| Noise point | 噪声点 | 不属于任何核心点邻域的观测 |

## 投影与证据 {#evidence}

| English | 中文 | 含义 |
| --- | --- | --- |
| Centring | 中心化 | 减去估计的列均值 |
| Principal axis | 主轴 | 协方差矩阵的单位特征向量 |
| Score | 主成分得分 | 在所拟合方向上的坐标 |
| Residual | 残差 | 原向量与重构向量之差 |
| Silhouette | 轮廓系数 | 簇内距离与到备选簇距离的相对差异 |
| Co-membership | 同簇关系 | 两条不同记录归入同一簇 |
| Stability | 稳定性 | 在指定扰动下保持结果的程度 |
| Coverage | 覆盖率 | 符合评价条件的行程中满足指定容差的比例 |
