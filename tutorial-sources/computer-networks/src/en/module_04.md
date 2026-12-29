---
title: Shortest routes and inconsistent network views
part: 2
minutes: 55
needs: Module 2, weighted graphs and Python dictionaries
lead: Each router computes a correct shortest path, yet packets can circle between two routers. Compare the network graphs each router used.
goals:
  - Distinguish route computation from forwarding
  - Derive next hops from a shortest-distance table
  - Prove loop freedom when all routers use the same graph with positive link costs
---

## What information does a router need? {#map}

In a link-state model, routers exchange descriptions of their incident links. Each builds a graph and computes routes, a control-plane task. Forwarding uses installed next hops for individual packets. Changes may reach routers at different times. Treat one destination D as the exit for a prefix already selected by the lookup in Module 2.

Our undirected links have positive costs AB 1, BD 2, AC 2 and CD 2. Starting from D lets us compute distances to D for everyone at once. Initially only D has finite tentative distance, zero. Repeatedly settle an unsettled vertex of smallest finite value. For each neighbour, compare its current label with the cost of reaching it through that vertex. Keep the smaller cost. This is Dijkstra’s algorithm.

## Why the smallest label is final {#settle}

Every finite label represents an actual path. Suppose the chosen label overestimates a shortest path. Walk from D along that shorter path until its first unsettled vertex. Its settled predecessor already offered the exact prefix cost by induction. With nonnegative remaining costs this gives an unsettled label smaller than the chosen one, a contradiction. The start vertex is the base case.

::: compute Recompute after one link disappears
```python
edges = [('A', 'B', 1), ('B', 'D', 2),
         ('A', 'C', 2), ('C', 'D', 2)]

def routes(links):
    adj = {'D': {}}
    for u, v, cost in links:
        if cost <= 0:
            raise ValueError('This model requires positive link costs')
        adj.setdefault(u, {})
        adj.setdefault(v, {})
        adj[u][v] = adj[v][u] = min(cost, adj[u].get(v, cost))
    dist, via = {'D': 0}, {}
    fixed = set()
    while set(dist) - fixed:
        _, u = min((dist[v], v) for v in set(dist)-fixed)
        fixed.add(u)
        for v, cost in adj[u].items():
            candidate = dist[u] + cost
            if v not in dist or candidate < dist[v]:
                dist[v], via[v] = candidate, u
    for u, v in via.items():
        assert dist[u] == adj[u][v] + dist[v] and dist[u] > dist[v]
    return [(u, dist[u], via.get(u)) for u in sorted(dist)]

print(routes(edges))
print(routes([e for e in edges if e[:2] != ('B', 'D')]))
```
```output
[('A', 3, 'B'), ('B', 2, 'D'), ('C', 2, 'D'), ('D', 0, None)]
[('A', 4, 'C'), ('B', 5, 'A'), ('C', 2, 'D'), ('D', 0, None)]
```
For parallel links the model keeps the lowest cost. A tie in tentative distance is resolved by choosing the alphabetically earlier vertex. A route changes only on strict improvement. A disconnected vertex never acquires a finite label and is omitted.
:::

## Compare versions {#loop}

::: example A transient loop nocheck
Initially A chooses B at cost 3. After BD disappears, A should choose C at cost 4, while B must reach D via A at cost 5. Let B switch first. The old entry at A sends to B and the new entry at B sends to A. Both AB directions are working. A packet can loop until the entries converge or its hop budget is exhausted.
:::

With one shared graph every shortest-path hop $u\to v$ satisfies $d(u)=c(u,v)+d(v)$. Positive cost gives strict descent, impossible around a cycle. During the update there is no single distance function justifying both choices. Computing the final shortest paths and installing them consistently are distinct tasks.

## Exercises {#exercises}

:::: exercise Change a cost {#ex-4-1} ★
What is A’s distance if the cost of BD rises from 2 to 4?
::: solution
Via B costs 5, via C costs 4. The latter wins. A positive-cost detour cannot improve either simple route here.
```check
same(min(1+4,2+2),4)
```
:::
::::

:::: exercise Test another installation order {#ex-4-2} ★★
After BD fails, update A before B. Can A and B form the same loop?
::: solution nocheck
A immediately forwards to C. B may still try the failed link until updated, so delivery can fail. The two-node loop requires A still to choose B.
:::
::::

:::: exercise Can costs be zero? {#ex-4-3} ★★★
Now relax the code’s positive-cost assumption. Add two nodes U and V joined at cost zero. Both also connect to D at cost 1. Can arbitrary selections among shortest next hops create a loop?
::: solution nocheck
Both distances are 1. Each may choose the other because $1=0+1$. Strict descent fails. A consistent shortest-path tree or a secondary rule such as fewest hops can avoid this tie loop.
:::
::::

## Check yourself {#quiz}

```quiz
? Which operation uses an installed next hop?
- [x] Forwarding
- [ ] Graph construction
- [ ] Measuring link cost
> The control plane has already computed the entry.

? Which tentative vertex is settled next?
- [ ] Most neighbours
- [x] Smallest finite label
- [ ] Largest cost
> All remaining path costs are nonnegative.

? Why can the AB loop appear?
- [ ] A negative edge
- [ ] A failed AB link
- [x] Different versions of the graph
> No common decreasing distance supports those two entries.
```
