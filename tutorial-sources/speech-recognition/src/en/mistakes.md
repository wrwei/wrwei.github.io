---
title: Common mistakes
lead: When a word disappears, locate the earliest point at which the correct transcript became impossible.
---

## Count hops as frames {#clock}

A clip exactly one window wide has one complete frame and zero shifts. Subtract the width before dividing by the hop. Check whether the software pads or centres windows before comparing timestamps.

## Divide by a silent band total {#energy}

The two bands omit two bins. A constant sequence or alternating signs of equal magnitude can give zero retained energy. Track a missing feature explicitly. A substituted zero could be mistaken for strong low-band evidence.

## Use one path as the whole answer {#paths}

Compare the best joint weight 144 with the total evidence weight 364 in [Module 4](module_04_EN.html#recurrence). For a posterior divide compatible joint weights by the evidence weight. For CTC add the probabilities of all paths giving the same text.

## Delete blanks first {#blank}

Trace `R_R` by hand. Deleting its blank too early makes two adjacent copies merge. When pruning the search, distinguish prefixes ending in a blank from those ending in the last label.

## Select a review case using the answer {#score}

The workshop knows the score gaps when it assigns the reviewer. It learns which words were missed only afterwards. Freeze the selection rule first, retain every repeated word when scoring, and retest any revised rule on new speakers.
