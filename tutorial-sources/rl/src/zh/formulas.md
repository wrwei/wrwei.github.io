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

## 蒙特卡洛方法与重要性采样 {#mc}

| 量 | 公式 | 条件 |
|---|---|---|
| 蒙特卡洛更新 | $V(s)\leftarrow V(s)+\alpha\big(G_t-V(s)\big)$ | 只有回合结束时才知道 $G_t$；取 $\alpha=1/n$ 得到平均值。 |
| 重要性比率 | $\rho=\prod_{k=t}^{T-1}\pi(a_k\mid s_k)/b(a_k\mid s_k)$ | 用于回报 $G_t$；覆盖：凡是 $\pi(a\mid s)>0$ 的地方都有 $b(a\mid s)>0$。 |
| 普通重要性采样 | $\frac1n\sum_i\rho_iG_i$ | 无偏；可能被少数几个大权重主导。 |
| 加权重要性采样 | $\sum_i\rho_iG_i\big/\sum_i\rho_i$ | 回合很少时有偏；方差通常小得多。 |

## 时序差分学习 {#td}

| 量 | 公式 | 条件 |
|---|---|---|
| TD 误差 | $\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t)$ | 在终止状态 $V=0$。 |
| TD(0) 更新 | $V(s_t)\leftarrow V(s_t)+\alpha\,\delta_t$ | |
| n 步回报 | $G_t^{(n)}=\sum_{k=0}^{n-1}\gamma^kr_{t+k+1}+\gamma^nV(s_{t+n})$ | 一旦 $t+n$ 到达回合末尾，就是蒙特卡洛回报。 |
| λ-回报 | $G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t$ | 回合在 $T$ 结束；$0\le\lambda\le1$。 |
| 蒙特卡洛误差 | $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$ | 回合中 $V$ 保持不变。 |

## 基于单步经验的控制 {#control}

| 量 | 公式 | 条件 |
|---|---|---|
| SARSA | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big]$ | $a'$ 是接下来采取的动作；只有当 ε 也逐渐减小到 0 时，才能达到 $q^*$。 |
| Q 学习 | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\big]$ | 如果每个状态–动作对都被尝试无穷多次，并且步长如下所述，就能达到 $q^*$。 |
| 期望 SARSA 目标 | $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$ | |
| 双 Q 学习目标 | $r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)$ | 两张表随机交换角色。 |
| 收敛所需的步长 | $\sum_n\alpha_n=\infty$，$\sum_n\alpha_n^2<\infty$ | $n$ 是每个状态–动作对的更新次数；例如 $\alpha_n=1/n$。 |

## 函数近似 {#approx}

| 量 | 公式 | 条件 |
|---|---|---|
| 线性价值 | $\hat v(s,w)=w^{\mathsf T}x(s)$ | $\nabla\hat v(s,w)=x(s)$。 |
| 梯度蒙特卡洛 | $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$ | 真正的梯度方法。 |
| 半梯度 TD(0) | $w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w)$ | 目标被当作固定的。 |
| 两状态发散 | $w\leftarrow\big(1+\alpha(2\gamma-1)\big)w$ | 异策略更新只来自一个转移；$\gamma>1/2$ 时增长。 |
| TD 不动点 | 均方误差至多是最小可能值的 $\frac1{1-\gamma}$ 倍 | 同策略、线性特征、$\gamma<1$。 |

## 深度 Q 网络 {#dqn}

| 量 | 公式 | 条件 |
|---|---|---|
| DQN 目标 | $y=r+\gamma\max_{a'}Q(s',a';\theta^-)$ | 在终止状态 $y=r$；$\theta^-$ 每 $C$ 步刷新一次。 |
| 双 DQN 目标 | $y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\theta^-\big)$ | |
| 每个转移的回放次数 | 平均 $B$ 次 | 缓冲区容纳 $N$ 个转移，每步抽取 $B$ 个。 |

## 策略梯度 {#pg}

