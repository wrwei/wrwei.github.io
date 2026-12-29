---
title: One query, several ways to join
part: 2
minutes: 55
needs: Join multiplicities and the page model in Modules 3 and 4
lead: The desk wants a list of borrowers for each repair visit. The answer has repeated names. Which repeats are correct, and how can we avoid unnecessary comparisons?
goals:
  - Separate a logical request from a physical plan
  - Implement two equivalent inner joins on non-null keys
  - Estimate cost and explain the impact of skew
---

## What is one answer row? {#pairs}

A technician wants to inspect every loan of any unit that was repaired. The requested report pairs **each visit** with **every loan of that unit** for follow-up. It makes no claim about which loan caused damage. For two visits and two loans of item 17 the report needs four rows. For a list of affected loans alone, testing existence would suffice. Write this distinction down before discussing speed.

A **logical plan** specifies operations such as selection and equality join. A **physical plan** chooses how to perform them. A nested loop takes one loan at a time and scans all visits. A hash join builds a directory of visits grouped by item and probes it for each loan. Storing a single visit per key quietly changes the query.

## Prove the bucket invariant {#build}

After inserting the first $j$ visits, the bucket for item $i$ contains exactly the visits of $i$ among that prefix, including duplicates. Initially all buckets are empty. Appending the next visit changes only its own bucket and preserves the claim. Probing with a given loan therefore emits exactly the rows the nested loop would produce for that loan. The physical order may differ. Compare multisets.

::: compute Keep every visit in its bucket
```python
from collections import Counter, defaultdict

loans = [(17,'Ada'), (17,'Ben'), (18,'Cy'), (20,'Di')]
visits = [(17,8), (19,9), (17,13), (18,16)]
slow = [(day,name) for i,name in loans for j,day in visits if i == j]
bucket = defaultdict(list)
for item, day in visits:
    bucket[item].append(day)
fast = [(day,name) for i,name in loans for day in bucket.get(i, ())]
assert Counter(slow) == Counter(fast)
print(sorted(fast))
print(len(loans)*len(visits), len(visits), len(loans), len(fast))
```
```output
[(8, 'Ada'), (8, 'Ben'), (13, 'Ada'), (13, 'Ben'), (16, 'Cy')]
16 4 4 5
```
The loop compares 16 pairs. The second plan performs four insertions and four probes plus five emissions. These operations differ in cost. A stopwatch comparison would need much larger inputs and a stated measurement method.
:::

## When a small input becomes expensive {#scale}

For $n$ loans, $m$ visits and $z$ result pairs, an in-memory hash join takes expected $O(m+n+z)$ work under expected constant-time dictionary operations and fixed-width keys. Bucket storage is $O(m)$ excluding output. If all keys coincide, $z=mn$. For example, doubling two equally large inputs quadruples the output. Just printing these pairs can take quadratic time in the combined input size.

When memory runs short, a block nested loop holds several pages of one input and scans the other once per block. With 40 outer pages, 100 inner pages, room for ten outer pages plus input and output buffers, and no cache reuse across scans, the read count is $40+4\cdot100=440$. A date restriction on visits alone can be applied before this inner join to shrink its input. Check [outer joins](module_03_EN.html#filter) separately.

## Exercises {#exercises}

:::: exercise Count by group {#ex-5-1} ★
Add one more visit to item 17. What changes?
::: solution
Its two loans each gain one partner. Five rows become seven. The nested loop now compares twenty pairs.
```check
same(2*3+1,7)
```
:::
::::

:::: exercise Reverse the blocks {#ex-5-2} ★★
Use 100 pages as outer with the same ten-page capacity. Does this help?
::: solution nocheck
Ten passes over 40 pages give $100+10\cdot40=500$ reads, sixty more. In both orders we ignore output writes.
:::
::::

:::: exercise Missing keys {#ex-5-3} ★★★
Both inputs can now contain NULL. What changes in the Python hash join for SQL equality?
::: solution nocheck
Skip missing keys in build and probe. Two Python `None` keys would share a bucket, whereas the SQL comparison of two NULLs is unknown. Preserving such pairs would overcount.
:::
::::

## Check yourself {#quiz}

```quiz
? How many repair visits match Cy’s loan?
- [ ] 0
- [ ] 2
- [x] 1
> Only day 16 concerns item 18.

? What must the directory retain?
- [ ] Only the first day
- [x] Every visit for the key
- [ ] Only the latest day
> Each visit contributes its own pairs.

? Why include $z$ in the cost?
- [x] Writing each pair takes work.
- [ ] It measures cache size.
- [ ] It counts only distinct item IDs.
> A popular item may generate a quadratic number of pairs.
```
