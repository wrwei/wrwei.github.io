---
title: Can a lightly used link still miss its budget?
part: 2
minutes: 55
needs: Timing paths, fractions and conversions between bytes and bits
lead: A data link is idle most of the minute, but the registry sends replies to six kiosks together. Replace a reassuring average with a bound on the last reply.
goals:
  - Build a traffic budget including transmission overhead
  - Calculate queueing and service time for a burst
  - Insert a link budget into the right timing branch
---

## Account for what crosses the wire {#ledger}

Suppose a single outgoing link from the registry serves several kiosks. Each booking reply carries 900 bytes of application data plus 100 bytes of framing in this example. Each byte is eight bits. The effective serial bit rate is 80,000 bits per second. Assume no loss, no other traffic, no additional gaps and one complete reply sent at a time. Requests use a separate path.

For total frame length $L$ bytes and rate $R$ bits per second, the transmission time is $s=8L/R$ seconds. Here $s=0.1$ seconds. Six replies every minute use only $6s/60=0.01$ of available time. If all six are ready together on an idle link, the last waits for five transmissions and completes after six. The average load says nothing about that order.

## Track the last bit {#queue}

In arrival order let $a_i$ be the instant a reply is ready and $f_i$ its last-bit departure. A waiting frame cannot start until the previous one has finished. Thus $f_i=\max(a_i,f_{i-1})+s$ with an idle link at time zero. Simultaneous replies follow kiosk ID order. In the lab, each frame corresponds to a separate card presentation. The first two traces compare six simultaneous and six staggered presentations. The third has four presentations. Times are measured in milliseconds from the first reply becoming ready.

::: compute Measure each frame from readiness to departure
```python
from fractions import Fraction

def delays(arrivals, size=1000, rate=80000):
    assert arrivals == sorted(arrivals) and min(arrivals) >= 0
    tx = Fraction(8*size*1000, rate)
    free, result = 0, []
    for t in arrivals:
        free = max(free, t) + tx
        result.append(free-t)
    return result

for times in [[0]*6, [0,200,400,600,800,1000], [0,0,150,600]]:
    link = delays(times)
    print([float(x) for x in link], 'B', float(750 + max(link)))
assert max(delays([0]*6)) == 600
```
```output
[100.0, 200.0, 300.0, 400.0, 500.0, 600.0] B 1350.0
[100.0, 100.0, 100.0, 100.0, 100.0, 100.0] B 850.0
[100.0, 200.0, 150.0, 100.0] B 950.0
```
The printed values include both waiting and transmission. Add 750 ms for all other work in B, including requests, processing and propagation. The simultaneous burst gives $B=1350$ ms. In the spread case $B=850$ ms. A quiet gap in the third case lets the queue empty and the fourth reply takes only 100 ms.
:::

## Replace the component estimate {#allocate}

Module 4 allowed 1,050 ms for all of B. Subtracting the fixed 750 leaves 300 ms, enough for three simultaneous replies on an initially idle link. The fourth breaks the allocation even if the service still responds normally. The sixth gives a planned decision at 1,650 ms, too late to beat the 1,600 ms cutoff. Recalculate the branch using the actual link term. Adding it again to the original 1,050 would count the same provision twice.

The distinction changes the remedy. Shortening the C check cannot clear this queue. Consider a faster link, a smaller frame or a limit on simultaneous requests. If requests wait before registration, include that delay when assessing the student's experience.

## Exercises {#exercises}

:::: exercise An omitted header {#ex-5-1} ★
Ignoring the 100 framing bytes, how much would the last completion time be understated in a six-frame burst?
::: solution
Each omitted header costs ten milliseconds. Six sequential headers account for 60 ms, enough to change a near-boundary decision.
```check
same(6*8*100*1000/80000,60)
```
:::
::::

:::: exercise An interrupted burst {#ex-5-2} ★★
Frames become ready at 0, 40 and 220 ms. Find their completion times and the largest delay from readiness.
::: solution
The first finishes at 100 and the second at 200. The third finds an idle link, finishing at 320. The delays are 100, 160 and 100 ms. The second frame waits longest.
```check
same(max(100,200-40,320-220),160)
```
:::
::::

:::: exercise A minimum link rate {#ex-5-3} ★★★
Find the lowest rate that fits six simultaneous replies into the 300 ms link allocation. What assumption would a seventh frame in progress invalidate?
::: solution
Divide 48,000 bits by 0.3 seconds to obtain 160,000 bits per second. This uses the whole allocation. An in-progress frame violates the initially idle assumption, so reserve its remaining transmission time or control competing traffic.
```check
same(48000*1000/300,160000)
```
:::
::::

## Check yourself {#quiz}

```quiz
? How much time does a full frame occupy?
- [x] 100 ms
- [ ] 90 ms
- [ ] 10 ms
> Both payload and framing cross the link.

? What reduces the last delay at the same bit rate?
- [ ] A longer header
- [ ] More simultaneous frames
- [x] Spreading readiness times
> An idle gap can clear the queue.

? Where does the outgoing registry link belong?
- [ ] In C only
- [x] Within the B budget
- [ ] After display
> The booking reply is needed at the join.
```
