---
title: Did the service act twice?
part: 1
minutes: 45
needs: Requests, replies and transactions in Computer Science Fundamentals 11–12
lead: A booking succeeds. The reply disappears. Decide what the client can know and how a second attempt can return the original receipt.
goals:
  - Distinguish a failed call from a missing reply
  - Construct indistinguishable client histories
  - State what durable duplicate suppression requires
---

## What can a timeout tell us? {#silence}

A client requests two seats, waits five seconds, then gives up waiting. The client, service and network can fail independently. Assume messages may be delayed, dropped, reordered or duplicated. A crashed process stops until restarted and loses volatile memory. Stable storage survives a restart. Components follow their programs when running. The model excludes arbitrary malicious behaviour.

| History | Service state at five seconds | Client observation |
| --- | --- | --- |
| Request lost | No seats assigned | Sent, timed out |
| Reply lost | Two seats assigned | Sent, timed out |

The client has the same local history in both worlds. Any deterministic decision based on that history must be the same, so it cannot correctly declare success or failure in both. This is an **indistinguishability argument**. A timeout reports lack of timely evidence. A slow original request might even execute after the retry.

## Distinguish an attempt from an intention {#identity}

Give a logical booking an identifier unique to that intention. Retry the same ID with the same payload. A fresh booking, even for two more seats, needs another ID. An **idempotent** state transition $f$ obeys $f(f(s))=f(s)$. Subtracting two is not idempotent. The service can make a reservation idempotent by checking the ID, updating the seat count and saving a receipt in one durable transaction. Concurrent requests for that ID must be serialised. A retry with the same payload then returns the stored receipt.

## What must survive restart? {#retry}

::: compute Replay duplicate and conflicting requests
```python
def book(state, key, seats):
    free, replies = state
    if type(seats) is not int:
        return state, 'refused'
    if key in replies:
        original, answer = replies[key]
        return state, answer if seats == original else 'conflict'
    if not 0 < seats <= free:
        return state, 'refused'
    answer = 'ticket-' + str(len(replies) + 1)
    return (free - seats, {**replies, key:(seats, answer)}), answer

state = (6, {})
for k,n in [('A',2), ('A',2), ('A',3), ('B',2)]:
    state, receipt = book(state, k, n)
    print(k, receipt, state[0])
assert state[0] == 2
```
```output
A ticket-1 4
A ticket-1 4
A conflict 4
B ticket-2 2
```
The first result of `book` is the new state, a pair of the free seat count and the receipt map. Treat installing that pair as one atomic, durable step in this model. The second result is the reply. Only successful reservations are remembered. A refused request is evaluated again on retry. It cannot succeed with the same payload in this example because capacity never increases. If the contract promises to repeat refusals too, record them. In a database enforce key uniqueness and put all durable updates in the same transaction. This does not ensure eventual delivery when messages can be lost forever.
:::

## Exercises {#exercises}

:::: exercise Lose the receipt {#ex-1-1} ★
If two subtractions of two occur from six, what is left? What is left on replay of A alone?
::: solution
Naively subtracting twice leaves two. The saved reply prevents a second subtraction, leaving four.
```check
same(6-2*2,2)
```
:::
::::

:::: exercise Forget too soon {#ex-1-2} ★★
The service forgets IDs after a day. Can a delayed duplicate reserve seats twice for one request?
::: solution nocheck
Yes. With enough seats left, deliver a duplicate after the ID expires. A safe retirement policy needs more information, such as a durable boundary below which old sequence numbers are rejected.
:::
::::

:::: exercise Split the writes {#ex-1-3} ★★★
Construct a crash that leaves the seat count changed but the reply unavailable. Would writing the receipt first solve both problems?
::: solution nocheck
Crash after the decrement and before saving the reply. Reversing the order permits a receipt for seats never reserved. Both need a common commit boundary.
:::
::::

## Check yourself {#quiz}

```quiz
? What does silence prove?
- [ ] The service crashed.
- [x] No reply arrived in time.
- [ ] The request never ran.
> Both histories produce silence.

? Which ID should a customer use to make a second booking?
- [x] A fresh ID
- [ ] The original booking ID
- [ ] No ID
> Identical payloads may represent separate intentions.

? After A reserves two seats, what happens if a request uses ID A for three seats?
- [ ] One more seat
- [ ] Three more seats
- [x] Conflict
> The stored request specified two.
```
