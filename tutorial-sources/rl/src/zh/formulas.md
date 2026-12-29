---
title: 公式表
lead: 每个公式都要连同旁边的条件一起看。
---

## 多臂老虎机 {#bandits}

| 量 | 公式 | 条件 |
|---|---|---|
| 增量平均 | $Q_n=Q_{n-1}+\frac1n(r_n-Q_{n-1})$ | 一个臂的 $n$ 个奖励。 |
| 固定步长 | $Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i$ | 当 $0<\alpha\le1$ 时，越往前追溯，奖励的权重按几何级数衰减。即使均值不变，噪声也可能持续影响估计。 |
| 遗憾 | $Tq^*-\mathbb E\big[\sum_tr_t\big]=\sum_a\Delta_a\,\mathbb E[N_T(a)]$ | 各臂均值固定，每次重新抽样。差距为 $\Delta_a=q^*-q(a)$。用实际拉动次数对差距求和，得到该次运行的伪遗憾。 |
| UCB 得分 | $Q(a)+c\sqrt{\ln t/N(a)}$ | 先试遍每个臂。各臂分布固定、奖励独立抽取且落在 $[0,1]$ 时，UCB1 取 $c=\sqrt2$。 |
| Beta 后验 | $\mathrm{Beta}(1+s,\,1+f)$，均值 $\frac{1+s}{2+s+f}$ | 对一个臂的成功概率取均匀先验。给定该概率后，伯努利试验相互独立，共成功 $s$ 次、失败 $f$ 次。 |

## 马尔可夫决策过程 {#mdp}

| 量 | 公式 | 条件 |
|---|---|---|
| 回报 | $G_t=\sum_{k\ge0}\gamma^kr_{t+k+1}=r_{t+1}+\gamma G_{t+1}$ | 即时奖励的权重为 1。当 $0\le\gamma<1$ 时，奖励有界即可。取 $\gamma=1$ 时，假设各步奖励绝对值之和的期望有限，并在终止时停止求和。 |
| 恒定奖励 | $\sum_{k\ge0}\gamma^k=\frac1{1-\gamma}$ | 每步奖励为 1，任务持续进行且 $0\le\gamma<1$。 |
| 贝尔曼期望方程 | $v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | 马尔可夫策略和环境动态固定，结果离散，回报有定义。终止后的续接价值为零。 |
| 动作价值 | $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | 先选 $a$，再遵循 $\pi$。对奖励和下一状态的联合分布取期望。 |
| 价值的线性方程组 | $(I-\gamma P_\pi)\,v=r_\pi$ | 有限 MDP，策略固定。当 $\gamma<1$ 时解唯一。取 $\gamma=1$ 时，对能从各状态以概率 1 终止的回合式策略，只就暂态求解。 |

## 动态规划 {#dp}

| 量 | 公式 | 条件 |
|---|---|---|
| 贝尔曼最优方程 | $v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v^*(s')\big]$ | 在奖励有界的有限折扣 MDP 中，此方程有唯一解。 |
| 价值迭代 | $v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_k(s')\big]$ | 所有新价值都由同一张旧表算出，终止状态的价值保持为零。 |
| 压缩映射 | $\lVert v_k-v^*\rVert_\infty\le\gamma^k\lVert v_0-v^*\rVert_\infty$ | 有限 MDP 中的同步价值迭代，$0\le\gamma<1$。 |
| 停止规则 | $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$ | 条件同上。将最近一次扫描的最大变化量乘以 $\gamma/(1-\gamma)$，得到新表的误差上界。 |

## 蒙特卡洛方法与重要性采样 {#mc}

| 量 | 公式 | 条件 |
|---|---|---|
| 蒙特卡洛更新 | $V(s)\leftarrow V(s)+\alpha\big(G_t-V(s)\big)$ | 使用采样得到的完整回报。求平均时取 $\alpha=1/n$，其中 $n$ 是该状态已计入的回报数。 |
| 重要性比率 | $\rho=\prod_{k=t}^{T-1}\pi(a_k\mid s_k)/b(a_k\mid s_k)$ | 在同一环境下估计 $v_\pi(s_t)$。对目标策略可达的状态，只要 $\pi(a\mid s)>0$ 就要求 $b(a\mid s)>0$。 |
| 普通重要性采样 | $\frac1n\sum_i\rho_iG_i$ | 满足覆盖条件，策略固定，从同一状态独立采集固定数量的回合，且目标策略的回报可积时，估计无偏。大权重可能主导结果。 |
| 加权重要性采样 | $\sum_i\rho_iG_i\big/\sum_i\rho_i$ | 要求 $\sum_i\rho_i>0$。加权平均落在样本的回报范围内，有限样本下可能有偏。 |

## 时序差分学习 {#td}

| 量 | 公式 | 条件 |
|---|---|---|
| TD 误差 | $\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t)$ | 真正终止时续接价值为零。若只是受到外部时限截断，仍用实际后继状态的价值自举。 |
| TD(0) 更新 | $V(s_t)\leftarrow V(s_t)+\alpha\,\delta_t$ | 先构造目标，再修改 $V(s_t)$，即使转移回原状态也一样。 |
| n 步回报 | $G_t^{(n)}=\sum_{k=0}^{n-1}\gamma^kr_{t+k+1}+\gamma^nV(s_{t+n})$ | 若回合在 $t+n$ 或之前终止，只累加到最后一次奖励并去掉自举项。 |
| λ-回报 | $G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t$ | 回合在 $T$ 终止，$t<T$，$0\le\lambda\le1$。把剩余权重全部分给完整回报，约定 $\lambda^0=1$。 |
| 蒙特卡洛误差 | $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$ | 固定 $V$，令终止状态价值为零，求和到最后一次转移。 |

## 基于单步经验的控制 {#control}

| 量 | 公式 | 条件 |
|---|---|---|
| SARSA | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big]$ | 从行为策略采样 $a'$。要保证收敛到 $q^*$，可取下述条件，并保持无限探索且策略在极限下贪心（GLIE）。 |
| Q 学习 | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\big]$ | 无论下一步实际选择什么动作，都取最大值。在表格形式下，下述条件足以保证收敛到 $q^*$。 |
| 期望 SARSA 目标 | $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$ | 对所评估的策略取平均。真正终止时，这四种控制方法的目标都化为 $r$。 |
| 双 Q 学习目标 | $r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)$ | 更新表 A 时，由 A 选择、B 估值。随机决定更新哪张表。 |
| 收敛所需的步长 | $\sum_n\alpha_n=\infty$，$\sum_n\alpha_n^2<\infty$ | 有限表格型 MDP，奖励有界，$0\le\gamma<1$。每个状态动作对访问无穷多次，正步长按该对自身的更新次数 $n$ 选取，例如 $\alpha_n=1/n$。 |

