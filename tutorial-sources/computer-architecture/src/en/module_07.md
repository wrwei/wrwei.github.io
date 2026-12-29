---
title: Project — explain a matrix scan
part: 3
minutes: 75
needs: Modules 1–6, nested loops and lists
lead: Two programs produce the same checksum. Build an address trace and use it to defend a choice of traversal order.
goals:
  - Verify two traversals against a shared specification
  - Explain miss counts from address arithmetic
  - Test when a performance recommendation stops applying
---

## Write an acceptance test first {#brief}

Store an $n\times n$ image in row-major order, one unsigned byte per pixel, starting at address zero. Pixel $(r,c)$ lives at $rn+c$. Visit every pixel exactly once and compute the sum modulo 256. Compare row-first (columns vary fastest) with column-first (rows vary fastest). Each traversal enumerates the same coordinate pairs, so associativity and commutativity modulo 256 give the same result.

A matching checksum alone is weak evidence. Omitting a zero pixel or reading one address twice in place of another with the same value leaves the sum unchanged. Also compare the sorted trace with the list of required addresses. Test empty and single-pixel images as well as sizes that cross a block boundary.

## Predict before simulating {#predict}

Use the cold direct-mapped cache from Module 5, four sets with four-byte blocks. Count one accumulated addition per pixel, already including a hit in the one-cycle base cost. Add 12 cycles on a miss. Ignore instruction fetch, loop control and output traffic. The two terms in the model have no overlap.

::: example Eight by eight nocheck
Rows consume each block in four consecutive accesses, hence 16 misses. In column 0 the blocks are 0, 2, 4, …, 14. The sets alternate 0 and 2. By the next column only blocks 12 and 14 survive, and the first two reads evict both. The same displacement repeats for columns 1–3 and in the odd sets for columns 4–7. Every column access misses.
:::

## Build an auditable trace {#model}

::: compute Report addresses checked, sum, misses and total cycles
```python
def scan(n, by_column):
    if n < 0:
        raise ValueError("Image size must be nonnegative")
    image = [(3*j+1) % 256 for j in range(n*n)]
    trace = []
    cache = [None] * 4
    misses = total = 0
    for i in range(n):
        for j in range(n):
            addr = j*n+i if by_column else i*n+j
            trace.append(addr)
            block = addr // 4
            slot = block % len(cache)
            if cache[slot] != block:
                misses += 1
                cache[slot] = block
            total = (total + image[addr]) % 256
    assert sorted(trace) == list(range(len(image)))
    assert total == sum(image) % 256
    return len(trace), total, misses, len(trace) + 12*misses

for n in (0, 1, 4, 5, 8):
    print(n, scan(n, False), scan(n, True))
assert scan(8, False)[2] == 16
assert scan(8, True)[2] == 64
```
```output
0 (0, 0, 0, 0) (0, 0, 0, 0)
1 (1, 1, 1, 13) (1, 1, 1, 13)
4 (16, 120, 4, 64) (16, 120, 4, 64)
5 (25, 157, 7, 109) (25, 157, 16, 217)
8 (64, 224, 16, 256) (64, 224, 64, 832)
```
Each cache entry stores the whole block number for clarity. Once the slot is known, a valid bit and the tag suffice to identify a cached block. For $n=4$ the whole image fits and both traversals have four cold misses. For $n=5$ the row stride no longer aligns with block size. The first six column-scan addresses are 0, 5, 10, 15, 20 and 1. Block 5 replaces block 1 in set 1, but block 0 survives in set 0. The read at address 1 hits.
:::

## Defend and challenge your design {#report}

Submit the two traces for $n=8$, a hand calculation for one set, and a graph of predicted cycles as the miss penalty varies from zero to 20. Then replace the direct map with four-way LRU. Keep capacity fixed. Can all eight active blocks of one column survive? Give a counterexample to any claim that more ways always help. Report the model assumptions separately from timings you might collect on real hardware.

## Exercises {#exercises}

:::: exercise Compute the ratio {#ex-7-1} ★
How much faster is the row scan at $n=8$ in this model?
::: solution
The times are $64+16\cdot12=256$ and $64+64\cdot12=832$ cycles. Switching to rows gives $832/256=3.25$.
```check
same((64+64*12)/(64+16*12),3.25)
```
:::
::::

:::: exercise Challenge the recommendation {#ex-7-2} ★★
At $n=8$, can the speedup reach four for finite nonnegative penalty $p$?
::: solution
Four times the row cost exceeds the column cost by $4(64+16p)-(64+64p)=192$ cycles for every such $p$. The ratio approaches four only as penalties grow without bound.
```check
same(4*(64+16*x)-(64+64*x),192)
```
:::
::::

:::: exercise What would keep a column warm? {#ex-7-3} ★★★
Consider the column scan at $n=8$ with fully associative LRU. Compare capacities of four and eight blocks.
::: solution nocheck
Seven other blocks intervene between consecutive uses of a given block in adjacent columns sharing those blocks. Four slots evict it, so 64 misses remain. Eight slots retain every block until its next use, giving eight misses in column 0 and eight in column 4 only. Capacity now explains the gap.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the stride down a column?
- [x] $n$ bytes
- [ ] One bit
- [ ] $n^2$ bytes
> Adjacent rows begin one row length apart.

? Which test detects an omitted zero pixel?
- [ ] Final carry alone
- [x] Sorted address comparison
- [ ] Final sum alone
> It checks multiplicities independent of data.

? At $n=8$, what if the miss penalty is zero?
- [ ] The column scan doubles in cost
- [ ] The traces become equal
- [x] The modelled times tie
> The common base cost is all that remains.
```
