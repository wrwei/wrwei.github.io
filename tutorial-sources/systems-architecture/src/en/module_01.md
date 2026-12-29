---
title: What has to happen before a bay can open?
part: 1
minutes: 45
needs: Simple sets and basic Python dictionaries
lead: The university is offered a single smart locker and a network of smaller units. Describe the work common to both before comparing their hardware.
goals:
  - Separate logical functions from physical realisation
  - Represent information dependencies and joins
  - Check for missing producers and circular dependencies
---

## Ask a question of each view {#views}

Students collect recording kits by card. The lecturer wants a prompt, useful direction. The custodian will permit collection only for a valid booking and a ready bay. An **architecture** describes the major elements, how they relate and the decisions that shape their behaviour. A logical view explains what work is needed. A physical view identifies the people, hardware and software that perform it. A timing view explains when the result can appear.

The reader registers a card presentation at time zero. Function P then assembles a request from that event and the assignment made at booking. It carries a booking reference, a fresh attempt ID and a candidate bay ID. That assumption matters. It allows us to examine the bay while checking the booking. Readiness alone never grants permission.

## Name the transformation and its output {#functions}

| Function | Required inputs | Produced item |
| --- | --- | --- |
| P. Register attempt | Card reading and assignment | Booking reference, attempt ID and candidate bay |
| B. Validate booking | P result | Validity and authorised bay |
| C. Inspect bay | P result | Readiness for the candidate |
| D. Decide | Matching B and C results | Permission or referral |
| M. Inform student | D result | Complete visible direction |

D is a **join**. Both replies must concern this attempt and the authorised bay must agree with the inspected one before permission. A referral can also arise from timeout. We add that separate path in the [timing analysis](module_04_EN.html). Actual release and custody confirmation occur beyond this direction model.

::: compute Extract the earliest dependency layers
```python
needs = {'P': set(), 'B': {'P'}, 'C': {'P'},
         'D': {'B', 'C'}, 'M': {'D'}}

def layers(graph):
    missing = set().union(*graph.values()) - graph.keys()
    if missing:
        return 'unknown ' + ','.join(sorted(missing))
    done, result = set(), []
    while len(done) < len(graph):
        ready = sorted(f for f, deps in graph.items()
                       if f not in done and deps <= done)
        if not ready:
            return 'blocked ' + ','.join(sorted(graph.keys()-done))
        done.update(ready)
        result.append(ready)
    return result

print(layers(needs))
print(layers({**needs, 'C': {'X'}}))
print(layers({**needs, 'B': {'D'}}))
assert layers(needs)[1] == ['B', 'C']
```
```output
[['P'], ['B', 'C'], ['D'], ['M']]
unknown X
blocked B,D,M
```
The first pass exposes potential concurrency. No duration or processor count appears in the calculation. The second names a missing producer. The third stalls because B waits for D while D waits for B. M is blocked downstream even though it does not belong to the cycle.
:::

## Change a single assumption {#boundary}

If only B can identify the assigned bay, C must wait for B. This dependency can delay the decision even with exactly the same equipment. Capture that decision alongside the diagram. The label “parallel checks” would otherwise conceal a dependency on the contents of the card request.

## Exercises {#exercises}

:::: exercise Two answers arrive {#ex-1-1} ★
B confirms bay 7. C reports bay 8 ready for the same attempt. Can D grant permission?
::: solution nocheck
No. The join must match both attempt and bay. Obtain a check of 7 if permitted by the remaining time, or refer the case.
:::
::::

:::: exercise An extra dependency {#ex-1-2} ★★
Replace C's prerequisite by B. Give the new layers and their count.
::: solution
P, B, C, D and M now run in five separate layers. D still consumes B's validity in addition to C's readiness.
```check
same(len(['P','B','C','D','M']),5)
```
:::
::::

:::: exercise Feedback in a dependency drawing {#ex-1-3} ★★★
The desk wants today's displayed result to inform the next attempt. Adding M as a prerequisite of P blocks the graph. How can the intent be preserved?
::: solution nocheck
Index attempts explicitly. Let the next P read the previous M through stored history. Initialise the first history as empty and define its default behaviour. There is no same-attempt cycle.
:::
::::

## Check yourself {#quiz}

```quiz
? Which function joins the results of B and C?
- [ ] P
- [x] D
- [ ] M
> The decision joins booking and bay results.

? Why may B and C overlap?
- [ ] One always finishes first
- [ ] They use identical hardware
- [x] P supplies a candidate bay
> Neither requires the other's output in this model.

? What do dependency layers omit?
- [x] Actual execution times
- [ ] Which function precedes M
- [ ] The listed producers
> Their order alone gives no durations.
```
