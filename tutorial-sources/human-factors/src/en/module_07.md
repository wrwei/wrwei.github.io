---
title: Project — decide whether to open the kiosk
part: 3
minutes: 75
needs: The task plan, display test and trial method from Modules 1–6
lead: A trial report says that most visitors finished. Reconstruct each handover, apply three independent acceptance rules and decide what to test next.
goals:
  - Trace an observation to an explicit rule
  - Detect misleading success messages independently of completion
  - Plan a follow-up for users who needed assistance
---

## Agree the rules before looking at outcomes {#rules}

A six-person pilot includes two groups of three. The groups use the usual controls or the alternative from [Module 5](module_05_EN.html). Each person makes one attempt. In this trial a handled exception counts as a correct outcome if the reader understands who holds the book and what to do next. That tests recovery as well as ordinary completion.

| Rule | Observable condition |
| --- | --- |
| R1 | A “cleared” message always has a matching cleared loan |
| R2 | At least two of three in each group explain the correct outcome within 60 seconds without requesting help |
| R3 | Every request for help is accepted within ten seconds |

These are illustrative pilot gates. Passing them permits a further trial under the local plan. It gives no population guarantee. R1 is checked against the catalogue at display time, R2 by an observer at the end, R3 by matching two time stamps. Keep a record of each even when another rule fails.

## Audit the pilot {#records}

Each row contains trial ID, route, actual and displayed state, seconds to report, a correct-understanding flag and seconds until help was accepted. A final `None` means no help was requested. Use `float('inf')` when observation through the deadline confirms that nobody took the request.

::: compute Keep the evidence behind each verdict
```python
rows = [
    (1,'usual','cleared','cleared',38,True,None),
    (2,'usual','pending','cleared',18,False,None),
    (3,'usual','rejected','rejected',45,True,None),
    (4,'audio','cleared','cleared',60,True,None),
    (5,'audio','pending','pending',44,True,12),
    (6,'audio','cleared','cleared',49,True,8)
]

def assess(records):
    assert len({r[0] for r in records}) == len(records) == 6
    independent = {'usual':[], 'audio':[]}
    misleading, late = [], []
    for i,route,actual,shown,t,correct,wait in records:
        if shown == 'cleared' and actual != 'cleared':
            misleading.append(i)
        if correct and t <= 60 and wait is None:
            independent[route].append(i)
        if wait is not None and wait > 10:
            late.append(i)
    assert all(sum(r[1] == k for r in records) == 3 for k in independent)
    passes = not misleading and not late and min(map(len,independent.values())) >= 2
    return misleading, independent, late, passes

print(assess(rows))
assert assess(rows)[3] is False

# Test the rules on hypothetical observations.
control = rows.copy()
control[1] = (2,'usual','pending','pending',18,True,None)
control[4] = (5,'audio','pending','pending',44,True,None)
control[5] = (*control[5][:-1],10)
assert assess(control)[3]
control[5] = (*control[5][:-1],float('inf'))
assert not assess(control)[3]
```
```output
([2], {'usual': [1, 3], 'audio': [4]}, [5], False)
```
Trial 2 violates R1. Trials 1 and 3 pass R2 for the usual controls. Only trial 4 qualifies on the audio route. Trial 5 violates R3. Trial 6 received timely help but still required assistance. Five people explained the outcome correctly, yet every gate failed.
:::

## Deliver a decision with limits {#review}

Hold the opening. Reproduce a delayed catalogue reply and ensure the screen stays pending. Observe how people find the audio option before assuming a training problem. Replay the two help requests with actual staff locations. Submit the trace, proposed design changes, a fresh six-person trial plan and one case that would make you revise the recommendation.

## Exercises {#exercises}

:::: exercise Boundary seconds {#ex-7-1} ★
Would trial 4 qualify at 61 seconds?
::: solution nocheck
No. Exactly 60 qualifies. At 61 the audio group would have no qualifying trial.
:::
::::

:::: exercise Fix only the queue {#ex-7-2} ★★
Reduce the delay for trial 5 to nine seconds. What changes?
::: solution nocheck
R3 passes. R1 and R2 still fail because the message in trial 2 is unchanged and trial 5 still needs assistance.
:::
::::

:::: exercise Missing evidence {#ex-7-3} ★★★
The help logger failed during trial 6. Can the missing wait be converted to `None`?
::: solution nocheck
That would turn missing evidence into a claim of independence. Record an unknown state. Seek a separate observation or repeat the trial under a declared rule before accepting a pass.
:::
::::

## Check yourself {#quiz}

```quiz
? Which observation tests R1?
- [ ] Average service time
- [x] The actual loan state when “cleared” appears
- [ ] Number of participants
> Compare states at the same instant.

? How many unaided successes occurred?
- [x] Three
- [ ] Five
- [ ] Six
> Trials 1, 3 and 4 meet every condition.

? What does a later clean pilot justify under this plan?
- [ ] Assume all visitors can use it
- [ ] Remove the help route
- [x] Proceed to a further trial
> Pilot scope limits the claim.
```
