---
title: Vector lanes and the memory limit
part: 3
minutes: 55
needs: Modules 3–5 and unit conversions
lead: A wider processor can double the number of additions per cycle. Predict whether the memory system can feed it.
goals:
  - Map independent iterations onto vector lanes
  - Calculate useful operations per byte at a chosen boundary
  - Distinguish performance ceilings from attainable rates
---

## Four operations under one instruction {#lanes}

A **single instruction, multiple data** (SIMD) operation applies one operation to several lanes. For ten independent additions at width four, issue three groups. The final mask enables only lanes 0 and 1. The two disabled lanes leave no result and must not read beyond the arrays. If every group costs one vector issue slot, useful lane utilisation is $10/12$.

For `y[i] = a*x[i] + y[i]` with disjoint arrays, each iteration writes only its own element. In a running prefix sum, iteration $i$ reads the result of iteration $i-1$. Grouping those iterations naively can read the old value. Check dependences before counting lanes.

## Two ceilings {#roof}

Count a multiply and an add as two operations even if fused into one instruction. Let $W$ be useful operations, $Q$ bytes crossing the chosen memory boundary, $P$ peak operations per second and $B$ peak bytes per second. Time must be at least $W/P$ and at least $Q/B$. The **arithmetic intensity** $W/Q$ measures useful operations per byte at this boundary. For positive work and traffic, dividing work by the larger time bound gives

$$
W/T\le\min(P,B\,W/Q).
$$

::: example A streaming update nocheck
Assume long aligned arrays of four-byte elements, a register-resident scalar, one read each of x and y and one writeback of y, with no other traffic. Two operations move 12 bytes per element. At 24 GB/s the bandwidth ceiling is 4 billion operations per second. Raising the arithmetic peak from 16 to 32 billion cannot lift this ceiling.
:::

## Reuse a loaded value {#experiment}

::: compute Run several updates before storing
```python
def bounds(n, width, repeats):
    if min(n, width, repeats) < 1:
        raise ValueError("Use at least one element, lane and update")
    groups = (n + width - 1) // width
    ops = n * 2 * repeats
    traffic = n * 12
    rate = min(16, 24 * ops / traffic)
    print(groups, round(n/(width*groups), 3), rate)
    return rate

rates = [bounds(10, 4, r) for r in (1, 3, 5)]
assert rates == [4, 12, 16]
```
```output
3 0.833 4.0
3 0.833 12.0
3 0.833 16
```
The columns give vector groups per pass, lane utilisation and the upper bound in billions of operations per second. Each group loads x and y once, performs all required updates using the latest y, then writes y once. The arithmetic intensity therefore grows from $1/6$ to $3/6$ to $5/6$ operations per byte. The traffic assumption ignores partial cache lines. A dependent chain, masked tails, issue limits or a gap between sustained and peak bandwidth can reduce performance further. The script computes bounds, independent of Python’s execution speed.
:::

## Exercises {#exercises}

:::: exercise Mask a tail {#ex-6-1} ★
Process 17 elements in groups of eight. How many inactive lane slots are there?
::: solution
Three groups supply 24 slots. Only one lane of the third group is active, leaving seven idle.
```check
same(3*8-17,7)
```
:::
::::

:::: exercise Change precision {#ex-6-2} ★★
Double element size with both peak rates fixed. What is the new ceiling for one streaming update?
::: solution
Two operations now move 24 bytes. Multiplying $2/24$ operations per byte by 24 GB/s gives 2 billion operations per second, below the compute peak.
```check
same(24*2/24,2)
```
:::
::::

:::: exercise Diagnose a claim {#ex-6-3} ★★★
A report claims 8 billion operations per second on the original single update with 24 GB/s. What must be checked?
::: solution
At six bytes per operation that would require 48 GB/s. Check whether inputs were already cached, whether stores were counted and whether the reported rate used a different operation convention. At least one stated assumption must change.
```check
same(8*6,48)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which ratio measures arithmetic intensity?
- [ ] Bytes per second
- [x] Operations per byte
- [ ] Cycles per instruction
> It uses traffic at a specified boundary.

? What limits the original streaming update?
- [x] Memory bandwidth
- [ ] Only lane count
- [ ] Only program size
> Its traffic ceiling lies below peak arithmetic rate.

? What does the smaller ceiling guarantee?
- [ ] Perfect overlap
- [x] An upper bound
- [ ] Exact running time
> Other bottlenecks can reduce the achieved rate.
```