| 量 | 公式 | 条件 |
|---|---|---|
| 策略梯度定理 | $\nabla J=\mathbb E\big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,(G_t-b(s_t))\big]$ | 回合式任务，$\gamma=1$；$b$ 只依赖于状态。$\gamma<1$ 时，第 $t$ 项还带有因子 $\gamma^t$。 |
| softmax 策略 | $\nabla\ln\pi_\theta(a\mid s)=e_a-\pi_\theta(\cdot\mid s)$ | 每个状态和动作各有一个 logit；对 $s$ 的各个 logit 求梯度。 |
| 优势 | $A(s,a)=q_\pi(s,a)-v_\pi(s)$ | |
| 演员–评论家 | $\theta\leftarrow\theta+\alpha\,\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$ | $\delta_t$ 由评论家的价值算出。 |
| GAE | $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}=\delta_t+\gamma\lambda\hat A_{t+1}$ | $\lambda=0$ 时为 $\delta_t$；$\lambda=1$ 时为 $G_t-V(s_t)$。 |

## 信赖域与 PPO {#ppo}

| 量 | 公式 | 条件 |
|---|---|---|
| 重要性比率 | $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ | 这批数据由 $\pi_{\rm old}$ 收集。 |
| 替代目标 | $L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ | 它在 $\theta_{\rm old}$ 处的梯度就是策略梯度。 |
| 费希尔信息 | $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ | 在 $\theta_{\rm old}$ 附近，KL 散度约为 $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$。 |
| 自然梯度步 | $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\;F^{-1}g$ | 在二阶近似下，这是 KL 至多为 $\delta$ 的最大一步；$\delta$ 是信赖域的大小，不是 TD 误差。 |
| PPO 裁剪目标 | $\mathbb E\big[\min\big(\rho_t\hat A_t,\ \operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\,\hat A_t\big)\big]$ | $\epsilon$ 是裁剪范围。 |
| 近似 KL | $\rho-1-\ln\rho$ 的平均值 | 用来自 $\pi_{\rm old}$ 的样本估计 $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$；即模块 13 中取 $u=\rho$ 的 $k_3$。 |
| 解释方差 | $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$ | 评论家有用时接近 1。 |

## 规划 {#planning}

| 量 | 公式 | 条件 |
|---|---|---|
| Dyna-Q 规划更新 | $Q(s,a)\leftarrow Q(s,a)+\alpha\big(\hat r+\gamma\max_{a'}Q(\hat s',a')-Q(s,a)\big)$ | $(\hat r,\hat s')$ 是从模型中为一个已经尝试过的状态–动作对调取的。 |
| UCT 得分 | $W/N+c\sqrt{\ln N_{\rm parent}/N}$ | 子节点的 $N$ 次访问中有 $W$ 次获胜；常取 $c=\sqrt2$。 |
| PUCT 得分 | $Q(s,a)+c\,P(s,a)\,\dfrac{\sqrt{N(s)}}{1+N(s,a)}$ | $N(s)$ 是局面的访问次数，$N(s,a)$ 是走法的访问次数，$Q(s,a)$ 是这些访问的平均价值；$P$ 是网络的先验。 |

## 模仿与离线数据 {#imitation}

| 量 | 公式 | 条件 |
|---|---|---|
| $T$ 步内不犯错 | $(1-\varepsilon)^T$ | 每步以概率 $\varepsilon$ 独立地犯错。 |
| 第一次犯错 | 平均在第 $1/\varepsilon$ 步 | 同样的假设；几何分布。 |
| 行为克隆 | 最坏情况下，犯错次数为 $\varepsilon T^2$ 量级 | $\varepsilon$ 在专家的状态上测量（Ross 和 Bagnell，2010）。 |
| DAgger | 犯错次数为 $\varepsilon T$ 量级 | $\varepsilon$ 是在聚合数据上能达到的最小训练误差，这些数据收集自各个学习者自己的状态；对足够多轮之后的某一个策略成立（Ross、Gordon 和 Bagnell，2011）。 |
| 基于势函数的塑形 | $r'=r+\gamma\Phi(s')-\Phi(s)$ | 终止状态处 $\Phi=0$ 时，最好的策略不变（Ng、Harada 和 Russell，1999）。 |
