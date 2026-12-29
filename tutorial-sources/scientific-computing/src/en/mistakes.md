---
title: Common mistakes
lead: Find out which comparison actually failed before changing the algorithm.
---

## Implementing the model {#model}

**Accepting a grid from its residual alone.** A [coarse discretisation](module_01_EN.html#solve) can satisfy the grid equations almost exactly. Use a known continuum solution or a refinement study to assess discretisation error.

**Updating an array through an overlapping view.** A [stencil](module_02_EN.html#stencil) may read an entry after a neighbouring update has overwritten it. Compare with an out-of-place reference on a nonsymmetric input.

**Dropping the boundary edges.** In the [difference factorisation](module_03_EN.html#energy), a nonzero constant interior vector has positive energy because of the fixed endpoints. If the program returns zero, inspect the first and last rows.

## Assessing performance and accuracy {#performance}

**Calling every decrease in iteration count a speedup.** Include [preconditioner](module_04_EN.html#pcg) setup and application, data transfers, reductions and the final residual check. Hold the accuracy target fixed.

**Expecting CG to stop after at most the dimension in floating point.** The proof uses [exact conjugacy](module_04_EN.html#cg). Rounding can degrade it. Recompute the residual with the supplied operator before trusting a stopping decision.

**Confusing exact replay with low error.** A [fixed reduction tree](module_05_EN.html#determinism) can reproduce the same cancellation on every run. Test it against a reference with independently established accuracy.

## Estimating unknowns {#unknowns}

**Counting both members of an antithetic pair as independent.** Form [pair averages](module_06_EN.html#antithetic) first. Compute the sample variance of these averages and divide by the number of pairs to estimate the variance of their mean.

**Overwriting reverse sensitivities.** When a node influences two outputs of intermediate operations, [reverse mode](module_07_EN.html#reverse) must add both derivative contributions. Check the resulting gradient in several independently chosen directions.

**Choosing the penalty using test results.** The [heat project](module_08_EN.html#setup) has separate sensor sets for fitting, selection and final evaluation. Using the test set repeatedly for selection makes it part of the tuning procedure.
