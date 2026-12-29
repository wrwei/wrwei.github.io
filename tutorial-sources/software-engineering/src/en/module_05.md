---
title: A retry is part of the interface
part: 2
minutes: 55
needs: Modules 2 and 4, request and response messages
lead: A booking is saved but the reply never arrives. The user presses the button again. Decide what the service must remember to answer consistently.
goals:
  - Explain two histories consistent with a timeout
  - Distinguish a retry from a new booking attempt
  - Specify atomic persistence of a decision and its receipt
---

## What did the timeout reveal? {#histories}

Suppose a client requests a free interval $[6,8)$ and no one else intervenes. In history A the request is lost before processing. In history B the server commits the booking but the response is lost. Both look like a timeout to the client. Retrying under a new ID returns `accepted` in A and `busy` in B, even though the same client ends up holding the booking in both histories.

Introduce **R4**. Give each logical attempt a request ID before sending. The client reuses the ID and the same parameters on a retry. A new attempt gets a new ID. For one client and one booking day, keep a receipt for each ID with the original parameters and outcome. Only the first decision applies R1–R3. Replaying `accepted` confirms the existing booking without adding another. Here we consider valid intervals only. The project also handles invalid integer bounds.

## Specify repeated calls precisely {#receipt}

| Stored receipt for this ID | Request | Action |
| --- | --- | --- |
| Absent | Any valid interval | Decide and store the result |
| Present | Same parameters | Replay the saved result |
| Present | Different parameters | Return `conflict` and keep the original |

::: compute Repeat a call after discarding its reply
```python
def request(state, key, pair):
    rows, receipts = state
    if key in receipts:
        old_pair, status = receipts[key]
        return state, status if pair == old_pair else "conflict"
    s, e = pair
    busy = any(max(s, a) < min(e, b) for a, b in rows)
    status = "busy" if busy else "accepted"
    updated = rows if busy else rows + (pair,)
    return (updated, {**receipts, key: (pair, status)}), status

state, lost = request(((), {}), "A", (6, 8))
saved = state
for key, pair in [("A",(6,8)), ("A",(8,9)), ("B",(6,8)), ("A",(6,8))]:
    state, reply = request(state, key, pair)
    print(key, pair, reply, len(state[0]), len(state[1]))
assert state[0] == ((6,8),)
assert request(saved, "A", (6,8)) == (saved, lost)
```
```output
A (6, 8) accepted 1 1
A (8, 9) conflict 1 1
B (6, 8) busy 1 2
A (6, 8) accepted 1 2
```
The first repeated A returns the original success. Reusing A for another interval is a conflict, even when that interval would be free. B is a new attempt and legitimately receives `busy`. The function models a single state transition. Concurrent callers must protect the whole read, decision and update. If two callers read the same old state, an atomic assignment of the result alone can still lose the first update.
:::

## Review the failure points {#failures}

Writing the booking first and then crashing before the receipt leaves a reservation with no record of its outcome. Reversing the writes could leave a success receipt for a room never reserved. Use one transaction covering lookup, conflict detection, reservation and receipt, with enough isolation to prevent two overlapping requests from both succeeding. A retry reads the committed result or tries afresh if the transaction rolled back.

Bound retries and retain receipts through the promised retry window. If a client loses its saved ID it cannot rely on replay. In a multi-client service include the client and day in the receipt key. An email sent outside the transaction needs its own delivery policy. R4 concerns the booking and response only.

## Exercises {#exercises}

:::: exercise Count the records {#ex-5-1} ★
After the script finishes, how many bookings and receipts remain?
::: solution nocheck
There is one booking. A has one success receipt and B one refusal receipt. The attempted reuse of A with different parameters creates neither a booking nor a receipt.
:::
::::

:::: exercise A reserved key after a refusal {#ex-5-2} ★★
A new version allows cancellations. A previously refused slot becomes free. Should the old request ID now return `accepted`?
::: solution nocheck
Within R4's window the old ID still returns the original refusal. A new logical attempt needs a fresh ID. Otherwise retrying could create a booking the user never intended to request again.
:::
::::

:::: exercise The retention boundary {#ex-5-3} ★★★
A service promises replay for 24 hours but deletes all receipts at midnight. Give a failing schedule and a repair.
::: solution nocheck
Commit at 23:59 and retry two minutes later. The record has already disappeared. Retain each receipt until at least 24 hours after its commit, account for retries in progress and keep the original day in the key.
:::
::::

## Check yourself {#quiz}

```quiz
? What does a timeout establish?
- [x] No reply arrived by the deadline.
- [ ] The transaction failed.
- [ ] The transaction committed.
> Both histories fit the observation.

? What if the same ID accompanies different parameters?
- [ ] Silently overwrite
- [ ] Accept if free
- [x] Return a conflict
> The ID belongs to its original request.

? What must commit together for success?
- [ ] The page and its colour
- [x] The booking and receipt
- [ ] Two independent emails
> Otherwise a crash can split the logical decision.
```
