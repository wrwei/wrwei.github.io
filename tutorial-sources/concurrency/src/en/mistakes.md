---
title: Common concurrency mistakes
lead: Look for one legal schedule that breaks the proposed argument.
---

## A check can expire {#state}

**The field is atomic, so the update is safe.** In [ABAB](module_01_EN.html#trace), separate atomic reads and writes lose a visit. Protect the entire operation or use an atomic compare-and-swap and retry on failure.

**Notification reserves the item.** Wake two consumers for one item. Each must recheck the queue after reacquiring the lock. The first might already have taken the item by the time the second runs.

**Both locks have ranks, so waiting is safe.** Waiting for a reply while holding a lock needed for the reply can deadlock without a second mutex. Include message dependencies in the [wait graph](module_02_EN.html#order).

## Timing can mislead {#work}

**The last response took effect last.** A worker can pause after changing state and before responding. Use complete call intervals.

**Twice the workers halve the time.** The final tree level offers one addition. No second worker can shorten that step in the unit-time model.

**A thread-safe append preserves input order.** Let the second chunk finish first. Assign [output slots](module_07_EN.html#scan) by input position before publication.
