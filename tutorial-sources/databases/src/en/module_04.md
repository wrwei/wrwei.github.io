---
title: When is a scan cheaper?
part: 2
minutes: 55
needs: Ordered keys and basic logarithms
lead: Using an index to find a few loans can cost more page reads than scanning the entire ledger. Count distinct pages for two layouts of the same data.
goals:
  - Trace a range search through a B+ tree
  - Estimate leaf and data page reads separately
  - Choose the order of columns in an index
---

## Make a page the unit of cost {#pages}

Our ledger has 2,000 records, twenty per data page. Reading the whole table costs 100 page reads. Start with an empty cache and keep every page once read. Charge one unit per distinct page, even if two adjacent reads would be faster in reality. The model compares work under these assumptions, without predicting elapsed time.

In a **B+ tree** an internal page routes searches using separators and child pointers. All leaves have the same depth and store sorted entries. In our index each entry carries a pointer to a separate data record. With separators 20 and 50 directing equality to the right, search for 20 in the middle child covering $[20,50)$. A range search descends once to its lower bound and follows the leaf links in key order.

## Same selectivity, different cost {#page-layout}

Suppose an index has one root and fifty full leaves with forty entries each. Retrieve the full records for the first $k$ entries in index order, with $1\le k\le 2000$. Stop as soon as the count reaches $k$. Read the root and $\lceil k/40\rceil$ leaves. In a clustered layout their records occupy $\lceil k/20\rceil$ data pages. In a striped layout record number $j$ starting at zero is on page $j\bmod100$. The first hundred matches require a hundred different pages.

::: compute Count page identifiers rather than row pointers
```python
def cost(k, page):
    assert 1 <= k <= 2000
    leaves = {j // 40 for j in range(k)}
    data = {page(j) for j in range(k)}
    return 1 + len(leaves) + len(data)

for k in [1, 40, 41, 100, 2000]:
    print(k, cost(k, lambda j: j // 20), cost(k, lambda j: j % 100))
```
```output
1 3 3
40 4 42
41 6 44
100 9 104
2000 151 151
```
The **selectivity** is the fraction of rows returned. At 100 records it is 5% for both plans. One reads nine pages, the other 104. The comparison plan has no index or ordering guarantee. To find the same lowest keys in an unordered heap table it must inspect every page. Assume the selection fits in memory and charge only for reads.
:::

::: widget name=page-cost
Move from 40 to 41 entries. Which two page boundaries do you cross in the clustered layout? Then find the first striped cost above the scan budget.
:::

## Which ranges are contiguous? {#order}

An index ordered by (item, day, id) places item 17’s loans together and orders those by day. For item 17 on days 5 through 8, seek the first key with that item and day at least 5, then stop on another item or a later day. Without an item restriction, day 5 can occur in many disjoint ranges. Leading with day makes all entries for a given day contiguous. Every additional index also needs maintenance on writes.

## Exercises {#exercises}

:::: exercise Cross a boundary {#ex-4-1} ★
What is the clustered cost at 41?
::: solution
One root, two leaf pages and three data pages give six. The 41st entry starts a new leaf and a new data page.
```check
same(1+(41+39)//40+(41+19)//20,6)
```
:::
::::

:::: exercise Find the crossover {#ex-4-2} ★★
At what $k$ does the striped plan first exceed 100 reads?
::: solution nocheck
Between 81 and 100, cost is $1+3+k$. At 96 it ties, and 97 costs 101. Earlier costs cannot be larger because the set of touched pages grows monotonically.
:::
::::

:::: exercise Cover the query {#ex-4-3} ★★★
Suppose all requested fields are in the leaf entries and the engine can determine visibility there. What is the full index cost?
::: solution nocheck
Only the root and fifty leaves are needed, giving 51. Including extra fields can reduce the entries per leaf, so revisit the capacity assumption before applying this estimate.
:::
::::

## Check yourself {#quiz}

```quiz
? Where does an equality search for 50 go?
- [ ] Middle child
- [x] Rightmost child
- [ ] Leftmost child
> Equality goes right at the separator.

? Which quantity counts matching rows as a fraction of the table?
- [x] Selectivity
- [ ] Tree depth
- [ ] Page capacity
> A fraction alone says little about record placement.

? Which index puts a given day’s loans together across all items?
- [ ] (item, day, id)
- [ ] (id, item, day)
- [x] (day, item, id)
> The leading column sorts first.
```
