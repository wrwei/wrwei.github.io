---
title: Is 296 milliseconds fast enough?
part: 2
minutes: 55
needs: Intervals, inequalities and the timing requirement
lead: Two reviewers see the same 296 ms recording. One signs off. The other asks how finely the camera resolves time.
goals:
  - Translate an end-to-end limit into a test
  - Propagate bounded timestamp errors
  - Separate a failure from an inconclusive reading
---

## One recording, two events {#clock}

For T1 record the desk and the entire board on a common time base. Mark the physical tap and the first instant at which the full correct line is visible. An acknowledgement may precede drawing. A partial line is too early. Record the expected line and the observation window so an absent caption cannot quietly disappear from the sample.

For an intentional reprise, the same words may already be visible before the tap. Use a view that shows a new line being added and link that addition to the tap. When the observer cannot distinguish the new rendering from the old one, leave its onset unresolved. A continuous, valid view through the deadline with no required addition can establish a miss. A gap in the recording cannot do that on its own.

Suppose each event time differs from its mark by at most $e$ ms, including all relevant errors. For marked duration $d$, the true duration is in $[d-2e,d+2e]$ for our readings. One endpoint can move early while the other moves late. This worst-case bound uses no independence assumption. A common additive clock offset alone would cancel.

## Three verdicts {#decision}

For a limit of 300 ms, pass the observed cue if its upper bound is at most 300. Fail if its lower bound exceeds 300. Otherwise record an open question. With $d=296$ and $e=3$, the true duration could be 290 or 302. Either a pass or a failure would overstate the evidence.

::: compute Check both edges of the uncertain region
```python
def classify(d, e):
    low, high = d - 2*e, d + 2*e
    verdict = 'pass' if high <= 300 else 'fail' if low > 300 else 'open'
    return low, high, verdict

for d in [294, 296, 306, 307]:
    print(d, *classify(d, 3))

assert classify(300, 0)[2] == 'pass'
assert classify(296, 2)[2] == 'pass'
```
```output
294 288 300 pass
296 290 302 open
306 300 312 open
307 301 313 fail
```
At 306 the lower endpoint is exactly 300. It still permits compliance. At 307 every possible value exceeds the limit. A second recording with better resolution must justify its new error bound and document whether it captured the same event.
:::

::: widget name=caption-window
Hold the mark at 296 ms. What is the largest endpoint error that still allows a pass? Then move the mark across the limit.
:::

## An analytical cross-check {#budget}

Suppose desk, relay and drawing take at most 45, 85 and 150 ms in sequence. That leaves 20 ms for all uncovered delays. A queue with a 30 ms upper bound makes the sum 310 ms. It defeats this particular proof of compliance. The separate worst cases may never coincide, so the sum alone cannot establish an actual failure.

## Exercises {#exercises}

:::: exercise Unequal bounds {#ex-4-1} ★
The tap mark can err by 1 ms and the frame mark by 4 ms. Judge 295 ms.
::: solution
Add the absolute bounds. The interval is $[290,300]$, so this observation passes.
```check
same(295+1+4,300)
```
:::
::::

:::: exercise Design the measurement {#ex-4-2} ★★
At 296 ms what equal endpoint bound suffices? Can one use the sample standard deviation as that bound?
::: solution
Solve $296+2e\le300$, giving $e\le2$. A standard deviation describes spread and does not bound every error. Justify the bound from the measurement process.
```check
same((300-296)//2,2)
```
:::
::::

:::: exercise Missing frame {#ex-4-3} ★★★
A correct line is first seen at 330 ms but the recording has a gap from 270 to 329 ms. Can this run show a failure?
::: solution nocheck
The onset may lie in the gap on either side of 300. Keep the damaged record, flag the gap and repeat with continuous capture. A bound on the timestamps of the surviving frames cannot locate the missing transition.
:::
::::

## Check yourself {#quiz}

```quiz
? What ends T1?
- [ ] Relay acknowledgement
- [x] Full correct line visible
- [ ] First painted character
> The requirement concerns the audience-facing result.

? Which interval proves a miss?
- [x] 301 to 305
- [ ] 300 to 304
- [ ] 298 to 300
> Every possible duration must exceed 300.

? A conservative sum exceeds the limit. What follows?
- [ ] A measured failure
- [ ] A guaranteed pass
- [x] That sum cannot prove compliance
> Upper bounds need not be attained together.
```
