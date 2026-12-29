---
title: Diameter and the centre of a tree
part: 1
minutes: 65
needs: Module 1 and the unique paths in a tree
lead: Where should a depot go if the last delivery matters most? In a tree one longest path determines every vertex’s worst distance. Prove it and use just two searches to locate the centre.
goals:
  - Use a longest path to calculate every eccentricity
  - Determine when one or two central vertices occur
  - Prove the two-search algorithm including ties
---

## A minimax problem on a map {#centre}

Suppose all streets have unit length, there is one customer at every junction and the depot must stand at a junction. A depot at $v$ has **eccentricity** $e(v)=\max_w d(v,w)$, the distance of the longest individual delivery along shortest routes. The **radius** of a connected graph is the smallest eccentricity, and its **centre** is the set of vertices attaining that value. The **diameter** $D$ is the greatest distance between any two vertices, equivalently the largest eccentricity.

For a pair $a,b$ at distance $D$, every depot satisfies $D\le d(a,v)+d(v,b)\le2e(v)$. The first inequality follows by joining two routes through $v$. Thus the radius is at least $\lceil D/2\rceil$. On a cycle of six vertices the diameter is 3 and the radius is also 3, strictly larger than this lower bound of 2. On a tree we can attain the bound.

Recall that a **tree** is a nonempty connected graph without cycles. Between any two vertices there is a unique path. Two distinct paths would diverge and then meet again, producing a cycle. Review [the tree characterisation](../mathematical-proof/module_08_EN.html) if needed.

## Everything attaches to one longest path {#diameter}

Fix a path $p_0,p_1,\ldots,p_D$ between vertices at distance $D$. Every vertex $v$ has a unique attachment point $p_i$ on this path. For a vertex on the path take itself. Otherwise its branch can meet the path at only one place, since two attachments would create a cycle. Put $h=d(v,p_i)$.

::: theorem Eccentricities from two endpoints
For every vertex of the tree,

$$
e(v)=\max\{d(v,p_0),d(v,p_D)\}=h+\max(i,D-i).
$$
:::

::: proof
The two endpoint distances give the stated lower bound. Now consider any vertex $w$ attached at $p_j$ at height $\ell$. Its distances $\ell+j$ and $\ell+D-j$ to the two endpoints cannot exceed $D$. Thus $\ell\le D-j$ and $\ell\le j$.

A walk from $v$ to $w$ via the two attachment points has length $h+|i-j|+\ell$. Even if the walk doubles back on itself in a shared branch, its length is an upper bound. If $j\le i$, use $\ell\le j$ to bound the length by $h+i$. If $j\ge i$, use $\ell\le D-j$ to bound it by $h+D-i$. This accounts for every possible $w$.
:::

Off the path, $h>0$ makes the eccentricity strictly larger than at the attachment point. On the path minimise the larger of $i$ and $D-i$. An even diameter gives one central vertex $p_{D/2}$. An odd diameter gives the two adjacent middle vertices. In both cases the radius is $\lceil D/2\rceil$. The one-vertex tree has $D=0$ and fits the same rule.

## Finding a diameter without knowing either endpoint {#search}

Start the first search at any $v$ and choose **any** farthest $w$. In the proof above $d(v,w)$ now equals the final upper bound. Suppose $j\le i$. Then every inequality on the way to $h+i$ must be an equality, so $\ell=j$. This gives $d(w,p_D)=\ell+D-j=D$. When $j\ge i$ the other bound forces $\ell=D-j$, giving $d(w,p_0)=D$. Thus every farthest choice is an endpoint of some diameter.

Start a second search at $w$ and follow the predecessor links back from a farthest vertex. This recovers a diameter path and hence its middle. Both searches together take linear time on a tree, since it has $n-1$ edges for $n$ vertices.

