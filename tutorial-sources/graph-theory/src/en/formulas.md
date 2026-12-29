---
title: Graph invariants and useful bounds
lead: Check whether the graph must be connected, simple, planar or a tree before applying each result.
---

## Distances, cycles and cuts {#structure}

In an undirected unweighted graph, [distance layers](module_01_EN.html#layers) from a root satisfy $|d(u)-d(v)|\le1$ on every reachable edge. For a simple nonbipartite graph the length of a shortest odd cycle is the minimum of $2d(u)+1$ over roots and reachable edges with $d(u)=d(v)$.

For a [tree](module_02_EN.html#diameter) with diameter endpoints $a,b$,

$$
e(v)=\max\{d(v,a),d(v,b)\},\qquad
\operatorname{rad}(G)=\lceil d(a,b)/2\rceil.
$$

For $n$ vertices, $m$ edges and $c$ components the [cycle and cut dimensions](module_03_EN.html#basis) over $\mathbb F_2$ are $m-n+c$ and $n-c$. A spanning forest has $n-c$ edges. Each edge outside it closes one fundamental cycle.

## Cuts, drawings and colouring {#bounds}

For distinct $s,t$, the maximum number of [edge-disjoint paths](module_04_EN.html#edges) equals the smallest number of edges separating them. For nonadjacent endpoints the corresponding [vertex version](module_04_EN.html#vertices) counts internally vertex-disjoint paths and excludes $s,t$ from separators.

For a [plane drawing](module_05_EN.html#euler) with $f$ faces including the outer region, $n-m+f=1+c$ and $\sum_F\ell(F)=2m$. A simple connected planar graph with $n\ge3$ satisfies $m\le3n-6$, sharpened to $m\le2n-4$ if it is bipartite.

A clique of size $k$ forces $\chi(G)\ge k$. A [removal ordering](module_06_EN.html#degeneracy) with at most $d$ remaining neighbours per removed vertex gives $\chi(G)\le d+1$. The [five-colour proof](module_06_EN.html#swap) uses planarity and one component swap.

## Counting and optimisation {#count}

Set $L=\operatorname{diag}(\deg v)-A$ for adjacency matrix $A$. For a connected graph with at least two vertices, delete any row $i$ and the same column. The [matrix-tree theorem](module_07_EN.html#trees) gives the number of spanning trees as $\det L_{\widehat i,\widehat i}$. In particular $K_n$ has $n^{n-2}$ spanning trees.

For a connected undirected graph with nonnegative lengths, let $O$ be its odd vertices. The optimal [closed inspection length](module_08_EN.html#pairing) is

$$
\sum_{e\in E} w(e)+\min_{P}\sum_{\{u,v\}\in P}d(u,v),
$$

where $P$ ranges over pairings of $O$ and $d$ uses weighted shortest paths.
