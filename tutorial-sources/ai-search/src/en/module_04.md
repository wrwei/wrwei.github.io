---
title: Build a heuristic by relaxing the task
part: 2
minutes: 60
needs: Admissibility, consistency and the directed hall map
lead: The cart can reach the stage in six minutes. It still has to wind the projector, load a slide and start the show. Which lower bounds can we safely add?
goals:
  - Solve a simpler problem to bound a harder one
  - Prove consistency by checking projected actions
  - Avoid charging twice for one action
---

## Two simpler problems {#relax}

Return to the [hall map](module_02_EN.html#map). The cart starts at S with the spring slack and the slide tray empty. Winding takes two minutes at B. Loading the known slide takes one at A. Starting the show takes two at G and requires both preparations. Each preparation persists. Perform one action at a time.

A **relaxation** removes restrictions or reduces costs so that every original solution has a corresponding relaxed solution costing no more. Its optimal cost is a lower bound. We can project this task onto two smaller descriptions.

| Projection | Keep | Make free or ignore | Bound at S |
| --- | --- | --- | --- |
| Travel | Directed movement to G | All projector operations | 6 |
| Work | Outstanding preparations and starting | Movement and room restrictions | 5 |

For travel, start from G with distance zero and process rooms backwards. At B take the cheaper of going straight to G or going via A. This gives $\min(10,1+4)=5$. If the spring and slide flags are $w,l$ in $\{0,1\}$, work remaining before the show starts costs $2(1-w)+(1-l)+2$ in its relaxation.

## Check the cost allocation {#partition}

For any real completion, the two bounds apply to disjoint portions of its cost. Their sum is admissible. More generally, allocate to each projection a nonnegative share $c_i$ of every real step costing $c$, with $\sum_i c_i\le c$. If projected steps satisfy $h_i(x)\le c_i+h_i(y)$, adding the inequalities proves consistency of the sum. This works here because a move never finishes a preparation and a preparation never moves the cart.

Why does an exact projected distance satisfy its inequality? From the projected state, first take the projected action, then use a cheapest completion from the successor. The optimum cannot cost more than this route. A real step that changes nothing in the projection can simply be omitted there. In the travel projection, for example, B–A lowers the distance from five to four and costs one. Winding at B leaves five unchanged and gets a travel allocation of zero.

::: compute Compare the bound with exact completion costs
```python
from functools import cache
from itertools import product
from math import inf

roads = {'S': [('G',11), ('A',4), ('B',1)],
         'B': [('A',1), ('G',10)], 'A': [('G',4)], 'G': []}
travel = {'G':0}
for x in 'ABS':
    travel[x] = min(c + travel[y] for y,c in roads[x])

def bound(state):
    if state is None:
        return 0
    room, wound, loaded = state
    return travel[room] + 2*(1-wound) + (1-loaded) + 2

def steps(state):
    room, w, l = state
    for dest,c in roads[room]:
        yield c, (dest,w,l)
    if room == 'B' and not w:
        yield 2, ('B',1,l)
    if room == 'A' and not l:
        yield 1, ('A',w,1)
    if room == 'G' and w and l:
        yield 2, None

@cache
def exact(state):
    if state is None:
        return 0
    return min((c+exact(y) for c,y in steps(state)), default=inf)

for x in product('SBAG', [0,1], [0,1]):
    assert bound(x) <= exact(x)
    assert all(bound(x) <= c+bound(y) for c,y in steps(x))
print(travel)
for x in [('S',0,0), ('B',1,0), ('A',0,1), ('G',1,1)]:
    print(x, bound(x), exact(x))
```
```output
{'G': 0, 'A': 4, 'B': 5, 'S': 6}
('S', 0, 0) 11 11
('B', 1, 0) 8 8
('A', 0, 1) 8 inf
('G', 1, 1) 2 2
```
Here `None` means the show has started. The exact recursion terminates because the map is acyclic and each non-travel action completes a new step. It checks all sixteen pre-show combinations, even ones unreachable from S. The initial bound 11 is attainable. At A with an unwound spring, the bound remains finite although no legal route returns to B. A relaxation can hide a dead end.
:::

## If costs overlap {#maximum}

Suppose two estimates both charge for reaching G. Even if each is admissible, adding them can exceed the cost of a shared route. Taking their maximum is always admissible. It is also consistent when both estimates are consistent, since each successor estimate is at most their maximum there.

## Exercises {#exercises}

:::: exercise A partial preparation {#ex-4-1} ★
At B the projector is wound but the tray is empty. Compute the sum bound.
::: solution
Travel costs at least five. Loading and starting cost three. The total is eight and the B–A–G route with these operations attains it.
```check
same(min(10,1+4)+1+2,8)
```
:::
::::

:::: exercise Duplicate charging {#ex-4-2} ★★
At S with both preparations complete, use travel alone and travel plus starting as two estimates. Which combination is admissible here?
::: solution
They give 6 and 8. Their sum 14 double-counts travel and exceeds the actual 8. Their maximum is 8.
```check
same([6+8,max(6,8)],[14,8])
```
:::
::::

:::: exercise A combined action {#ex-4-3} ★★★
A new mechanism winds the projector during B–A in two minutes total. Exhibit a failure of the old sum and repair the allocation.
::: solution
At B with neither preparation complete the old estimate is 10. The combined move, load, move and start take $2+1+4+2=9$. Allocate one minute of the combined action to travel and one to winding. Lower the work estimate for outstanding winding to one everywhere. This also fits the original two-minute action.
```check
same([5+2+1+2,2+1+4+2],[10,9])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does removing location constraints help form a lower bound?
- [ ] Every relaxed plan becomes legal.
- [x] Every real plan remains representable without higher cost.
- [ ] All relaxed plans have the same cost.
> The relaxed optimum cannot cost more than a projected real solution.

? Which operation is always safe for two admissible bounds?
- [x] Maximum
- [ ] Sum
- [ ] Twice the smaller one
> Each bound separately lies below or at the optimum.

? For the printed state `('A', 0, 1)`, what does the bound of 8 conceal when the exact cost is infinite?
- [ ] Only an expensive solution
- [ ] A necessarily consistent sum
- [x] An unreachable real goal
> Ignoring locations permits winding after leaving B.
```
