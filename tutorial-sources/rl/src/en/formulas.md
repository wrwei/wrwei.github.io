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
