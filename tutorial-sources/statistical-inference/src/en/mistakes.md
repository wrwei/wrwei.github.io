---
title: Common mistakes
lead: Audit an inference by looking for an assumption that could change the answer if it were removed.
---

## Before any optimisation {#model}

**Collecting more of the same data to identify a product's factors.** In the [detector experiment](module_01_EN.html#repeat), every run depends only on $\lambda p$. A longer run can narrow uncertainty about the product but cannot distinguish two parameter pairs with the same product. Seek a separate measurement of detection probability.

**Dropping a support indicator from the likelihood.** The uniform endpoint likelihood is proportional to $\theta^{-n}\mathbf1\{\theta\ge\max_i x_i\}$ for positive data under the stated endpoint convention. The indicator is essential for finding the [maximiser](module_02_EN.html#ex-2-2).

**Assuming a sufficient statistic is complete.** The full sample is sufficient. For two independent identically distributed Bernoulli observations the difference has zero expectation at every success probability yet can fluctuate. Check the [allowed parameter range](module_03_EN.html#restrict) before invoking exponential-family completeness.

## Comparing estimators {#risk}

**Using the word best without a criterion.** The [quiet-day example](module_04_EN.html#quiet) has a best unbiased estimator. At low rates a biased rule can have smaller squared error risk. Name the loss, parameter range and competitors.

**Applying an unbiased bound to a biased rule.** Use the derivative of the estimator's actual mean in the [covariance identity](module_05_EN.html#bound). Add squared bias for the risk. Check common support and the integral differentiation conditions before using either expression.

**Treating calibration as known.** For the [two-parameter detector](module_05_EN.html#design), a reciprocal diagonal element ignores the second source of uncertainty. Invert the full information matrix and distinguish local from global unbiasedness.

**Translating a distributional limit directly into a mean squared error.** Rare large errors can dominate an expectation even when the [scaled estimator](module_06_EN.html#local) is asymptotically normal. Check uniform integrability of squared scaled errors or compute moments directly.

## Checking a conclusion {#decisions}

**Assuming a one-sided optimal rule works in both directions.** For exponential rates the [opposite alternatives](module_07_EN.html#ex-7-3) favour opposite tails. Specify the direction before seeing the data or choose a two-sided procedure.

**Reading 95 percent coverage as a posterior probability.** Coverage is computed over repeated observations at a fixed parameter. To put probability on parameter values given the sample, specify a prior and calculate a posterior under the model. The [test inversion identity](module_07_EN.html#invert) uses the sampling law alone.

**Discarding units that did not fail.** A unit observed through hour five contributes five hours of exposure and a [survival probability](module_08_EN.html#observed). Dropping six such units multiplies the fitted rate by four in the worked case.

**Reusing a pivot after changing the stopping rule.** Under a fixed deadline, exposure is bounded even after conditioning on the observed number of failures. The [gamma pivot](module_08_EN.html#stopping) uses independent weighted gaps from a planned failure-count stop. State the design before selecting quantiles.
