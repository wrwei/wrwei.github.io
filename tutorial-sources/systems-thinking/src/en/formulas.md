---
title: Systems thinking reference sheet
lead: Use the service boundary to decide which quantities can be added, which must be compared and which are assumptions.
---

## Count a cohort or a stock {#count}

| Question | Rule | Scope |
| --- | --- | --- |
| What fraction is ready? | $\lvert S\rvert/\lvert C\rvert$ | Successful IDs $S$ within the non-empty agreed cohort $C$ |
| Which flows cross? | $\mathbf 1_{u\in A}\ne\mathbf 1_{v\in A}$ | Exactly one endpoint of $u\to v$ lies inside $A$ |
| What remains? | $x'=x+a-b$ | Arrivals and actual departures over one interval, in identical units |

Internal transfers cancel in the sum across locations. Loss, purchase and disposal cross the fleet boundary. Add them explicitly before treating a discrepancy as a logging error.

## Act on the right reading {#time}

With arrivals before service and unlimited waiting space, completions are $\min(q_t+a_t,c_t)$. The backlog becomes $\max(0,q_t+a_t-c_t)$. Capacity uses the report $q_{t-d}$ in the [shift experiment](module_04_EN.html#rule). Initialise the full report history. When testing for a cycle, compare the current count and every lagged reading still needed by the rule.

## Value a decision {#gates}

For mutually exclusive, exhaustive scenarios with probabilities $p_s$ and costs $C_{as}$ under action $a$, compare the best fixed expected cost $\min_a\sum_s p_s C_{as}$ with $\sum_s p_s\min_a C_{as}$ when the scenario is known before commitment. The first minus the second is the maximum value of perfect information under this expected-cost objective. Account separately for trial costs, delays and hard constraints.
