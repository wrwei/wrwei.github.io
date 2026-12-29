---
title: Common mistakes
lead: Find a small input that makes a plausible shortcut fail.
---

## Looking in the wrong place {#local}

**Returning on equality.** Searching $[1,1,1]$ at the middle finds 1 but misses the first gap. Make equality shrink the right boundary in [Module 1](module_01_EN.html#invariant).

**Copying buckets unchanged.** Key 5 changes its slot when capacity jumps from 4 to 8. Recompute the slot of every key.

**Updating only the root.** In an AVL rotation, the former parent can lose several descendants. Recalculate its size before computing the promoted node’s size.

## Committing too soon {#decisions}

**Stopping at discovery.** In [Module 4](module_04_EN.html#routes), B first has cost 8 and later 4. Wait for removal of a current minimum.

**Buying shortest routes as a tree.** In the triangle with lengths 2, 2 and 3, installing the direct edge of length 3 increases the minimum installation bill. Separate the objectives.

**Discarding location.** An earlier finish farther away may block a later event. [Module 7](module_07_EN.html#state) saves the best value at each last talk so the next move can use its venue.
