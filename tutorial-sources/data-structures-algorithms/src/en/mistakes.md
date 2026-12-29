---
title: Common mistakes
lead: Find a small input that makes a plausible shortcut fail.
---

## Looking in the wrong place {#local}

**Returning on equality.** Searching $[1,1,1]$ at the middle finds 1 but misses the leftmost insertion point. Make equality shrink the right boundary in [Module 1](module_01_EN.html#invariant).

**Copying buckets unchanged.** With remainder hashing, key 5 changes its slot when capacity jumps from 4 to 8. Recompute the slot of every key.

**Updating only the root.** In an AVL rotation, the former parent can lose several descendants. Recalculate its size before computing the promoted node’s size.

## Committing too soon {#decisions}

**Stopping at discovery.** In [Module 4](module_04_EN.html#routes), B first has cost 8 and later 4. Wait for removal of a current minimum.

**Confusing a shortest-path tree with a minimum spanning tree.** With $AB=BC=2$ and $AC=3$, the shortest paths from A use AB and AC, costing 5 to install. AB and BC connect all three stations for 4.

**Discarding location.** An earlier finish farther away may block a later event. [Module 7](module_07_EN.html#state) saves the best value at each last talk so the next move can use its venue.
