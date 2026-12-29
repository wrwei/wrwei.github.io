---
title: Caches and colliding addresses
part: 2
minutes: 55
needs: Remainders, integer division and Module 3
lead: A loop alternates between two bytes. Why can it miss on every read even when the cache has room for sixteen bytes?
goals:
  - Split a byte address into tag, set and offset
  - Trace direct mapping and replacement within a set
  - Compute mean access time on a stated trace
---

## Pay for a block once {#locality}

A cache holds copies of recently accessed blocks. Reusing the same byte soon is **temporal locality**. Reading its neighbours is **spatial locality**. Fetching a whole block on a miss trades extra traffic now for possible hits later. Here we trace reads only, with an initially empty cache, no prefetching and no overlapping misses.

For byte address $a$ and $B$ bytes per block, division gives block number $b=\lfloor a/B\rfloor$ and offset $a\bmod B$. Assign block $b$ to set $b\bmod S$ in a cache of $S$ sets. Store tag $\lfloor b/S\rfloor$ to distinguish blocks sharing the set. A way is a slot within that set. A hit needs both a valid slot and an equal tag.

## Follow the evictions {#replacement}

::: example Two addresses, one slot nocheck
With four bytes per block and four one-way sets, addresses 1 and 17 mean blocks 0 and 4. Both select set 0, with tags 0 and 1. Each replaces the other. In a two-way cache with two sets, both still select set 0 but fit together. Data capacity stays at 16 bytes. After the first read of each block, every additional miss on this direct-mapped trace is a **conflict miss**. A fully associative cache of the same capacity could have kept both blocks.
:::

::: compute Keep the most recently used tag at the right
```python
def trace(addresses, ways):
    if not isinstance(ways, int) or ways not in (1, 2, 4):
        raise ValueError("The number of ways must divide four")
    sets = [[] for _ in range(4 // ways)]
    result = ''
    for address in addresses:
        tag, index = divmod(address // 4, len(sets))
        row = sets[index]
        if tag in row:
            result += 'H'
            row.remove(tag)
        else:
            result += 'M'
            if len(row) == ways:
                row.pop(0)
        row.append(tag)
    return result

for ways in [1, 2, 4]:
    print(ways, trace([1, 17]*3, ways), trace(range(8), ways))
assert trace([1, 17]*3, 2) == 'MMHHHH'
```
```output
1 MMMMMM MHHHMHHH
2 MMHHHH MHHHMHHH
4 MMHHHH MHHHMHHH
```
Each H marks a hit and each M a miss. Removing the leftmost tag evicts the least recently used (LRU) block in that set. A hit moves the matching tag to the right end. Check the sequential scan by grouping addresses into blocks of four.
:::

::: widget name=cache-pairs
Change the second byte address while alternating eight reads. When can a direct-mapped cache match a fully associative one? The four boxes show the data blocks after the final read.
:::

## Turn misses into cycles {#cost}

If every probe costs $h$ cycles and each miss adds $p$ cycles, $N$ reads with $M$ misses cost $Nh+Mp$. At $h=1,p=12$, six alternating reads of 1 and 17 take 78 cycles with direct mapping and 30 with two ways. Dividing by six gives mean access times of 13 and 5 cycles. More ways might also increase probe time. Recompute both terms before choosing a design.

## Exercises {#exercises}

:::: exercise Decode a byte {#ex-5-1} ★
Find the fields of 29 with four sets and four-byte blocks.
::: solution
Block 7 has offset 1 at this address. Dividing 7 by 4 gives tag 1 and set 3. Recover the address as $(1\cdot4+3)4+1$.
```check
same((1*4+3)*4+1,29)
```
:::
::::

:::: exercise Touch before eviction {#ex-5-2} ★★
In one two-way set visit tags 0, 1, 0, 2, 1. Which tag does 2 evict?
::: solution nocheck
After the hit on 0 the order is 1 then 0 from oldest to newest. Tag 2 evicts 1 and the final access misses.
:::
::::

:::: exercise Pay for associativity {#ex-5-3} ★★★
For the alternating six reads, how slow may a two-way probe become before losing its advantage? Keep the 12-cycle penalty.
::: solution
Solve $6h+24=78$ to obtain 9 cycles. Below 9 it wins, at 9 it ties. This crossover depends on the trace.
```check
same((78-24)/6,9)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which address field changes between byte addresses 0 and 1?
- [ ] Tag
- [ ] Set
- [x] Offset
> Both bytes share a block.

? Which organisation has a single set?
- [ ] Two two-way sets
- [x] Fully associative
- [ ] Four one-way sets
> All four slots are candidates for every block.

? In this timing model which reads pay the probe cost?
- [x] Every read
- [ ] Only hits
- [ ] Only misses
> The extra miss cost is charged after the probe.
```
