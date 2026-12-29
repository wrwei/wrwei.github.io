---
title: Can high availability hide unmet demand?
part: 1
minutes: 55
needs: Weighted averages and the fleet in Module 1
lead: Three of four guides work during the busiest hour. All four work during a quiet afternoon. Calculate the service visitors actually receive.
goals:
  - Define a denominator in unit-hours
  - Calculate fulfilment from requests at the time of demand
  - Locate a binding constraint by changing one resource
---

## Count time and people separately {#window}

Suppose the museum has now cleared a fourth guide for use after the handover checks. One tour departs each hour for five hours. Each guide serves at most one visitor on a departure and is ready for the next hour unless recorded down. No reservations carry forward. The desk can process at most four loans per departure. These assumptions let us examine missed demand without a queueing model.

Use all scheduled unit-hours in the denominator, including planned maintenance. With $N$ units over $T$ equal one-hour periods and $u_t$ usable units in period $t$, observed availability is $\sum_t u_t/(NT)$. If $d_t$ people request a guide and the desk limit is $b$, the number served is $s_t=\min(d_t,u_t,b)$. **Fulfilment** divides total served by total requests when demand is positive.

## Move one outage {#compare}

::: compute Put maintenance in two possible hours
```python
demand = [4,3,1,1,1]

def report(usable, desk):
    assert len(usable) == len(demand)
    served = [min(want,up,desk) for want,up in zip(demand,usable)]
    missed = [d-s for d,s in zip(demand,served)]
    return sum(usable), sum(served), missed

peak = [3,4,4,4,4]
quiet = [4,4,4,4,3]
for desk in (4,3):
    print(report(peak,desk))
    print(report(quiet,desk))
```
```output
(19, 9, [1, 0, 0, 0, 0])
(19, 10, [0, 0, 0, 0, 0])
(19, 9, [1, 0, 0, 0, 0])
(19, 9, [1, 0, 0, 0, 0])
```
Both plans deliver 19 usable unit-hours out of 20. At desk capacity four the maintenance move changes service from nine to ten visitors. With a desk capacity of three the move gains nothing. The fourth working guide then waits for a loan the desk cannot issue.
:::

## What data are missing? {#limits}

A log of successful loans hides people turned away. Count requests at arrival, record the binding resource and avoid counting a second enquiry as a new visitor. For visitors who wait until the next tour, preserve the arrival cohort and measure delay. A shift total cannot tell whether the original departure was missed.

## Exercises {#exercises}

:::: exercise Reconstruct the fractions {#ex-2-1} ★
Compute availability and fulfilment for the peak outage and desk capacity four.
::: solution
Availability is $19/20=95\%$. Fulfilment is $9/10=90\%$. Their denominators measure different things.
```check
same(19/20,0.95)
```
:::
::::

:::: exercise Average the hours? {#ex-2-2} ★★
Take the simple average of the five hourly fulfilment fractions in that case. Why does it differ?
::: solution nocheck
The rates are $3/4,1,1,1,1$. Their mean is 95%. A quiet hour with one request has as much weight as the first hour with four.
:::
::::

:::: exercise One loan lasts longer {#ex-2-3} ★★★
In the quiet-outage plan, two of the four guides issued at departure one return after departure two. What happens at departure two with desk capacity four?
::: solution nocheck
All four units can be technically healthy, yet only two are free for three requests. Track outstanding loans separately from equipment faults.
:::
::::

## Check yourself {#quiz}

```quiz
? What is one unit-hour?
- [ ] One issued ticket
- [ ] One technician’s shift
- [x] One unit scheduled for one hour
> It measures equipment exposure to scheduled service.

? Which request log reveals unmet demand?
- [ ] Successful issues alone
- [x] All arrivals including refusals
- [ ] The repair queue alone
> A refusal leaves no successful loan.

? What limits the first departure with four usable guides and a desk limit of three?
- [x] The desk
- [ ] A shortage of requests
- [ ] Too few working guides
> The smallest limit is three.
```
