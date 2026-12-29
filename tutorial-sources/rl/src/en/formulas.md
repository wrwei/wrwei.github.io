---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## Bandits {#bandits}

| Quantity | Formula | Conditions |
|---|---|---|
| Incremental average | $Q_n=Q_{n-1}+\frac1n(r_n-Q_{n-1})$ | $n$ rewards from one arm. |
| Constant step size | $Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i$ | For $0<\alpha\le1$ the weights decay geometrically back through time. Noise can persist even at a constant mean. |
| Regret | $Tq^*-\mathbb E\big[\sum_tr_t\big]=\sum_a\Delta_a\,\mathbb E[N_T(a)]$ | Stationary means and fresh draws. The gap is $\Delta_a=q^*-q(a)$. With realised counts the sum of gaps gives one run's pseudo-regret. |
| UCB score | $Q(a)+c\sqrt{\ln t/N(a)}$ | Try every arm first. UCB1 takes $c=\sqrt2$ for independent draws from fixed arm distributions on $[0,1]$. |
| Beta posterior | $\mathrm{Beta}(1+s,\,1+f)$, mean $\frac{1+s}{2+s+f}$ | Uniform prior on one arm's success probability, $s$ successes and $f$ failures in conditionally independent Bernoulli trials. |

## Markov decision processes {#mdp}

| Quantity | Formula | Conditions |
|---|---|---|
| Return | $G_t=\sum_{k\ge0}\gamma^kr_{t+k+1}=r_{t+1}+\gamma G_{t+1}$ | The immediate reward has weight 1. Bounded rewards suffice for $0\le\gamma<1$. For $\gamma=1$ assume finite expected absolute reward sum and stop at termination. |
| Constant reward | $\sum_{k\ge0}\gamma^k=\frac1{1-\gamma}$ | A continuing stream of unit rewards with $0\le\gamma<1$. |
| Bellman expectation equation | $v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | Fixed Markov policy and dynamics, discrete outcomes and well-defined returns. Terminal continuation value is zero. |
| Action value | $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | Choose $a$ first, then follow $\pi$. Average over both reward and next state. |
| Values as a linear system | $(I-\gamma P_\pi)\,v=r_\pi$ | Finite MDP with fixed policy. For $\gamma<1$ the solution is unique. At $\gamma=1$ solve on transient states for a proper episodic policy. |

## Dynamic programming {#dp}

| Quantity | Formula | Conditions |
|---|---|---|
| Bellman optimality equation | $v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v^*(s')\big]$ | In a finite discounted MDP with bounded rewards this equation has a unique solution. |
| Value iteration | $v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_k(s')\big]$ | Compute every new value from the same old table. Keep terminal values at zero. |
| Contraction | $\lVert v_k-v^*\rVert_\infty\le\gamma^k\lVert v_0-v^*\rVert_\infty$ | Synchronous value iteration with $0\le\gamma<1$ in a finite MDP. |
| Stopping rule | $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$ | Same assumptions. Multiply the last maximum change by $\gamma/(1-\gamma)$ to bound the error of the new table. |

## Monte Carlo and importance sampling {#mc}

| Quantity | Formula | Conditions |
|---|---|---|
| Monte Carlo update | $V(s)\leftarrow V(s)+\alpha\big(G_t-V(s)\big)$ | Use the complete sampled return. For an average set $\alpha=1/n$, where $n$ counts returns included for this state. |
| Importance ratio | $\rho=\prod_{k=t}^{T-1}\pi(a_k\mid s_k)/b(a_k\mid s_k)$ | For $v_\pi(s_t)$ in the same environment, require $b(a\mid s)>0$ whenever $\pi(a\mid s)>0$ on target-reachable states. |
| Ordinary importance sampling | $\frac1n\sum_i\rho_iG_i$ | Unbiased under coverage for a fixed number of independent episodes from the same state with fixed policies and integrable target return. Large weights can dominate. |
| Weighted importance sampling | $\sum_i\rho_iG_i\big/\sum_i\rho_i$ | Requires $\sum_i\rho_i>0$. A weighted average stays within the sampled range but can be biased in finite samples. |

## Temporal-difference learning {#td}

| Quantity | Formula | Conditions |
|---|---|---|
| TD error | $\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t)$ | Use zero continuation at true termination. At an external time limit retain the bootstrap from the actual successor. |
| TD(0) update | $V(s_t)\leftarrow V(s_t)+\alpha\,\delta_t$ | Form the target before changing $V(s_t)$, even on a self-loop. |
| n-step return | $G_t^{(n)}=\sum_{k=0}^{n-1}\gamma^kr_{t+k+1}+\gamma^nV(s_{t+n})$ | If the episode ends by $t+n$, stop summing at the last reward and omit the bootstrap. |
| λ-return | $G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t$ | Episode ending at $T$, $t<T$, $0\le\lambda\le1$. Give all remaining weight to the full return, using $\lambda^0=1$. |
| Monte Carlo error | $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$ | Hold $V$ fixed, set terminal value to zero and sum through the last transition. |

## Control from single steps {#control}

| Quantity | Formula | Conditions |
|---|---|---|
| SARSA | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big]$ | Sample $a'$ from the behaviour policy. For convergence to $q^*$ use the conditions below and become greedy in the limit while exploring infinitely often (GLIE). |
| Q-learning | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\big]$ | Maximise regardless of which action is taken next. The tabular conditions below suffice for convergence to $q^*$. |
| Expected SARSA target | $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$ | Average under the policy being evaluated. All four control targets reduce to $r$ on true termination. |
| Double Q-learning target | $r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)$ | When updating table A, let A select and B evaluate. Randomly choose which table to update. |
| Step sizes for convergence | $\sum_n\alpha_n=\infty$, $\sum_n\alpha_n^2<\infty$ | Finite tabular MDP, bounded rewards, $0\le\gamma<1$. Visit each pair infinitely often with positive step sizes indexed by its own update count $n$, e.g. $\alpha_n=1/n$. |

