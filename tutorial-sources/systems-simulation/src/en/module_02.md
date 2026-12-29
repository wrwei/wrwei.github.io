---
title: Stock, flow and the clock step
part: 1
minutes: 50
needs: The return trace from Module 1 and unit conversions
lead: Eighteen inspector-minutes of work arrive in ten minutes. A fluid model can estimate the backlog, but a coarse clock can spend capacity before work arrives.
goals:
  - Distinguish a stock from a rate
  - Apply a capacity-limited balance
  - Diagnose an error caused by aggregation
---

## Measure work rather than people {#stock}

One inspection requires three inspector-minutes. A single inspector supplies one inspector-minute per elapsed minute. Let $B$ be unfinished work, including the remainder of any inspection under way. In a step of length $h$ with $n$ new cameras and capacity rate $c$, batch those arrivals at the start. Process $D$ and carry the rest forward.

$$
D=\min(B+3n,ch),\qquad B_{\rm next}=B+3n-D.
$$

Both terms inside the minimum have units of work. With five jobs and a three-minute step, one inspector processes 3 and leaves 12. With no work at all the minimum prevents negative stock. For several inspectors the fluid balance permits splitting work across people, which can overstate what the last person can finish on a single camera.

## Hold the total fixed {#steps}

Compare the recorded arrivals with six students who all arrive at minute 9. Use intervals $[t,t+h)$ for arrivals and find the work remaining at the end of the ten-minute window, before any arrival at minute 10. A step must divide ten minutes exactly.

::: compute Refine the time grid
```python
def work(arrivals, step):
    assert type(step) is int and step > 0 and 10 % step == 0
    assert all(0 <= t < 10 for t in arrivals)
    stock = done = 0
    for t in range(0, 10, step):
        n = sum(t <= a < t + step for a in arrivals)
        stock += 3*n
        processed = min(stock, step)
        done += processed
        stock -= processed
    assert stock + done == 3*len(arrivals)
    return stock

for h in [10, 5, 2, 1]:
    print(h, work([0,1,2,5,5,9], h), work([9]*6, h))
```
```output
10 8 8
5 8 13
2 8 16
1 8 17
```
Both traces give eight units on the coarsest grid. With late arrivals the correct stock is 17, since only one minute of work fits before observation. Conservation holds even in the wrong answer. It cannot tell us when the work became available.
:::

## Choose a defensible step {#choice}

Here a one-minute grid resolves every arrival and the server works at a constant rate between them. For arrivals at fractional times, move to event times or refine again and compare the decision, including peak stock. The same final balance can hide a short overflow. See [Mathematical Modelling](../mathematical-modelling/index.html) for continuous balances.

## Exercises {#exercises}

:::: exercise Check units {#ex-2-1} ★
From an empty desk, two cameras arrive at the start of a four-minute step. What remains with one inspector?
::: solution
Six inspector-minutes arrive and four are processed. Two remain, part of the second camera’s inspection.
```check
same(3*2-4,2)
```
:::
::::

:::: exercise Locate the boundary {#ex-2-2} ★★
A lone arrival occurs at minute 5. With five-minute steps, how much work is done by minute 5 and by minute 10?
::: solution
The first interval excludes 5, so nothing is done. The second includes the arrival and processes all three units, leaving two minutes idle.
```check
same(min(3,5),3)
```
:::
::::

:::: exercise Find a structural error {#ex-2-3} ★★★
Two inspectors face one three-minute inspection at time zero. Compare the fluid and indivisible stocks at minute 2. Would smaller steps fix the difference?
::: solution
Fluid capacity reaches four, leaving zero. A single assigned inspector can process only two, leaving one. Smaller steps still allow both to serve the same job. Track assignments explicitly.
```check
same([max(0,3-2*2),3-2],[0,1])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which is a stock?
- [x] Remaining inspector-minutes
- [ ] Cameras per minute
- [ ] Inspector-minutes per minute
> A stock is measured at an instant.

? Where does a minute 9 arrival land on a ten-minute opening step?
- [ ] Minute 9
- [x] Minute 0
- [ ] Minute 10
> The batch convention moves work to the step start.

? What can conservation alone detect?
- [ ] A wrong tie rule
- [ ] A misspecified arrival law
- [x] Unexplained disappearance of work
> Timing errors can preserve totals.
```
