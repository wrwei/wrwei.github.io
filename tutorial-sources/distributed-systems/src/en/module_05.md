---
title: Two bookings must move together
part: 2
minutes: 55
needs: Local transactions and persistent promises
lead: A conference booking needs a room and a projector managed by different services. One is ready, the other is silent. Who can safely decide to abort?
goals:
  - Distinguish atomic commit from consensus
  - Trace the durable states of two-phase commit
  - Construct a failure in which a participant must wait
---

## Whose approval is essential? {#contract}

Two independent resource managers own the room and projector. The client requires one durable outcome for the same transaction ID. Either both reservations commit or both abort. A commit needs every participant’s approval. If all approve and their votes arrive before the deadline in a failure-free run, the transaction should commit. This **atomic commit** problem has a stricter condition for success than choosing any proposed value in [Module 4](module_04_EN.html#slot).

## Make a vote a durable obligation {#phases}

In **two-phase commit** a coordinator fixes the participants and asks each to prepare. A participant unable to reserve its resource votes no and may abort locally. It must remember its refusal so a duplicate prepare for the same transaction cannot turn it into a yes. Before voting yes it must durably record enough information to finish either way after a crash, and prevent conflicting use of the resource. The participant enters the prepared state durably before sending its yes vote. From then on, even after a restart, it may no longer abort on its own.

The coordinator may commit only after receiving a yes from every participant for this transaction. A no rules out commit. A timeout before the decision permits an abort, even if a delayed yes is still in transit. The coordinator durably records one decision before announcing it. Each participant makes the outcome durable, releases any resources it no longer needs and acknowledges the decision. Repeated messages for the same transaction must have no additional effect. We assume a single coordinator that can recover from stable storage. Making the updates visible to readers at the same time would require additional isolation rules.

## Compare two executions side by side {#block}

::: compute Hide the coordinator’s decision from the room service
```python
from itertools import product

def history(projector_yes, informed):
    room = 'prepared'
    log = 'commit' if projector_yes else 'abort'
    projector = log
    if informed:
        room = log
    return room, projector, log

possible = {}
for vote, delivered in product([False,True], repeat=2):
    room, projector, decision = history(vote, delivered)
    possible.setdefault(room, set()).add(decision)
    print(room, projector, decision)
assert possible['prepared'] == {'abort','commit'}
```
```output
prepared abort abort
abort abort abort
prepared commit commit
commit commit commit
```
The three columns show the room service, the projector service and the coordinator’s log. Compare the first and third rows. In both, the room service voted yes but received nothing further. The projector service refused in the first and committed in the third. If the room service cannot reach anyone who knows more, either unilateral decision violates agreement in one world. Waiting is necessary here. This **blocking** behaviour is a progress cost of the protocol. With communication restored it can ask for the recorded outcome.
:::

## Exercises {#exercises}

:::: exercise Who can say no? {#ex-5-1} ★
The projector fails its local availability check before voting. What may it do?
::: solution nocheck
Vote no and abort its local attempt. Without its yes the coordinator cannot commit.
:::
::::

:::: exercise Restart after a decision {#ex-5-2} ★★
The coordinator logged commit, informed the room and restarted before reaching the projector. What should it send?
::: solution nocheck
Resend commit for the same ID to participants whose completion is uncertain. The existing decision survives the crash. Repeating it must not allocate a second room.
:::
::::

:::: exercise What is wrong with voting by majority? {#ex-5-3} ★★★
A third service supplies catering. The room and catering vote yes, the projector votes no. Could a majority decide success?
::: solution nocheck
No. Replicas voting on one log entry can preserve a decision, but independent services control different resources. Replicating the coordinator cannot turn the missing projector into an available one.
:::
::::

## Check yourself {#quiz}

```quiz
? When does a participant give up its right to abort alone?
- [ ] Only after receiving commit
- [ ] At every timeout
- [x] After a durable yes vote
> The coordinator may already rely on the vote.

? What must precede announcing commit?
- [ ] Release all reservations without a decision.
- [x] Record the decision durably.
- [ ] Forget the transaction ID.
> Recovery must repeat the same outcome.

? What is the cost of waiting while prepared?
- [x] Other users may be unable to acquire the resource.
- [ ] A second decision is required.
- [ ] The vote is automatically withdrawn.
> The participant must remain able to commit.
```
