---
title: Planning reference sheet
lead: Keep dates, budget units and technical measures separate.
---

## Network passes {#dates}

For duration $d_i$, immediate predecessors $P_i$ and successors $S_i$, use the following finish-to-start rules without lag. Add resource dependencies for the chosen assignment before calculating the revised dates.

| Quantity | Calculation | Boundary |
| --- | --- | --- |
| Earliest start | $ES_i=\max_{j\in P_i} EF_j$ | Zero for a source |
| Earliest finish | $EF_i=ES_i+d_i$ | Days counted between boundaries |
| Latest finish | $LF_i=\min_{j\in S_i} LS_j$ | Chosen project finish for a sink |
| Latest start | $LS_i=LF_i-d_i$ | Work backwards |
| Total float | $LS_i-ES_i$ | May be negative under an imposed deadline |

## Risk and progress {#status}

For mutually exclusive, exhaustive scenarios with probabilities $p_s$ and finish times $T_s$, use $E[T]=\sum_s p_sT_s$. The probability of missing deadline $D$ is $\sum_{s:T_s>D}p_s$. Recompute the finish within each scenario before taking the average.

At one status date, schedule variance is $EV-PV$ and cost variance is $EV-AC$. Performance indices are $EV/PV$ and $EV/AC$ respectively when the denominators are positive. Use actual remaining work for the date forecast.
