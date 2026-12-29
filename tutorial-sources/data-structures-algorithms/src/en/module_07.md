---
title: Project — a programme across venues
lead: Select talks and give a route that reaches each one on time. A list of attractive talks alone can strand a visitor across town.
part: 3
minutes: 80
needs: Dijkstra’s algorithm and weighted interval scheduling
goals:
  - Find where the prefix argument fails
  - Build a directed acyclic graph of feasible moves
  - Check a schedule with an independent small-instance oracle
---

## A close finish across town {#inputs}

You start at X at minute zero. The two-way walk X–Y takes 3 minutes, Y–Z takes 2 and X–Z takes 8. Walking through Y improves the X–Z time to 5. You can wait, but you must attend each selected talk from start to finish. Arriving exactly at its start is allowed. Each talk has positive duration. Maximise total value with no requirement to return home.

Talk A at X ends at minute 6. B at Z ends at minute 7. You can reach C at Z by its start at minute 8 after B, but not after A. Sorting by finish now leaves holes in the compatible set. A single prefix optimum may end in the wrong place.

## Remember where the day ends {#state}

Let $F[j]$ be the best value of a feasible plan **ending with** talk $j$. For each real talk $j$, connect $i$ to $j$ exactly when $f_i+d(v_i,v_j)\le s_j$, where $v_i$ and $v_j$ are the venues and $d$ is the shortest walking time (infinite if disconnected). Include a dummy start at X with finish 0 and value 0. Every edge increases finish time, so process talks in finish order.

Take the largest reachable predecessor value and add $w_j$. Leave $j$ unreachable if no predecessor qualifies. Any nonempty plan has a last move of this form. Conversely, the recorded edge supplies enough time to realise that move. Compare all reachable final values with 0 for the empty plan. In `jobs` each tuple gives the start, finish, venue and value. Index 0 is the dummy start. Entries 1 to 4 are A to D, already sorted by finish time.

::: compute Compare the best score with exhaustive subset search
```python
from heapq import heappop, heappush
from itertools import combinations
g = {'X': {'Y':3,'Z':8}, 'Y': {'X':3,'Z':2}, 'Z': {'X':8,'Y':2}}
def distances(start):
    todo, out = [(0,start)], {}
    while todo:
        cost,u = heappop(todo)
        if u in out:
            continue
        out[u] = cost
        for v,w in g[u].items():
            if v not in out:
                heappush(todo,(cost+w,v))
    return out
d = {v: distances(v) for v in g}
jobs = [(0,0,'X',0), (1,6,'X',8), (5,7,'Z',5),
        (8,9,'Z',9), (11,13,'Y',6)]
def fits(i,j):
    a,b = jobs[i],jobs[j]
    return a[1] + d[a[2]].get(b[2], float('inf')) <= b[0]
best, prev = {0:0}, {}
for j in range(1,len(jobs)):
    choices = [(best[i],i) for i in best if fits(i,j)]
    if choices:
        score,prev[j] = max(choices)
        best[j] = score + jobs[j][3]
last = max(best,key=best.get)
path = []
while last:
    path.append(last)
    last = prev[last]
print(d['X'],best,path[::-1])
def oracle():
    for count in range(len(jobs)):
        for plan in combinations(range(1,len(jobs)),count):
            pairs = zip((0,)+plan,plan)
            if all(fits(i,j) for i,j in pairs):
                yield sum(jobs[j][3] for j in plan)
assert max(oracle()) == max(best.values())
```
```output
{'X': 0, 'Y': 3, 'Z': 5} {0: 0, 1: 8, 2: 5, 3: 14, 4: 20} [2, 3, 4]
```
:::

## Check the itinerary {#witness}

Walk X–Y–Z to arrive at 5, hear B and C, then walk Z–Y from minute 9 to 11 to hear D. The value is $5+9+6=20$. Choosing A then D scores only 14. The oracle independently checks selection but shares the distance table and transfer test. Verify those separately against the original map.

## Build your own case file {#deliver}

Add at least one isolated venue, two distinct optimal plans of equal value and a talk reachable only by taking a shorter indirect walk. For every chosen move return the actual walking path using saved Dijkstra predecessors. Check the summed edge costs, times and value independently. Compare at least ten small cases with exhaustive search. Report shortest-path preprocessing separately from the $O(n^2)$ scheduling pass over $n$ talks. Explain when the earlier prefix method would be preferable.

## Exercises {#exercises}

:::: exercise Check the slack {#ex-7-1} ★
How late is arrival at C after A?
::: solution
The fastest arrival is $6+5=11$. It misses the start by three minutes.
```check
same(6+min(8,3+2)-8,3)
```
:::
::::

:::: exercise Close one link {#ex-7-2} ★★
Close Y–Z in both directions. Which talks now form an optimum?
::: solution nocheck
B is unreachable. C can be reached directly at 8 but cannot be followed by D. A and D still give 14, more than C alone.
:::
::::

:::: exercise Curfew {#ex-7-3} ★★★
Require arrival back at X by minute 15. Modify the final choice and solve the original map.
::: solution nocheck
Keep endings satisfying $f_i+d(v_i,X)\le15$. D would return at 16. B then C scores 14 and returns at 14, the best feasible score. Earlier recurrence entries can stay unchanged since the return depends only on the last talk.
:::
::::

## Check yourself {#quiz}

```quiz
? Why is finish order sufficient?
- [x] Every move increases finish time.
- [ ] Values are increasing.
- [ ] The map is acyclic.
> Nonnegative travel and positive talk duration force strict progress.

? What does state 0 represent?
- [ ] An unreachable talk
- [ ] An arbitrary venue
- [x] The start at X
> It provides the predecessor for the first attended talk.

? Which error can escape the oracle?
- [ ] The recurrence misses the unique optimal subset, lowering its final score
- [x] An incorrect shared distance
- [ ] A final score larger than every enumerated score
> Both procedures trust the same distances.
```
