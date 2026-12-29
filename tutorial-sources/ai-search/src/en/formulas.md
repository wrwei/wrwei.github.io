---
title: Search and planning reference sheet
lead: Check the cost unit, assumptions and stopping condition before comparing two plans.
---

## Frontier priorities {#priorities}

Assume a finite graph. A state key must preserve the goal test, legal actions, their costs and successor keys. Write $d$ for depth, $g$ for the sum of costs paid along the prefix and $h^*$ for the minimum remaining cost to any goal.

| Search | Remove a minimum of | Guarantee when the first valid goal entry leaves the frontier |
| --- | --- | --- |
| Breadth-first | $d$ | Fewest actions, also least cost for equal nonnegative costs |
| Uniform-cost | $g$ | Least cost for nonnegative edges, retaining strict improvements |
| A* | $f=g+h$ | Least cost for nonnegative edges with admissibility and reopening on strict improvement |

For cost search, if $g(x)+c(x,y)$ improves the stored cost at $y$, save it and enqueue a fresh entry. Discard entries whose cost no longer matches the record before testing for a goal.

## Lower bounds {#heuristics}

- **Admissibility** requires $0\le h(x)\le h^*(x)$ here. At every goal, $h=0$.
- **Consistency** requires $h(x)\le c(x,y)+h(y)$ on every edge. The adjusted costs $c(x,y)+h(y)-h(x)$ are nonnegative and permit permanent closure after expansion.
- For admissible bounds take $\max_i h_i$. To justify $\sum_i h_i$ by cost allocation, give each step nonnegative shares with $\sum_i c_i\le c$. Require zero goal estimates and $h_i(x)\le c_i+h_i(y)$ for each share.

## Action and observation rules {#planning}

For positive facts, let $P,A,D$ be preconditions, additions and deletions with $A\cap D=\varnothing$. Forward application requires $P\subseteq s$ and gives $s'=(s\setminus D)\cup A$. A required fact set $Q$ after the action is impossible if $Q\cap D\ne\varnothing$. Otherwise regress it to $P\cup(Q\setminus A)$.

For finite acyclic contingent plans, let $O(K,a)$ contain every possible observation after choosing $a$ at belief $K$, and $K_{a,o}$ be the resulting belief. For action costs fixed across outcomes, success worth zero and failure costing infinity, the least guaranteed worst-case cost is

$$
V(K)=\min_a\left[c(a)+\max_{o\in O(K,a)}V(K_{a,o})\right].
$$

Choose one applicable action before seeing the report. The continuation may depend on the report. If no action is available at a non-goal, the cost is infinite.
