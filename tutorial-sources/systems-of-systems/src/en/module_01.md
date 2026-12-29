---
title: Who can deliver a festival journey?
part: 1
minutes: 55
needs: Sets, logical conjunction and disjunction
lead: A regional pass promises a journey and admission to a concert. Each operator has met its own target. A passenger still misses the performance. Find who can change the outcome.
goals:
  - Identify operational and managerial independence
  - Write minimal combinations that provide a capability
  - Match a change request to the organisation that can accept it
---

## Draw a boundary around a promise {#owners}

The railway sells ordinary tickets. A ferry carries commuters. A theatre stages concerts for its own subscribers. A ticket exchange serves several venues. Each can deliver useful services outside the festival. This is **operational independence**. Each also controls its own budget, maintenance and release decisions. This is **managerial independence**. Look for evidence of both before describing the arrangement as a system of systems.

A coordinating office can publish a shared timetable. It cannot move the last ferry by editing the timetable. Record who can approve a sailing change, how long approval takes and which passengers outside the festival it affects. A constituent can have good reasons to decline.

## Write the smallest working coalitions {#paths}

For one passenger at a stop served by both modes, assume either train R or ferry F can arrive in time. The theatre T must be open. The festival requires either a working exchange X or an accepted advance list at the theatre desk D. D denotes a fallback capability within T. A desk can be in the model without being an independent system.

$$ (R\lor F)\land T\land (X\lor D) $$

::: compute Enumerate minimal sufficient sets
```python
from itertools import combinations

def works(s):
    return bool(s & set('RF') and 'T' in s and s & set('XD'))

minimal = []
for size in range(6):
    for items in combinations('RFTXD',size):
        s = set(items)
        if works(s) and all(not works(s-{x}) for x in s):
            minimal.append(s)
print(sorted(''.join(sorted(s)) for s in minimal))
print(sorted(set.intersection(*minimal)))
```
```output
['DFT', 'DRT', 'FTX', 'RTX']
['T']
```
Removing any member breaks a minimal set. For this monotone rule adding capabilities never hurts, so checking all single deletions suffices. T appears in every working coalition. Buying the ferry option cannot compensate for a closed theatre.
:::

## Challenge the abstraction {#test}

The timetable assumption hides an interaction. An earlier curtain time can leave every transport target unchanged and make the joint trip impossible. Add an end-to-end trial from boarding to the accepted ticket. Log changes at each owner between trials.

## Exercises {#exercises}

:::: exercise A missing option {#ex-1-1} ★
With no desk fallback, how many minimal sets remain?
::: solution
Two. Pair T and X with either R or F.
```check
same(2*1,2)
```
:::
::::

:::: exercise Break both routes {#ex-1-2} ★★
Give a minimal pair of lost capabilities that blocks transport but leaves admission intact.
::: solution nocheck
Lose R and F. Restoring either enables transport under the timing assumption.
:::
::::

:::: exercise Test independence {#ex-1-3} ★★★
A festival office owns and dispatches two dedicated coaches. Does their number alone establish a system of systems?
::: solution nocheck
No. Ask what useful services continue outside the event and who owns operational and investment decisions. Two vehicles can be components of one transport service.
:::
::::

## Check yourself {#quiz}

```quiz
? Who can approve a ferry timetable change here?
- [ ] The theatre’s duty manager
- [x] The ferry operator
- [ ] The festival’s coordinating office
> Publishing and operating have different owners.

? Which element appears in every minimal set?
- [x] T
- [ ] X
- [ ] R
> All journeys require the theatre.

? What is still untested by the logic?
- [ ] Whether T is required
- [ ] Whether X has a stated alternative
- [x] Whether the connections work in time
> Feasible timing was assumed.
```
