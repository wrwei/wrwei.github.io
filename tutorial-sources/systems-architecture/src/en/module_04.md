---
title: Where did the two seconds go?
part: 2
minutes: 55
needs: The join, message contract and elapsed milliseconds
lead: Both checking teams want a full second. The display team needs another 300 ms. Decide whether they can all be right and when the student will see a referral.
goals:
  - Allocate a response budget along serial and parallel paths
  - Separate an internal decision deadline from a visible response limit
  - Estimate margin and identify changes that affect it
---

## Follow a single request {#path}

Use a 2,000 ms visible response target, including equality. This is the time from reader registration to a complete direction on screen. The [requirements course](../requirements-engineering/module_03_EN.html#obligations) requires at least nineteen successes in each batch of twenty attempts. Here the design team aims to keep every attempt within it under a specified load. Component budgets below are assumed upper bounds for that load. They include scheduling and communication. They are not sample averages or percentiles.

| Segment | Budget in ms | Start event |
| --- | --- | --- |
| P | 120 | Registration at reader |
| B | 1,050 | P completes |
| C | 700 | P completes |
| D | 180 | Both replies available |
| M | 300 | Decision committed or timeout |

If B and C start together with independent resources, D waits for the slower one. The normal completion bound before display is $J=P+\max(B,C)+D$. Here $J=1350$ ms and $J+M=1650$ ms. The critical path passes through B. Shortening C by 100 ms does nothing to this bound.

## Protect the fallback path {#cutoff}

This design sets the timeout at 1,600 ms, 200 ms earlier than the original pilot in the requirements course. Even with the longer display budget here, a timeout leaves 100 ms of visible response margin. A decision must commit strictly earlier to win. At equality the kiosk commits REFER, ignores the normal result and starts M. We assume the timeout can run even if a check hangs and all display work after the cutoff fits in M. A timer queued behind a blocked decision would break this argument.

::: compute Compare the critical path with the fallback
```python
def budget(booking, bay, parallel=True, display=300):
    checks = max(booking, bay) if parallel else booking + bay
    decision = 120 + checks + 180
    route = 'normal' if decision < 1600 else 'refer'
    visible = min(decision, 1600) + display
    return decision, route, visible, 2000-visible

for b, c, overlap in [(1050,700,True), (1050,600,True),
                      (1050,700,False), (1299,700,True), (1300,700,True)]:
    print(budget(b, c, overlap))
assert budget(1300, 700, display=401)[-1] == -1
```
```output
(1350, 'normal', 1650, 350)
(1350, 'normal', 1650, 350)
(2050, 'refer', 1900, 100)
(1599, 'normal', 1899, 101)
(1600, 'refer', 1900, 100)
```
These runs set durations equal to budgets and assume both checks would approve. With serial checks the normal decision would take 2,050 ms. The timeout still displays a direction in 1,900 ms, but the student now needs assistance. If budgets are upper bounds, a computed referral means the normal path is no longer guaranteed. Some real attempts may still finish earlier.
:::

::: widget name=direction-budget
Move the booking check from 1,299 to 1,300 ms using the arrow keys for single steps. Then shorten only the bay check in 50 ms steps. Increase display time in 25 ms steps until even the referral misses the target.
:::

## Budget the right property {#evidence}

The normal calculation has 350 ms visible margin yet only 249 whole milliseconds can be added to B before losing normal permission. At timeout the visible margin is 100 ms. Ask the display team to measure both rendering paths. If only separate percentile claims are available, capture joint traces before predicting the fraction of timely directions.

## Exercises {#exercises}

:::: exercise Which branch matters? {#ex-4-1} ★
B takes 900 ms and C takes 1,100 ms. Calculate the normal decision and complete display times.
::: solution
C governs the join. Add 120 and 180 to 1,100 to obtain 1,400 ms. Display completes at 1,700 ms.
```check
same(120+max(900,1100)+180+300,1700)
```
:::
::::

:::: exercise Reserve the worst case {#ex-4-2} ★★
The fallback display now requires 440 ms. What is the latest acceptable timeout for the visible target?
::: solution
Subtract 440 from 2,000 to get 1,560 ms. The normal decision must finish strictly before this new cutoff. Reserve additional time if timer dispatch is outside the 440 ms.
```check
same(2000-440,1560)
```
:::
::::

:::: exercise Two reassuring percentiles {#ex-4-3} ★★★
In twenty attempts each check individually exceeds its budget only once. Can the parallel pair exceed the larger budget twice?
::: solution
Yes. Let B take 1,400 ms on attempt 1 and C take 1,400 ms on attempt 2, with all other checks within their budgets. The maximum exceeds 1,050 twice. Per-branch results do not locate simultaneous or disjoint misses.
```check
same(len({1}|{2}),2)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What gives the time to both replies when the checks start together?
- [x] Their maximum
- [ ] Their sum
- [ ] Their mean
> D waits for the later reply. If start times differ, compare finish times on the same clock.

? What happens if D would commit at 1,600 ms?
- [ ] Normal approval
- [x] Referral
- [ ] No display
> Timeout wins equality.

? How much display time can the current fallback afford?
- [ ] 300 ms at most
- [ ] 1,600 ms
- [x] 400 ms at most
> The visible limit allows equality at 2,000 ms.
```
