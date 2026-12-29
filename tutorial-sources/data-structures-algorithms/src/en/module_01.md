---
title: Binary search with duplicates
lead: Three trains leave at 09:05. Which entry should a journey planner show first?
part: 1
minutes: 50
needs: Sorted lists, Python loops and powers of two
goals:
  - Specify a search by the gap it returns
  - Prove a loop invariant even when no value matches
  - Separate the cost of finding a position from moving the data
---

## Give the answer a meaning {#contract}

Record departures as minutes after 09:00. In $[2,5,5,5,9]$ a search for 5 could return any of three indices. A passenger ready at minute 4 also wants the first 5. We want the **lower bound**, the first index $i$ with $a[i]\ge x$, returning the length $n$ if no such index exists.

A list of length $n$ has $n+1$ possible insertion points, or gaps, including the two ends. Every element before the answer is smaller than $x$ and every element from the answer onwards is at least $x$. A nondecreasing list under a total order makes both claims true at one unique gap. The empty list has one gap.

## Keep only the uncertain slice {#invariant}

Initially `lo = 0` and `hi = n`. All indices below `lo` have already passed the test `a[i] < x`. All indices at or above `hi` have failed it. These statements start out true because both classified regions are empty.

Compare the middle element of the half-open slice $[lo,hi)$. If it is smaller than $x$, sortedness certifies the entire left half through that element. Otherwise it certifies the right half including the middle. At equality keep the gap just before the middle element as a possible answer by setting `hi = mid`. Each branch strictly shortens the slice. When the endpoints meet, the invariant gives the contract directly.

::: compute Check each result against a linear count
```python
def lower(a, x):
    lo, hi = 0, len(a)
    probes = []
    while lo < hi:
        mid = (lo + hi) // 2
        probes.append(mid)
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return lo, probes
a = [2, 5, 5, 5, 9]
for x in [4, 5, 10]:
    print(x, lower(a, x))
for n in range(len(a) + 1):
    for x in range(12):
        i, probes = lower(a[:n], x)
        assert i == sum(v < x for v in a[:n])
        assert len(probes) <= n.bit_length()
```
```output
4 (1, [2, 1, 0])
5 (1, [2, 1, 0])
10 (5, [2, 4])
```
:::

For 5 we inspect indices 2 and 1, each time keeping the gap on the left. Index 0 then proves we cannot move farther left. The trace consumes space for teaching. Drop `probes` for constant auxiliary storage in a word model.

## Counting yes or no answers {#cost}

At most $\lfloor n/2\rfloor$ of the original $n$ uncertain elements remain on the first round, then at most $\lfloor n/4\rfloor$, and so on. The worst case takes at most $\lceil\log_2(n+1)\rceil$ probes. For distinct keys with all gaps attainable, a binary decision tree needs at least $n+1$ leaves. At depth $d$ it has at most $2^d$ leaves, proving the same lower bound for algorithms using only such comparisons.

We assumed constant-time indexing and comparisons. Inserting an extra departure at index 1 in this array still moves four entries. Frequent edits can dominate even perfect searches.

## Exercises {#exercises}

:::: exercise No departure {#ex-1-1} ★
What does `lower([], 7)` return?
::: solution nocheck
It returns `(0, [])`. The endpoints already coincide and the sole gap is at zero.
:::
::::

:::: exercise Count exact matches {#ex-1-2} ★★
Use two calls to count the departures at integer minute 5.
::: solution
The first indices for 5 and 6 are 1 and 4 respectively. Subtract the two results to get $4-1=3$ departures. No integer time lies strictly between 5 and 6.
```check
from bisect import bisect_left
times = [2, 5, 5, 5, 9]
same(bisect_left(times, 6) - bisect_left(times, 5), 3)
```
:::
::::

:::: exercise A linked timetable {#ex-1-3} ★★★
Suppose a sorted singly linked list has known length $n$. Can we use $O(\log(n+1))$ comparisons and follow only $O(n)$ links?
::: solution nocheck
Keep a pointer to the first uncertain node and the remaining length. Walk to the middle of that segment to compare. Keep the pointer for the left branch. For the right branch, make the node after the middle the new start and add the number of skipped nodes to a running index. The walk lengths plus advances sum to at most $n+n/2+n/4+\cdots=2n$ even though the number of comparisons remains logarithmic.
:::
::::

## Check yourself {#quiz}

```quiz
? What is the lower bound of 9 in $[1,9,9]$?
- [ ] 0
- [x] 1
- [ ] 2
> The first acceptable entry has index 1.

? Why can the algorithm discard several elements after one test?
- [ ] Keys are distinct.
- [ ] The list has even length.
- [x] The list is sorted.
> The comparison extends to every element on one side by transitivity.

? For seven distinct keys with every gap possible, what is the optimal worst-case number of binary comparisons?
- [x] 3
- [ ] 2
- [ ] 7
> Eight leaves require depth three and this search attains it.
```
