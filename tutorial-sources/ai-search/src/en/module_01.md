---
title: What must the cart remember?
part: 1
minutes: 45
needs: Sets, tuples and Python loops
lead: A travelling shadow show needs its clockwork projector on stage. The cart returns to the same room with a wound spring. A planner that remembers only rooms discards the one useful return journey.
goals:
  - Specify an initial state, actions, goal and cost
  - Distinguish a search node from a world state
  - Test a proposed state representation with two histories
---

## A rehearsal with three rooms {#model}

Start with the projector on the cart in the store S. Its spring is slack. Move between S and the winding bench B in either direction. A one-way passage leads from S to the stage G. Only at B can the cart wind a slack spring. The spring stays wound during travel. The task ends on stage with the spring wound. For this rehearsal each move and each winding costs one action. The operator sees the entire state and each legal action has one predictable result.

Represent a **state** by $(r,w)$ with room $r$ and a Boolean $w$ indicating a wound spring. The initial state is $(S,0)$ and the goal test is $r=G\land w=1$. Moving changes the room and preserves the bit. Winding changes the bit and preserves the room. With three rooms and two values of the bit there are at most six states. There are infinitely many histories if the cart may travel back and forth.

A deterministic **search problem** can now be written down without choosing a search algorithm. Give a set of states, a start, a goal test and, for each state $s$, the legal actions $A(s)$. For each $a\in A(s)$ specify its successor $T(s,a)$ and cost $c(s,a)$. A solution is a legal sequence ending at a goal. An optimal solution has minimum total cost. For instance, from $(B,0)$ the two choices are to travel back with the spring slack or to stay and wind. Each costs one, but only one changes the equipment.

## Follow two histories to S {#histories}

A **search node** records a particular way of reaching a state, including the actions and cost so far. The empty history and two moves S–B–S reach the same state at costs zero and two. They have identical continuation options. By contrast, S–B, wind, B–S returns to S with a different future. One final move can now finish the task.

::: compute Change the key used to recognise a return
```python
from collections import deque

def successors(room, wound):
    for dest in {'S': 'BG', 'B': 'S', 'G': ''}[room]:
        yield 'go ' + dest, (dest, wound)
    if room == 'B' and not wound:
        yield 'wind', ('B', True)

def plan(key):
    start = ('S', False)
    queue = deque([(start, [])])
    seen = {key(start)}
    while queue:
        state, actions = queue.popleft()
        if state == ('G', True):
            return actions
        for action, child in successors(*state):
            if key(child) not in seen:
                seen.add(key(child))
                queue.append((child, actions + [action]))
    return None

print(plan(lambda state: state[0]))
route = plan(lambda state: state)
print(route)
assert route == ['go B', 'wind', 'go S', 'go G']
```
```output
None
['go B', 'wind', 'go S', 'go G']
```
The queue processes older entries first. With a room-only key even the result of winding is rejected, because B is already marked. With the full key every useful change is visible. The four actions are necessary here. The only bench must be reached, used and left before the final move from S.
:::

## When may two histories share a key? {#equivalence}

A sufficient test for this deterministic model is that the goal test, legal actions and their costs agree, and the same action produces the same successor key. Then any legal suffix can be replayed from either history, one action at a time. Keep the cheaper prefix when minimising additive cost. Which prefix is cheaper becomes important as soon as actions have unequal durations.

## Exercises {#exercises}

:::: exercise A dead end {#ex-1-1} ★
What happens after moving directly from the initial state to G?
::: solution nocheck
The cart reaches $(G,0)$. It fails the goal test and has no successor because G has no exit or bench.
:::
::::

:::: exercise An irrelevant detail {#ex-1-2} ★★
Add a camera that stores the last three rooms for the audience. Its record affects no rule or cost. Must the planner track it?
::: solution nocheck
No. Two histories agreeing on room and spring status have identical legal futures and goals even if their films differ. Store the film for playback separately from the search key.
:::
::::

:::: exercise A spring that runs down {#ex-1-3} ★★★
A winding now powers exactly two moves. Compare histories ending at S after one and three moves since winding. How would you model the stored energy if extra unpowered moves are allowed?
::: solution nocheck
After B–S one powered move remains. After B–S–B–S none remains. Replace the bit by a counter in $\{0,1,2\}$. Set it to two on winding and decrease it by one per move down to zero. If projection itself needs stored energy, the goal becomes unreachable since B–S–G uses both units. To credit arrival on the last powered move instead, distinguish that arrival from an unpowered one with a separate flag.
:::
::::

## Check yourself {#quiz}

```quiz
? Which action changes the state without changing rooms?
- [ ] Returning to S
- [x] Winding at B
- [ ] Moving to G
> Winding changes only the energy flag.

? How many distinct states are reachable with the original rules?
- [ ] Three
- [ ] Four
- [x] Six
> Each room can be reached with either spring condition.

? Which can differ between nodes with the same complete state?
- [x] Cost already paid
- [ ] Whether winding is legal
- [ ] Whether the goal is satisfied
> Different paths may have the same future.
```
