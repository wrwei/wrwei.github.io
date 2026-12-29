---
title: 推荐系统速查表
lead: 计算分数之前，先写明决策时点、合格物品和允许参与打分的证据。
---

## 从事件到分数 {#observations}

在时刻 $t$，记已发布可用目录为 $I_t$，此前不同收藏组成的集合为 $H_u(t)$，合格卡片为 $C_u(t)=I_t\setminus H_u(t)$。在[二元收藏矩阵](module_01_ZH.html#matrix)中，有收藏记录时 $R_{ui}=1$，否则为零。用 $U_i$ 表示收藏该卡的成员集合，$n_i=\lvert U_i\rvert$。热门榜按 $n_i$ 排序。

| 分数 | 计算规则 | 缺少证据时 |
| --- | --- | --- |
| 物品余弦 | $s(i,j)=\lvert U_i\cap U_j\rvert/\sqrt{n_i n_j}$ | 任一人数为零时，约定贡献为零。 |
| 近邻分 | $s_u(i)=\sum_{j\in H_u}s(i,j)/\lvert H_u\rvert$ | 历史为空时回退到热门榜。 |
| Jaccard 相似度 | $c_u(i)=\lvert P_u\cap T_i\rvert/\lvert P_u\cup T_i\rvert$ | 两集合都为空时使用预先声明的回退方案。 |
| 混合分 | $b_u(i)=(1-\alpha)s_u(i)+\alpha c_u(i)$ | 新人只用自选主题，跳过选题时用热门榜。 |

这里 $H_u$ 简写决策时的历史，$P_u$ 是已收藏标签的并集或自选主题的集合，$T_i$ 是卡片标签集，$0\le\alpha\le1$。[交互式比较](module_04_ZH.html#experiment)把分数保留十位小数后比较，同分时按字母顺序排列。

## 双侧因子更新 {#learning}

对[一对成员与卡片](module_03_ZH.html#update)，用 $p,q$ 表示当前向量，$y=R_{ui}$ 表示二元目标，$w=1+3y$ 表示置信权重。实验对所有组合求和，每次都包含正则项。

$$
\ell=\tfrac{w}{2}(y-p^\top q)^2+\tfrac{\lambda}{2}(\lVert p\rVert^2+\lVert q\rVert^2).
$$

给定步长 $\eta$，计算 $g=w(y-p^\top q)$，右边都使用原向量。

$$
p'=p+\eta(gq-\lambda p),\qquad q'=q+\eta(gp-\lambda q).
$$

预测矩阵 $PQ^\top$ 的秩至多为两边共有的向量维数。分数可以为负，也可以超过一。

## 评估冻结的名单 {#replay}

对[下一个时间窗口](module_05_ZH.html#targets)，用 $R_u$ 表示请求时合格且后来收藏的不同卡片，$L_u$ 表示从初选名单 $S_u$ 展示的至多 K 张卡。则 $h_u=\lvert R_u\cap L_u\rvert\le\min(K,\lvert R_u\cap S_u\rvert)$。用 $M$ 表示目标非空的成员集合。若 M 为空，报告召回率无定义。

$$
\mathrm{Macro}=\frac1{\lvert M\rvert}\sum_{u\in M}\frac{h_u}{\lvert R_u\rvert},\qquad \mathrm{Pooled}=\frac{\sum_{u\in M}h_u}{\sum_{u\in M}\lvert R_u\rvert}.
$$

对共同的非空目录，覆盖率为 $\lvert\bigcup_u L_u\rvert/\lvert I_t\rvert$。这里求并集时也包括 M 之外的成员。

## 估计另一种单位置策略 {#logged}

在[随机展示试验](module_06_ZH.html#weights)中，用目标分配概率除以日志分配概率，得到 $w_j=\pi(a_j\mid x_j)/\mu(a_j\mid x_j)$。在所有记录的访问上平均 $w_j r_j$，包括零奖励。有正权重时，可用 $(\sum_j w_j)^2/\sum_j w_j^2$ 诊断权重集中程度。

需要已知的随机分配机制、覆盖所有目标动作的正概率支持、完整的结果记录，以及稳定的总体和同一动作下稳定的响应。单位置试验无法评估同时展示的两张卡及其顺序。
