---
title: When yesterday’s queue drives today’s shift
part: 2
minutes: 55
needs: Stock balances from Module 3
lead: The workshop keeps correcting a backlog that has already gone. Compare a live count with a report that arrives one shift late.
goals:
  - Identify balancing and reinforcing effects
  - Step through a delayed feedback rule
  - Distinguish a bounded oscillation from convergence
---

## Close the causal chain {#loop}

More returns awaiting inspection lead the supervisor to schedule more work. More completed inspections reduce that queue, other things equal. The closed path has one negative link and tends to oppose a change. A different path can reinforce it. A larger queue prompts more progress enquiries, which occupy technicians, reduce completions and increase the queue further. These arrows express hypotheses. Time the interruptions to test the second path.

## Write down the order of events {#rule}

Consider only the first loop in a larger workshop. Four returns arrive each shift, before service. Let $q_t$ be the backlog just before arrivals. The target is four. For the two traces below, start with $q_{-1}=q_0=8$. For longer delays initialise every earlier report used by the rule to the same starting count. At shift $t$ read a report $d$ shifts old, choose capacity $c_t$ between zero and eight and inspect up to that many available kits.

$$
c_t=\min(8,\max(0,4+g(q_{t-d}-4))),\qquad
q_{t+1}=\max(0,q_t+4-c_t).
$$

The first four in the capacity rule cover expected arrivals. The second four is the desired stock. Gain $g$ tells us how many extra inspection slots to schedule per excess kit. With fresh data, unit gain and no clipping, the excess disappears after one shift. With delay one the next roster again responds to eight, even though the new backlog is already four.

::: compute Compare two reports over six shifts
```python
def trace(delay, gain, shifts, start=8):
    assert delay >= 0 and shifts >= 0
    queue = [start] * (delay + 1)
    for _ in range(shifts):
        seen = queue[-1-delay]
        slots = min(8, max(0, 4 + gain*(seen-4)))
        queue.append(max(0, queue[-1]+4-slots))
    return queue[delay:]

for lag in (0, 1):
    print(lag, trace(lag, 1, 6))
assert trace(1, 1, 12)[6:] == trace(1, 1, 6)
assert trace(0, 2, 4, start=5) == [5, 3, 5, 3, 5]
assert trace(3, 1, 12)[-1] == 8
```
```output
0 [8, 4, 4, 4, 4, 4, 4]
1 [8, 4, 0, 0, 4, 8, 8]
```
For delay one the pair of consecutive readings returns to (8,8). Since the next value depends only on that pair, the six-shift pattern repeats indefinitely under the same inputs. At the first reading of four, the previous reading is eight, so one more shift brings the count down to zero. A single return to the target cannot establish convergence.
:::

::: widget name=shift-delay
Leave the report one shift late. Start with five kits and change the gain from one to zero, then two. Return to eight kits and vary the report age. Follow the backlog from shift 0 to 12. Find two settings with the same final count but different peaks.
:::

## A test before changing the roster {#diagnose}

Record when the report was measured and when the shift plan became fixed. If a delayed report is the cause, providing a live count should change the second shift even with the same arrivals. If the roster was already frozen, the apparent data improvement leaves an actuation delay. Trace both delays before blaming an individual supervisor.

## Exercises {#exercises}

:::: exercise Read the first roster {#ex-4-1} ★
With unit gain, how many kits enter inspection and how many remain after shift 0?
::: solution
Both reports show eight. Twelve are available after arrivals, eight are inspected and four carry over.
```check
same(8+4-8,4)
```
:::
::::

:::: exercise Remove the response {#ex-4-2} ★★
Predict twelve shifts at zero gain. Is a constant series sufficient evidence of success?
::: solution
Four arrive and four leave each shift. The backlog stays at eight, double the target. Measure deviation from the goal alongside variability.
```check
same(8+12*(4-4),8)
```
:::
::::

:::: exercise An overcorrection without delay {#ex-4-3} ★★★
Use fresh counts and gain two. Start at five. Derive the recurring pattern without simulation.
::: solution
At five the plan gives six slots, leaving three. At three it gives two slots, leaving five. Neither limit binds. Each step negates the deviation, so a live report alone cannot guarantee settling.
```check
same(5+4-6,3)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which link closes the balancing loop?
- [ ] More queries increase interruptions
- [x] More completions reduce backlog
- [ ] A shift lasts one day
> Completions act back on the measured stock.

? With lag one, what does shift 1 read?
- [ ] Zero
- [ ] Four
- [x] Eight
> It sees the reading before shift 0.

? Which observation establishes repetition here with lag one?
- [x] The same ordered pair under unchanged rules and inputs
- [ ] One reading of four
- [ ] A finite maximum so far
> Two consecutive counts specify the state.
```
