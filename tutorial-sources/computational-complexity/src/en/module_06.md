---
title: When a small budget helps
lead: A maintenance team can visit only a few junctions. Can it inspect at least one endpoint of every road?
part: 3
minutes: 60
needs: Vertex covers, recursion and worst-case bounds
goals:
  - Identify a useful parameter separately from input length
  - Prove a branching algorithm complete
  - Distinguish a feasible solution from an approximation guarantee
---

## One road, two branches {#branch}

A **vertex cover** is a set of vertices touching every edge of a finite undirected graph. Take a simple graph and a nonnegative integer budget $k$. Does a cover of size at most $k$ exist? Module 3 showed how to translate Independent Set to this problem. Checking that each edge is covered and counting vertices takes polynomial time. Together with Module 4 this gives NP-completeness.

Choose an uncovered edge $uv$. Every cover includes $u$ or $v$, possibly both. In one branch choose $u$, remove every edge touching it and decrease the budget by one. In the other choose $v$ symmetrically. Every valid cover leaves a smaller cover in at least one branch. Conversely, adding the chosen endpoint to any successful remainder gives a valid cover. An empty edge set succeeds even at zero budget. With edges remaining and no budget, the branch fails.

::: compute Cover a path with four edges
```python
def cover(edges,k):
    if not edges:
        return ()
    if k == 0:
        return None
    for v in edges[0]:
        rest = [e for e in edges if v not in e]
        answer = cover(rest,k-1)
        if answer is not None:
            return (v,) + answer
    return None
path = [(0,1),(1,2),(2,3),(3,4)]
for k in range(4):
    print(k,cover(path,k))
assert cover(path,1) is None and cover(path,2) == (1,3)
```
```output
0 None
1 None
2 (1, 3)
3 (0, 1, 3)
```
:::

Starting with 0 leaves three edges and one available choice when the budget is two. The edges $(1,2)$ and $(3,4)$ already need two choices. Starting with 1 instead leaves two edges both touching 3.

## Where is the exponent? {#parameter}

With depth at most $k$ and at most two children per internal node, the call tree has at most $2^{k+1}-1$ nodes. A call may stop after its first successful child. Excluding recursive calls, the work at each node is polynomial in the encoded input length $N$. A bound $f(k)N^c$ for a computable function $f$ and fixed $c$ defines **fixed-parameter tractability**. Here all exponential dependence in the bound is on the budget. The bound may still be impractical when $k$ grows.

::: widget name=budget-branches
For $0\le k\le n$, a smaller cover can be extended to exactly $k$ vertices without losing coverage. Hold $n$ fixed and increase $k$. Compare $\binom{n}{k}$ with the upper bound of $2^k$ branch leaves. Why can the subset count fall after the midpoint?
:::

## A fast answer with a bound {#approximation}

If any reasonably small cover is useful, repeatedly choose an uncovered edge and add **both** endpoints until every edge is covered. The edges picked form a matching, since no later edge touches any earlier endpoint. It is maximal because every remaining edge touches a chosen endpoint. If $r$ edges were picked, every possible cover needs at least $r$ vertices. Returning $2r$ vertices therefore costs at most twice optimum. This polynomial procedure is a **2-approximation** for minimisation.

For a star with at least one edge, the centre alone suffices. The approximation takes the centre and one leaf, meeting the factor exactly. Exceeding a proposed budget with this method alone need not prove infeasibility.

## Exercises {#exercises}

:::: exercise Count nodes {#ex-6-1} ★
Give the full binary tree bound for $k=4$.
::: solution
The five levels contain at most $1+2+4+8+16=31$ calls. Early success can reduce this substantially.
```check
same(sum(2**j for j in range(5)),31)
```
:::
::::

:::: exercise A lower bound {#ex-6-2} ★★
A matching has seven edges. Can budget 6 suffice?
::: solution nocheck
No. Their endpoint sets are pairwise disjoint, so at least seven vertices are required, regardless of other edges.
:::
::::

:::: exercise A forced choice {#ex-6-3} ★★★
A vertex has degree strictly greater than $k$. Prove a safe simplification.
::: solution nocheck
Omitting it would force every one of its distinct neighbours into the cover. There are more than $k$, so include the vertex, remove its incident edges and reduce the budget by one. If the budget was already zero, the instance fails.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a failed first branch establish?
- [ ] No cover fits the original budget.
- [x] That choice cannot fit the remaining budget.
- [ ] The edge is irrelevant.
> The other endpoint may lead to a solution.

? Which bound exhibits fixed-parameter tractability in $k$?
- [x] $2^k N^2$
- [ ] $N^k$
- [ ] $2^N k$
> The exponent on input size stays fixed and the separate factor depends only on $k$.

? Why does the matching bound work?
- [ ] All degrees are equal.
- [ ] The graph is a tree.
- [x] One vertex cannot cover two matching edges.
> The edges have disjoint endpoints.
```
