---
title: Who owns the decision?
part: 1
minutes: 50
needs: The logical dependency graph in Module 1
lead: A kiosk and a controller both think they can authorise a release. Allocate the functions to equipment and check what must cross each connection.
goals:
  - Construct a function-to-element allocation
  - Distinguish authority from a replicated observation
  - Compare two physical arrangements by their crossings
---

## Choose the authority rule {#allocate}

An **allocation** relates a required function to the elements that realise it. A physical element may host several functions. One function may use several elements. Here each function has exactly one accountable decision owner for a given attempt. Others can display a copy or supply measurements. If two elements independently issue permission, a late disagreement can produce two contradictory instructions.

| Element | Equipment and responsibility in plan K | Evidence to request |
| --- | --- | --- |
| K | Kiosk reader, decision process and screen perform P, D, M | One decision per attempt |
| R | Registry service performs B | Matching booking and revision |
| L | Locker controller and sensor perform C | Bay ID and recent observation |

The clerk handles a referral outside these five functions. The allocation leaves that handover visible as a requirement on the wider service. A sensor supplies data to C. It cannot independently issue a positive decision.

## Derive the directed crossings {#compare}

Compare plan K with plan L, which moves only D into the locker controller. For each logical dependency, substitute the physical owners at its ends. Count a crossing whenever the owners differ. Keep the logical flow name because two messages on one connection can carry different meanings.

::: compute Derive an interface list for each plan
```python
flows = ['PB', 'PC', 'BD', 'CD', 'DM']
kiosk = dict(P='K', B='R', C='L', D='K', M='K')

def crossings(owners):
    assert set(owners) == set('PBCDM')
    result = []
    for src, dst in flows:
        if owners[src] != owners[dst]:
            result.append((src + dst, owners[src] + owners[dst]))
    return result

for site in ('K', 'L'):
    routes = crossings({**kiosk, 'D': site})
    pairs = {tuple(sorted(route)) for _, route in routes}
    print(site, routes, len(pairs))
assert len(crossings(kiosk)) == 4
```
```output
K [('PB', 'KR'), ('PC', 'KL'), ('BD', 'RK'), ('CD', 'LK')] 2
L [('PB', 'KR'), ('PC', 'KL'), ('BD', 'RL'), ('DM', 'LK')] 3
```
Both plans have four directed logical crossings. Plan K requires two communicating pairs of elements. Plan L introduces an R to L reply, internalises C to D and sends D's result back to K. It requires three communicating pairs. The count excludes acknowledgements, retries and physical routing through intermediate devices.
:::

## Record the design trade {#record}

Choose plan K for the pilot if the registry only communicates with the kiosk and no extra relay is available. Record the disadvantage too. A kiosk failure now loses both decision and display. Moving D later would also move the timeout owner, change the path of booking evidence and require a new message agreement. A [structure model](../sysml/SysMLv2_Module3_StructureModelling_EN.html) can preserve the physical view alongside the allocation.

## Exercises {#exercises}

:::: exercise Internal or external? {#ex-2-1} ★
Which logical flow stays within the kiosk in plan K and which becomes internal to L in plan L?
::: solution nocheck
D to M is internal to K in the first plan. C to D is internal to L in the second. Both still need an agreed data meaning.
:::
::::

:::: exercise Count directions and pairs {#ex-2-2} ★★
K sends two requests and receives two replies in plan K. Why is the communicating pair count only two?
::: solution
The K and R exchange uses the same pair in both directions, as does the K and L exchange. Grouping unordered endpoint pairs collapses each request and reply into one pair.
```check
same(len({tuple(sorted(p)) for p in ['KR','KL','RK','LK']}),2)
```
:::
::::

:::: exercise A concealed duplicate {#ex-2-3} ★★★
An allocation spreadsheet repeats D twice, once for K and once for L. Why would a dictionary check miss this, and how would you repair it?
::: solution nocheck
Building a dictionary can overwrite the first row. Group original rows by function and require exactly one authoritative assignment for each required function before conversion. Tag advisory replicas separately and verify that only the designated owner can commit the decision.
:::
::::

## Check yourself {#quiz}

```quiz
? Which physical element hosts B?
- [ ] K
- [x] R
- [ ] L
> The registry validates the booking.

? Which new pair does plan L require?
- [x] Registry and controller
- [ ] Kiosk and controller
- [ ] Kiosk and registry
> The booking reply now goes to the controller.

? Which information is missing from each printed plan?
- [ ] The two endpoints of each crossing
- [ ] The logical flow name for each crossing
- [x] Actual network traffic volume
> Retries and payload sizes need a separate analysis.
```
