---
title: Glossary
lead: Each term comes with a way to recognise it in a problem.
---

## Counting {#counting}

- **Bijection**. A pairing with exactly one partner for every object on both sides. Describe how to reverse it.
- **Derangement**. A permutation that sends every object away from its original position.
- **Prefix sum**. The total of the first several terms. Include the empty prefix with sum zero.
- **Recurrence**. A rule recovering terms from earlier terms. Record enough starting values to make the sequence unique.
- **Ordinary generating function**. A formal power series whose coefficient of $x^n$ is the count at size $n$.

## Graphs {#graphs}

- **Trail**. A walk with no repeated edge. A closed trail using every edge is an Euler tour.
- **Matching**. A selection of edges with no shared endpoints.
- **Augmenting path for a matching**. A path between two distinct unmatched vertices that alternates between unselected and selected edges, beginning and ending with unselected edges.
- **Residual capacity**. The amount that can still be added on an arc or withdrawn by reversing it.
- **Cut**. A division of the vertices with the source and sink on opposite sides. Its capacity counts original arcs directed from the source side to the sink side, weighted by capacity.
