---
title: 无监督学习公式速查
lead: 从单位的意义到尚未覆盖的最大偏差，为每个问题选择合适的计算方法。
---

## 选取几何结构 {#geometry}

对每个坐标 $j$ 设固定正尺度 $s_j$，计算 $d(x,y)^2=\sum_j((x_j-y_j)/s_j)^2$。若从数据估计尺度，只使用参照记录。[维修间示例](module_01_ZH.html#scale)中，时间除以十分钟，里程除以一公里。

设 $X$ 含 $n>1$ 条缩放并中心化的记录，样本协方差矩阵为 $S=X^\mathsf{T}X/(n-1)$。最大特征值对应的单位特征向量 $u$ 给出得分 $Xu$。当总方差为正时，保留第一主轴可保留总方差的 $\lambda_1/\sum_j\lambda_j$。将得分乘以 $u$，加回缩放后的均值，再撤销缩放，即可重构原单位的数据。

## 观测分组 {#groups}

| 方法 | 计算 | 含义 |
| --- | --- | --- |
| k 均值 | $\sum_i\lVert x_i-\mu_{c_i}\rVert^2$ | 用不受观测位置限制的均值最小化平方误差 |
| 单链接 | $\min_{i\in A,j\in B} d_{ij}$ | 一条短连接即可 |
| 全链接 | $\max_{i\in A,j\in B} d_{ij}$ | 切割高度限制簇的直径 |
| 平均链接 | $\sum_{i\in A,j\in B}d_{ij}/(\lvert A\rvert\lvert B\rvert)$ | 每个跨簇点对等权 |
| DBSCAN | $\sum_j\mathbf 1[d_{ij}\le\varepsilon]\ge m$ | 核心点判据，含自身 |

## 核查结果 {#audit}

对于非单点簇内的点，取它到同簇其余点的平均距离 $a$ 和到其他簇的最小平均距离 $b$。[轮廓系数](module_06_ZH.html#silhouette)为 $(b-a)/\max(a,b)$，分母为零或为单点簇时记作零。同簇点对集合的相似度用交集大小除以非空并集大小。

固定复现集合 $P$，计算 $e_i=\min_{p\in P}d(x_i,x_p)$。在参照样本上最小化 $\max_i e_i$，在[后续批次](module_07_ZH.html#audit)计算满足 $e_i\le2$ 的比例，比较时使用未舍入的数值。
