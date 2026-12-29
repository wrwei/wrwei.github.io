---
title: Schedule and cost reference
lead: Check the atomicity and cost assumptions before applying a bound.
---

## Counting histories {#orders}

For two independent lists of $a$ and $b$ distinct steps, preserving each list’s order gives $\binom{a+b}{a}$ shuffles. Choose the positions of the first list. Synchronisation can rule out many of these shuffles. A uniform choice of runnable worker at each step need not make histories equiprobable.

**Linearizability.** In a complete history, require $A$ before $B$ if the response of $A$ precedes the invocation of $B$. Replay a candidate order against the sequential specification including every response.

## Unit-time operations {#cost}

For work $W$, span $S$ and $p$ identical processors, $T_p\ge\max(S,\lceil W/p\rceil)$. With the same work on one processor and no overhead, speedup is bounded by $\min(p,W/S)$ for $S>0$.

**Level barriers.** With $b_j$ independent tasks at level $j$, the whole schedule with barriers between levels takes $\sum_j\lceil b_j/p\rceil$ ticks in the [tree model](module_06_EN.html#schedule). An exclusive scan of counts $c_i$ gives starts $s_i=\sum_{j<i}c_j$. Chunk $i$ is assigned slots $[s_i,s_i+c_i)$.
