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
| Bellman optimality equation | $v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v^*(s')\big]$ | |
| Value iteration | $v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_k(s')\big]$ | One sweep over all states. |
| Contraction | $\lVert v_k-v^*\rVert_\infty\le\gamma^k\lVert v_0-v^*\rVert_\infty$ | $\gamma<1$. |
| Stopping rule | $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$ | $\gamma<1$. |

## Monte Carlo and importance sampling {#mc}

| Quantity | Formula | Conditions |
|---|---|---|
| Monte Carlo update | $V(s)\leftarrow V(s)+\alpha\big(G_t-V(s)\big)$ | $G_t$ known only when the episode ends; $\alpha=1/n$ gives the average. |
| Importance ratio | $\rho=\prod_k\pi(a_k\mid s_k)/b(a_k\mid s_k)$ | Coverage: $b(a\mid s)>0$ wherever $\pi(a\mid s)>0$. |
| Ordinary importance sampling | $\frac1n\sum_i\rho_iG_i$ | Unbiased; can be dominated by a few large weights. |
| Weighted importance sampling | $\sum_i\rho_iG_i\big/\sum_i\rho_i$ | Biased with few episodes; usually much lower variance. |

## Temporal-difference learning {#td}

| Quantity | Formula | Conditions |
|---|---|---|
| TD error | $\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t)$ | $V=0$ at a terminal state. |
| TD(0) update | $V(s_t)\leftarrow V(s_t)+\alpha\,\delta_t$ | |
| n-step return | $G_t^{(n)}=\sum_{k=0}^{n-1}\gamma^kr_{t+k+1}+\gamma^nV(s_{t+n})$ | The Monte Carlo return once $t+n$ reaches the end. |
| λ-return | $G_t^\lambda=(1-\lambda)\sum_{n\ge1}\lambda^{n-1}G_t^{(n)}$ | $0\le\lambda\le1$. |
| Monte Carlo error | $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$ | $V$ fixed during the episode. |

## Control from single steps {#control}

| Quantity | Formula | Conditions |
|---|---|---|
| SARSA | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big]$ | $a'$ is the action taken next. |
| Q-learning | $Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\big]$ | Every pair tried infinitely often. |
| Expected SARSA target | $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$ | |
| Double Q-learning target | $r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)$ | The tables swap roles at random. |
| Step sizes for convergence | $\sum_n\alpha_n=\infty$, $\sum_n\alpha_n^2<\infty$ | For example $\alpha_n=1/n$. |
