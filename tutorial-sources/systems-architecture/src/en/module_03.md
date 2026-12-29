---
title: Can two teams implement the same interface?
part: 2
minutes: 55
needs: The kiosk allocation in Module 2
lead: A delayed status reply says “ready” for the right bay but for yesterday’s attempt. Write an agreement that both sender and receiver can test independently.
goals:
  - Specify syntax, meaning, timing and failure behaviour
  - Reject stale replies and conflicting duplicates
  - Separate receipt of a status from authority to release
---

## Give each side an obligation {#contract}

An **interface contract** records what each side assumes about the other and what it promises under those assumptions. In plan K, the kiosk sends an attempt and a candidate bay to controller L. L samples the sensor after receiving that request and replies to K. A separate booking service must still agree. The cable specification alone cannot tell K whether a reply describes this attempt.

| Field in the decoded reply | Rule for version 1 | Fault handling |
| --- | --- | --- |
| Version | Integer 1 | Reject unknown versions |
| Attempt | Positive integer, unique while old replies may exist | Reject invalid IDs, ignore a different valid attempt |
| Bay | Positive integer, equal to the requested bay | Reject a mismatch |
| Status | READY or BUSY sampled for this attempt | Reject other tokens |

At the transport boundary the teams agree a message frame and field order. Here we test only decoded tuples in the table's order. K measures elapsed whole milliseconds on its own clock from registration. Accept a status strictly before 1,600 ms while waiting. An exact duplicate has no extra effect. Two different valid statuses for the same pending attempt and bay force review. No status can reopen a closed attempt. These are design choices for this candidate architecture.

## Protect the join {#receiver}

Use attempt 42 and bay 7. Keep the booking check pending in this experiment. The input is a sequence of decoded tuples in nondecreasing elapsed-time order. A negative time or a fractional millisecond would make the test record invalid. Expiry has priority over simultaneous arrival. In operation a separate timer must also expire a wait when no reply arrives.

::: compute Observe the receiver after each reply
```python
def receive(state, elapsed, reply):
    if type(elapsed) is not int or elapsed < 0:
        raise ValueError('invalid elapsed time')
    if state in ('review', 'closed'):
        return state, 'ignore'
    if elapsed >= 1600:
        return 'review', 'timeout'
    if len(reply) != 4 or any(type(x) is not int for x in reply[:3]):
        return state, 'reject'
    version, attempt, bay, status = reply
    if version != 1 or attempt <= 0 or bay <= 0:
        return state, 'reject'
    if status not in ('READY', 'BUSY'):
        return state, 'reject'
    if attempt != 42:
        return state, 'ignore'
    if bay != 7:
        return state, 'reject'
    if state == 'waiting':
        return status, 'store'
    if state == status:
        return state, 'duplicate'
    return 'review', 'conflict'

valid = (1, 42, 7, 'READY')
state = 'waiting'
for ms, data in [(200, (1,41,7,'READY')), (300, (2,42,7,'READY')),
                 (400, valid), (500, valid), (600, (1,42,7,'BUSY')),
                 (700, valid)]:
    state, action = receive(state, ms, data)
    print(ms, state, action)
print(receive('waiting', 1600, valid))
assert receive('waiting', 1599, valid)[0] == 'READY'
assert receive('waiting', 300, (1,0,7,'READY')) == ('waiting', 'reject')
assert receive('READY', 1600, valid) == ('review', 'timeout')
```
```output
200 waiting ignore
300 waiting reject
400 READY store
500 READY duplicate
600 review conflict
700 review ignore
('review', 'timeout')
```
READY here means only that a positive bay observation is stored. Even a reply at 1,599 ms leaves insufficient time for a long decision. Distinguish acceptance of a message from completion of the service. A conflicting later observation invalidates the pending join and the last valid reply cannot undo review.
:::

## Agree on evolution {#change}

Record both interface owners, the agreed revision and paired test vectors. When L adds an UNKNOWN status, retain version 1 behaviour until K can decode a new revision and both teams agree how uncertainty affects collection. Replay old and new frames on each supported pairing. Changing the sender first without a plan can silently increase referrals.

## Exercises {#exercises}

:::: exercise A wrong bay {#ex-3-1} ★
From waiting at 300 ms, what happens to `(1,42,8,'READY')`?
::: solution nocheck
The attempt matches but bay 8 differs from the requested 7. Reject the message and keep waiting. The timer still runs.
:::
::::

:::: exercise A status repeated at expiry {#ex-3-2} ★★
A READY observation is stored at 900 ms. The same message arrives at exactly 1,600 ms before a decision. Which branch wins?
::: solution
The waiting decision times out into review. The timeout guard precedes the duplicate check, so receiving a duplicate never extends the attempt.
```check
same(1600-900,700)
```
:::
::::

:::: exercise Reuse after restart {#ex-3-3} ★★★
A reboot resets the counter to 42. Construct a stale reply that passes every field check and propose a repair.
::: solution nocheck
A delayed version 1 READY for old attempt 42 at bay 7 matches a new request for the same bay. Use a persistent non-repeating attempt sequence or pair a durable restart generation with a counter. Include the full identity in both request and response and revise both decoders.
:::
::::

## Check yourself {#quiz}

```quiz
? Who measures elapsed time?
- [ ] The lecturer
- [ ] The sender's wall clock
- [x] K using its local clock
> Both measurement endpoints are at K.

? What follows conflicting pending replies?
- [ ] A second release
- [x] Review
- [ ] Automatic acceptance
> A conflict invalidates the observation.

? What else is needed after storing READY?
- [x] Matching booking approval and a timely decision
- [ ] A second copy of the same reply
- [ ] Any old permit
> A bay observation cannot grant permission alone.
```
