---
title: Which results survive a change?
part: 3
minutes: 55
needs: The visitor trial and Python sets
lead: The club replaces initials with unique stage names. A longer label wraps onto a second line. Which green ticks belong to yesterday’s design?
goals:
  - Pin evidence to a configuration
  - Follow a change through dependent checks
  - Separate a fix confirmation from regression testing
---

## Reproduce before changing {#record}

Record incident A17 against build 1, script S4, board layout L2 and the back-row trial. Include the expected name, observed answer, time, prompt and frame. Distinguish observation from explanation. The visitor needed help. The initials are a plausible cause. An independent reader should be able to reconstruct the incident even if that hypothesis turns out to be wrong.

The club revises R3 to require a unique stage name matching the script. Call this R3b and its inspection I3b. Keep R3 and I3 with the historical baseline. Reproduce the old initials collision, inspect both revised names and repeat the A17 task with new visitors. This checks the targeted change without giving participants the answer through practice. **Regression testing** looks for damage elsewhere, such as a late last line caused by wrapping.

## Trace indirect effects {#impact}

Draw an arrow from a changed item to each item that may need review. A name affects layout, which affects drawing time and the visitor task. Keep T2 as the board replay from Module 1. Give a separate relay-only check of emitted events the ID T2r. Here the board obtains names locally from the script. A change confined to those names can leave T2r relevant if the relay and event contract stay fixed. A relay change, however, could also affect which line and label appear and when they appear.

::: compute Compute the review list to a fixed point
```python
edges = {'name': {'layout', 'I3b'}, 'layout': {'draw', 'V1'},
         'draw': {'T1', 'T2', 'I3b', 'V1'}, 'relay': {'T2r', 'draw'}}
checks = {'I3b', 'V1', 'T1', 'T2', 'T2r'}

def affected(item):
    seen, todo = set(), [item]
    while todo:
        node = todo.pop()
        if node not in seen:
            seen.add(node)
            todo.extend(edges.get(node, ()))
    return sorted(seen & checks)

for change in ['name', 'relay']:
    print(change, affected(change))
assert 'T1' in affected('name')
assert set(affected('relay')) - set(affected('name')) == {'T2r'}
```
```output
name ['I3b', 'T1', 'T2', 'V1']
relay ['I3b', 'T1', 'T2', 'T2r', 'V1']
```
Each item expands once, even if arrows form a cycle. A missing arrow can omit a necessary check. Ask the relay owner whether it now serialises the full name. If so, add that dependency and run the analysis again.
:::

## Account for open items {#closure}

Assign an owner to each reachable check. Record whether it needs a rerun, has a justified case for reuse or awaits review. Never replace a failing trace with a new passing one. Link both to the change. If I3b passes but V1 is pending, report progress on the label requirement while leaving use by visitors unresolved.

## Exercises {#exercises}

:::: exercise Follow the arrows {#ex-6-1} ★
Give a path from name to T1.
::: solution nocheck
Name affects layout, layout affects drawing, and drawing affects the timed result T1. This is an indirect dependency.
:::
::::

:::: exercise A new payload {#ex-6-2} ★★
Add the edge from name to relay. Which extra check appears?
::: solution nocheck
T2r joins the review list. Board replay T2 was already reachable through drawing. Multiple paths to one check do not multiply the evidence.
:::
::::

:::: exercise Reuse a recording {#ex-6-3} ★★★
A build is unchanged but the room is twice as deep. Decide what to reuse from T1 and V1.
::: solution nocheck
If the recording measured full painting at the same board and load, the timing remains relevant. The previous back row represents a different viewing distance. Retain it as history and repeat V1 from the new seats.
:::
::::

## Check yourself {#quiz}

```quiz
? What fixes the meaning of an old result?
- [ ] Today’s requirement only
- [x] Its recorded baseline
- [ ] The newest pass rate
> Versions and conditions define what was tested.

? Which test probes a side effect of names?
- [x] Timing the wrapped caption
- [ ] Reading the change title
- [ ] Counting incident IDs
> Wrapping may delay painting.

? What can reachability miss?
- [ ] A listed direct edge
- [ ] An already visited cycle
- [x] An undocumented dependency
> The traversal only knows the supplied edges.
```
