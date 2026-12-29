---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Bandits {#bandits}

| English | 中文 | Meaning |
|---|---|---|
| Multi-armed bandit | 多臂老虎机 | Here, repeated choices among arms. Each pull draws a fresh reward from the chosen arm's distribution. |
| Action value | 动作价值 | An arm's expected reward $q(a)$. In an MDP, $q_\pi(s,a)$ is the expected return after taking $a$ in $s$ and then following $\pi$. |
| Exploration | 探索 | Choosing an action to learn more about it. |
| Exploitation | 利用 | Choosing the action that currently looks best. |
| Regret | 遗憾 | Here, the expected shortfall in total reward compared with always pulling an arm of highest mean. |
| Sample pseudo-regret | 样本伪遗憾 | Sum of the gaps between the best mean and the means of the arms actually chosen. Its expectation equals expected regret here. |
| ε-greedy | ε-贪心 | With probability $\varepsilon$ choose uniformly among all actions, including greedy ones. Otherwise choose a greedy action. |
| UCB | UCB | Choose the largest upper confidence bound. At a fixed round, a higher pull count gives a smaller exploration bonus in UCB1. |
| Thompson sampling | 汤普森采样 | Drawing one value from each action's posterior and choosing the largest draw. |

## Markov decision processes and dynamic programming {#mdp}

| English | 中文 | Meaning |
|---|---|---|
| Markov decision process (MDP) | 马尔可夫决策过程（MDP） | States, actions, rewards and dynamics $p(s',r\mid s,a)$, where the next step depends only on the current state and action. |
| Markov property | 马尔可夫性质 | Given the current state and action, earlier history adds no information about the distribution of the next state and reward. |
| Finite MDP | 有限 MDP | An MDP with finitely many states and actions. These lessons also use finite reward sets in the tabular examples. |
| Terminal state | 终止状态 | Entering this state ends the episode. The final transition can pay a reward. The return after arrival is zero. |
| Truncation | 截断 | An external collection limit ends the recorded segment while the underlying task can continue. Use the actual successor for bootstrapping. |
| Policy | 策略 | The probabilities $\pi(a\mid s)$ of choosing each action in each state. |
| Deterministic policy | 确定性策略 | A policy that picks a single action $\pi(s)$ in each state. |
| Episode | 回合 | One run of a task from a start to a terminal state. |
| Return | 回报 | The discounted sum of future rewards, $G_t$. |
| Discount | 折扣 | In $G_t$, reward $r_{t+k+1}$ has weight $\gamma^k$. The first reward has weight 1. |
| State value | 状态价值 | $v_\pi(s)$, the expected return from state $s$ when following $\pi$. |
| Bellman equation | 贝尔曼方程 | For a fixed policy, a state's value equals the expectation of the immediate reward plus the discounted next value, averaged over actions and outcomes. |
| Greedy policy | 贪心策略 | A policy that chooses, in each state, an action with the largest action value. |
| Policy evaluation | 策略评估 | Computing $v_\pi$ for a fixed policy, by solving the Bellman equation or iterating it. |
| Sweep | 扫描 | Updating every state once. In a synchronous sweep all updates read the old table. |
| Policy iteration | 策略迭代 | Alternate exact policy evaluation and greedy improvement. Retain an already optimal action at a tie to avoid cycling between equally good choices. |
| Value iteration | 价值迭代 | Repeated sweeps of the Bellman optimality update over all states. |
| Contraction | 压缩映射 | A map for which every new distance is at most $c$ times the old distance, for one fixed $0\le c<1$. |

## Learning from experience {#experience}

| English | 中文 | Meaning |
|---|---|---|
| Monte Carlo method | 蒙特卡洛方法 | Estimating values by averaging the returns of complete sampled episodes. |
| First-visit and every-visit | 首次访问与每次访问 | Averaging the return after only the first visit to a state in each episode, or after every visit. |
| Behaviour policy | 行为策略 | The policy that generates the data. |
| Target policy | 目标策略 | The policy being evaluated or improved. |
| On-policy and off-policy | 同策略与异策略 | Learning about the policy that generates the data, or about a different one. |
| Coverage | 覆盖 | At every state the target policy can reach, each action it might take has positive probability under the behaviour policy. |
| Importance sampling | 重要性采样 | For a state value, weight a sampled return by the product of target-to-behaviour action probability ratios from that state to the end. |
| Temporal-difference learning | 时序差分学习 | Learning from differences between predictions across time. TD(0) uses the next reward plus the discounted next estimate as its target. |
| TD error | TD 误差 | $\delta_t$, the difference between the one-step target and the current estimate. |
| Bootstrapping | 自举 | Updating an estimate from other estimates. |
| n-step return | n 步回报 | Up to $n$ discounted rewards. If the task continues, add the value estimate at the end of those steps with weight $\gamma^n$. |
| λ-return | λ-回报 | A geometric mixture of n-step returns. At the end of a finite episode the full return gets all the remaining weight. |
| Eligibility trace | 资格迹 | A decaying record of recently visited states, which lets TD(λ) update step by step. |
| SARSA | SARSA | On-policy temporal-difference control that bootstraps from the action taken next. |
| Q-learning | Q 学习 | Off-policy TD control that bootstraps from the largest estimated next action value. |
| Expected SARSA | 期望 SARSA | Temporal-difference control that bootstraps from the average of the next action values under the policy. |
| GLIE | 无限探索且极限贪心 | Every state–action pair is visited infinitely often and the policy becomes greedy with respect to its action estimates in the limit. |
| Maximisation bias | 最大化偏差 | Taking the maximum of unbiased noisy estimates can overestimate the largest true value. |
| Double Q-learning | 双 Q 学习 | Use one table to choose the next action and the other to evaluate it, randomly alternating their roles. |

## Approximation and deep RL {#approx}

| English | 中文 | Meaning |
|---|---|---|
| Function approximation | 函数近似 | Representing values or policies by a parameterised function instead of a table. |
| Feature vector | 特征向量 | The numbers $x(s)$ that describe a state to a linear approximator. |
| State aggregation | 状态聚合 | Features that split the states into groups sharing one value each. |
| Semi-gradient | 半梯度 | An update that differentiates the estimate but treats the bootstrapped target as fixed. |
| TD fixed point | TD 不动点 | The weights at which semi-gradient TD stops changing on average. |
| Deadly triad | 致命三要素 | Function approximation, bootstrapping and off-policy updates, which together can diverge. |
| Deep Q-network (DQN) | 深度 Q 网络（DQN） | Q-learning with a neural network, trained with experience replay and a target network. |
| Experience replay | 经验回放 | Storing transitions and training on random minibatches drawn from them. |
| Online network | 在线网络 | The network whose parameters the optimiser updates while fitting the Q targets. |
| Target network | 目标网络 | A copy of the Q-network, refreshed only occasionally, used to compute the targets. |
| Huber loss | Huber 损失 | A loss that is quadratic for small errors and linear for large ones. |
| Double DQN | 双 DQN | DQN whose target lets the online network choose the next action and the target network value it. |
| Policy-gradient method | 策略梯度方法 | A method that adjusts a parameterised policy along the gradient of its expected return. |
| Reward-to-go | 后续回报 | The return from step $t$ on, $G_t$. |
| Baseline | 基线 | A state-only quantity held fixed and subtracted from the return in the score update. It preserves the expected policy gradient and can reduce variance. |
| Advantage | 优势 | How much better an action is than the policy's average in that state, $q_\pi(s,a)-v_\pi(s)$. |
| REINFORCE | REINFORCE | A Monte Carlo policy-gradient method. Here each action is weighted using its sampled reward-to-go, optionally adjusted by a baseline. |
| Actor–critic | 演员–评论家 | A policy (the actor) trained with advantages from a learned value function (the critic). |
| Generalised advantage estimation (GAE) | 广义优势估计（GAE） | A geometrically weighted sum of TD errors used as an advantage estimate. |

## Towards modern RL {#modern}

| English | 中文 | Meaning |
|---|---|---|
| Importance ratio | 重要性比率 | An action's probability under the new policy divided by its probability under the policy that collected the data. |
| Surrogate objective | 替代目标 | A proxy for improvement using old-policy samples. With exact, frozen advantages and matching state and time weights its gradient agrees locally at the old policy under common support. |
| Trust region | 信赖域 | A limit on how far an update may move the policy, measured by the KL divergence from the old policy. |
| TRPO | TRPO | Trust region policy optimisation. Fit a local surrogate subject to a constraint on average KL divergence. |
| Fisher information matrix | 费希尔信息矩阵 | The expected outer product of $\nabla\ln\pi_\theta$ with itself. Under regularity conditions it describes the local curvature of KL divergence. |
| Natural gradient | 自然梯度 | For positive definite $F$ and nonzero gradient $g$, the direction $F^{-1}g$ gives steepest ascent in the local Fisher metric. |
| PPO | PPO | Proximal policy optimisation. The clipped version reuses batches to optimise a surrogate with a one-sided plateau for each nonzero advantage. |
| Clip range | 裁剪范围 | Half-width $\epsilon$ of the PPO band around 1. A positive advantage flattens the objective above the band, a negative one below it. |
| Clip fraction | 裁剪比例 | Share of sampled ratios outside $[1-\epsilon,1+\epsilon]$. Some of these samples still have nonzero slope. |
| Approximate KL | 近似 KL | For fixed policies with common support, averaging $\rho-1-\ln\rho$ over old-policy samples estimates mean $D_{\rm KL}(\pi_{\rm old}\mathrel{\Vert}\pi_\theta)$. |
| Explained variance | 解释方差 | One minus residual variance divided by return variance. It can be negative, ignores constant offsets and is undefined for constant returns. |
| Model | 模型 | A prediction of the next state and reward from a state and an action. |
| Planning | 规划 | Improving values or a policy with simulated experience from a model. |
| Dyna-Q | Dyna-Q | Q-learning that adds planning updates on transitions recalled from a learned model. |
| Monte Carlo tree search (MCTS) | 蒙特卡洛树搜索（MCTS） | Grow a search tree by selecting moves, expanding nodes, evaluating leaves and backing up values. Leaf evaluation may use a rollout or a network. |
| UCT | UCT | Apply an upper confidence bound at each choice in the tree. In competitive games track whose payoff each score represents. |
| Rollout | 推演 | Playing on from a position to the end of the game, often at random, to estimate its value. |
| PUCT | PUCT | AlphaZero's selection rule, which weights exploration by the network's prior over moves. |
| Self-play | 自我对弈 | Training a game-playing agent on games against itself. |
| Behaviour cloning | 行为克隆 | Supervised learning of an expert's actions from demonstrations. |
| Compounding errors | 误差累积 | A mistake may take the learner to unfamiliar states, increasing the likelihood of further mistakes. |
| DAgger | DAgger | Dataset aggregation. Ask the expert to label states visited by the learner, add them to the training data and retrain. |
| Offline reinforcement learning | 离线强化学习 | Learning a policy from a fixed dataset, without new experience. |
| Distribution shift | 分布偏移 | The states or actions encountered at deployment can have different frequencies from those in the training data. |
| Credit assignment | 信用分配 | Estimating how earlier actions contributed to an outcome observed later. |
| Reward shaping | 奖励塑形 | Changing the reward signal to guide learning. Some changes also alter the optimal policy. |
| Potential-based shaping | 基于势函数的塑形 | Add $\gamma\Phi(s')-\Phi(s)$ using the task's discount. Zero terminal potential in episodes, or bounded potential with $\gamma<1$ in continuing tasks, preserves optimal policies. |
| Reward hacking | 奖励投机 | An agent exploits a flaw in a reward signal, getting a high score without achieving the intended goal. |
