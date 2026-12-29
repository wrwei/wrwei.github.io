---
title: Plan with preconditions and effects
part: 3
minutes: 60
needs: Sets and the preparation tasks from Module 4
lead: The operator inserts a preview before leaving the arch. The preview succeeds. At the stage the projector cannot start. Find the earlier action that broke the plan.
goals:
  - Encode actions with explicit preconditions and effects
  - Search the implicit graph of fact sets
  - Reason backwards from an unmet goal
---

## Name the facts that can change {#facts}

Use a finite vocabulary of Boolean facts. A state $s$ contains exactly the true ones. For example the initial set contains `atS`, `slack`, `empty` and `idle`. Exactly one location should be true. Exactly one of `wound` and `slack` should be true. These are **invariants** that our action descriptions must preserve. A set by itself would happily contain two locations.

Write each action as preconditions $P$, additions $A$, deletions $D$ and a cost, with $A\cap D=\varnothing$. Apply it only when $P\subseteq s$. Facts absent from the effects persist. The next state is

$$
s'=(s\setminus D)\cup A.
$$

Add a one-minute preview at A. It requires the slide and a wound spring, consumes the winding and leaves the slide in place. The only winding bench is behind the cart at B. Becoming ready for a preview and remaining ready to start are different achievements.

## Generate successors from the rules {#forward}

::: compute Search for a show, then require a preview as well
```python
from heapq import heappush, heappop
from itertools import count
from math import inf

actions = {}
def add(name, needs, makes, loses, cost):
    pre = set(needs.split()) | {'idle'}
    plus, minus = set(makes.split()), set(loses.split())
    assert not plus & minus
    actions[name] = (pre, plus, minus, cost)

for move,cost in [('SG',11), ('SA',4), ('SB',1),
                  ('BA',1), ('BG',10), ('AG',4)]:
    add(move, 'at'+move[0], 'at'+move[1], 'at'+move[0], cost)
add('wind', 'atB slack', 'wound', 'slack', 2)
add('load', 'atA empty', 'loaded', 'empty', 1)
add('preview', 'atA loaded wound', 'previewed slack', 'wound', 1)
add('start', 'atG loaded wound', 'live', 'idle', 2)

def plan(goal, ignore_deletes=False):
    initial = frozenset('atS idle slack empty'.split())
    serial = count()
    heap = [(0, next(serial), initial, [])]
    best = {initial:0}
    while heap:
        g, _, state, prefix = heappop(heap)
        if g != best[state]:
            continue
        if goal <= state:
            return g, prefix
        for name,(pre,plus,minus,cost) in actions.items():
            if not pre <= state:
                continue
            child = (state if ignore_deletes else state-minus) | plus
            if g+cost < best.get(child, inf):
                best[child] = g+cost
                heappush(heap, (g+cost, next(serial), child, prefix+[name]))
    return None

print(plan({'live'}))
both = {'live', 'previewed'}
print(plan(both))
print(plan(both, ignore_deletes=True))
```
```output
(11, ['SB', 'wind', 'BA', 'load', 'AG', 'start'])
None
(12, ['SB', 'BA', 'load', 'wind', 'preview', 'AG', 'start'])
```
The serial number breaks equal-cost ties. For the ordinary goal the plan attains the [eleven-minute bound](module_04_EN.html#partition). The joint goal is impossible under the real rules. Ignoring deletes creates a relaxed problem in which old locations and winding persist. Read the last plan as a candidate and replay it on paper. Which precondition first fails?
:::

Ignoring deletions preserves every real solution in this model. Begin with the same facts. At each step the relaxed set contains all the real facts, so every positive precondition of the real action is still met. Both add the same facts and only the real action removes any. This proves inclusion by induction. If an action instead required a fact to be absent, keeping extra facts could block it and the argument would fail.

## Regress a goal through an action {#regress}

To achieve a set of required facts $Q$ immediately after an action, reject that action if $D\cap Q\ne\varnothing$. Otherwise its predecessor must satisfy $P\cup(Q\setminus A)$. The preconditions enable the action. Every goal fact the action does not supply must already hold. This backward step is called **regression**.

Regress `live` through `start` and then `AG`. At A we need `idle`, `atA`, `loaded` and `wound`. A preview immediately before departure deletes the last of these, and no action at A can restore it. A planner working backwards can reject this suffix without generating every earlier journey.

## Exercises {#exercises}

:::: exercise Update a state {#ex-5-1} ★
At A the true facts are `atA idle loaded wound`. Which facts does preview leave true?
::: solution nocheck
Remove `wound`, add `previewed` and `slack` and retain `atA idle loaded`. The projector has the slide but lacks winding.
:::
::::

:::: exercise Find the conflicting pair {#ex-5-2} ★★
Replay the printed relaxed plan. Where is it first blocked? Move the winding step just before leaving B and try again.
::: solution nocheck
The printed plan tries to `wind` at A because the relaxed move retained `atB`. After moving that step earlier, the real preview deletes `wound`. Travel to G still works, but `start` is blocked. Repairing the first conflict exposes the second.
:::
::::

:::: exercise Equip the arch {#ex-5-3} ★★★
An extra winding station at A takes three minutes and has the same spring effects as the bench. Find and justify a cheapest plan achieving both goals.
::: solution
Travel via B costs six. Wind at B, load and preview at A, wind again at A and start at G. The total is $6+2+1+1+3+2=15$. Any solution needs at least six minutes of travel and two windings. The first costs at least two, and after preview the only reachable station costs three. The other three operations are all necessary.
```check
same(6+2+1+1+3+2,15)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why remove the old location when moving?
- [ ] To lower the step cost
- [x] To preserve a single current location
- [ ] To prevent all future visits
> Otherwise an action at the departed room might remain enabled.

? What makes a relaxed solution risky to execute directly?
- [x] It may use facts the real actions delete.
- [ ] It necessarily costs more than a legal solution.
- [ ] Its goal always contains extra facts.
> Dropping deletes can create impossible combinations.

? If the action deletes no required fact, which answer gives the complete regressed goal?
- [ ] Only the action’s additions
- [ ] Every fact the action deletes
- [x] Preconditions and required facts the action leaves to its predecessor
> An action must be enabled and its effects must suffice together with retained facts.
```
