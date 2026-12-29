---
title: Page replacement and working sets
part: 2
minutes: 55
needs: Page numbers and residency from Module 4
lead: Give a process one extra frame. Can the number of page faults rise? Reproduce a surprising trace, then prove a guarantee for a different policy.
goals:
  - Simulate FIFO and least recently used replacement
  - Explain a fault anomaly using the order of evictions
  - Prove a capacity guarantee by set inclusion
---

## Decide who leaves {#policy}

A demand-paged process starts with $k>0$ empty frames. A reference to a resident page hits. A reference to a valid but absent page causes a fault. The system loads it into a free frame, first evicting a resident page if all frames are occupied. Count every fault once and assume read-only pages, no prefetch and a fixed reference sequence. This model omits fault handling time and the cost of writing modified pages back.

**First in, first out** (FIFO) evicts the longest-resident page. A hit leaves the arrival order unchanged. **Least recently used** (LRU) evicts the least recently referenced resident page. A hit moves that page to the newest position. Maintaining exact recency for every memory access is expensive. A system may approximate it by periodically sampling reference bits.

## Trace the oldest page {#anomaly}

::: example An extra frame changes the queue nocheck
Read 1, 2, 3, 4, 1, 2 under FIFO. With three frames, each faults and the final order is 4, 1, 2. With four, the last two references hit, leaving 1, 2, 3, 4. A request for 5 now evicts 4 in the smaller memory and 1 in the larger one. The next read of 1 hits only in the smaller memory.
:::

::: compute Compare two capacities and two policies
```python
pages = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]

def faults(k, policy):
    if not isinstance(k, int) or k < 1 or policy not in ("FIFO", "LRU"):
        raise ValueError("Use a positive frame count and FIFO or LRU")
    queue = []
    trace = ''
    for page in pages:
        if page in queue:
            trace += 'H'
            if policy == 'FIFO':
                continue
            queue.remove(page)
        else:
            trace += 'F'
            if len(queue) == k:
                queue.pop(0)
        queue.append(page)
        assert len(set(queue)) == len(queue) <= k
    return trace, trace.count('F')

for policy in ['FIFO', 'LRU']:
    for k in [3, 4]:
        print(policy, k, faults(k, policy))
assert faults(3, 'FIFO')[1] < faults(4, 'FIFO')[1]
assert all(faults(k, 'LRU')[1] >= faults(k+1, 'LRU')[1] for k in range(1, 5))
```
```output
FIFO 3 ('FFFFFFFHHFFH', 9)
FIFO 4 ('FFFFHHFFFFFF', 10)
LRU 3 ('FFFFFFFHHFFF', 10)
LRU 4 ('FFFFHHFHHFFF', 8)
```
The smaller FIFO queue retains 5 through the final reference. With four frames, the successive faults on 1 through 4 evict 5 before its reuse. The resulting rise from 9 faults to 10 is **Belady’s anomaly**.
:::

::: widget name=fault-trace
Stop at reference 7. What changes when you move from three frames to four under FIFO? Compare LRU on the same prefix, then run the trace to the end.
:::

## A proof for every trace {#inclusion}

For the proof, reverse the display order. List all distinct pages seen so far from most to least recently used. After any prefix LRU with $k$ frames contains the first $k$ entries, or all if fewer exist. Initially both are empty. A reference moves its page to the front, pushing the old last resident out only on a full miss. That is exactly how updating the list and truncating it works.

Hence every smaller LRU resident set is included in the larger one. A hit with fewer frames is a hit with more. This **inclusion** result concerns a fixed trace. The **working set** is the set of distinct pages referenced in a recent window. If its size often exceeds capacity and pages are evicted before reuse, servicing faults can consume most of the time. This is called thrashing.

## Exercises {#exercises}

:::: exercise A short window {#ex-5-1} ★
What is the working set of the last five references?
::: solution
They are 1, 2, 3, 4, 5. Five distinct pages appear even though the prefix already used each of them.
```check
same(len(set([1,2,3,4,5])),5)
```
:::
::::

:::: exercise One more frame {#ex-5-2} ★★
How many faults occur with five frames for either policy?
::: solution nocheck
Each of the five distinct pages faults once. No eviction is necessary, so both policies give five.
:::
::::

:::: exercise A loop one page too large {#ex-5-3} ★★★
Cycle through pages 1 to $k+1$ in that order for ten rounds. Count LRU faults with $k$ and $k+1$ frames.
::: solution nocheck
At capacity $k$ every reuse follows $k$ distinct other pages, pushing the desired page out. All $10(k+1)$ references fault. An extra frame retains the entire loop after the first round, giving $k+1$ faults.
:::
::::

## Check yourself {#quiz}

```quiz
? With several resident pages, which policy changes its order on a hit to the first page in its queue?
- [ ] FIFO
- [ ] Neither
- [x] LRU
> Recency considers the latest reference.

? What does inclusion imply for a fixed trace?
- [ ] Execution time must halve
- [x] More frames cannot add faults
- [ ] All faults disappear
> Existing hits stay hits.

? Which change is outside this model?
- [x] Charging extra for a dirty eviction
- [ ] Changing capacity
- [ ] Switching from FIFO to LRU
> The pages here are read-only.
```
