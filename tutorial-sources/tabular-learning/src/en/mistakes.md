---
title: Common errors in tabular learning
lead: When a prediction changes unexpectedly, reproduce one row before retraining.
---

## Audit the table {#data}

**The export has one row per progress update.** A long print can dominate an apparently unweighted mean. Rebuild the [submission snapshot](module_01_EN.html#row) by job ID and reconcile outcomes.

**Every missing size becomes zero.** This invents a tiny file. Compare a fitted median and a missingness flag on later jobs. If no sizes were observed, make the fallback explicit.

**I fitted the ranges before splitting because labels were hidden.** Replay the [large-file experiment](module_06_EN.html#leak). Another week's maximum can change a prediction even with all targets hidden.

## Audit the prediction {#model}

**A smaller child always improves a split.** Compute both child error sums. An isolated observation contributes zero but its siblings may still vary widely. Compare the total with the parent.

**Sorting permits a cut anywhere.** Verify that the two adjacent feature values differ. Otherwise the prediction rule cannot reproduce the training partition.

**Every tree supplies an independent check.** For a training job, list draws that omitted it. The [three draws](module_05_EN.html#aggregate) leave A without any eligible model. Even eligible trees may share many other rows.

**The winning score is a final estimate.** Selection used validation outcomes. Refit the locked procedure and report a fresh test. Do not retune on a disappointing test and present the same rows as independent evidence.
