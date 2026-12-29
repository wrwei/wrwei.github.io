---
title: Reliability and repair formula sheet
lead: Set the mission, units and dependence assumptions before substituting numbers.
---

## Mission and observation {#survival}

| Quantity | Expression | Conditions |
| --- | --- | --- |
| Reliability | $R(t)=P(T>t)$ | $T$ is operating time to first failure |
| Survival across phases | $\exp(-\sum_i\lambda_i t_i)$ | Constant conditional hazard in each phase of duration $t_i$ |
| Series success | $\prod_i R_i$ | Independent blocks, all required |
| Parallel success | $1-\prod_i(1-R_i)$ | Independent, one survivor suffices, seamless selection |
| Shared file and display | $s(1-c)(1-q^n)$ | Independent display success $s$, file failure $c$, conditional local failure $q$ for each of $n$ independent copies given a good file |

For independent exponential lifetimes with non-informative right censoring, use $\hat\lambda=r/H$ for $r>0$ observed failures over total exposure $H$. With zero failures in a fixed plan, the one-sided $1-\alpha$ upper bound is $-\ln(\alpha)/H$ for $0<\alpha<1$.

## Recovery and service {#repair}

For task duration $X$, maintainability is $P(X\le t)$. For a complete sample of size $n$, sort times and select rank $\lceil np\rceil$ for the empirical quantile at $0<p\le1$. Start counting at one.

For independent, identically distributed cycles with finite positive mean up and down times, the long-run time fraction is $A_\infty=E[U]/(E[U]+E[D])$. The probability of being operational at a given instant need not converge to this fraction. With independent exponential up and down intervals of rates $\lambda,\mu$, it does converge and $A(t)=A_\infty+(A(0)-A_\infty)e^{-(\lambda+\mu)t}$.
