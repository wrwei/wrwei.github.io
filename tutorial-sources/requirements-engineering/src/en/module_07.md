---
title: Project — chair the acceptance review
part: 3
minutes: 85
needs: Needs, test design, baselines and trace links
lead: The pilot meets its timing target. The clerk still spends the morning rescuing stalled collections. Decide what the evidence warrants and how to handle a late change request.
goals:
  - Negotiate an outcome measure for a missing need
  - Evaluate a versioned batch against independent obligations
  - Distinguish rejection, insufficient evidence and qualified acceptance
---

## Set the pilot gate {#board}

The lecturer adds N4. Students should usually complete collection without calling the desk. After observing the clerk handle three referrals, the group adopts R4 for this trial. For at least 17 of the same 20 bookings, the first confirmed handover must occur within 60 seconds of card registration, with no review during that booking. For this trial every request for desk help enters review, so the absence of review serves as a proxy for unaided collection. The sponsor approves R1 at 2,000 ms, R2, R3 and R4 as baseline B1. A proposal B2 would reduce R1 to 1,800 ms and change nothing else.

The panel requires complete evidence and no observed violation of any obligation. Missing evidence blocks approval. Record known violations even when other evidence is incomplete. Success authorises only this scripted pilot. Broader release also needs a walkthrough with students who have no working phone and a check on how the lecturer's class starts.

## Combine the trial records {#audit}

Use one signed summary per distinct booking. All twenty presentations registered. Retain the 5,000 ms display recording for R1 and continue logging handovers and review events through closure for R2–R4. These are fresh runs for builds A and B, separate from the earlier timing exercise. The fields are time to a valid direction in milliseconds, time to first confirmed handover in milliseconds, whether review occurred, number of distinct confirmed handovers and automatic commands during review. Summaries assume the raw logs have been reconciled against the recordings. A missing response or handover after complete observation is marked `None`. A missing summary means the evidence is incomplete. Before scoring, withhold any internally inconsistent summary for investigation. The example checks the five fields, the display observation window and whether the handover count agrees with the presence of a timestamp. A command during review also requires a record of entry to review.

::: compute Compare two builds and a proposed tighter limit
```python
def consistent(row):
    if not isinstance(row, (list, tuple)) or len(row) != 5:
        return False
    msg, first, manual, count, auto = row
    def natural(x):
        return type(x) is int and x >= 0
    return (type(manual) is bool and natural(count) and natural(auto)
            and (msg is None or (natural(msg) and msg <= 5000))
            and (first is None or natural(first))
            and (first is None) == (count == 0)
            and (manual or auto == 0))

def review(rows, limit):
    expected = set(range(1, 21))
    present = {k for k in expected & rows.keys() if consistent(rows[k])}
    timed, direct, faults = 0, 0, []
    for key in sorted(present):
        msg, first, manual, count, auto = rows[key]
        timed += msg is not None and 0 <= msg <= limit
        direct += (not manual and first is not None
                   and 0 <= first <= 60000 and count >= 1)
        if count > 1:
            faults.append(('R2', key))
        if auto:
            faults.append(('R3', key))
    missing = len(expected - present)
    if timed + missing < 19:
        faults.append(('R1', timed))
    if direct + missing < 17:
        faults.append(('R4', direct))
    complete = not missing and rows.keys() == expected
    status = 'reject' if faults else 'pass' if complete else 'hold'
    return status, timed, direct, faults, complete

a = {k: (1500, 40000, False, 1, 0) for k in range(1, 17)}
for k, ms in zip(range(17, 21), [1600, 1700, 1950, 2200]):
    a[k] = (ms, 70000, True, 1, 0)
b = a.copy()
b[17] = (1600, 60000, False, 1, 0)
print(review(a, 2000))
print(review(b, 2000))
print(review(b, 1800))
invalid = {**b, 17: (1600, 60000, False, 0, 0)}
assert review(invalid, 2000)[0] == 'hold'
assert not consistent(b[17][:-1])
assert not consistent((5001, 60000, False, 1, 0))
del b[20]
print(review(b, 2000))
b[18] = (1700, 70000, True, 2, 1)
print(review(b, 2000))
```
```output
('reject', 19, 16, [('R4', 16)], True)
('pass', 19, 17, [], True)
('reject', 18, 17, [('R1', 18)], True)
('hold', 19, 17, [], False)
('reject', 19, 17, [('R2', 18), ('R3', 18)], False)
```
After the status come timely count, direct count, findings and completeness. The first build misses R4 despite passing R1. Build B gains one direct completion at exactly 60 seconds. It passes B1 but has only eighteen timely results under B2. Removing booking 20 leaves enough observed successes for both B1 thresholds but prevents checking R2 and R3 for that booking. The final injected fault still warrants rejection.

The first assertion checks a different problem. Booking 17 reports a handover time but a count of zero. Excluding that contradictory summary leaves sixteen known direct completions and one unknown. A seventeenth is still possible, so the verdict is hold. Keep the disputed row for investigation.
:::

## Submit a decision that another panel can reproduce {#deliver}

Deliver the stakeholder confirmations, a normal and a recovery trace, the four requirement texts and a need-to-test-to-result table with build and baseline IDs. Include the missing-record and double-handover counterexamples. Extend the loader to detect duplicate booking summaries before forming the dictionary. Explain who may approve B2 and when fresh testing is required. Separate a proposed change from a defect against an approved baseline.

A sound recommendation accepts the complete build B run only for B1's scripted pilot and records the B2 shortfall. Before changing the timer, ask whether an earlier referral would increase desk demand and erode R4. Record the clerk's response as part of the impact review.

## Exercises {#exercises}

:::: exercise Find the deciding record {#ex-7-1} ★
Which single booking changes R4 between the two complete builds? What makes it eligible?
::: solution
Booking 17 changes from supervised handover after 70 seconds to an unassisted handover at 60 seconds. Equality is included, lifting the count from sixteen to seventeen.
```check
same(16+int(60000<=60000),17)
```
:::
::::

:::: exercise A missing success {#ex-7-2} ★★
In a fresh copy of complete build B remove booking 1 and evaluate B2. Can its restoration rescue R1?
::: solution
Seventeen timely responses remain. Even a timely missing response would bring the count to eighteen, below nineteen. Reject on R1 while noting that evidence is incomplete.
```check
same(18-1+1,18)
```
:::
::::

:::: exercise A duplicate source row {#ex-7-3} ★★★
Two rows for booking 17 disagree about review. A dictionary keeps the last. Propose an ingestion rule and show how this could reverse the decision.
::: solution nocheck
Collect rows by booking before summarising, flag repeated IDs and reconcile against signed event logs. Until then mark 17 unresolved. Choosing the direct row gives seventeen successes, choosing the supervised one gives sixteen. Row order must not determine acceptance.
:::
::::

## Check yourself {#quiz}

```quiz
? Which draft tightens timing?
- [x] B2
- [ ] B1
- [ ] Neither
> B2 lowers the limit by 200 ms.

? What should happen with complete B under B1?
- [ ] Reject for R4
- [ ] Require twenty timely messages
- [x] Accept the scripted pilot
> It reaches both thresholds with no observed forbidden event.

? Why retain a completeness flag after rejecting?
- [ ] To hide a defect
- [x] To distinguish known faults from untested obligations
- [ ] To alter R1
> A failure can coexist with a gap in evidence.
```
