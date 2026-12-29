---
title: Common mistakes
lead: Find the mismatch between a question, a design and an analysis.
---

## Reading a fit {#fit}

**Treating printed coefficients as uniquely identified.** In a model with an intercept and both group indicators, adding one to the intercept and subtracting one from both offsets changes no predictions. Check [estimability](module_01_EN.html#estimable) for the desired contrast.

**Confusing predictor spread with independent information.** A wide range of dwell times is little help if each temperature has a single associated time and the two columns are proportional. Check the [residualised predictor](module_02_EN.html#partial).

**Reporting a mean interval for tomorrow's strip.** A new strip adds another independent source of variability under the model. Use the [prediction interval](module_03_EN.html#prediction) for a new individual response.

**Searching first and declaring a planned comparison afterwards.** State which comparisons were possible. Use [simultaneous intervals](module_04_EN.html#multiple) or confirm on independent data.

**Removing an influential point automatically.** Check measurement records and the operating range. A real high-leverage observation can reveal a poorly supported extrapolation. Compare [fits with and without it](module_05_EN.html#influence).

## Interpreting an experiment {#trial}

**Counting subsamples as assignments.** Ten cuts from the same sheet share one press setting. Count independently assigned [experimental units](module_06_EN.html#units) when assessing replication.

**Losing a factor of two.** With sign coding the regression interaction coefficient is one quarter of the difference of differences. Name [the contrast](module_07_EN.html#coding) before interpreting its size.

**Shuffling every label across rolls.** That would assign all four sheets on one roll the same setting in some permutations. Such assignments were impossible in the [blocked study](module_08_EN.html#randomisation). Randomise within each block and respect any conditioning.
