---
title: Growing arrays and rebuilding tables
lead: An append copies a thousand old entries. Can we still promise cheap appends over a whole day?
part: 1
minutes: 50
needs: Arrays, modular arithmetic and geometric sums
goals:
  - Bound the total number of copied entries
  - Distinguish amortised cost from expected cost
  - Explain why a hash table needs reinsertion
---

## Charge for each move {#doubling}

Start with one empty slot. When a full array receives another item, allocate twice as many slots, copy the contents and append. Charge one unit for each copied entry or new write. The fifth append costs five units. The sixth costs one. This model leaves allocation and reclamation out of the bill.

Over $n\ge1$ appends let the final capacity be $C$. The copy counts are $1,2,4,\ldots,C/2$, summing to $C-1$, including zero copies when $C=1$. Since $C<2n$, total work is $n+C-1<3n$. This **amortised** bound holds for every such sequence, even if an observer chooses when to stop. One unlucky operation can still cost linear time.

::: widget name=resize-cost
Stop just before and just after the ninth append. Do the two strategies spend the same amount on that append? Which has copied more since the start?
:::

## What a capacity change invalidates {#buckets}

A dictionary associates one value with each key. In **separate chaining**, each slot stores a list of pairs. For integer keys, try slot $k\bmod m$ at capacity $m$ and compare keys along that list. With four slots, keys 1, 5 and 9 all land in slot 1. With eight slots, a lookup for 5 now probes slot 5. Copying the old lists to their former indices loses that key from view. To show the movement clearly, the example stores just the keys.

::: compute Recompute every destination
```python
def rebuild(old, m):
    new = [[] for _ in range(m)]
    for bucket in old:
        for key in bucket:
            new[key % m].append(key)
    return new
keys = [1, 5, 9, 13, 17]
old = rebuild([keys], 4)
new = rebuild(old, 8)
print(old)
print(new)
assert all(k in new[k % 8] for k in keys)
```
```output
[[], [1, 5, 9, 13, 17], [], []]
[[], [1, 9, 17], [], [], [], [5, 13], [], []]
```
:::

Even after doubling, 1, 9 and 17 collide. The **load factor**, the average number of keys per slot, $\alpha=n/m$, tells us little about the longest chain.

## Two distinct promises {#randomness}

Suppose each stored key has an independent uniform bucket and a missing query has a bucket independent of them. Each of the $n$ keys is examined with probability $1/m$, so an unsuccessful search examines $\alpha$ keys in expectation. The deterministic remainder example has no such promise. For constant-time hashing and key comparisons, bounded load under these assumptions gives expected constant work for a miss. If we double the table when full during insertions, the same geometric sum as for arrays bounds the amortised number of entries relocated.

## Exercises {#exercises}

:::: exercise Ninth append {#ex-2-1} ★
Find the capacity and cumulative work after nine appends with doubling.
::: solution
Capacity has just doubled from 8 to 16. The copies cost $1+2+4+8=15$. Nine new writes bring the total to 24.
```check
same(9+sum(2**j for j in range(4)),24)
```
:::
::::

:::: exercise Add one slot {#ex-2-2} ★★
How many entries are copied over $n$ appends if the capacity increases by exactly one whenever full?
::: solution nocheck
Every append after the first copies all previous entries. Pair the first and last terms of $1+\cdots+(n-1)$ to get $n(n-1)/2$. The amortised cost grows linearly.
:::
::::

:::: exercise Alternating updates {#ex-2-3} ★★★
Suppose deletion halves capacity as soon as occupancy falls to one half. Construct a costly cycle.
::: solution nocheck
Start full at capacity $m$. Append once, copying $m$ entries into capacity $2m$. Delete once, copying $m$ entries back. Repeat. Waiting until one quarter full before shrinking prevents this immediate reversal.
:::
::::

## Check yourself {#quiz}

```quiz
? What does the doubling bound guarantee?
- [x] Linear total copying
- [ ] Constant worst delay
- [ ] No empty slots
> The sum over all resizes is geometric.

? Where does 13 go with eight slots?
- [ ] 1
- [ ] 4
- [x] 5
> Subtract 8 from 13 to get the remainder.

? Can all keys share a bucket when $\alpha=1$?
- [ ] Never
- [x] Yes
- [ ] Only for odd capacities
> Use $m$ distinct multiples of $m$ in the remainder table.
```
