---
title: Would the test catch a bad release?
part: 2
minutes: 55
needs: Review states, R2 and R3 from Modules 2 and 3
lead: Every normal collection passes, yet a permission arriving just after referral can open the bay. Design a test that would expose the error.
goals:
  - Map requirements to appropriate verification methods
  - Identify event orderings and boundary cases
  - Assess a test suite using deliberately faulty traces
---

## Separate two questions {#methods}

**Verification** asks whether the delivered service meets the stated requirements. **Validation** asks whether the service meets the users' real needs in the intended setting. A filmed REFER message can count towards R1 while a first-time visitor still cannot find the help desk. Run a timed test for the former and observe visitors following the directions for the latter.

| Method | Evidence for the case | Remaining doubt |
| --- | --- | --- |
| Inspection | Review the displayed wording and bay labels | Can a visitor follow it? |
| Analysis | Enumerate permitted transitions in the model | Is the implemented order the same? |
| Demonstration | A clerk completes a supervised recovery | How often does it work? |
| Test | Inject a late permit and record the command output | Which timing cases were missed? |

## Define the expected observation first {#protocol}

Use a simulated actuator so the test can concentrate on command order. Assume every event is visible, the booking ID is fixed and the log orders simultaneous events according to a specified priority. For this pilot the timeout occurs 1,800 ms after card registration and wins ties with permission. Inject at 1,799, 1,800 and 1,801 ms in separate runs. Expect a normal permit in the first run. In the other two, look for entry to review before processing the permission.

An **oracle** decides whether observations satisfy a rule. Check R3 from the review event to the resolution event. Check R2 against distinct confirmed handovers across the entire booking. Use ordered logs with exact duplicates removed and conflicting records resolved. In the sample logs, `late` is an incoming permission and `auto` is an outgoing automatic release command. Only the latter can violate R3. Treat other questions such as whether review was entered on time as separate checks.

::: compute Challenge the oracle with faults that look harmless
```python
def violations(events):
    review = False
    handovers = set()
    failed = set()
    for event in events.split():
        if event == 'review':
            review = True
        elif event == 'resolved':
            review = False
        elif event == 'auto' and review:
            failed.add('R3')
        elif event.startswith('hand-'):
            handovers.add(event)
    if len(handovers) > 1:
        failed.add('R2')
    return sorted(failed)

for log in ['auto hand-1', 'review late resolved hand-1',
            'review late auto resolved hand-1', 'auto hand-1 hand-2',
            'review auto resolved hand-1 hand-2']:
    print(violations(log))
assert violations('review auto resolved') == ['R3']
```
```output
[]
[]
['R3']
['R2']
['R2', 'R3']
```
The function reports violations in the observed events. A clean prefix alone cannot establish compliance over a booking’s lifetime. The third trace ends with one handover but contains a forbidden automatic command. Counting only final handovers misses it. The fourth has a different fault. The fifth should trigger both findings, so avoid returning as soon as the first rule fails.
:::

## Record what the oracle cannot see {#scope}

Remove the review event from a bad log. The same command now escapes the R3 check. Add an independent channel observing timeout inputs and review indications, reconcile event counts and mark incomplete logs inconclusive. Distinguish a failing product from a failing experiment before making an acceptance decision.

## Exercises {#exercises}

:::: exercise A boundary value {#ex-5-1} ★
A permit arrives at exactly 1,800 ms. Which event takes priority? Does the remaining display budget vanish?
::: solution
Timeout takes priority. The service has 200 ms to show a complete referral within R1's target, assuming the same start time.
```check
same(2000-1800,200)
```
:::
::::

:::: exercise A misleading pass {#ex-5-2} ★★
What does the oracle say about `review late` and what does that leave unresolved?
::: solution nocheck
It reports no R2 or R3 violation. No automatic command occurred and there are no handovers. The trace gives no evidence that review ever ended. Add a separate recovery objective and an observation interval.
:::
::::

:::: exercise An oracle that checks the last state {#ex-5-3} ★★★
A colleague flags an automatic command only when the log ends in review. Give two traces with the same final state that distinguish the correct and faulty checks.
::: solution nocheck
Compare `review resolved` with `review auto resolved`. Both finish outside review. The faulty check clears both. The event-by-event rule flags the second because the command occurred before resolution.
:::
::::

## Check yourself {#quiz}

```quiz
? Which activity directly probes validation?
- [ ] Counting log lines
- [ ] Checking a timer register
- [x] Watching a visitor follow REFER
> The visitor's outcome tests the intended use.

? Which observation matters to R3?
- [ ] Only total handovers
- [x] Command order relative to review
- [ ] The number of bays
> R3 applies within an interval.

? What should a missing observation produce?
- [x] An inconclusive result pending investigation
- [ ] Automatic acceptance
- [ ] A new booking
> A gap in the log can hide a violation.
```
