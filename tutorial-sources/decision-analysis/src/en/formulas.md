---
title: Trade study reference sheet
lead: Check what can vary and when information arrives before choosing a calculation.
---

## Compare feasible designs {#values}

| Quantity | Calculation | Use |
| --- | --- | --- |
| Present cost | $\sum_{t=0}^T F_t/(1+r)^t$ | Net outflows by year, common real rate for constant prices |
| Segment value | $v_0+(v_1-v_0)(x-x_0)/(x_1-x_0)$ | Between distinct ordered anchors only |
| Swing weight | $w_i=s_i/\sum_j s_j$ | Compare full improvements from a common reference |
| Score | $V=\sum_i w_i v_i$ | Check that each increment can be valued independently |

## Costs under uncertainty {#risk}

Let $K_{ds}$ be cost of design $d$ in state $s$ with probability $p_s$. The cheapest fixed choice costs $F=\min_d\sum_s p_s K_{ds}$ in expectation. Within state $s$, the best achievable cost is $b_s=\min_d K_{ds}$. Regret is $K_{ds}-b_s$ and the expected value of perfect information is $F-\sum_s p_s b_s$. These expressions assume all listed choices remain feasible.

For a signal $z$, the expected bill before fees is $\sum_z\min_d\sum_s P(z,s)K_{ds}$. Each minimum selects one order for a whole observation branch. Compare with [the pilot](module_06_EN.html#policy).
