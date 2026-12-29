---
title: Graph theory mistakes to test on small maps
lead: A small counterexample can expose a missing condition before a long proof goes wrong.
---

## When a traversal is misleading {#traversal}

**One root gives the odd girth.** A path attached to a triangle can make a [layer score](module_01_EN.html#girth) arbitrarily large even though the shortest odd cycle still has three edges.

**The two-search diameter method works on every connected graph.** Delete one edge from $K_4$ and try a poor tie choice in [Exercise 3](module_02_EN.html#ex-2-3). The proof needs the unique paths of a tree.

**Edge-disjoint paths never meet internally.** Two branches may use different streets through a shared junction. The [split-vertex construction](module_04_EN.html#vertices) limits each junction to one path.

## Counting the wrong object {#count}

**Every even edge set is a single cycle.** Two disjoint triangles together have even degree at every vertex. Think of the entire [cycle space](module_03_EN.html#parity).

**Every edge has two distinct incident faces.** A bridge appears twice on the same face. Trace the [square with a leaf](module_05_EN.html#bounds) in both directions along the bridge.

**A greedy colouring always attains the chromatic number.** The [crown graph](module_06_EN.html#greedy) forces the interleaved order to use arbitrarily many colours on a bipartite graph.

**The full Laplacian determinant counts trees.** Check the row sums, then [remove one matching row and column](module_07_EN.html#laplacian).

**Every pair should be connected by its direct street.** An indirect route may be shorter when a trip is repeated. In the [inspection problem](module_08_EN.html#route) the direct street still has to be covered once.
