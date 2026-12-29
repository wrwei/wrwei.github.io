---
title: Graph Theory
lead: Can two routes stay independent? How many ways can a network remain connected? Find proofs, algorithms and counterexamples on maps small enough to draw yourself.
---

## What evidence would convince you? {#start}

To show a graph is bipartite, colour its vertices with two colours and check the edges. To show it cannot be bipartite, draw an odd cycle. The first lesson proves that one of these two pieces of evidence must exist. The same question returns throughout the course, from a bottleneck that limits traffic to the [least expensive inspection walk](module_08_EN.html#project).

Review [graph traversal](../math/module_07_EN.html#s4), [the characterisation of trees](../mathematical-proof/module_08_EN.html), [Euler tours](../discrete-mathematics/module_06_EN.html#euler) and the [max-flow min-cut theorem](../discrete-mathematics/module_08_EN.html#cut). Modules 3 and 7 also use bases and determinants from [Linear Algebra](../linear-algebra/index.html). Module 5 states the plane separation theorem it uses without proof.

<!-- modules -->

## Two routes through the lessons {#resources}

For routing and reliability, try Modules 1, 2, 4 and 8. For structure and counting, try Modules 1–3 and 5–7. In either route, change one edge in each example and decide which step of the proof is affected.

Each lesson has three worked exercises, a quiz and a Python example. The [download](graph-theory-code.zip) needs only the standard library in Python 3.11 or later. Refer to the [formulas](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html).
