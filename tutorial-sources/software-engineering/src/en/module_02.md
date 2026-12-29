---
title: Design the boundary that owns the invariant
part: 1
minutes: 55
needs: Module 1 and simple Python classes
lead: A web page and a kiosk both see a free room. Move the final decision and the write behind one operation that both clients must use.
goals:
  - Separate booking policy from storage and presentation
  - Identify the operation that must be atomic
  - Write a contract test that checks both responses and state
---

## Where does the rule live? {#responsibilities}

A **module boundary** groups decisions that change together and hides decisions its callers need not make. A calendar adapter turns a local date and time into slot numbers. The booking policy decides `invalid`, `busy` or `accepted`. A repository owns the stored intervals. The adapter can change its display format without changing the policy. A new storage engine should preserve the same visible results.

State the **invariant** for one room. Every stored interval satisfies R1 and no two stored intervals overlap. An empty booking list satisfies both clauses. Given a valid state, refusing a request leaves the invariant true. Accepting preserves it if the new interval is valid and disjoint from every interval still present at insertion. The last phrase tells us where the design can fail.

## Trace an interleaving before writing code {#race}

::: example Two successful checks nocheck
Client A checks $[4,7)$ against an empty list. B checks $[5,6)$ against that same list. A inserts, then B inserts based on its stale decision. Both clients followed the prescribed two calls. The final state violates R2. Reliable individual reads and writes alone permit this schedule.
:::

Expose `reserve(s,e)` with an **atomic** contract. From the outside, concurrent requests must look as though each took effect at a single point between its call and return. An availability query can remain useful for display. It cannot authorise the later write.

## Replace the storage implementation {#contract}

::: compute Apply one contract to a fresh room
```python
from threading import Lock

def decide(rows, s, e):
    if type(s) is not int or type(e) is not int or not 0 <= s < e <= 48:
        return "invalid"
    if any(max(s, a) < min(e, b) for a, b in rows):
        return "busy"
    return "accepted"

class Room:
    def __init__(self):
        self._rows = []
        self._lock = Lock()

    def reserve(self, s, e):
        with self._lock:
            status = decide(self._rows, s, e)
            if status == "accepted":
                self._rows.append((s, e))
            return status

    def snapshot(self):
        with self._lock:
            return tuple(sorted(self._rows))

def contract(room):
    assert room.snapshot() == ()
    for pair, want in [((10,14),"accepted"), ((14,16),"accepted"),
                       ((11,12),"busy"), ((3,3),"invalid")]:
        before = room.snapshot()
        got = room.reserve(*pair)
        after = room.snapshot()
        expected = before + (pair,) if want == "accepted" else before
        assert got == want and after == tuple(sorted(expected))
        print(got, after)

contract(Room())
```
```output
accepted ((10, 14),)
accepted ((10, 14), (14, 16))
busy ((10, 14), (14, 16))
invalid ((10, 14), (14, 16))
```
The snapshot is an immutable tuple of integer pairs. A caller cannot use it to append an unchecked reservation. Sorting is part of this read contract. The test exercises R3 by inspecting state after each call. An implementation backed by a database can run the same contract with a fresh database.
:::

This lock serialises cooperating threads using the **same object** in one process. Every snapshot also uses it. Two independent processes with separate locks do not share this guarantee. The sequential contract test cannot prove thread safety. It would also pass after removing the lock. A concurrency test and a review of the protected region serve different purposes.

## Exercises {#exercises}

:::: exercise Separate a display change {#ex-2-1} ★
The kiosk needs Chinese messages while the web client displays English. Which part should map `busy` to a sentence?
::: solution nocheck
The presentation adapter knows the reader's language. Preserve the stable status code in the policy and contract tests.
:::
::::

:::: exercise Find the unsafe boundary {#ex-2-2} ★★
A developer locks `decide` and `append` separately. Can both overlapping requests still succeed?
::: solution nocheck
Yes. Each check can acquire and release the lock before either append runs. Protect the entire decision and conditional insertion together.
:::
::::

:::: exercise Check both serial orders {#ex-2-3} ★★★
Run the overlapping requests A and B from the example against one empty room. What pairs of responses are allowed in client order $(A,B)$? What extra observation constrains the order?
::: solution nocheck
Either `(accepted, busy)` or `(busy, accepted)` is possible for overlapping calls. If A returned before B started, only the first order respects real time. Verify that the snapshot contains only the winning interval.
:::
::::

## Check yourself {#quiz}

```quiz
? What is initially true?
- [x] The empty list satisfies R1 and R2 for stored bookings.
- [ ] Every request is valid.
- [ ] The next write must succeed.
> There is no invalid or overlapping stored pair.

? Which steps must run together while holding the same lock?
- [ ] Formatting the page
- [x] The final check and insertion together
- [ ] Converting a label to Chinese
> A stale check cannot justify a write.

? Which failure cannot be exposed by running the calls in this test one at a time?
- [ ] An invalid response code
- [ ] A changed list after a refusal
- [x] Two clients both passing the check before either inserts
> Its calls never overlap in time.
```
