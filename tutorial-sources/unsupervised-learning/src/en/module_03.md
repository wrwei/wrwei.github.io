---
title: A hierarchy of replay sets
part: 1
minutes: 45
needs: Pairwise distances and the minimum of a list
lead: The bench may have two slots or three. Build a tree that can be cut at either level and see how a short chain hides a large gap between endpoints.
goals:
  - Construct an agglomerative tree
  - Compare three linkage rules
  - Translate a cut height into a workshop constraint
---

## What does a merge mean? {#link}

Order four recorded distances as 1, 3, 6 and 10 km. Begin with each ride alone. **Agglomerative clustering** merges the two groups with smallest linkage and repeats until one remains. Draw each join at its linkage value. This tree is the dendrogram. Read the join height on its numeric axis. The horizontal ordering of the leaves can change when branches are flipped.

For two disjoint groups list every cross-group distance once. **Single linkage** takes the minimum, **complete linkage** the maximum and **average linkage** the arithmetic mean of this list. After joining 1 with 3 at height 2, their distances to 6 are 5 and 3. The three rules return 3, 5 and 4. The distance from 6 to 10 is 4. The average rule now has a tie, so record how it is broken.

::: compute Record each join
```python
from itertools import combinations
from statistics import mean

def tree(link):
    parts = [(1,), (3,), (6,), (10,)]
    while len(parts) > 1:
        h, a, b = min((link([abs(x-y) for x in a for y in b]), a, b)
                      for a, b in combinations(parts, 2))
        yield h, a, b
        parts.remove(a)
        parts.remove(b)
        parts.append(tuple(sorted(a+b)))
        parts.sort()

for link in (min, max, mean):
    joins = list(tree(link))
    print(link.__name__, joins)
    assert [h for h, a, b in joins] == sorted(h for h, a, b in joins)
```
```output
min [(2, (1,), (3,)), (3, (1, 3), (6,)), (4, (1, 3, 6), (10,))]
max [(2, (1,), (3,)), (4, (6,), (10,)), (9, (1, 3), (6, 10))]
mean [(2, (1,), (3,)), (4, (1, 3), (6,)), (6.666666666666667, (1, 3, 6), (10,))]
```
The shortest remaining cross-pair joins 6 to the first group under single linkage. Complete linkage next joins 6 with 10, leaving a final height of 9. With a tie the program compares the ordered tuples of members. Unique distances here serve as identifiers. For repeated readings keep a separate row ID.
:::

## Cut at four {#cut}

Keep every join of height **at most** 4. Single linkage retains a chain of gaps 2, 3 and 4, producing one group of diameter 9. Complete linkage leaves pairs with diameters 2 and 4. It can enforce a maximum within-group separation of 4 because both child diameters and every cross distance must satisfy the limit. Apply this argument at each retained join.

Cutting for a fixed number of slots instead means stopping after the required number of merges. Equal heights can prevent any single numeric cut from producing that count. Greedy merges are permanent. Audit early pairs before treating the tree as a catalogue of journey types.

## Exercises {#exercises}

:::: exercise One more merge {#ex-3-1} ★
How many groups survive a height of 3 under the two extreme rules?
::: solution
Single linkage retains heights 2 and 3, so two groups survive. Complete linkage retains only height 2 and leaves three.
```check
same([4-sum(h<=3 for h in levels) for levels in [(2,3,4),(2,4,9)]],[2,3])
```
:::
::::

:::: exercise Average the right quantities {#ex-3-2} ★★
If average linkage pairs 6 with 10 immediately after merging 1 and 3, what is the last height? Compare the other tie choice.
::: solution
The four cross distances 5, 9, 3 and 7 average 6. If 6 joins the left pair first, the last distances are 9, 7 and 4, averaging $20/3$. A tie can affect later heights.
```check
same((5+9+3+7)/4,6)
same(Rational(9+7+4,3),Rational(20,3))
```
:::
::::

:::: exercise Can the greedy cut waste slots? {#ex-3-3} ★★★
Try complete linkage on 1, 4, 6, 9 with diameter limit 3. Find a feasible cover using fewer groups than the cut.
::: solution
The nearest pair 4 and 6 merges first. Adding either endpoint gives diameter 5, so three groups remain. Pairing 1 with 4 and 6 with 9 uses two groups of diameter 3. A bound on spread does not minimise the slot count.
```check
same([6-1,9-4,4-1,9-6],[5,5,3,3])
```
:::
::::

## Check yourself {#quiz}

```quiz
? What sets a complete-link join height?
- [x] Largest cross distance
- [ ] Closest pair of centres
- [ ] Number of leaves
> Every pair across the two children enters the maximum.

? One long chain survives a low cut. Which rule readily allows this?
- [ ] Maximum diameter
- [ ] Equal group sizes
- [x] Single linkage
> Each link only needs one sufficiently short connection.

? Two plots exchange the left and right children at one join. What must remain unchanged?
- [ ] Leftmost leaf
- [x] The members below that join
- [ ] Left-to-right labels
> The same subtrees meet at the same height.
```
