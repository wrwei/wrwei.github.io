---
title: Simulation reference sheet
lead: Match every statistic to its unit and observation window.
---

## State and timing {#state}

| Quantity | Calculation | Scope |
| --- | --- | --- |
| Work balance | $B'=B+A-\min(B+A,ch)$ | Work $A$ available at step start, capacity rate $c$, step length $h$ |
| Service start | $s_j=\max(a_j,f_{j-1})$ | Admitted jobs in service order, one inspector, initial availability $f_0$ |
| Departure | $f_j=s_j+d_j$ | Duration $d_j$ without interruption |
| Occupancy area | $\sum_i N_i\Delta t_i=\sum_j(f_j-a_j)$ | Constant counts between events, empty start and finish, admitted jobs only |

For average occupancy divide the area by elapsed time. For average time inside divide by the number admitted if positive. State how empty classes enter any average.

## Paired replications {#sampling}

For $n>1$ independent, identically distributed pairs with differences $D_i$, use $\bar D=\sum_iD_i/n$ and $s_D^2=\sum_i(D_i-\bar D)^2/(n-1)$. Estimated standard error is $s_D/\sqrt n$. An approximate large-sample 95% interval is $\bar D\pm1.96s_D/\sqrt n$ under finite variance and adequate sample size. Keep input scenarios separate.
