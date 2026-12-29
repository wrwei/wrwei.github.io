---
title: When can we retire the old player?
part: 3
minutes: 55
needs: The configuration record in Module 1 and basic sets
lead: The supplier stops making a connector. The new player works, but an exhibition still depends on the old captions. Plan the last day of support.
goals:
  - Distinguish loss of supply from loss of function
  - Test coverage through a mixed fleet transition
  - Specify evidence for a reversible handover and final withdrawal
---

## The supplier’s date is one clock {#supply}

The old player continues to work after the last order date. What changes immediately is the option to replace a broken connector. Link each affected part number to installed serial numbers, stock, tools, training and the exhibitions that rely on it. A second supplier needs a fit and performance check. A last purchase buys time but exposes the museum to unused inventory and deterioration.

Write a decision record with a last order date, an owner and a trigger for reviewing demand. The lead time for translating and checking captions can exceed the procurement lead time. Work backwards from the first day an exhibition needs them.

## Cover simultaneous requests {#bridge}

There are four positions. Old players handle legacy and common titles. New players handle common and new titles. Before migration each tour needs one legacy, two common and one new loan simultaneously. Once the legacy captions are accepted on both types, that loan becomes common. A player can take exactly one assignment.

::: compute Find an actual assignment for each fleet mix
```python
from itertools import permutations

supports = {'O':set('LC'), 'N':set('CN')}
def witness(old, jobs):
    fleet = 'O'*old + 'N'*(4-old)
    for order in permutations(fleet):
        if all(j in supports[p] for p,j in zip(order,jobs,strict=True)):
            return ''.join(order)
    return '-'

for old in range(5):
    print(old, witness(old,'LCCN'), witness(old,'CCCN'))
```
```output
0 - NNNN
1 ONNN ONNN
2 OONN OONN
3 OOON OOON
4 - -
```
The letters in each answer identify player types in job order. A dash means no feasible assignment. There is a period when one, two or three old players work, but neither homogeneous fleet does. An inventory report showing four players throughout conceals this restriction.
:::

## Close the support chain {#withdraw}

Keep a tested old image and a named person able to restore it until a rehearsal covers both caption sets and the next tour. After acceptance, reconcile serial numbers with transfer receipts. Verify export and retrieval of records that must survive, document the authorised removal of remaining data, then close support contracts and record the destination of each unit. Treat irreversible steps as separate decisions.

## Exercises {#exercises}

:::: exercise Last old unit {#ex-6-1} ★
Why retain one old player before migration?
::: solution nocheck
Only that type can serve the legacy request. A tested replacement for that capability is the exit condition.
:::
::::

:::: exercise Two special requests {#ex-6-2} ★★
If the pre-migration demand changes to two legacy and two new loans, how many old players are needed?
::: solution
Exactly two. Each special request consumes one of its own type, leaving no position for another.
```check
same(4-2,2)
```
:::
::::

:::: exercise Restore drill {#ex-6-3} ★★★
The archive checksum agrees. What would you test before releasing the old tools?
::: solution nocheck
Retrieve a named exhibition using the replacement tools, render its captions, check timing and compare with the accepted reference. Matching bytes do not establish readability.
:::
::::

## Check yourself {#quiz}

```quiz
? What changes at the last order date?
- [x] The ability to order more parts from that source
- [ ] Every installed part fails.
- [ ] All existing stock expires.
> Separate the supply event from equipment condition.

? Why try permutations?
- [ ] To forecast failure dates
- [ ] To measure caption latency
- [x] To avoid assigning the same position twice
> Each ordering supplies a possible allocation.

? What evidence closes an individual transfer?
- [ ] A purchase forecast
- [x] A receipt matched to the serial number
- [ ] A plan for migration
> A plan records intent. Track what actually moved.
```