::: compute Try every tie in a small tree
The extra searches at the end serve as an independent check on this example. A production implementation needs only the first two.
```python
from collections import deque

edges = [(0,1),(1,2),(2,3),(3,4),(4,5),(2,6),(6,7),(3,8)]
adj = [[] for _ in range(9)]
for a,b in edges:
    adj[a].append(b)
    adj[b].append(a)

def search(start):
    d, pred, todo = {start:0}, {start:None}, deque([start])
    while todo:
        v = todo.popleft()
        for u in adj[v]:
            if u not in d:
                d[u], pred[u] = d[v]+1, v
                todo.append(u)
    longest = max(d.values())
    return longest, [u for u in d if d[u]==longest], pred

_, far, _ = search(2)
D, ends, pred = search(far[0])
path = [ends[0]]
while pred[path[-1]] is not None:
    path.append(pred[path[-1]])
centre = set(path[D//2:(D+1)//2+1])
print("path", path, "diameter", D, "centre", sorted(centre))
ecc = [search(v)[0] for v in range(len(adj))]
assert centre == {v for v,e in enumerate(ecc) if e == min(ecc)}
for v in range(len(adj)):
    for w in search(v)[1]:
        assert ecc[w] == max(ecc)
print("eccentricities", ecc)
```
```output
path [0, 1, 2, 3, 4, 5] diameter 5 centre [2, 3]
eccentricities [5, 4, 3, 3, 4, 5, 4, 5, 4]
```
The longest path can change when a tie is broken differently. The centre cannot, since it minimises a function defined without any choice of path.
:::

::: widget name=tree-centre
The small graph is the tree used in the script. Move the depot along the main path and watch the farthest vertices. Reattach vertex 8 to vertex 0. Predict whether the centre becomes a single vertex before checking the distances.
:::

## Exercises {#exercises}

:::: exercise Two short branches {#ex-2-1} ★
Take the path $0,1,2,3,4,5,6$ and attach a new leaf at 2 and another at 4. Find the diameter, centre and eccentricity of either new leaf.
::: solution
The two leaves are four edges apart and neither is farther than five from an original vertex. The original path remains a diameter of length 6. The centre is $\{3\}$ and each leaf has eccentricity $1+\max(2,4)=5$.
```check
same(1+max(2,4),5)
```
:::
::::

:::: exercise A different objective {#ex-2-2} ★★
Take the path $0,1,2,3,4$ and attach five new leaves at 1. Compare the maximum and total distances from 1 and 2.
::: solution
The diameter is 4. Vertex 2 has maximum distance 2, while vertex 1 has maximum 3. From 1 the total is $1+0+1+2+3+5=12$. From 2 it is $2+1+0+1+2+10=16$. Minimising the worst distance can increase the total.
```check
same([sum(abs(i-j) for j in range(5))+5*(1+abs(i-1)) for i in (1,2)],[12,16])
```
:::
::::

:::: exercise A search that fails on a graph with cycles {#ex-2-3} ★★★
Delete one edge $ab$ from the complete graph on four vertices $a,b,c,d$. Start a search at $c$. Show that a choice of farthest vertex can make the second search underestimate the diameter.
::: solution nocheck
Every other vertex is at distance 1 from $c$, so $d$ is a valid choice. It too is adjacent to every other vertex and reports a maximum distance of 1. Yet $a$ and $b$ are at distance 2. The tree proof depends on the unique attachment property.
:::
::::

## Check yourself {#quiz}

```quiz
? A tree has diameter 7. How many vertices are central?
- [ ] One
- [ ] Seven
- [x] Two
> The two middle positions are 3 and 4 from a diameter endpoint.

? What quantity does a centre minimise?
- [ ] Total degree of the graph
- [x] Maximum distance to any vertex
- [ ] Sum of distances in every graph
> The defining objective is eccentricity.

? Why might the walk through the two attachment points be longer than the actual distance?
- [x] It may traverse part of a shared branch twice
- [ ] The tree must contain a cycle
- [ ] Distances can be negative
> The detour is allowed in an upper bound.
```
