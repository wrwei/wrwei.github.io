---
title: Disjoint paths and bottlenecks
part: 2
minutes: 65
needs: Cuts, paths and the integral max-flow min-cut theorem
lead: Two paths can use different streets and still depend on the same junction. Prove two versions of Menger’s theorem and see why the two answers need not agree.
goals:
  - Compare edge-disjoint and internally vertex-disjoint paths
  - Convert a vertex constraint into an edge capacity
  - Certify a maximum using explicit paths and a minimum separator
---

## Which resource is shared? {#maps}

Let $s$ and $t$ be two distinct vertices of an undirected graph. The paths $s,a,c,d,t$ and $s,b,c,e,t$ share no edge. Yet closing $c$ blocks both. Suppose these eight edges make up the entire graph. At most two **edge-disjoint** paths are possible because only two edges leave $s$. Every path uses $c$ internally, so no two paths are **internally vertex-disjoint**. The endpoints $s,t$ are allowed to be shared.

An **edge separator** is a set of edges whose removal destroys all $s$–$t$ paths. A **vertex separator** is a set of vertices other than $s,t$ whose removal does the same. Any family of disjoint paths gives a lower bound on the size of the corresponding type of separator. Each path must meet it, and the paths have to meet it in different resources. The remarkable point is that the best bounds agree.

## Edge capacities {#edges}

