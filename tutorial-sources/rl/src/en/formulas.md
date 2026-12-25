---
title: Formula sheet
lead: Keep the conditions beside each equation.
---

## Bandits {#bandits}

| Quantity | Formula | Conditions |
|---|---|---|
| Incremental average | $Q_n=Q_{n-1}+\frac1n(r_n-Q_{n-1})$ | $n$ rewards from one arm. |
| Constant step size | $Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i$ | $0<\alpha\le1$; follows a mean that drifts. |
| Regret | $Tq^*-\mathbb E\big[\sum_tr_t\big]=\sum_a\Delta_a\,\mathbb E[N_T(a)]$ | $\Delta_a=q^*-q(a)$, the gap of arm $a$. |
| UCB score | $Q(a)+c\sqrt{\ln t/N(a)}$ | Each arm pulled once first; $c=\sqrt2$ (UCB1) for rewards in $[0,1]$. |
| Beta posterior | $\mathrm{Beta}(1+s,\,1+f)$, mean $\frac{1+s}{2+s+f}$ | Uniform prior; $s$ successes and $f$ failures. |

## Markov decision processes {#mdp}

| Quantity | Formula | Conditions |
|---|---|---|
| Return | $G_t=\sum_{k\ge0}\gamma^kr_{t+k+1}=r_{t+1}+\gamma G_{t+1}$ | $0\le\gamma\le1$, and $\gamma<1$ for a task that never ends. |
| Constant reward | $\sum_{k\ge0}\gamma^k=\frac1{1-\gamma}$ | $0\le\gamma<1$. |
| Bellman expectation equation | $v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | Markov dynamics. |
| Action value | $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$ | |
| Values as a linear system | $(I-\gamma P_\pi)\,v=r_\pi$ | Finite MDP; exactly one solution when $\gamma<1$. |

## Dynamic programming {#dp}

| Quantity | Formula | Conditions |
|---|---|---|
| Bellman optimality equation | $v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v^*(s')\big]$ | Finite MDP; its only solution when $\gamma<1$. |
| Value iteration | $v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_k(s')\big]$ | One sweep over all states. |
| Contraction | $\lVert v_k-v^*\rVert_\infty\le\gamma^k\lVert v_0-v^*\rVert_\infty$ | $\gamma<1$. |
| Stopping rule | $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$ | $\gamma<1$. |

## Monte Carlo and importance sampling {#mc}

| Quantity | Formula | Conditions |
|---|---|---|
| Monte Carlo update | $V(s)\leftarrow V(s)+\alpha\big(G_t-V(s)\big)$ | $G_t$ known only when the episode ends; $\alpha=1/n$ gives the average. |
| Importance ratio | $\rho=\prod_{k=t}^{T-1}\pi(a_k\mid s_k)/b(a_k\mid s_k)$ | For the return $G_t$; coverage: $b(a\mid s)>0$ wherever $\pi(a\mid s)>0$. |
| Ordinary importance sampling | $\frac1n\sum_i\rho_iG_i$ | Unbiased; can be dominated by a few large weights. |
| Weighted importance sampling | $\sum_i\rho_iG_i\big/\sum_i\rho_i$ | Biased with few episodes; usually much lower variance. |

## Temporal-difference learning {#td}

| Quantity | Formula | Conditions |
|---|---|---|
| TD error | $\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t)$ | $V=0$ at a terminal state. |
| TD(0) update | $V(s_t)\leftarrow V(s_t)+\alpha\,\delta_t$ | |
| n-step return | $G_t^{(n)}=\sum_{k=0}^{n-1}\gamma^kr_{t+k+1}+\gamma^nV(s_{t+n})$ | The Monte Carlo return once $t+n$ reaches the end. |
| λ-return | $G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t$ | Episode ending at $T$; $0\le\lambda\le1$. |
| Monte Carlo error | $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$ | $V$ fixed during the episode. |

## Control from single steps {#control}

| Quantity | Formula | Conditions |
|---|---|---|
| SARSA | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big]$ | $a'$ is the action taken next; reaches $q^*$ only if ε also fades to 0. |
| Q-learning | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\big]$ | Reaches $q^*$ if every pair is tried infinitely often, with step sizes as below. |
| Expected SARSA target | $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$ | |
| Double Q-learning target | $r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)$ | The tables swap roles at random. |
| Step sizes for convergence | $\sum_n\alpha_n=\infty$, $\sum_n\alpha_n^2<\infty$ | $n$ counts the updates of each pair; for example $\alpha_n=1/n$. |

## Function approximation {#approx}

