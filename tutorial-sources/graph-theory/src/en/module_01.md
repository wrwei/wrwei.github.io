---
title: Distance layers and odd cycles
part: 1
minutes: 55
needs: Paths, cycles, proof by contradiction and the parity of an integer
lead: Two crews must share a map so that the endpoints of every street belong to different crews. Either colour the junctions or return a short, independently checkable reason why two crews cannot work.
goals:
  - Use distances to construct a two-colouring
  - Extract a simple odd cycle from a conflict
  - Find the shortest odd cycle by trying different roots
---

## How far from the starting point? {#layers}

Throughout the first seven lessons a graph has finitely many vertices and undirected edges. Unless stated otherwise there are no loops or repeated edges. A **walk** follows edges, allowing repetitions. A **path** has no repeated vertices. A **cycle** returns to its first vertex, has at least three edges and visits no vertex twice except for that return. We count length in edges.

Fix a starting vertex $s$. The **distance** $d(v)$ is the least length of a path from $s$ to $v$, or infinity if $v$ is unreachable. A shortest walk between two vertices is a path. If a vertex repeated, we could delete the closed part between the two visits and shorten the walk. This is why any walk gives an upper bound on the distance.

Group the reachable vertices into **layers** $L_i=\{v:d(v)=i\}$. For an edge $uv$ in this component, take a shortest path to $u$ and one more edge to $v$. Thus $d(v)\le d(u)+1$. Interchanging the endpoints proves

$$
|d(u)-d(v)|\le1.
$$

[Breadth-first search](../math/module_07_EN.html#s4) discovers these layers in order. After finding $L_i$, take all neighbours of its vertices that have not yet been discovered. They have distance at most $i+1$ and cannot have smaller distance because all earlier layers are complete. Conversely, any vertex at distance $i+1$ has a predecessor in $L_i$ on a shortest path. For each reachable vertex other than the root, record one predecessor in the previous layer. These edges form a shortest-path tree spanning the root’s component.

## Colour by parity {#odd}

A graph is **bipartite** if its vertices can be split into two sets with every edge running between the sets. A proper two-colouring records the split. Either set may be empty. A colouring is easy to check by inspecting every edge. What should we ask for when no colouring exists?

::: theorem Odd cycle criterion
A finite simple graph is bipartite if and only if it has no cycle of odd length.
:::

::: proof
On a properly two-coloured cycle each step switches colour. An odd number of switches cannot return to the starting colour. This proves necessity.

For sufficiency choose one root in each component and colour by the parity of distance from that root. An edge with equal colours at its ends must have endpoints at the same distance $i$, by the layer inequality. Call the endpoints $u$ and $v$. In the shortest-path tree their paths from the root coincide up to a last shared vertex $w$, at distance $j<i$.

Follow the tree from $w$ to $u$, cross the edge $uv$ and return to $w$ along the other tree branch. The branches share no vertex beyond $w$, so this is a cycle of length $2(i-j)+1$. It is odd. Under the hypothesis this is impossible. Hence the colouring works throughout the graph.
:::

::: example Do not count the shared prefix twice nocheck
Take the edges $SA,AB,AC,BC$. From $S$ the conflicting endpoints $B,C$ have distance two. Going back through $S$ would produce the closed walk $S,A,B,C,A,S$ of length five. The shared prefix ends at $A$, so the cycle we want is just $A,B,C,A$, of length three.
:::

## Can we find the shortest obstruction? {#girth}

For each root and each reachable same-layer edge $uv$, form the score $2d(u)+1$. This counts a whole closed walk through the root. The proof above produces an odd cycle no longer than the score. Therefore every score is at least the shortest odd cycle length, called the **odd girth**.

Conversely, choose a shortest odd cycle of length $2k+1$ and a root on it. Every vertex of that cycle is within $k$ steps of the root along one of the two directions. The parity colouring cannot work on this cycle, so some edge on it has equal endpoint layers and scores at most $2k+1$. Thus the minimum over all roots is exact. If there are no scores the graph has no odd cycle.

::: compute Start at every vertex
The example has a five-cycle and a triangle joined by one edge. Remove the closing edge of the triangle, then break the five-cycle. The minimum over an empty set of scores is represented by ```None```.
```python
from collections import deque

def odd_girth(n, edges):
    adj = [[] for _ in range(n)]
    for a,b in edges:
        adj[a].append(b)
        adj[b].append(a)
    best = None
    for root in range(n):
        dist = [-1]*n
        dist[root] = 0
        todo = deque([root])
        while todo:
            a = todo.popleft()
            for b in adj[a]:
                if dist[b] == -1:
                    dist[b] = dist[a]+1
                    todo.append(b)
        for a,b in edges:
            if dist[a] >= 0 and dist[a] == dist[b]:
                score = 2*dist[a]+1
                best = score if best is None else min(best,score)
    return best

E = [(0,1),(1,2),(2,3),(3,4),(4,0),(4,5),(5,6),(6,7),(7,5)]
for edges in [E, E[:-1], E[1:-1]]:
    print(odd_girth(8, edges))
```
```output
3
5
None
```
With $n$ vertices and $m$ edges, each breadth-first search plus the edge scan costs at most a constant times $n+m$ using adjacency lists. Trying every root therefore takes $O(n(n+m))$ time. If the only question is bipartiteness, one search per component suffices with a total of $O(n+m)$ work.
:::

## Exercises {#exercises}

:::: exercise Edges within layers {#ex-1-1} ★
Let the edges be $AB,BC,CD,DA,AC$. List the layers from $B$ and exhibit a shortest odd cycle.
::: solution
The layers are $\{B\},\{A,C\},\{D\}$. The edge $AC$ closes $B,A,C,B$. A simple graph has no shorter cycle than a triangle.
```check
same(2*1+1,3)
```
:::
::::

:::: exercise How many colourings? {#ex-1-2} ★★
A bipartite graph has $c$ connected components, including isolated vertices. How many proper colourings with two named colours are there?
::: solution nocheck
Choose the root colour independently in each component. Along any path this forces every other colour, and existence ensures consistency. Flipping all colours in one component preserves every edge condition. The answer is $2^c$, also giving one empty colouring for the empty graph.
:::
::::

:::: exercise Why try every root? {#ex-1-3} ★★★
Attach a path of length $r$ to a triangle at one of its vertices. Root the search at the far end of that path. Compare the smallest score with the odd girth.
::: solution nocheck
The other two triangle vertices both have distance $r+1$, and the edge between them gives the only score $2r+3$. The odd girth is 3. Choosing a root on the triangle attains that score. The excess $2r$ came from the shared part of the two tree paths.
:::
::::

## Check yourself {#quiz}

```quiz
? Which distance pair is impossible on an edge reachable from the root?
- [ ] $2,3$
- [x] $2,4$
- [ ] $2,2$
> One more edge from the nearer endpoint gives a path or walk of length at most three.

? Which object certifies failure of every two-colouring?
- [x] An odd cycle
- [ ] A vertex of odd degree
- [ ] A component with no edges to the rest of the graph
> Alternating colours around an odd cycle returns the wrong colour at the start.

? A component has a single isolated vertex. How should the parity method treat it?
- [ ] Reject the graph
- [ ] Join it to the nearest component
- [x] Give it distance zero as its own root
> No incident edge restricts its colour.
```