We use the [integral max-flow min-cut theorem](../discrete-mathematics/module_08_EN.html#cut). A directed network with nonnegative integer capacities admits an integer-valued maximum flow, and its value equals the capacity of a minimum directed cut. At every vertex except the source and sink, the inflow equals the outflow.

::: theorem Edge version of Menger’s theorem
The maximum number of pairwise edge-disjoint $s$–$t$ paths equals the minimum size of an edge separator.
:::

::: proof
Replace each edge by two opposite arcs of capacity one. For any side $S$ containing $s$ but excluding $t$, each crossing edge contributes exactly one arc leaving $S$. The directed cut capacity therefore equals the number of edges in $\delta(S)$. This cut separates the endpoints in the undirected graph. Conversely, after deleting any edge separator, take $S$ to be the vertices still reachable from $s$. Every edge in $\delta(S)$ must have been deleted. Thus the minimum cut capacity is the minimum separator size.

Take an integral maximum flow. If opposite arcs of one edge both carry a unit, cancel both units. Each endpoint loses one incoming and one outgoing unit, so the value and conservation are unchanged. The remaining positive arcs use each original edge at most once.

As long as the value is positive, the arcs carrying positive flow contain an $s$–$t$ path. Otherwise the vertices reachable from $s$ by these arcs would have no positive flow leaving and hence no positive net outflow, contradicting the value. Choose a simple path and subtract one unit along it. Repetition extracts as many edge-disjoint paths as the value of the flow. Any remaining circulation can be discarded.
:::

## Split each internal vertex in two {#vertices}

For vertex separators assume that $s$ and $t$ are **nonadjacent**. A direct edge could never be removed by deleting other vertices. Let $n$ be the total number of original vertices. For each $v\ne s,t$ create two vertices $v_{\rm in}$ and $v_{\rm out}$. Give the arc between them, directed from in to out, capacity one. Leave $s$ and $t$ unsplit. Each original undirected edge gives two directed connections from the outgoing end of one vertex to the incoming end of the other. Give each connection capacity $n$.

::: theorem Vertex version of Menger’s theorem
For nonadjacent $s,t$, the maximum number of internally vertex-disjoint $s$–$t$ paths equals the minimum size of a vertex separator.
:::

::: proof
Every original path lifts to a directed path crossing the capacity-one arc of each internal vertex it visits. Conversely a simple directed path from $s$ to $t$ uses the two halves of each internal vertex together and projects to an original path. Deleting the capacity-one arcs corresponding to a vertex separator disconnects the network. The cut formed by the remaining reachable vertices has capacity at most the size of the separator.

Deleting every internal vertex works, so the minimum cut has capacity at most $n-2<n$. No capacity-$n$ connection can cross it in the outgoing direction. The arcs leaving the source side of this cut therefore correspond to internal vertices, and those vertices meet every original path. This proves equality of the two minima. Extract unit paths from an integer maximum flow as before. Two extracted paths cannot use the same internal vertex because its own arc has capacity one. Their projections attain the bound.
:::

::: compute Compare two graph designs
For this small example we can independently check the minima by trying deletions in order of size. Then add the edge $bd$. Before running the script, try to exhibit two internally disjoint paths in the new graph.
```python
from itertools import combinations

def connected(edges, blocked):
    seen, todo = {"s"}, ["s"]
    while todo:
        v = todo.pop()
        for edge in edges:
            if edge in blocked or v not in edge:
                continue
            u = edge[1] if edge[0]==v else edge[0]
            if u not in blocked and u not in seen:
                seen.add(u)
                todo.append(u)
    return "t" in seen

def smallest(edges, choices):
    for k in range(len(choices)+1):
        for items in combinations(choices,k):
            if not connected(edges,set(items)):
                return items

streets = ["sa","sb","ac","bc","cd","ce","dt","et"]
for graph in (streets, streets+["bd"]):
    print("edges", smallest(graph,graph))
    print("vertices", smallest(graph,"abcde"))
```
```output
edges ('sa', 'sb')
vertices ('c',)
edges ('sa', 'sb')
vertices ('a', 'b')
```
For the modified graph use $s,b,d,t$ and $s,a,c,e,t$. The cut at the source still contains only two edges. This pair of paths and the two neighbours of $s$ also witness the equality for vertices. Enumeration grows rapidly with graph size. The flow proof supplies a more efficient general method.
:::

## Exercises {#exercises}

:::: exercise Shared reverse traffic {#ex-4-1} ★
Explain why putting capacity one in both directions on a street would be inadequate without the cancellation or an equivalent argument.
::: solution nocheck
The two directed arcs are distinct resources in the network. A decomposition could use the same undirected edge in opposite directions on two paths. Cancelling before decomposition preserves the flow value and prevents that reuse.
:::
::::

:::: exercise A finite substitute for infinity {#ex-4-2} ★★
For nonadjacent endpoints, would capacity $n-1$ work on the connections in the split graph? What about capacity one?
::: solution nocheck
Yes for $n-1$, because it exceeds $n-2$. Unit capacities still give the correct maximum flow value. Every original edge has an internal endpoint because $s,t$ are nonadjacent, so internally disjoint paths cannot share an edge. Conversely, the split arcs still force the paths extracted from an integral flow to have distinct internal vertices. However, with capacity one a minimum cut can use an original connection. On the chain $s,a,t$, cutting the arc from $s$ to the incoming half of $a$ is already a minimum cut. Reading off split arcs alone would then return an empty set. The larger capacity prevents this ambiguity.
:::
::::

:::: exercise Three branches {#ex-4-3} ★★★
Connect $s$ to each of $a,b,c$, each of those vertices to both $d,e$, and both $d,e$ to $t$. Prove the maximum number of internally disjoint paths by giving witnesses on both sides.
::: solution nocheck
The paths $s,a,d,t$ and $s,b,e,t$ prove a lower bound of two. Removing $d,e$ isolates $t$, proving the matching upper bound.
:::
::::

## Check yourself {#quiz}

```quiz
? Which object gives a lower bound on the minimum edge separator size?
- [ ] A single large edge separator
- [ ] The number of edges of the graph
- [x] A family of edge-disjoint paths
> Each path forces a different edge to be removed.

? Where is capacity one placed in the vertex construction?
- [ ] Only on arcs leaving the source
- [x] On the arc between the two halves of each internal vertex
- [ ] Only on arcs entering the sink
> Every path using that vertex must traverse its internal arc.

? Why exclude adjacent endpoints for the vertex separator statement?
- [x] No internal vertex deletion can destroy their direct edge
- [ ] An adjacent pair has no path between them
- [ ] The edge version fails for adjacent vertices
> The direct path has no internal vertex to remove.
```
