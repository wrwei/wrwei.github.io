---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 多臂老虎机 {#bandits}

| 量 | 公式 | 条件 |
|---|---|---|
| 增量平均 | $Q_n=Q_{n-1}+\frac1n(r_n-Q_{n-1})$ | 一个臂的 $n$ 个奖励。 |
| 固定步长 | $Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i$ | $0<\alpha\le1$；能跟踪漂移的均值。 |
| 遗憾 | $Tq^*-\mathbb E\big[\sum_tr_t\big]=\sum_a\Delta_a\,\mathbb E[N_T(a)]$ | $\Delta_a=q^*-q(a)$，即臂 $a$ 的差距。 |
| UCB 得分 | $Q(a)+c\sqrt{\ln t/N(a)}$ | 先把每个臂各拉动一次；奖励在 $[0,1]$ 中时取 $c=\sqrt2$（UCB1）。 |
| Beta 后验 | $\mathrm{Beta}(1+s,\,1+f)$，均值 $\frac{1+s}{2+s+f}$ | 均匀先验；$s$ 次成功，$f$ 次失败。 |

## 马尔可夫决策过程 {#mdp}

| 量 | 公式 | 条件 |
|---|---|---|
| 回报 | $G_t=\sum_{k\ge0}\gamma^kr_{t+k+1}=r_{t+1}+\gamma G_{t+1}$ | $0\le\gamma\le1$，对永不结束的任务要求 $\gamma<1$。 |
| 恒定奖励 | $\sum_{k\ge0}\gamma^k=\frac1{1-\gamma}$ | $0\le\gamma<1$。 |
| 贝尔曼期望方程 | $v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | 动态特性满足马尔可夫性质。 |
| 动作价值 | $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | |
| 价值的线性方程组 | $(I-\gamma P_\pi)\,v=r_\pi$ | 有限 MDP；$\gamma<1$ 时恰好有一个解。 |

## 动态规划 {#dp}

| 量 | 公式 | 条件 |
|---|---|---|
| 贝尔曼最优方程 | $v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v^*(s')\big]$ | 有限 MDP；$\gamma<1$ 时这是方程唯一的解。 |
| 价值迭代 | $v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_k(s')\big]$ | 对所有状态做一次扫描。 |
| 压缩映射 | $\lVert v_k-v^*\rVert_\infty\le\gamma^k\lVert v_0-v^*\rVert_\infty$ | $\gamma<1$。 |
| 停止规则 | $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$ | $\gamma<1$。 |