## 函数近似 {#approx}

| 量 | 公式 | 条件 |
|---|---|---|
| 线性价值 | $\hat v(s,w)=w^{\mathsf T}x(s)$ | $\nabla\hat v(s,w)=x(s)$。 |
| 梯度蒙特卡洛 | $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$ | 给定状态后，采样回报不依赖参数。对预测误差平方的一半做随机梯度下降。 |
| 半梯度 TD(0) | $w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w)$ | 目标被当作固定的。 |
| 两状态发散 | $w\leftarrow\big(1+\alpha(2\gamma-1)\big)w$ | 重复从特征 1 到特征 2 的零奖励转移。若 $\alpha>0$、$\gamma>1/2$ 且 $w\ne0$，则权重的绝对值增大。 |
| TD 不动点 | 均方误差至多是最小可能值的 $\frac1{1-\gamma}$ 倍 | 有限遍历马尔可夫链上的[同策略线性 TD(0)](https://www.mit.edu/~jnt/Papers/J063-97-bvr-td.pdf)，$0\le\gamma<1$。比较同一特征空间内按平稳分布加权的误差。 |

## 深度 Q 网络 {#dqn}

| 量 | 公式 | 条件 |
|---|---|---|
| DQN 目标 | $y=r+\gamma\max_{a'}Q(s',a';\theta^-)$ | 这里每 $C$ 步复制一次网络参数。两种 DQN 在真正终止时都取 $y=r$，在外部截断时都保留自举项。 |
| 双 DQN 目标 | $y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\theta^-\big)$ | 用在线网络的参数选动作，用目标网络的参数估值。 |
| 每个转移的回放次数 | 平均 $B$ 次 | 容量为 $N$ 的先进先出缓冲区已满。在该转移从存入到被替换的整个期间，每步插入一条并均匀抽取 $B$ 条。 |

## 策略梯度 {#pg}

| 量 | 公式 | 条件 |
|---|---|---|
| 策略梯度定理 | $\nabla J=\mathbb E\big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,(G_t-b(s_t))\big]$ | 同策略回合式回报，$\gamma=1$，策略可微且支持集固定，基线与当步动作无关，更新时视为常数。若目标为 $J=\mathbb E[G_0]$ 且 $\gamma<1$，第 $t$ 项还要乘以 $\gamma^t$。 |
| softmax 策略 | $\nabla\ln\pi_\theta(a\mid s)=e_a-\pi_\theta(\cdot\mid s)$ | 每个状态和动作各有一个 logit；对 $s$ 的各个 logit 求梯度。 |
| 优势 | $A(s,a)=q_\pi(s,a)-v_\pi(s)$ | 固定策略后，在每个状态按该策略对动作求平均，优势的均值为零。 |
| 演员–评论家 | $\theta\leftarrow\theta+\alpha\,\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$ | $\gamma=1$ 时的一步同策略更新。若评论家的状态价值精确，TD 误差的条件均值就是 $A(s_t,a_t)$。近似估计可能引入偏差。 |
| GAE | $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}=\delta_t+\gamma\lambda\hat A_{t+1}$ | [GAE](https://arxiv.org/abs/1506.02438) 使用固定的评论家。$\lambda=0$ 时用 $\delta_t$。$\lambda=1$ 时，若回合完整且终止状态价值为零，则得到 $G_t-V(s_t)$。采样片段中途截断时要自举。 |

## 信赖域与 PPO {#ppo}

| 量 | 公式 | 条件 |
|---|---|---|
| 重要性比率 | $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ | 重复使用同一批数据时，固定采样时记录的 $\pi_{\rm old}$ 的概率。此比率只针对一个采样动作。 |
| 替代目标 | $L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ | 在 $\theta_{\rm old}$ 处，若固定旧策略的精确优势、支持集相同且状态与时间权重一致，梯度就等于策略梯度。有限批次只能给出估计。 |
| 费希尔信息 | $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ | 在旧策略处按其状态和动作分布计算。若策略光滑且支持集固定，KL 散度的局部近似为 $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$。 |
| 自然梯度步 | $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\;F^{-1}g$ | 若 $g=\nabla L\ne0$、$F$ 正定且 $\delta>0$，则在预算为 $\delta$ 的 [KL 二次近似约束](https://spinningup.openai.com/en/latest/algorithms/trpo.html)下最大化线性化的替代目标。实际 KL 散度仍需另行检查。 |
| PPO 裁剪目标 | $\mathbb E\big[\min\big(\rho_t\hat A_t,\ \operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\,\hat A_t\big)\big]$ | 在 [PPO-Clip](https://spinningup.openai.com/en/latest/algorithms/ppo.html) 中，优势为正时高于 $1+\epsilon$ 的部分变平，为负时低于 $1-\epsilon$ 的部分变平。比率仍可能越界。 |
| 近似 KL | $\rho-1-\ln\rho$ 的平均值 | 对支持集相同的两个固定策略，用旧策略样本估计 $D_{\rm KL}(\pi_{\rm old}\mathrel{\Vert}\pi_\theta)$ 在旧策略状态分布上的均值，单位为奈特。见 [AI 与大语言模型的数学基础模块 13](../ai-maths/module_13_ZH.html#kl) 中的 $k_3$。 |
| 解释方差 | $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$ | 要求 $\operatorname{Var}(G)>0$。结果可以为负。所有预测都加上同一个常数，结果保持不变。 |

## 规划 {#planning}

| 量 | 公式 | 条件 |
|---|---|---|
| Dyna-Q 规划更新 | $Q(s,a)\leftarrow Q(s,a)+\alpha\big(\hat r+\gamma\max_{a'}Q(\hat s',a')-Q(s,a)\big)$ | 这里的模型调取先前观察到的转移。若这次转移使任务终止，就去掉自举项。 |
| UCT 得分 | $W/N+c\sqrt{\ln N_{\rm parent}/N}$ | 先试尚未访问的走法。对已访问的走法，按父节点行动方的视角，将 $N$ 次访问的收益累加得到 $W$。 |
| PUCT 得分 | $Q(s,a)+c\,P(s,a)\,\dfrac{\sqrt{N(s)}}{1+N(s,a)}$ | 这里 $P$ 是走法的先验，$Q$ 是从当前行动方视角计算的平均估值。要为未访问的走法设定初值，并在 $N(s)=0$ 时规定如何打破平局。 |

## 模仿与离线数据 {#imitation}

| 量 | 公式 | 条件 |
|---|---|---|
| $T$ 步内不犯错 | $(1-\varepsilon)^T$ | 每步以概率 $\varepsilon$ 独立地犯错。 |
| 第一次犯错 | 平均在第 $1/\varepsilon$ 步 | 独立试验无限继续，$0<\varepsilon\le1$，第一次试验计为第 1 步。 |
| 行为克隆 | 期望分歧次数 $\le\min\{T,\varepsilon T^2\}$ | $\varepsilon$ 为在确定性专家访问的状态分布上的平均分歧率。一次分歧可能影响后续所有步骤，总错误次数至多为 $T$。见 [Ross 和 Bagnell](https://proceedings.mlr.press/v9/ross10a.html)。 |
| DAgger | 期望分歧次数 $\le T(\varepsilon+\eta)$ | 对某次迭代的策略成立。按各学习者自身的状态分布计算，最优固定策略的平均分歧率为 $\varepsilon$，平均遗憾至多为 $\eta$。混入专家动作和采样误差产生的项见 [Ross、Gordon 和 Bagnell](https://proceedings.mlr.press/v15/ross11a/ross11a.pdf)。 |
| 基于势函数的塑形 | $r'=r+\gamma\Phi(s')-\Phi(s)$ | 使用与回报相同的折扣因子。回合式任务令终止状态的势为零，持续任务则要求势有界且 $\gamma<1$。从固定起点出发，回报的变化量为 $-\Phi(s_0)$。 |
