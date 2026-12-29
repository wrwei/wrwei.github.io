---
title: Integration and review sheet
lead: Before signing a verdict, check the scope of the observation.
---

## Planning checks {#plan}

| Question | Calculation | Condition |
| --- | --- | --- |
| Unlinked claims | $C\setminus\bigcup_i L_i$ | $C$ is the current claim set, $L_i$ the links of procedure $i$ |
| Earliest interface day | $\max(d_A,d_B)$ | Endpoints stay ready and test support is available |
| Review list | Reachable checks from changed items | Depends on completeness of impact links |

## Measurements and tasks {#judge}

For marked elapsed time $d$ with absolute endpoint error bounds $a,b$, use $L=d-a-b$ and $H=d+a+b$. Against an inclusive deadline $D$, pass if $H\le D$, fail if $L>D$ and keep the rest open. Missing observations need a separate status. The argument presumes a valid recording of the specified events.

For a separate target in each group compare each success count $s_i$ with its own denominator $n_i>0$. A common proportion target $p$ requires $\min_i(s_i/n_i)\ge p$. Fix handling of assistance, missing responses and invalid observations before scoring.
