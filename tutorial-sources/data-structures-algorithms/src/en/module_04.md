---
title: Priority queues and shortest paths
lead: A faster connection appears after a slower one has already entered the queue. Decide what can safely be discarded.
part: 2
minutes: 60
needs: Binary trees, directed graphs and Python tuples
goals:
  - Trace a binary heap through insertion and removal
  - Prove when a path length becomes final
  - Account for obsolete queue entries
---

## Only one minimum needs to be visible {#heap}

A **min-priority queue** accepts entries with priorities and removes a smallest one on request. Store a complete binary tree level by level in an array. At index $i$, children have indices $2i+1$ and $2i+2$ when present. In a **min-heap** every parent is at most its children. Following a path proves that the root is globally minimal. Siblings need no ordering.

Append 1 to $[2,5,3]$. Swap it with its parent 5 and then with 2 to get $[1,2,3,5]$. Removing 1 moves the last entry 5 to the root. Swap it with the smaller child to obtain $[2,5,3]$. Each repair follows just one path of logarithmic height.

## A faster route appears {#routes}

In a directed graph with nonnegative travel times, label each reached station with the shortest time found so far. **Relax** an edge by adding its time to the tail label and improving the head label if the result is smaller. Dijkstra’s algorithm processes the smallest current label first. When we remove a current minimum from the queue, we say that station is **settled**. Every finite label comes from a real route. The code uses comparable station names to break ties in the heap and includes an adjacency list even for a station with no outgoing edges.

::: compute Leave old entries in the heap
```python
from heapq import heappop, heappush
graph = {'A': [('B', 8), ('C', 2)], 'B': [('D', 1)],
         'C': [('B', 2), ('D', 7)], 'D': []}
def routes(g, start):
    best, parent = {start: 0}, {}
    heap = [(0, start)]
    while heap:
        time, u = heappop(heap)
        if time != best[u]:
            print('skip', u, time)
            continue
        print('settle', u, time)
        for v, cost in g[u]:
            alt = time + cost
            if alt < best.get(v, float('inf')):
                best[v], parent[v] = alt, u
                heappush(heap, (alt, v))
    return best, parent
best, prev = routes(graph, 'A')
assert best['D'] == 5 and prev['D'] == 'B'
```
```output
settle A 0
settle C 2
settle B 4
settle D 5
skip B 8
skip D 9
```
:::

The entry for B at time 8 stays in the heap when the path through C gives 4. Its later removal cannot improve the answer. Following the saved predecessors gives D, B, C, A. Reversing the sequence yields the route A–C–B–D.

## The first unsettled station {#proof}

Suppose the next current minimum $d(u)$ exceeds the length of some route to $u$. On that route find the first unsettled vertex $v$. Its predecessor was settled with the correct distance by induction, so relaxation gave $v$ a label at most the route prefix length. The prefix is no longer than the whole route because the remaining edges are nonnegative. Thus $v$ has a smaller current label, contradicting the choice of $u$. The source starts the induction at zero.

With $V$ vertices and $E$ edges, each reachable tail is processed once. At most $E+1$ entries are pushed. Assuming constant-time dictionary operations, comparisons and arithmetic, the lazy heap costs $O(V+(E+1)\log(E+2))$ time and $O(V+E)$ extra space.

## Exercises {#exercises}

:::: exercise Parent index {#ex-4-1} ★
Find the parent of index 8.
::: solution
For $i>0$ the parent is $\lfloor(i-1)/2\rfloor$, giving 3. Its children are 7 and 8.
```check
same((8-1)//2,3)
```
:::
::::

:::: exercise Stale records {#ex-4-2} ★★
Which two priorities for D enter the heap, and why?
::: solution nocheck
Via C the time is $2+7=9$. Via C then B it is $2+2+1=5$. Only the entry with priority 5 leads to processing D.
:::
::::

:::: exercise An unsafe shortcut {#ex-4-3} ★★★
Give an acyclic graph in which stopping at the first removal of the target fails if negative edges are allowed.
::: solution nocheck
Use $A\to B$ of weight 2, $A\to C$ of weight 3 and $C\to B$ of weight $-4$. B is removed at 2 before the route of length $-1$ through C can be considered. Its prefix costs 3.
:::
::::

## Check yourself {#quiz}

```quiz
? Which array is a min-heap?
- [ ] `[3,1,2]`
- [ ] `[1,4,3,2]`
- [x] `[1,4,2,5]`
> Check each parent separately, including index 1.

? What does a tentative label bound?
- [x] An upper bound on distance
- [ ] A lower bound only
- [ ] The number of edges
> An actual route witnesses the label.

? Why require strict improvement here?
- [ ] To sort siblings
- [x] To avoid repeatedly queueing equal labels on zero cycles
- [ ] To avoid all obsolete entries
> An equal update could circulate forever around a zero-weight cycle.
```
