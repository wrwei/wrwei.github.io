---
title: What happens when the bay stays silent?
part: 1
minutes: 50
needs: Needs N1 to N3 from Module 1
lead: The student sees no result and tries again. Walk through a normal collection, a timeout and a supervised recovery before writing requirements.
goals:
  - Describe an operational concept in the users’ terms
  - Specify entry conditions, roles and postconditions
  - Check forbidden transitions and unresolved cases
---

## Walk the bay with the people involved {#scenario}

A **concept of operations** explains how people expect to use the service in its environment. Start with one valid booking, an assigned kit and a staffed help desk. A student presents a campus card. The service registers the request and either directs the student to collect or refers them to the desk. A clerk can check physical possession independently. The booking ends with a confirmed handover or an explicitly cancelled attempt with the kit accounted for. The table follows the service record. Physical possession can change before an acknowledgement arrives, so a clerk may discover that a student already holds the kit after a timeout.

| Current state | Event and actor | Next state |
| --- | --- | --- |
| Idle | Student presents card | Waiting |
| Waiting | Service gives permission to collect | Ready |
| Waiting | Service times out and refers | Review |
| Ready | Custodian confirms possession | Issued |
| Review | Clerk finds kit still secured | Cancelled |
| Review | Clerk confirms student has kit | Issued |

## Reject an unexpected event {#replay}

An **event trace** is an ordered account for one booking. While review is unresolved, a permission arriving after timeout must leave the booking in review. A second presentation must not start an independent release. Model these as rejected events that leave the current state unchanged and make them visible in a log.

::: compute Replay four possible mornings
```python
steps = {
    ('idle', 'card'): 'waiting',
    ('waiting', 'permit'): 'ready',
    ('waiting', 'timeout'): 'review',
    ('ready', 'taken'): 'issued',
    ('review', 'secured'): 'cancelled',
    ('review', 'confirmed'): 'issued'
}

def walk(events):
    state, refused = 'idle', []
    for event in events.split():
        if (state, event) in steps:
            state = steps[state, event]
        else:
            refused.append(event)
    return state, refused

for story in ['card permit taken', 'card timeout permit secured',
              'card card timeout confirmed', 'card permit']:
    print(story, walk(story))
assert walk('card timeout permit')[0] == 'review'
```
```output
card permit taken ('issued', [])
card timeout permit secured ('cancelled', ['permit'])
card card timeout confirmed ('issued', ['card'])
card permit ('ready', [])
```
The second story prevents a late permission from reversing a referral. The last story has no forbidden event but lacks a final custody decision. A permitted prefix can be incomplete. Ask who checks a ready bay when a student walks away.
:::

## Review the gaps with the clerk {#walk}

The state table assumes one actor can settle possession. If the bay appears empty and the student denies collection, neither review outcome has adequate evidence. Keep the booking in review, record a discrepancy and escalate to the custodian. Agree on time and responsibility for escalation before adding an automatic expiry. Later lessons evaluate a bounded subset of this service.

## Exercises {#exercises}

:::: exercise A card twice {#ex-2-1} ★
Predict the result of `card card permit taken`. How many handovers are confirmed?
::: solution nocheck
The first card enters waiting. The second card is refused. Permission and possession then lead to issued with one handover.
:::
::::

:::: exercise An impossible cancellation {#ex-2-2} ★★
Does `card permit secured` close the attempt? Which assumption is missing?
::: solution nocheck
It stays ready and refuses the last event. Evidence that the kit is secured currently closes only a review. An authorised transition from ready to review would enable supervised reconciliation.
:::
::::

:::: exercise Simultaneous events {#ex-2-3} ★★★
A timeout and a permit share a timestamp. Show why the table needs a priority rule and propose one with an observable result.
::: solution nocheck
Permit first reaches ready and rejects timeout. Timeout first reaches review and rejects permit. Choose timeout first on equality and record a single referral with the late permission logged. Ask the clerk to validate this trade-off.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the initial condition?
- [ ] An open door
- [ ] An expired booking
- [x] A valid booking with an assigned kit
> The scenario begins before presentation.

? What follows a timeout in waiting?
- [ ] Issued
- [x] Review
- [ ] Idle
> Possession must still be settled.

? Which trace ends without resolution?
- [x] Card then permit
- [ ] Card then timeout then secured
- [ ] Card then permit then taken
> Permission alone leaves the booking ready.
```
