---
title: Who gets a say in collection?
part: 1
minutes: 45
needs: Simple sets and a willingness to question a design proposal
lead: The budget holder proposes collection by phone. A student arrives with a flat battery. Find out which part of the proposal really matters to each person.
goals:
  - Separate a stakeholder need from a suggested mechanism
  - Plan interviews around concrete incidents
  - Find conflicting proposals and missing voices
---

## Ask for the last difficult morning {#listen}

A university lends recording kits before class. The budget holder, acting as the buyer, proposes a phone application. A **stakeholder** can influence the service or be affected by it. The budget holder can authorise spending, yet the student with a flat battery bears a consequence that never appears in a purchase order. Observe one busy collection, then interview each role separately to avoid silently adopting the most senior person's solution.

| Source | Incident to reconstruct | Candidate need |
| --- | --- | --- |
| Student | Battery ran out in the queue | N1. Know promptly whether to collect or seek help, including without a phone |
| Custodian | Two receipts appeared for one booking | N2. Prevent duplicate handovers and keep each transfer accountable |
| Clerk | Someone waited beside a silent bay | N3. Recover a stalled collection under supervision |

Ask the student “What did you do next and how did you know where to go?” Ask the clerk to demonstrate the last intervention and compare its timestamps with the student's account. Record disagreements. Two receipts could mean a reprint. Observe physical custody before inferring two handovers.

## Try a deliberately small decision space {#conflict}

Consider three candidate routes to start collection. Treat each interview response as a set of acceptable routes for this exercise. An intersection tests compatibility within these choices. A refusal calls for a follow-up about the reason and the authority behind it.

::: compute Reopen a proposed constraint
```python
from itertools import combinations

views = {'buyer': {'phone'}, 'student': {'card', 'desk'},
         'clerk': {'phone', 'card'}}
for a, b in combinations(views, 2):
    if views[a].isdisjoint(views[b]):
        print(a, b)
print(sorted(set.intersection(*views.values())))
views['buyer'].add('card')
print(sorted(set.intersection(*views.values())))
```
```output
buyer student
[]
['card']
```
The buyer initially insists on phone collection to avoid staffing another desk. A card route using the existing kiosk also avoids an extra desk, so the buyer agrees to consider it. The intersection now contains the card route. Its accessibility and cost remain open questions.
:::

## Return the need to its source {#validation}

Keep the speaker, observed event, interpretation and confirmation date separately. Read N1 back to the student using a lost-card scenario. Ask the lecturer how much time a referral can consume before a recording exercise is missed. Ask the workshop technician about returned equipment. An agreeable collection method leaves maintenance and the meaning of “promptly” unresolved.

## Exercises {#exercises}

:::: exercise A proposal in disguise {#ex-1-1} ★
Which words in “I need a QR code so I can see where to collect” suggest a mechanism? Rewrite the need.
::: solution nocheck
A QR code is one mechanism. “I need to identify the right collection point before leaving the queue” gives an outcome. Check the timing with the speaker.
:::
::::

:::: exercise A missing interview {#ex-1-2} ★★
The card option now satisfies three interviewees. Give a concrete observation that could invalidate it for another group.
::: solution nocheck
Watch a visiting student who has a valid booking but has not yet received a campus card. If the route excludes them, return to the accepted population and negotiate a staffed alternative.
:::
::::

:::: exercise Pairwise peace {#ex-1-3} ★★★
Can every pair agree while all three fail to agree? Give three sets using the original routes.
::: solution
Let the buyer accept phone or desk, the student card or desk and the clerk phone or card. Each pair shares one route. No route belongs to all three. Check the full intersection before declaring consensus.
```check
same(len({1,2} & {2,3} & {1,3}),0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which records a need?
- [x] Locate the assigned bay
- [ ] Install a specific screen
- [ ] Print a particular barcode
> Several designs may help locate the bay.

? What would clarify two receipts?
- [ ] Their paper size
- [ ] The supplier's preference
- [x] A custody check
> Reprinting can leave the kit in the same hands.

? Which option survives the revised intersection?
- [ ] Phone
- [x] Card
- [ ] Desk
> All three now permit the card route.
```
