---
title: Constraint satisfaction reference sheet
lead: Use this sheet to justify a deleted value, an abandoned branch or a claim about optimality. Record the current domains before applying each rule.
---

## Write down the problem {#model}

A finite-domain CSP has variables $X_1,\ldots,X_n$, domains $D_1,\ldots,D_n$ and constraints. Write a constraint as a scope with a specified column order $S=(i_1,\ldots,i_k)$ and relation $R_S\subseteq D_{i_1}\times\cdots\times D_{i_k}$. Before any relations are tested, the number of total assignments is $\prod_i \lvert D_i\rvert$. A total assignment $x$ is a solution exactly when every $x_i\in D_i$ and every projection $x_S$ belongs to its relation.

## Delete values for a reason {#support}

For a [binary arc](module_02_EN.html#support) from X to Y with columns ordered X, Y, revise by the rule
$$
D_X \leftarrow \{x\in D_X \mid \exists y\in D_Y,\ (x,y)\in R_{XY}\}.
$$
For a general relation discard tuples using an unavailable value. Project the remaining tuples onto each column of its scope. Repeat affected checks to a fixed point. An empty domain rules out a completion. Nonempty domains may leave [incompatible witnesses](module_02_EN.html#triangle).

For [AllDifferent](module_05_EN.html#reserve), any variable subset $S$ needs $\lvert\bigcup_{X\in S}D_X\rvert\ge\lvert S\rvert$. Equality reserves that union for S in this constraint. A matching covering every variable witnesses feasibility of the single all-different constraint.

## Choose and restore {#search}

| Step | Rule used in the studio |
| --- | --- |
| MRV | Minimise $\lvert D_X\rvert$ among unassigned variables. |
| Degree tie | Maximise the number of unassigned neighbours, then use alphabetical order. |
| LCV for inequalities | Try $v$ minimising $\sum_{Y\in N(X)}[v\in D_Y]$ over unassigned neighbours. |
| Forward checking | Remove values incompatible with the latest decision from unassigned neighbours. |
| Backtracking | Restore the full parent domains before trying another value. |

The brackets $[P]$ are 1 if P holds and 0 otherwise. These [orderings](module_04_EN.html#compare) can change the effort needed to reach a first answer. An exhaustive run must retain every branch that might contain a requested solution.

## Minimise soft penalties {#cost}

For $F(x)=\sum_j f_j(x_{S_j})$ and current nonempty domains, a [lower bound](module_06_EN.html#bound) on every feasible completion is
$$
L=\sum_j\min_{u\in\prod_{i\in S_j}D_i} f_j(u).
$$
Each term may take its own favourite assignment. For the best known feasible cost U, prune if $L>U$ to keep all optima. If one witness suffices and you already have it at cost U, prune at $L\ge U$. To count every feasible solution regardless of score, omit cost pruning.
