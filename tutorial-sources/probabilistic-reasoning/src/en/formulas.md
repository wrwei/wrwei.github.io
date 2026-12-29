---
title: Probabilistic reasoning reference sheet
lead: Write down the query, the evidence and the time interval before choosing an algorithm. These checks use the original fair model.
---

## Rebuild the network {#model}

Variables are binary. A lower-case letter denotes the event that its variable is one. Rain $R$ and sprinkler use $S$ have independent priors $P(r)=0.2$ and $P(s)=0.25$. Use a separate complement for each observation in each row.

| $R$ | $S$ | Umbrella $P(u\mid R)$ | Tapping $P(d\mid R)$ | Wet ground $P(w\mid R,S)$ |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0.1 | 0.25 | 0.05 |
| 0 | 1 | 0.1 | 0.25 | 0.60 |
| 1 | 0 | 0.8 | 0.75 | 0.80 |
| 1 | 1 | 0.8 | 0.75 | 0.95 |

For each assignment, multiply both prior entries and the three corresponding observation entries. In a general Bayesian network the joint probability is $\prod_i P(x_i\mid \mathrm{pa}_i)$, where $\mathrm{pa}_i$ are the values of node $i$’s parents. A root contributes its marginal probability.

## Update a binary state {#update}

For prior $p$, observation likelihoods $a,b$ under states one and zero, and evidence mass $Z=pa+(1-p)b$, use $p'=pa/Z$ if $Z>0$. When both prior odds and the likelihood ratio are defined with finite positive values, posterior odds equal prior odds times $a/b$. Multiply separate likelihoods only when the observation model allows it.

| Evidence | Evidence probability | Posterior rain probability |
| --- | --- | --- |
| $u$ | $6/25$ | $2/3$ |
| $u,d$ | $7/50$ | $6/7$ |
| $w$ | $127/400$ | $67/127$ |
| $w,s$ | $67/400$ | $19/67$ |
| $u,w$ | $149/1000$ | $134/149$ |

## Sum or sample {#eliminate}

For a query $Q$, observations $e$ and hidden variables $H$, compute $f(Q)=\sum_H P(Q,H,e)$. Divide by $\sum_Q f(Q)$ if positive. To eliminate one hidden variable, multiply every factor containing it, sum over it and reuse the reduced table. In [Module 4](module_04_EN.html#multiply) eliminating the sprinkler gives wetness likelihoods $3/16$ and $67/80$ in dry and rainy weather.

For weighted draws let $I_i$ indicate the queried event and $L_i$ be the product of observed-node likelihoods for draw $i$. Estimate the probability by $\sum_i L_i I_i/\sum_i L_i$ when the weight sum is positive. The concentration diagnostic is $(\sum_i L_i)^2/\sum_i L_i^2$. Rejection uses binary weights for complete draws matching the evidence.

## Forecast and choose {#decision}

For current rain posterior $b$, forecast $p=0.1+0.6b$. A planned gap leaves this prediction unchanged during the observation step. In the [project](module_07_EN.html#value) let $C(p)=\min(60,100p)$. For log entries $s$ with conditional probabilities $\pi_s$ and branch forecasts $p_s$, check $p=\sum_s\pi_s p_s$. The value before fees is $C(p)-\sum_s\pi_s C(p_s)$. Ask if it exceeds the fee.