## Function approximation {#approx}

| Quantity | Formula | Conditions |
|---|---|---|
| Linear value | $\hat v(s,w)=w^{\mathsf T}x(s)$ | $\nabla\hat v(s,w)=x(s)$. |
| Gradient Monte Carlo | $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$ | Stochastic descent on half the squared prediction error with a sampled return independent of the parameters given the state. |
| Semi-gradient TD(0) | $w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w)$ | The target is treated as fixed. |
| Two-state divergence | $w\leftarrow\big(1+\alpha(2\gamma-1)\big)w$ | Repeat the zero-reward transition from feature 1 to feature 2. For $\alpha>0$, $\gamma>1/2$ and $w\ne0$ the magnitude grows. |
| TD fixed point | mean squared error at most $\frac1{1-\gamma}$ times the best possible | [Linear on-policy TD(0)](https://www.mit.edu/~jnt/Papers/J063-97-bvr-td.pdf) with $0\le\gamma<1$ on a finite ergodic chain. Compare stationary-distribution errors in the same feature space. |

## Deep Q-networks {#dqn}

| Quantity | Formula | Conditions |
|---|---|---|
| DQN target | $y=r+\gamma\max_{a'}Q(s',a';\theta^-)$ | Here the target network is copied every $C$ steps. For both DQN targets set $y=r$ on true termination and retain the bootstrap at external cutoffs. |
| Double DQN target | $y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\theta^-\big)$ | Use online parameters to select and target parameters to evaluate the action. |
| Replays per transition | $B$ on average | Full FIFO buffer of size $N$. One insertion and $B$ uniform draws per step over the transition's whole residence. |

## Policy gradients {#pg}

| Quantity | Formula | Conditions |
|---|---|---|
| Policy gradient theorem | $\nabla J=\mathbb E\big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,(G_t-b(s_t))\big]$ | On-policy episodic return with $\gamma=1$, differentiable policy of fixed support, and action-independent baseline held fixed in the update. For $J=\mathbb E[G_0]$ with $\gamma<1$, also weight term $t$ by $\gamma^t$. |
| Softmax policy | $\nabla\ln\pi_\theta(a\mid s)=e_a-\pi_\theta(\cdot\mid s)$ | One logit per state and action; gradient with respect to the logits of $s$. |
| Advantage | $A(s,a)=q_\pi(s,a)-v_\pi(s)$ | For a fixed policy, averaging over actions drawn from it gives zero at each state. |
| Actor–critic | $\theta\leftarrow\theta+\alpha\,\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$ | One on-policy step for $\gamma=1$. With an exact state-value critic the TD error has conditional mean $A(s_t,a_t)$. Approximation can introduce bias. |
| GAE | $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}=\delta_t+\gamma\lambda\hat A_{t+1}$ | [GAE](https://arxiv.org/abs/1506.02438) uses a fixed critic. At $\lambda=0$ use $\delta_t$. At $\lambda=1$ obtain $G_t-V(s_t)$ for a complete episode with zero terminal value. Bootstrap at a rollout cutoff. |

## Trust regions and PPO {#ppo}

| Quantity | Formula | Conditions |
|---|---|---|
| Importance ratio | $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ | Keep the probabilities logged under $\pi_{\rm old}$ fixed while reusing its batch. This ratio concerns one sampled action. |
| Surrogate objective | $L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ | At $\theta_{\rm old}$ the gradient matches the policy gradient under exact old advantages held fixed, common support and matching state and time weights. A finite batch estimates it. |
| Fisher information | $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ | Evaluate at the old policy under its state and action distribution. For a smooth policy of fixed support the local KL approximation is $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$. |
| Natural-gradient step | $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\;F^{-1}g$ | For $g=\nabla L\ne0$, positive definite $F$ and $\delta>0$, maximise the linearised surrogate subject to the [quadratic KL constraint](https://spinningup.openai.com/en/latest/algorithms/trpo.html) with budget $\delta$. Check the actual KL separately. |
| PPO clipped objective | $\mathbb E\big[\min\big(\rho_t\hat A_t,\ \operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\,\hat A_t\big)\big]$ | For [PPO-Clip](https://spinningup.openai.com/en/latest/algorithms/ppo.html), a positive advantage gives a plateau above $1+\epsilon$, a negative one below $1-\epsilon$. Ratios can still leave the band. |
| Approximate KL | mean of $\rho-1-\ln\rho$ | For fixed policies with common support, old-policy samples estimate the old-state average of $D_{\rm KL}(\pi_{\rm old}\mathrel{\Vert}\pi_\theta)$ in nats. See $k_3$ in [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#kl). |
| Explained variance | $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$ | Requires $\operatorname{Var}(G)>0$. Can be negative. A constant offset in the predictions leaves it unchanged. |

## Planning {#planning}

| Quantity | Formula | Conditions |
|---|---|---|
| Dyna-Q planning update | $Q(s,a)\leftarrow Q(s,a)+\alpha\big(\hat r+\gamma\max_{a'}Q(\hat s',a')-Q(s,a)\big)$ | Here the model recalls a previously observed transition. Drop the bootstrap if it ended the task. |
| UCT score | $W/N+c\sqrt{\ln N_{\rm parent}/N}$ | Try unvisited moves first. For a visited move, $W$ sums payoffs from the viewpoint of the player choosing at the parent, over $N$ visits. |
| PUCT score | $Q(s,a)+c\,P(s,a)\,\dfrac{\sqrt{N(s)}}{1+N(s,a)}$ | Here $P$ is the move prior. $Q$ averages evaluations for the player to move. Specify initial values for unvisited moves and break ties when $N(s)=0$. |

## Imitation and offline data {#imitation}

| Quantity | Formula | Conditions |
|---|---|---|
| No mistake in $T$ steps | $(1-\varepsilon)^T$ | Independent mistakes with probability $\varepsilon$ per step. |
| First mistake | at step $1/\varepsilon$ on average | Independent trials continuing indefinitely with $0<\varepsilon\le1$, counting the first trial as step 1. |
| Behaviour cloning | Expected disagreements $\le\min\{T,\varepsilon T^2\}$ | Average disagreement $\varepsilon$ on a deterministic expert's state distribution. One disagreement can affect every later step, with at most $T$ mistakes in total. See [Ross and Bagnell](https://proceedings.mlr.press/v9/ross10a.html). |
| DAgger | Expected disagreements $\le T(\varepsilon+\eta)$ | For some iterate. Use each learner’s own state distribution, best fixed policy’s average disagreement $\varepsilon$ and average regret at most $\eta$. See [Ross, Gordon and Bagnell](https://proceedings.mlr.press/v15/ross11a/ross11a.pdf) for expert mixing and sampling terms. |
| Potential-based shaping | $r'=r+\gamma\Phi(s')-\Phi(s)$ | Use the same discount as the return. With zero terminal potential in episodes, or bounded potential and $\gamma<1$ in continuing tasks, the return shifts by $-\Phi(s_0)$ from a fixed start. |
