---
title: Common mistakes
lead: Small changes in the clock, the available information or the denominator can change a forecast comparison.
---

## Inspect the record first {#record}

**Using row numbers as time.** A sensor may skip hours during outages. Restore a regular timestamp index and record which observations are missing before treating neighbouring rows as [one lag apart](module_01_EN.html#order). If a value is imputed, the imputation must use only data available by the forecast origin.

**Calling a path stationary because it looks flat.** A single constant path can arise after drawing a random level just once. Its time average need never approach the population mean. Specify the [model and dependence conditions](module_01_EN.html#average) used for inference.

**Treating a smooth display as fresh information every day.** Consecutive seven-day averages reuse six observations. Even white-noise inputs give a [lag-one correlation](module_02_EN.html#filter) of $6/7$. Report the raw sampling interval and the averaging window.

## Check the model equations {#model}

**Using the wrong root convention.** The recurrence coefficient $0.8$ is inside the unit circle, while the root of $1-0.8z$ is $1.25$ outside it. Write the [backshift polynomial](module_03_EN.html#polynomials) before interpreting a root plot.

**Giving every forecast the same shock variance.** More than one future shock can enter a multi-step error. For a stable AR(1) the error variance is [a partial geometric sum](module_04_EN.html#horizon). In a finite-history MA model there can also be uncertainty about a past shock.

**Inferring independent innovations from a zero residual sum.** With an intercept this sum vanishes at a least-squares solution. Examine [correlations of residuals and squared residuals](module_05_EN.html#diagnostics) and compare forecasts at new origins.

## Check the scale and frequency {#scale}

**Reading a peak as proof of a repeating calendar effect.** A stationary persistent process can put substantial power near zero. A short window can cause [leakage](module_06_EN.html#lines). Check the sampling interval, compare other windows and assess out-of-sample value.

**Adding marginal variances when restoring a differenced forecast.** With shared shocks, [error covariances](module_07_EN.html#restore) can add or subtract appreciably. Collect coefficients for each shock before squaring, or use the complete covariance matrix.

## Preserve a valid comparison {#decisions}

**Choosing a method with future data.** If selection uses outcomes through day 209, the earliest seven-step forecast using that selection targets day 216. Separate [validation and test origins](module_08_EN.html#origins) and recompute every fitted transformation using only the history.

**Reporting the number of forecasts as the number of independent trials.** A seven-step random-walk error overlaps the next such error by six shocks. Use [paired differences and a dependence analysis](module_08_EN.html#dependence) before making uncertainty statements.
