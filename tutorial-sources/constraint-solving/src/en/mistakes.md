---
title: Common mistakes in constraint satisfaction
lead: Keep one small failing booking. A single counterexample is often enough to locate a missing rule or an unsound deletion.
---

## When an answer breaks a rule {#model}

**An extra room makes no difference.** Check whether you imposed AllDifferent on every class merely because every class needs a room. In the [Friday timetable](module_01_EN.html#enumerate) B and C can overlap. Save $(1,2,2)$ as a test that should pass.

**Binding comes before folding.** Read the column names on the allowed pairs. When checking an arc in reverse, transpose the relation too. A witness for binding at 3 must be an earlier folding time. Test [both directions](module_02_EN.html#support) with a singleton domain.

**A tutor appears in two rooms.** Check the [open day](module_07_EN.html#model) row $(1,2,4,3,3)$. Room capacity alone cannot detect the shared tutor. Add the conflict between D and E while retaining the legal overlap of C and E.

## When solutions vanish or refuse to appear {#filter}

**One pass leaves a stranded value.** Log the deletion of B’s third period in the [exhibition chain](module_02_EN.html#queue). It destroys the last support for A’s second period. Put incoming arcs back on the queue after every change.

**Every domain is nonempty, so we stop.** Set A, B and C to deadline 2 in the [room experiment](module_05_EN.html#experiment). Each pair has support, but three classes cannot fit in two periods. Demand a full assignment that passes every original rule.

**The second branch inherits the first branch’s failure.** Print the parent domains before and after each [recursive call](module_03_EN.html#restore). A copied dictionary can still hold references to the original sets. Replace changed sets or undo each deletion.

## When a comparison misleads {#cost}

**Fewer attempts must mean less work.** Repeat the [four-policy test](module_04_EN.html#compare) and count candidate scores too. Keep the stopping condition fixed. Looking for the first answer and collecting all answers reward different decisions.

**Only one winning schedule remains.** Inspect cuts with a lower bound equal to the incumbent cost. To keep every tied optimum use [strict pruning](module_06_EN.html#bound). Check that a better answer clears the previous winners and an equal answer joins them.

**A very good score excuses a collision.** Check hard constraints before adding penalties. An unavailable tutor cannot be booked at any price under the [project brief](module_07_EN.html#project). Report infeasibility separately from a high cost.
