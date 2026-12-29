---
title: When has service recovered?
part: 2
minutes: 55
needs: Counting admissions in Module 4 and sums over time
lead: The first interval at the target level is followed by another dip. Two reports claim different recovery times for the same incident. Reconstruct both and measure the loss.
goals:
  - Choose a reference service and a time horizon
  - Distinguish crossing a threshold from staying above it
  - Compare shortfall, minimum service and recovery time
---

## What must keep working? {#reference}

The festival office wants to sustain entry through a disruption, restore it afterwards and learn what to change before the next event. Use admissions completed across all operators as the outcome. Count six consecutive ten-minute intervals from the onset. Each brings 100 new visitors who must enter within that interval. There is no carry-over in this measure. The agreed baseline is 100 admissions per interval.

Plan A admits 40, 80, 60, 100, 100 and 100. Plan B admits 60, 70, 80, 90, 100 and 100. With target 80, A reaches it in interval two but falls below it in interval three. Record time at the **end** of the first qualifying interval. For sustained recovery require every later observed interval to qualify too. This retrospective test depends on where observation ends.

## Compare the same observations {#records}

::: compute Report both recovery times in minutes
```python
def measures(trace, target):
    good = [v >= target for v in trace]
    first = next((10*(i+1) for i,x in enumerate(good) if x),None)
    sustained = next((10*(i+1) for i in range(len(good))
                      if all(good[i:])),None)
    lost = sum(max(0,100-v) for v in trace)
    return first, sustained, lost, min(trace)

for record in ([40,80,60,100,100,100],[60,70,80,90,100,100]):
    print(measures(record,80))
assert measures([60,70],80)[:2] == (None,None)
```
```output
(20, 40, 120, 40)
(30, 30, 100, 60)
```
A wins on first crossing. B sustains the target ten minutes sooner, loses twenty fewer admissions and maintains a higher minimum. These are separate reasons to prefer a plan. Name the operational requirement before ranking them.
:::

::: widget name=service-recovery
Raise the target to 90. Then lower A’s third interval and compare the first crossing, sustained recovery and loss against a baseline of 100.
:::

## Is the vertical scale a rate? {#units}

Each observation above already counts people. Sum the differences from baseline once. If the graph instead shows people per minute, multiply each rate deficit by its interval length in minutes to obtain lost admissions. A later surplus cannot compensate a visitor who has gone home. Record unmet needs by group too. A total can conceal loss of one accessible route.

## Exercises {#exercises}

:::: exercise First crossing {#ex-5-1} ★
When does B first sustain at least 90?
::: solution
At the end of interval four, minute 40.
```check
same(4*10,40)
```
:::
::::

:::: exercise Same time, different loss {#ex-5-2} ★★
At threshold 90 both plans sustain at minute 40. What are the losses?
::: solution nocheck
A loses $60+20+40=120$ admissions. B loses $40+30+20+10=100$. Changing the target has left the baseline intact.
:::
::::

:::: exercise One more observation {#ex-5-3} ★★★
Append 70 to B. How should the sustained result at target 80 be reported?
::: solution nocheck
No qualifying suffix exists through the new horizon. Report that sustained recovery has not been observed by minute 70. Avoid inferring that it is impossible.
:::
::::

## Check yourself {#quiz}

```quiz
? Which number sets the loss baseline here?
- [ ] 80
- [ ] 10
- [x] 100
> The threshold and the baseline have different roles.

? What can invalidate a sustained result?
- [ ] A higher final count above target
- [x] A later dip below target
- [ ] An earlier interval below target before recovery began
> Every later observed interval must qualify.

? What is the loss unit?
- [x] Admissions
- [ ] Minutes squared
- [ ] Operators
> The data are counts per interval.
```
