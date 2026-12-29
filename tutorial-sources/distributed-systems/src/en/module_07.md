---
title: Project — sell the last ticket while disconnected
part: 3
minutes: 80
needs: Request identifiers from Module 1 and the counter from Module 6
lead: Two ticket desks serve one venue. Both must keep working during a network partition, but together they must never issue more tickets than there are places. Specify which requests a desk may refuse.
goals:
  - Construct a convergent history that violates capacity
  - Prove a bound using disjoint local rights
  - Test duplicate delivery, restart and uneven demand
---

## A convergent mistake {#failure}

Capacity is one. A and B last exchanged counts at zero. They lose contact. Each currently sees a total below one and issues a ticket. On reconnection their [grow-only counters](module_06_EN.html#components) merge to $(1,1)$. They agree exactly about the two sales. Neither can withdraw the fact that two people were promised entry. A post hoc merge does not enforce a limit on earlier decisions.

## Turn capacity into local rights {#rights}

For $K$ general-admission places, each order requests one ticket. Choose an integer $q$ with $0\le q\le K$ and issue disjoint rights. Give A the first $q$ serial numbers and B the remaining $K-q$. Each desk consumes its own serial numbers in order. A logical order belongs to one fixed desk, even on retry. Persist its ID and allocated serial in the same local transaction. Within each desk serialise the check and allocation. No cancellation, reassignment or rollback of acknowledged sales is allowed in this version.

Let $a,b$ count distinct successful orders. Initially both are zero. A fresh sale at A requires $a<q$ and raises $a$ by one. Replaying a recorded sale leaves it unchanged. If the first attempt never arrived, a retry can still make the first sale for that order. B obeys the analogous rule. Thus $a+b\le q+(K-q)=K$ throughout any partition. No assumption about delivery speed appears in the proof. The price is local refusal while the other desk has unused tickets.

::: widget name=ticket-rights
The experiment has ten places. Start with demand at A above its quota. Can a change in the initial split serve every customer? Find a demand pattern for which no split suffices.
:::

## Replay a busy afternoon {#replay}

::: compute Use the receipt map as the durable local state
```python
from itertools import permutations

def sell(records, key, numbers):
    if key in records:
        return records, records[key]
    if len(records) == len(numbers):
        return records, None
    ticket = numbers[len(records)]
    return {**records, key:ticket}, ticket

def replay(split, requests):
    if type(split) is not int or not 0 <= split <= 5:
        raise ValueError('invalid split')
    pools = [range(1,split+1), range(split+1,6)]
    desks, answers = [{}, {}], []
    for i,key in requests:
        desks[i], reply = sell(desks[i], key, pools[i])
        answers.append(reply)
        desks[i] = desks[i].copy()  # restart from committed records
    issued = [v for desk in desks for v in desk.values()]
    assert len(issued) == len(set(issued)) <= 5
    return answers, len(issued)

events = [(0,'p'), (1,'q'), (0,'r'), (0,'p'), (0,'s')]
print(replay(2,events))
for q in range(6):
    for seq in permutations(events):
        answers, count = replay(q,seq)
        copies = [reply for event,reply in zip(seq,answers)
                  if event == (0,'p')]
        assert copies[0] == copies[1]
        assert count == min(3,q) + min(1,5-q)
print('all schedules passed')
```
```output
([1, 3, 2, 1, None], 3)
all schedules passed
```
The Python example uses five places. Desk A issues tickets 1 and 2. Retrying p returns 1 even when the pool is empty because lookup precedes the capacity test. B issues 3. The final request s fails despite two tickets left at B. The two occurrences of p represent the same order. There are $5!/2!=60$ distinct request sequences. `permutations` tries each twice for each split. Reloading a copy models preservation of committed records. It cannot test a storage engine’s crash behaviour.
:::

## Deliver an argument and a test {#submit}

Allow the two desks to exchange snapshots of issued ticket numbers. Merge by set union and test duplicate delivery, out-of-order arrival and a lost final snapshot. Report both the global truth from the test harness and each desk’s local estimate. Keep allocation based exclusively on owned rights. Explain why automatically moving a timed-out request to the other desk breaks the one-ticket-per-order promise even if capacity still holds.

## Exercises {#exercises}

:::: exercise Choose a split {#ex-7-1} ★
For the example, which splits serve all distinct orders?
::: solution
A needs at least three and B at least one. With five places, $q=3$ or $q=4$ works.
```check
same(min(3,3)+min(1,2),4)
```
:::
::::

:::: exercise Cross the partition {#ex-7-2} ★★
Send p to B after losing A’s reply. Suppose B also accepts it. Which invariant remains true?
::: solution nocheck
The ticket pools remain disjoint and total sales stay bounded. Both desks can issue a ticket for p because B cannot see A’s record. Route each logical order to its original owner or coordinate the decision.
:::
::::

:::: exercise Transfer one unsold ticket {#ex-7-3} ★★★
Why is copying a spare ticket to A and later removing it from B unsafe? Sketch a safer handover.
::: solution nocheck
During the overlap both could sell it. Have B first durably surrender the right, then send a uniquely identified grant to A. A must durably accept that grant at most once, including after consuming it. If the grant is lost, the ticket is temporarily unusable. Retrying the same grant can restore availability.
:::
::::

## Check yourself {#quiz}

```quiz
? What does convergence guarantee in the one-seat failure?
- [ ] At most one ticket sold
- [x] Agreement about the oversale
- [ ] An automatic refund
> Both increments survive the merge.

? What prevents two desks issuing the same serial?
- [x] Disjoint pools
- [ ] Identical clocks
- [ ] Counting messages
> Each number has only one owner.

? What can happen when A runs out?
- [ ] A silently uses B’s rights.
- [ ] The global venue must be full.
- [x] A refuses while B still has places.
> The split trades flexibility for a local proof of safety.
```
