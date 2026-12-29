---
title: Where does responsibility stop?
part: 1
minutes: 45
needs: The recording trial in Module 1
lead: A cancelled class leaves kits locked away. Draw two boundaries around the same service and find the handover that each team must negotiate.
goals:
  - Select a system of interest for a decision
  - Classify incoming and outgoing interactions
  - Assign an owner and a test to an assumption
---

## Two valid drawings {#context}

A **system of interest** is the part under study. Its environment includes external actors and services that affect it or experience its effects. For the supplier choosing a controller, the locker alone is a useful boundary. For the university redesigning collection, include the desk and workshop too. Students participate in the wider mission. Here we place them outside the delivery service so that every handover to a student is explicit.

List directed interactions as source, destination and item. A cut through the drawing selects exactly the interactions with one end inside. Record physical transfers and information separately. A door status report cannot stand in for a returned kit.

::: compute Move the boundary without moving the equipment
```python
flows = [
    ('timetable', 'desk', 'cancellation'),
    ('desk', 'locker', 'release'),
    ('locker', 'desk', 'status'),
    ('bench', 'locker', 'prepared kit'),
    ('locker', 'student', 'issued kit'),
    ('student', 'bench', 'return'),
    ('power', 'locker', 'electricity')
]

def cut(inside):
    return [(item, 'in' if dst in inside else 'out')
            for src, dst, item in flows
            if (src in inside) != (dst in inside)]

for group in [{'locker'}, {'desk', 'locker', 'bench'}]:
    boundary = cut(group)
    print(len(boundary), boundary)
```
```output
5 [('release', 'in'), ('status', 'out'), ('prepared kit', 'in'), ('issued kit', 'out'), ('electricity', 'in')]
4 [('cancellation', 'in'), ('issued kit', 'out'), ('return', 'in'), ('electricity', 'in')]
```
Moving the desk inside makes release and status internal. Cancellation now crosses the boundary. The smaller list of four still contains a dependency on power. A drawing can omit a dependency even if the cut calculation is perfect.
:::

## Negotiate the cancellation handover {#assumption}

A class is cancelled at 08:40. The desk reallocates kits at 08:45 and needs two minutes to check a change. The latest useful arrival is 08:43, including equality. The timetable team owns dispatch and the desk owns receipt logging. The desk must also decide what to do about a late message. Keep the old reservation until a clerk confirms whether a kit has already gone out.

| Claim | Check at the boundary | If it fails |
| --- | --- | --- |
| Notice reaches desk in three minutes | Replay a timed cancellation using one clock | Flag manual review |
| Return reaches workshop complete | Compare kit ID and parts at receipt | Quarantine incomplete returns |

## The cost of a convenient assumption {#scope}

If the timetable team promises only five minutes, place the discrepancy on the decision record. Moving the timetable inside the boundary makes dispatch part of the design problem. The teams still need to agree who can change that process and how to save two minutes. Change the release time, fund a quicker route or retain the old allocation when a change arrives too late.

## Exercises {#exercises}

:::: exercise Follow the return {#ex-2-1} ★
Why is the return absent from the locker cut?
::: solution nocheck
Both student and workshop lie outside that boundary. The workshop still affects tomorrow's supply through the prepared kit input.
:::
::::

:::: exercise Move just one actor {#ex-2-2} ★★
Put the desk and locker inside and leave the workshop outside. Count the crossing interactions.
::: solution
Cancellation, prepared kit and electricity enter. Issued kit leaves. Status and release are internal, and the return is wholly outside. The total equals the wider cut but one item differs.
```check
same(7-2-1,4)
```
:::
::::

:::: exercise A clock discrepancy {#ex-2-3} ★★★
The desk clock is on time or up to 30 seconds slow. Dispatch at 08:40 is exact. What is the latest displayed arrival that guarantees receipt by the true 08:43 deadline? How should the desk handle uncertain readings?
::: solution
At displayed 08:42:30 true time is at most 08:43. Readings after 08:42:30 through 08:43 inclusive are uncertain. Review these before releasing a kit. Any display later than 08:43 proves late receipt.
```check
same(3*60-30,150)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which interaction enters the wider service?
- [ ] Status
- [ ] Issued kit
- [x] Electricity
> The supply stays outside both drawings.

? How many minutes remain for transport after reserving checking time?
- [x] Three
- [ ] Five
- [ ] Two
> The five-minute window includes two minutes of checking.

? What can the cut algorithm establish?
- [ ] Every dependency is known
- [x] Which listed flows cross
- [ ] Every crossing has a contract
> It operates on the supplied list alone.
```
