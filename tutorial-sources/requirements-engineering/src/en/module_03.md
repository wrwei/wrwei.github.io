---
title: Write one testable obligation at a time
part: 2
minutes: 50
needs: The collection states in Module 2
lead: “Make it quick and never lose a kit” sounds clear until a fast refusal leaves a student stranded. Divide the sentence into obligations with separate evidence.
goals:
  - Define a trigger, population, response and limit
  - Distinguish behaviour, performance and constraints
  - Construct counterexamples to incomplete wording
---

## Give the observer a dictionary {#vocabulary}

A **requirement** here is an agreed, checkable obligation on the collection service. The teaching pilot includes only valid, assigned bookings presented by card at a staffed site. Each starts one attempt. Start timing at the reader's first registration of that presentation. Stop when the first complete, valid direction becomes visible at the kiosk. Record both events on a common millisecond clock. A request that fails to register must be logged separately as a failure to enter the service and investigated before sign-off.

The message READY identifies the assigned bay and permits collection. REFER points to the staffed desk and puts the attempt in review. A blank, a spinner and an internal reply are none of these. For this exercise use whole milliseconds with negligible measurement error. The student and clerk propose 2,000 ms as a trial target. To cover immediate problems as well as timeouts, add a transition from Waiting to Review when the service detects a problem and refers the student. Whether the target meets the student’s need remains a validation question.

## Split the claims {#obligations}

| ID | Draft obligation on the service | Reason |
| --- | --- | --- |
| R1 | In each agreed 20-attempt batch, display READY or REFER within 2,000 ms for at least 19 attempts | N1, prompt direction |
| R2 | For each booking, record at most one confirmed handover over its lifetime | N2, accountability |
| R3 | From entry to review until supervised resolution, issue no automatic release command for that booking | N3, supervised recovery |

R1 is a performance requirement. R2 and R3 restrict behaviour. Use of a particular existing card reader would be a design constraint if the sponsor mandated it. Record that decision separately from the student's need. For R2, count distinct confirmed transactions after removing exact log replays. Keep a separate check against physical handovers.

::: compute Try to satisfy one draft while defeating another
```python
def inspect(message, elapsed, confirmations, review_events):
    timely = message in {'READY', 'REFER'} and 0 <= elapsed <= 2000
    single = len(set(confirmations)) <= 1
    supervised = 'auto' not in review_events
    return timely, single, supervised

cases = [
    ('READY', 2000, ['h1','h1'], []),
    ('REFER', 800, [], ['auto']),
    ('READY', 700, ['h2','h3'], []),
    ('SPINNER', 5000, [], [])
]
for case in cases:
    print(inspect(*case))
assert inspect('REFER', 900, [], []) == (True, True, True)
```
```output
(True, True, True)
(True, True, False)
(True, False, True)
(False, True, True)
```
The first column gives one contribution to R1. It cannot decide the whole batch. The last case shows only a spinner throughout the 5,000 ms observation window. A spinner followed by a timely valid direction would count as a success. The second case violates R3 despite a fast referral. Assume the observer checked the message contents and tagged events occurring in review. The code cannot infer either from timing alone.
:::

## Challenge the whole set {#gap}

Imagine all twenty attempts receive REFER at once, all kits stay locked and no handover is recorded. Each draft can pass. Ask the lecturer for a minimum successful collection outcome and the clerk for a referral workload limit. Carry this gap into the [acceptance review](module_07_EN.html).

## Exercises {#exercises}

:::: exercise Find the stop event {#ex-3-1} ★
An internal decision arrives at 300 ms. The complete READY message appears at 2,010 ms. Does this contribute a success?
::: solution
No. The observed stop is the visible message, ten milliseconds over the limit. The earlier decision helps locate the delay.
```check
same(2010-2000,10)
```
:::
::::

:::: exercise One identity, two log lines {#ex-3-2} ★★
Two records share a transaction ID but disagree on kit serial. Can the set of confirmation IDs establish R2?
::: solution nocheck
No. The set loses the discrepancy. Compare the full records before deduplication, flag the conflict and reconcile custody. The lab assumes equal IDs stand for exact replays.
:::
::::

:::: exercise A stronger but wrong rewrite {#ex-3-3} ★★★
Replace “at most one” with “exactly one” in R2. Find a legitimate trace that now fails and repair the wording.
::: solution nocheck
A timeout followed by finding the kit secured ends in cancellation with zero handovers. Retain the upper bound for every booking. Add a separate obligation for each completed issue to have one matching confirmation.
:::
::::

## Check yourself {#quiz}

```quiz
? What satisfies the response definition?
- [ ] A spinner
- [ ] A server timestamp
- [x] A complete REFER directing the student to the desk
> The student must see a usable instruction.

? Which requirement forbids an automatic release in review?
- [x] R3
- [ ] R2
- [ ] R1
> It applies from review entry to supervised resolution.

? What remains possible under all three drafts?
- [ ] Two different confirmed handovers for a booking
- [x] Twenty quick referrals
- [ ] An automatic release during review
> No minimum number of collections appears yet.
```
