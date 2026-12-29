---
title: Can replicas merge without a leader?
part: 3
minutes: 55
needs: Componentwise maximum and induction
lead: Two doors count arrivals while disconnected. One sends an early and a later snapshot. The other repeats the same snapshot. Recover the total without losing a visit or counting one twice.
goals:
  - Show why adding or maximising scalar totals fails
  - Implement a state-based grow-only counter
  - Prove convergence and state the necessary delivery condition
---

## Which increments have we both seen? {#scalar}

The doors start from zero. A admits two people and B admits one independently. The maximum of their totals is two, losing B’s contribution. Adding gives three this time. Now send B’s snapshot twice. Adding it twice gives four. A single number obscures which events two reports share. We need a representation in which overlap is known.

## One writer per component {#components}

Fix the doors and give each a durable component initially zero. Only A increments component A. Only B increments component B. Each replica holds its latest knowledge of all components and merges by coordinatewise maximum. Query by summing the entries. A count $k$ from one door represents exactly its first $k$ admissions. Two prefixes from the same door overlap in the shorter prefix. Their union is the longer one. Different doors own disjoint event sets. As in [vector clocks](module_02_EN.html#vectors), identity matters. Here only actual admissions increment a component.

::: compute Deliver an old snapshot after a newer one
```python
from itertools import permutations

def merge(a,b):
    return tuple(max(x,y) for x,y in zip(a,b))

def receive(messages):
    state = (0,0)
    for msg in messages:
        state = merge(state,msg)
    return state

messages = [(1,0), (2,0), (0,1), (0,1)]
outcomes = {receive(p) for p in permutations(messages)}
assert outcomes == {(2,1)}
print(len(outcomes), sum(receive(messages)))
print(receive(messages[:1] + messages[2:]))
```
```output
1 3
(1, 1)
```
The second result omits the only report covering A’s second admission. Reordering and duplicate tolerance give no information about a permanently missing increment. A later snapshot with A’s count at least 2 would suffice.
:::

## What exactly converges? {#limits}

For numbers, maximum is associative, commutative and idempotent. Applying it independently in every coordinate preserves all three properties. For a replica with a fixed local count, the result of merging a collection of snapshots depends only on its starting state and the set of snapshots, irrespective of order, batching and repeats. This is a state-based **conflict-free replicated data type**. After updates cease, if every final component eventually reaches each remaining replica directly or indirectly, all converge to the vector of final counts. During a partition the totals can differ.

If two devices independently increment the same component from 4 to 5, merging yields 5 instead of 6. Never clone a writer identity across active devices. Restoring a stale component after losing durable state has a similar danger.

## Exercises {#exercises}

:::: exercise More doors {#ex-6-1} ★
Merge $(4,0,2)$ with $(3,5,1)$. What is the total?
::: solution
The result is $(4,5,2)$, with total 11. Replaying either input changes nothing.
```check
same(sum(max(a,b) for a,b in [(4,3),(0,5),(2,1)]),11)
```
:::
::::

:::: exercise An exit gate {#ex-6-2} ★★
Why is decrementing an entry incompatible with this merge?
::: solution nocheck
An old larger snapshot would undo the decrement. Keep a second grow-only vector for departures and subtract its total when reading. This alone cannot enforce a nonnegative result under arbitrary independent updates.
:::
::::

:::: exercise No direct contact {#ex-6-3} ★★★
If A sends its final state only to B and B later sends a merged state to C, can C learn all of A’s admissions?
::: solution nocheck
Yes. B’s merged A component contains the final A count. Componentwise maximum carries that information to C without replaying each admission.
:::
::::

## Check yourself {#quiz}

```quiz
? What does merging a snapshot with itself do?
- [x] Preserves the snapshot
- [ ] Doubles the total
- [ ] Increments the local component
> Maximum is idempotent.

? Which operation computes the displayed count?
- [ ] Maximum across components
- [ ] Sum all incoming snapshots
- [x] Sum across components
> Each component covers a different door.

? Which condition supports final convergence?
- [ ] All clocks display identical times.
- [x] Every final component eventually reaches each survivor.
- [ ] Snapshots are sent exactly once.
> A later snapshot can subsume an earlier one.
```
