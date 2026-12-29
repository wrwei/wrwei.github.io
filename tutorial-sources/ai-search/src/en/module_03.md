---
title: When A* must revisit a room
part: 2
minutes: 65
needs: Uniform-cost search and the passage times from Module 2
lead: The estimate from the bench is exact. At the arch the planner guesses zero. Neither estimate is too high, yet permanently closing the arch costs two minutes.
goals:
  - Distinguish admissibility from consistency
  - Trace a cheaper arrival at an expanded state
  - Prove optimality when reopening is allowed
---

## Estimate what remains {#estimate}

Keep the [one-way map](module_02_EN.html#map). Let $h^*(x)$ be the cheapest remaining cost to a goal, with infinity at dead ends. A heuristic $h$ is **admissible** here if $0\le h(x)\le h^*(x)$ everywhere. In particular it is zero at a goal. A* selects a frontier node minimising

$$
f(x)=g(x)+h(x).
$$

The estimate biases the order in favour of promising destinations. With $h=0$ the priority reduces to uniform cost. For finite nonnegative estimates with zero at goals, a stronger requirement is **consistency**. For each edge from $x$ to $y$ of cost $c$, require

$$
h(x)\le c+h(y).
$$

Apply the inequality repeatedly to any path ending at a goal. The estimate at its start cannot exceed the sum of the edge costs plus the final zero. In particular, consistency implies admissibility. Along a path the change in priority is $c+h(y)-h(x)$. Consistency makes this nonnegative. Adding these adjusted edge costs along a path cancels the intermediate estimates, leaving $g(x)+h(x)-h(S)$ at its endpoint. A* then has the same order as uniform-cost search with those nonnegative adjusted costs. The first expansion of a state settles its cost.

## Break consistency without overestimating {#reopen}

The true remaining times from S, B, A and G are 6, 5, 4 and 0. Set only B’s estimate to 5 and leave the others at zero. On B–A, $5>1+0$. From S, A has priority 4 and B has 6. A is expanded first at cost 4, offering a finish at 8. Now B discovers A at 2. What if the implementation refuses to expand A twice?

::: compute Switch reopening off and on
```python
from heapq import heappop, heappush
from math import inf

roads = {'S': [('G',11), ('A',4), ('B',1)],
         'B': [('A',1), ('G',10)], 'A': [('G',4)], 'G': []}

def search(a, b, reopen):
    h = dict(S=0, A=a, B=b, G=0)
    heap = [(0,'S',0,'S')]
    best, expanded, trace = {'S':0}, set(), []
    while heap:
        f, room, g, path = heappop(heap)
        if best[room] != g:
            continue
        trace.append((room,g,f))
        if room == 'G':
            return path, g, trace
        expanded.add(room)
        for dest, cost in roads[room]:
            candidate = g + cost
            if dest in expanded and not reopen:
                continue
            if candidate < best.get(dest, inf):
                best[dest] = candidate
                heappush(heap, (candidate+h[dest], dest, candidate, path+dest))

for settings in [(0,5,False), (0,5,True), (4,5,True), (0,8,True)]:
    print(*search(*settings))
assert search(0,5,True)[1] == 6
```
```output
SAG 8 [('S', 0, 0), ('A', 4, 4), ('B', 1, 6), ('G', 8, 8)]
SBAG 6 [('S', 0, 0), ('A', 4, 4), ('B', 1, 6), ('A', 2, 2), ('G', 6, 6)]
SBAG 6 [('S', 0, 0), ('B', 1, 6), ('A', 2, 6), ('G', 6, 6)]
SAG 8 [('S', 0, 0), ('A', 4, 4), ('G', 8, 8)]
```
Each trace entry shows the room, cost paid and priority on removal. Ties use room letters in alphabetical order. The second run expands A again and offers G at 6. The third supplies the exact remaining time at A too, avoiding the re-expansion. The last run overestimates B, so G at 8 leaves before B can improve A. Reopening alone cannot fix that.
:::

::: widget name=arch-reopen
Compare both policies at the starting estimates. With reopening off, raise the estimate at A until the cheaper route wins. What happens at the tie? Turn reopening back on. Then set A to zero and move B from 7 to 8.
:::

## The frontier argument {#proof}

Assume a finite graph with a reachable goal, nonnegative costs, an admissible heuristic and strict improvements allowed back into the queue even after expansion. Until an optimal goal is removed, there is a node on an optimal path waiting with its cheapest prefix cost. To see this, follow that path to the first state not yet expanded at its cheapest cost. The preceding expansion at its cheapest cost offered this prefix, or the state is the start. A previous expensive expansion cannot suppress it. Its priority is at most the optimal total. A costlier goal has priority equal to its higher cost, so cannot be selected first.

## Exercises {#exercises}

:::: exercise A single inequality {#ex-3-1} ★
With B fixed at 5, which admissible A estimate restores consistency?
::: solution
The B–A edge requires $h(A)\ge4$. The A–G edge requires $h(A)\le4$. Choose 4. The other edges already satisfy the inequalities.
```check
same(5-1,4)
```
:::
::::

:::: exercise A tie at the arch {#ex-3-2} ★★
Set A to 2 and B to 5. With reopening disabled, which route is returned?
::: solution
A and B both have priority 6. A wins the alphabetical tie and offers G at 8. B’s cheaper arrival at A is ignored, so S–A–G wins at 8.
```check
same([4+2,1+5,4+4],[6,6,8])
```
:::
::::

:::: exercise Find the exact failure region {#ex-3-3} ★★★
Hold A at zero and allow reopening. For which nonnegative integer estimates at B does this implementation return 8?
::: solution
A direct expansion of A gives G at 8. To miss the improvement, B must come after this G. At $1+h(B)=8$, B still wins alphabetically and reopens A. Thus $h(B)\ge8$ is necessary and sufficient. The overestimates 6 and 7 happen to be harmless here.
```check
same(min(k for k in range(12) if 1+k>8),8)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does admissibility bound?
- [ ] The number of expansions
- [ ] The accumulated cost
- [x] The estimate relative to the true remaining cost
> A lower bound cannot exceed a cheapest completion.

? Which fact lets us keep an expanded state closed?
- [x] Consistency on every edge with zero goal estimates
- [ ] Nonnegative estimates alone
- [ ] A correct estimate at B alone
> Adjusted edge costs are then nonnegative.

? What should trigger reopening?
- [ ] A later equal-cost path
- [x] A strictly cheaper path to a previously expanded state
- [ ] A larger remaining estimate
> The improvement must be propagated to successors.
```
