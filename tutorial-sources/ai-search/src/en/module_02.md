---
title: Fewest moves or shortest time?
part: 1
minutes: 50
needs: The state and node distinction from Module 1, queues and tuples
lead: The show moves to a hall with one-way passages. A single long ramp reaches the stage. Three short passages beat it by five minutes. Trace why two search orders give different answers.
goals:
  - Choose a frontier order to match the objective
  - Keep a best known path cost for each state
  - Justify a stopping rule for nonnegative costs
---

## Change the venue and the objective {#map}

The new map stays in use for the rest of the course. Add an arch A where slides can be fitted. For now the projector is ready and the only goal is reaching G from S. Each listed passage goes in one direction. Traversal times are fixed, in minutes. The cart cannot use two passages simultaneously.

| From | To | Minutes |
| --- | --- | --- |
| S | G | 11 |
| S | A | 4 |
| S | B | 1 |
| B | A | 1 |
| B | G | 10 |
| A | G | 4 |

The **frontier** holds generated nodes waiting for consideration. Breadth-first search removes the oldest entry, so a node at depth $d$ leaves before any node at depth $d+1$. It minimises the number of moves. Here the direct passage wins that race. For elapsed time we need the sum of edge costs $g$ along a path. Finding a different route to a known room can improve the best cost recorded there.

## Run both orders on one map {#orders}

Uniform-cost search removes the node of smallest $g$. On generating a cheaper arrival, store the new cost and push another entry. The old entry can stay in the heap. Discard it when removed if its cost no longer matches the best known value. The path strings below use single-letter room names.

To **expand** a node, generate its legal successors. After expanding S, breadth-first search treats all three children as one move away. Uniform-cost search can compare 11, 4 and 1 directly. On paper, draw two columns for the frontier and the table of best arrivals. A room can appear twice in the frontier but has only one current cost in the table.

::: compute Compare the returned paths and clocks
```python
from collections import deque
from heapq import heappop, heappush
from math import inf

roads = {'S': [('G',11), ('A',4), ('B',1)],
         'B': [('A',1), ('G',10)], 'A': [('G',4)], 'G': []}

def breadth():
    queue, seen = deque([('S',0)]), {'S'}
    while queue:
        path, g = queue.popleft()
        if path[-1] == 'G':
            return path, g
        for dest, cost in roads[path[-1]]:
            if dest not in seen:
                seen.add(dest)
                queue.append((path+dest, g+cost))

def cheapest():
    heap, best = [(0,'S')], {'S':0}
    while heap:
        g, path = heappop(heap)
        room = path[-1]
        if g != best[room]:
            continue
        if room == 'G':
            return path, g
        for dest, cost in roads[room]:
            if g+cost < best.get(dest, inf):
                best[dest] = g+cost
                heappush(heap, (g+cost, path+dest))

print(breadth())
print(cheapest())
assert cheapest() == ('SBAG',6)
```
```output
('SG', 11)
('SBAG', 6)
```
Expanding S gives G at 11, A at 4 and B at 1. Expanding B improves A to 2. The new A offers G at 6. The obsolete A at 4 is discarded before G at 6 is removed. Marking rooms permanent on generation would prevent both improvements.
:::

## Why wait until removal? {#proof}

Suppose the first goal removed had a cheaper alternative. On a cheapest path, consider the first state not yet expanded at its cheapest cost. Its predecessor, if any, has already offered a cheapest prefix. The frontier must therefore contain a node for that state with cost at most the alternative’s total, since remaining edges are nonnegative. It should have left before the goal. This contradiction proves optimality. Why does the search end? Closing a cycle cannot improve on the recorded cost where that cycle began, because the cycle costs at least zero. Every strictly improving path admitted to the queue is therefore simple. A finite graph has only finitely many such paths.

See [Priority queues and shortest paths](../data-structures-algorithms/module_04_EN.html) for the heap mechanics. Here the graph may be generated one legal action at a time from a much larger state description.

## Exercises {#exercises}

:::: exercise Trace the first improvement {#ex-2-1} ★
After S and B have been expanded, what is the cheapest known arrival at A?
::: solution
S–B–A costs $1+1=2$, replacing the direct cost of four.
```check
same(1+1,2)
```
:::
::::

:::: exercise Stop on discovery {#ex-2-2} ★★
How much time would a rule returning the first generated goal waste here? Would reordering S’s neighbours fix it?
::: solution
The first expansion generates G at 11 even if it is the last neighbour. No other node has been expanded yet. Returning then wastes $11-6=5$ minutes.
```check
same(11-(1+1+4),5)
```
:::
::::

:::: exercise An apparent shortcut {#ex-2-3} ★★★
Remove the direct S–G passage and change the A–G cost to 9. Now both S–B–G and S–B–A–G cost 11. Does breadth-first search necessarily return a cheapest path?
::: solution
No. With A before B, A first discovers G via S–A–G at $4+9=13$. The two-edge route through B would cost 11, but the breadth-first seen set suppresses it. Ties in depth need not tie in cost.
```check
same([4+9,1+10,1+1+9],[13,11,11])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which priority counts elapsed time so far?
- [ ] Depth
- [x] Accumulated path cost
- [ ] Duration of the last edge
> Every passage contributes to the clock.

? What makes the A entry at four minutes obsolete?
- [x] The same state is now reachable in two minutes.
- [ ] A is not the goal.
- [ ] The cart has already seen G.
> Compare the entry with its own state’s best cost.

? Which rule makes a zero-cost loop harmless on this finite graph?
- [ ] Keep every equal-cost path.
- [ ] Stop at the first generated goal.
- [x] Enqueue only strict improvements for a state.
> Following the loop cannot lower a stored cost.
```
