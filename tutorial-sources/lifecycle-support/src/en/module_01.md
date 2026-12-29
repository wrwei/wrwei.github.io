---
title: Can the museum take over the fleet?
part: 1
minutes: 45
needs: Sets and simple Python dictionaries
lead: A supplier delivers six audio guides. All switch on, but only some can go to the gallery. Build a handover record that the next shift can trust.
goals:
  - Distinguish physical delivery from operational readiness
  - Match evidence to a specific installed configuration
  - Identify missing support at fleet level
---

## What must be handed over? {#handover}

The museum promises an audio tour even when the supplier is away. Someone must charge each unit, check today’s recordings, issue it, clean it after use and route a fault to the workshop. These activities require licences, chargers, instructions, trained staff and a fault record that survives a change of shift. **Transition** moves both the equipment and the ability to operate it into the receiving organisation.

A **configuration baseline** records an agreed reference. Here the approved player and content pairs are (P1,C4) and (P2,C5). Each unit needs an inspection recorded for its current pair. An earlier pass on P1 gives no evidence about a newly fitted P2. A current pass still leaves fleet-wide conditions to check.

## Join by identity and version {#evidence}

Treat an absent record as unknown. For the opening decision set such units aside until the evidence has been obtained. The table of inspections below contains only successful inspections, with at most one row per unit.

::: compute Find the units the desk may count
```python
p = ('P1','C4')
q = ('P2','C5')
installed = {1:p, 2:q, 3:q, 4:('P1','C5'), 5:p, 6:q}
passed = {1:p, 2:p, 3:q, 4:installed[4], 6:q}

def reasons(i):
    pair = installed[i]
    if pair not in {p,q}:
        return 'unapproved'
    if i not in passed:
        return 'unknown'
    return 'ready' if passed[i] == pair else 'retest'

status = {i:reasons(i) for i in installed}
print(status)
assert {i for i in status if status[i]=='ready'} == {1,3,6}
```
```output
{1: 'ready', 2: 'retest', 3: 'ready', 4: 'unapproved', 5: 'unknown', 6: 'ready'}
```
Unit 4 has a test result for a combination the museum has not approved. Unit 2 has an approved combination but stale evidence. Unit 5 needs a record search or an inspection. The same decision to withhold a unit leads to three different work orders.
:::

## Test the receiving team {#rehearsal}

The desk needs three units, a trained operator and a working charger. Ask the receiving team to issue one guide, report a playback fault and demonstrate a replacement while the supplier observes silently. Record who owns each open discrepancy, a deadline and the condition for closure. The rehearsal checks a chain of actions that no inventory count can establish.

## Exercises {#exercises}

:::: exercise One working charger? {#ex-1-1} ★
The desk has three ready guides and an operator. The charger fails the rehearsal. Can the desk declare readiness under this rule?
::: solution nocheck
No. The shared charger is a separate necessary condition even if all batteries are currently full.
:::
::::

:::: exercise Recover a record {#ex-1-2} ★★
A valid inspection of unit 5 on P1,C4 is found. What is the new count?
::: solution
Four. Nothing physical changed. The evidence available for the decision changed.
```check
same(3+1,4)
```
:::
::::

:::: exercise Return to an old version {#ex-1-3} ★★★
Unit 2 returns to its earlier pair after a repair. Is the saved pair alone enough to reuse its old pass?
::: solution nocheck
The simple program would accept it. In a repairable fleet require inspection after the last relevant intervention, for example by matching an installation event number as well as the pair.
:::
::::

## Check yourself {#quiz}

```quiz
? Which unit has stale evidence?
- [ ] Unit 1
- [x] Unit 2
- [ ] Unit 6
> The inspection predates a change of player.

? What does a missing inspection establish?
- [x] Readiness remains unconfirmed.
- [ ] The unit is broken.
- [ ] The unit has passed.
> An absent record leaves more than one possibility.

? What tests the handover beyond the hardware?
- [ ] Counting cartons
- [ ] Checking the delivery date alone
- [x] An unaided issue and replacement rehearsal
> The receiving team must be able to run the service.
```
