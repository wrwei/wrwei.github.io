---
title: Common database mistakes
lead: Separate inconsistent data from a misleading report.
---

## Test the rules {#schema}

**The model names in my sample happen to be unique.** Add a second copy of a model. A key chosen from one instance can fail the next day. Check [which facts repeat](module_01_EN.html#identity).

**Both projections look tidy.** Join the two projections on model alone. If two units of the same model occupy different rooms, each is now paired with both rooms. Test [losslessness](module_02_EN.html#join).

## Explain an unexpected number {#results}

**No activity shows as one.** Inspect a left join before grouping. Its placeholder contributes to `COUNT(*)`. Count a required right-hand ID to count events.

**The index retrieves few rows, so it wins.** Draw a page map. One hit per page can consume the entire scan budget before counting the index itself.

**The final stock is nonnegative.** Count promises too. Two clerks can give the last camera away twice and both write zero. Check [the complete history](module_06_EN.html#history).
