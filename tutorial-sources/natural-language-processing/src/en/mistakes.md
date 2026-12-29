---
title: Common mistakes in language processing
lead: Keep the raw failing message. Reproduce the earliest stage where the intended answer became unavailable, then test the next stage with that input corrected.
---

## The name looks right but the highlight starts late {#offset}

Inspect the unit and the source version together. In the [café message](module_01_EN.html#compare) the name starts at code point 2 and UTF-8 byte 5. A composed accent moves the later Chinese question by one code point. Compare exact substrings before applying any display transformations. Include both spellings in the test set.

## The place is in the dictionary but still goes missing {#cut}

Print the selected token offsets. The dictionary can offer both `茶园` and `茶园门` while [longest match](module_02_EN.html#paths) selects only the latter. A whole-token tagger then has no way to stop at 2. Try the same tagger with a split at the reference boundary. Record this diagnostic result separately from the score on the original input.

## Every extra example adds just one count {#counts}

A message containing `open` twice adds one message to the prior count and two cue occurrences to the class distribution. Increase the occurrence denominator by two when the vocabulary is fixed. Recalculate the class prior too. Recheck the [project shortcut](module_07_EN.html#run) after such a change.

## Fix the first illegal tag and stop {#tags}

In the [label experiment](module_05_EN.html#trace), turning the middle continuation into a start gives a legal seven-point path. Changing the previous tag instead earns nine. A second test should check that the highest-scoring legal sequence agrees with the actual name. The best path only settles the optimisation problem.

## The name was right somewhere in the batch {#score}

Store the message ID with each pair of offsets. A correct `茶园` in one message cannot cover the miss in another. If a predicted name misses only one endpoint, count one missed reference and one extra prediction in the [mention audit](module_06_EN.html#ledger). A separate overlap diagnostic can help explain near misses.

## The classifier works perfectly when we hide names {#oracle}

Record whether the mask came from a reference or a prediction. A reference mask tests the classifier under ideal extraction. To assess the desk’s full workload, run the actual extractor, check both fields of the task and report the number sent to review. Keep renamed versions of a question in the same data split so the evaluation does not reward memorised templates.