| Quantity | Formula | Conditions |
|---|---|---|
| Linear value | $\hat v(s,w)=w^{\mathsf T}x(s)$ | $\nabla\hat v(s,w)=x(s)$. |
| Gradient Monte Carlo | $w\leftarrow w+\alpha\big(G_t-\hat v(s_t,w)\big)\nabla\hat v(s_t,w)$ | A true gradient method. |
| Semi-gradient TD(0) | $w\leftarrow w+\alpha\,\delta_t\,\nabla\hat v(s_t,w)$ | The target is treated as fixed. |
| Two-state divergence | $w\leftarrow\big(1+\alpha(2\gamma-1)\big)w$ | Off-policy updates of one transition; grows when $\gamma>1/2$. |
| TD fixed point | mean squared error at most $\frac1{1-\gamma}$ times the best possible | On-policy, linear features, $\gamma<1$. |

## Deep Q-networks {#dqn}

| Quantity | Formula | Conditions |
|---|---|---|
| DQN target | $y=r+\gamma\max_{a'}Q(s',a';\theta^-)$ | $y=r$ at a terminal state; $\theta^-$ refreshed every $C$ steps. |
| Double DQN target | $y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\theta^-\big)$ | |
| Replays per transition | $B$ on average | Buffer of $N$ transitions, $B$ drawn per step. |

## Policy gradients {#pg}

| Quantity | Formula | Conditions |
|---|---|---|
| Policy gradient theorem | $\nabla J=\mathbb E\big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,(G_t-b(s_t))\big]$ | Episodic, $\gamma=1$; $b$ depends on the state only. For $\gamma<1$, term $t$ also carries $\gamma^t$. |
| Softmax policy | $\nabla\ln\pi_\theta(a\mid s)=e_a-\pi_\theta(\cdot\mid s)$ | One logit per state and action; gradient with respect to the logits of $s$. |
| Advantage | $A(s,a)=q_\pi(s,a)-v_\pi(s)$ | |
| Actor–critic | $\theta\leftarrow\theta+\alpha\,\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$ | $\delta_t$ from the critic's values. |
| GAE | $\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}=\delta_t+\gamma\lambda\hat A_{t+1}$ | $\lambda=0$ gives $\delta_t$; $\lambda=1$ gives $G_t-V(s_t)$. |

## Trust regions and PPO {#ppo}

| Quantity | Formula | Conditions |
|---|---|---|
| Importance ratio | $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ | $\pi_{\rm old}$ collected the batch. |
| Surrogate objective | $L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ | Its gradient at $\theta_{\rm old}$ is the policy gradient. |
| Fisher information | $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ | Near $\theta_{\rm old}$ the KL divergence is about $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$. |
| Natural-gradient step | $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\;F^{-1}g$ | The largest step with KL at most $\delta$, to second order; $\delta$ is the trust-region size, not a TD error. |
| PPO clipped objective | $\mathbb E\big[\min\big(\rho_t\hat A_t,\ \operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\,\hat A_t\big)\big]$ | $\epsilon$ is the clip range. |
| Approximate KL | mean of $\rho-1-\ln\rho$ | Estimates $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$ on samples from $\pi_{\rm old}$; Module 13's $k_3$ with $u=\rho$. |
| Explained variance | $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$ | Near 1 for a useful critic. |

## Planning {#planning}

| Quantity | Formula | Conditions |
|---|---|---|
| Dyna-Q planning update | $Q(s,a)\leftarrow Q(s,a)+\alpha\big(\hat r+\gamma\max_{a'}Q(\hat s',a')-Q(s,a)\big)$ | $(\hat r,\hat s')$ recalled from the model for a pair already tried. |
| UCT score | $W/N+c\sqrt{\ln N_{\rm parent}/N}$ | $W$ wins in $N$ visits of the child; often $c=\sqrt2$. |
| PUCT score | $Q(s,a)+c\,P(s,a)\,\dfrac{\sqrt{N(s)}}{1+N(s,a)}$ | $N(s)$ visits of the position, $N(s,a)$ of the move, $Q(s,a)$ their mean value; $P$ the network's prior. |

## Imitation and offline data {#imitation}

| Quantity | Formula | Conditions |
|---|---|---|
| No mistake in $T$ steps | $(1-\varepsilon)^T$ | Independent mistakes with probability $\varepsilon$ per step. |
| First mistake | at step $1/\varepsilon$ on average | The same assumption; a geometric distribution. |
| Behaviour cloning | mistakes of order $\varepsilon T^2$ in the worst case | $\varepsilon$ measured on the expert's states (Ross and Bagnell 2010). |
| DAgger | mistakes of order $\varepsilon T$ | $\varepsilon$ is the best training error on the aggregated data, gathered on the learners' own states; for one of the policies after enough rounds (Ross, Gordon and Bagnell 2011). |
| Potential-based shaping | $r'=r+\gamma\Phi(s')-\Phi(s)$ | Keeps the best policy when $\Phi=0$ at terminal states (Ng, Harada and Russell 1999). |

