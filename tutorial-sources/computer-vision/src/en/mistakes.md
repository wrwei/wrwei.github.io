---
title: Where a computer vision pipeline can go wrong
lead: Locate the first stage where a known example changes unexpectedly. Keep the inputs and outputs of that stage as a regression test.
---

## The pixels are in the wrong place {#image}

**The crop has the right shape but contains only background.** Repeat the [two-column offset test](module_01_EN.html#crop). Read the array by row first, then translate both horizontal boundaries back to the full image. Test on a nonsquare image so swapping row and column becomes easier to notice.

**The box is one pixel too small.** Test a single foreground pixel. Its box must have width and height one. Under the half-open convention the maximum included index plus one gives the excluded boundary.

**The preview changes when the camera moves slightly.** Run the [alternating stripe experiment](module_02_EN.html#sample) from both sampling offsets. Compare a filtered thumbnail and the original grid. A preview that looks stable can still have lost a thin feature needed for counting.

## The regions look plausible {#masks}

**A slightly different threshold loses an entire tile.** In the [work mat](module_03_EN.html#scene), the shaded square equals the cutoff of 6 in all four cells. Check equality and the intensity scale before adjusting the detector.

**Pixel IoU is one but two tiles share a label.** Toggle corner neighbours in the [mask experiment](module_04_EN.html#experiment) and inspect the step from B to C. Component labels depend on paths. A higher minimum area cannot break a path inside a retained component.

## The count looks right {#objects}

**Two proposals survive for one piece.** Print their costs and overlaps in [the sliding-window lab](module_05_EN.html#suppress). Rank low costs first. Exactly one third of overlap survives a suppression rule that removes only overlaps greater than one third. A change in tie order can also change the retained set.

**A duplicate earns a second hit.** In the [matching experiment](module_06_EN.html#order), list unused references after each match. A box can have perfect overlap with an already claimed reference and still be a false positive. Reset the available references between images.

**Six entries for six tiles pass inspection.** Reconstruct the [three test rows](module_07_EN.html#audit). Check matched locations and separate false positives from misses. After changing a rule in response to these errors, label the old trial as development evidence and gather fresh trays for the next independent comparison.
