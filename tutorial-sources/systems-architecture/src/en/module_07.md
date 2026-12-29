---
title: Project — defend a six-kiosk design
part: 3
minutes: 85
needs: Function allocation, receiver rules, budgets and degraded routes
lead: Six students present their cards together. A duplicate reply consumes link time even when the receiver ignores it. Choose a design for a witnessed trial and defend its limits.
goals:
  - Integrate physical allocation with timing and message semantics
  - Compare candidate links under the same burst and fault cases
  - Write a decision record with residual risks and verification steps
---

## Agree a release envelope {#brief}

Retain plan K at each kiosk. All six share the registry's outgoing link. Assume all six booking replies are ready simultaneously on an idle link. Each frame occupies 1,000 bytes including overhead. Test both an ordinary burst and one with an exact duplicate of the first reply immediately behind it. For this exercise the registry protocol also carries the attempt identity and suppresses duplicate effects at the receiver. The duplicate still consumes capacity.

| Pilot condition | Pass rule |
| --- | --- |
| Healthy burst, with or without the duplicate | All six stay within B's 1,050 ms allocation and reach normal permission |
| Sixth kiosk receives only a stale bay reply | Kiosk 6 refers, never grants permission, other five proceed normally |
| Every displayed direction | Complete by 2,000 ms including equality |

B includes 750 ms outside the link. C takes 700 ms for a valid observation. The stale case has no matching C result. Keep P at 120 ms, D at 180 ms and M at 300 ms. Checks overlap. The independent timeout commits referral at 1,600 ms. B’s allocation applies even in the stale case. Assume all other inputs would authorise collection and the communication hardware handles the stated load.

## Preserve both service and allocation verdicts {#replay}

Before running the programme, predict the last kiosk's booking delay at 160 kbit/s for six and seven frames. Use decimal kilobits. Assume price increases with rate and choose the lowest listed rate satisfying all three cases. The programme models one burst at a time and records the first usable booking reply per kiosk.

::: compute Replay the same burst at three rates
```python
from fractions import Fraction

def burst(rate, duplicate=False, stale=False):
    order = [1, 2, 3, 4, 5, 6]
    if duplicate:
        order.insert(1, 1)
    first = {}
    for position, kiosk in enumerate(order, 1):
        end = Fraction(position*8000, rate)
        first.setdefault(kiosk, end)
    rows = []
    for kiosk, link in sorted(first.items()):
        booking = 750 + link
        valid = not (stale and kiosk == 6)
        decision = 120 + max(booking, 700) + 180
        normal = valid and decision < 1600
        visible = (decision if normal else 1600) + 300
        rows.append((kiosk, booking, normal, visible))
    expected = {6} if stale else set()
    referrals = {k for k, b, normal, v in rows if not normal}
    within = all(b <= 1050 for _, b, _, _ in rows)
    prompt = all(v <= 2000 for _, _, _, v in rows)
    return (float(rows[-1][1]), sorted(referrals),
            float(rows[-1][3]), within and prompt and referrals == expected)

for rate in [80, 160, 200]:
    for copy, stale in [(False, False), (True, False), (True, True)]:
        print(rate, copy, stale, burst(rate, copy, stale))
assert burst(200, True, True) == (1030, [6], 1900, True)
```
```output
80 False False (1350.0, [6], 1900.0, False)
80 True False (1450.0, [5, 6], 1900.0, False)
80 True True (1450.0, [5, 6], 1900.0, False)
160 False False (1050.0, [], 1650.0, True)
160 True False (1100.0, [], 1700.0, False)
160 True True (1100.0, [6], 1900.0, False)
200 False False (990.0, [], 1590.0, True)
200 True False (1030.0, [], 1630.0, True)
200 True True (1030.0, [6], 1900.0, True)
```
Each result gives the last B duration, referred kiosk IDs, last visible time and combined verdict. At 160 kbit/s the seventh frame pushes B to 1,100 ms. All six can still get ordinary permission, but the allocation fails. At 200 kbit/s seven frames take 280 ms, leaving 20 ms of B margin. The stale case intentionally waits for timeout. A separate command log must confirm that no automatic release follows referral.
:::

## Defend the selected design {#decision}

Advance 200 kbit/s to a witnessed trial for this traffic envelope. The model assumes immediate access to an idle link and no competing traffic. Check the prior frame, actual wire length and independent timer dispatch using synchronised captures. Keep the printed direction under review for power loss. No result here establishes that students actually collect a working kit.

## Submit a review package {#deliver}

Include a functional dependency diagram, physical owners and directed crossings, a versioned reply contract and a table of margins for all nine runs. Add a trace with two competing frames before the burst. Mark the first budget it violates and propose an interface or scheduling change. List the observations needed during [systems integration](../systems-integration/index.html) to distinguish a wrong timer, a queue and an unrecognised reply.

## Exercises {#exercises}

:::: exercise A healthy last kiosk {#ex-7-1} ★
At 200 kbit/s with one duplicate and no stale reply, calculate the last decision and visible response.
::: solution
B takes 1,030 ms and dominates C. The decision completes at 1,330 ms. Another 300 gives 1,630 ms, leaving 370 ms to the visible limit.
```check
same(2000-(120+max(1030,700)+180+300),370)
```
:::
::::

:::: exercise A hidden frame {#ex-7-2} ★★
One other full frame precedes the seven at 200 kbit/s. Which claim fails first?
::: solution
Eight frames need 320 ms. B reaches 1,070 ms, 20 over its allocation. Decision at 1,370 ms still beats the cutoff and display ends at 1,670 ms. A timely display would hide the allocation breach.
```check
same(750+8*8000/200-1050,20)
```
:::
::::

:::: exercise Two competing frames {#ex-7-3} ★★★
Allow two full competing frames before the seven. Keep the 300 ms link budget. Find a sufficient minimum rate and an alternative at 200 kbit/s.
::: solution
Nine frames carry 72,000 bits. Divide by 300 ms to get 240 kbit/s, with no margin. At 200 kbit/s reserve a transmission window free of competing frames, including any residual frame at its start. Verify that the reservation adds no unbudgeted wait before the burst.
```check
same(9*8000/300,240)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why model an ignored duplicate?
- [ ] To issue a second permission
- [x] It still occupies link time
- [ ] It changes the bay sensor
> Suppression occurs after transmission.

? What fails at 160 kbit/s with seven frames and healthy bays?
- [x] B's allocation
- [ ] The visible limit
- [ ] Every normal permission
> A branch can exceed its allocation before the external deadline is lost.

? Which observation tests the stale case beyond the model?
- [ ] Link price
- [ ] Number of labels
- [x] Commands after referral
> A timely message cannot rule out a later erroneous release.
```
