---
title: Common mistakes
lead: When a conclusion changes unexpectedly, trace the record, the conditional law and the decision separately.
---

## Before fitting {#inputs}

**Using the unselected likelihood for a selected report.** In the [positive-report example](module_01_EN.html#selection) choosing a setting first and then requiring a positive count within that setting introduces a parameter-dependent normaliser. Write the order of selection before updating.

**Interpreting a Bayes factor as posterior probability.** A factor of four multiplies [prior odds](module_01_EN.html#odds) of one to three into four to three. The resulting posterior probability is four sevenths. Compare on the same observation space throughout.

**Letting a convenient prior choose the unit of analysis.** Ten inspections from the same batch share an unknown probability. Ten inspections on unrelated batches may follow a different predictive law. Specify the [future sampling unit](module_06_EN.html#predict) before calculating a tail.

**Calling a prior flat without a coordinate.** Changing from probability to log odds changes the density through the [Jacobian](module_03_EN.html#scale). A constant positive density over the entire log-odds line cannot be normalised. Check posterior existence even at all-zero or all-one outcomes.

**Updating mixture components and keeping their prior weights.** A count that surprises one component more than another changes the [posterior component odds](module_03_EN.html#mixture). Reweight each component by its own predictive probability.

## Interpreting uncertainty {#reports}

**Predicting a count from a single posterior mean.** For one Bernoulli item the posterior mean works. Two conditionally independent items sharing a probability with positive posterior variance have [positive predictive covariance](module_02_EN.html#spread). Integrate the count law or simulate one common probability per replicate.

**Promising pointwise coverage from a credible set.** A [prior average of repeated-sample coverage](module_04_EN.html#coverage) follows from posterior probability under a proper joint model. Coverage at every fixed parameter is a separate property.

**Turning a tail probability into an action without costs.** In the [screening example](module_08_EN.html#sensitivity), incomplete prevention or a higher price changes the threshold. Specify losses for every action under each relevant outcome.

**Treating a posterior predictive tail as a calibrated p-value.** Reusing the record for fitting and checking can concentrate tail areas around the middle even under the model. Inspect the [normal example](module_05_EN.html#calibration) and separate exploratory checks from evaluation on new data.

## After simulation {#computation}

**Keeping only accepted moves.** The repeated states in a [Metropolis–Hastings run](module_07_EN.html#mh) encode holding times. Removing them can change the target frequencies, even in a two-state problem.

**Reporting the number of draws as independent information.** Compute or estimate dependence for the [specific posterior average](module_07_EN.html#errors) used in the decision. Compare dispersed runs and numerical uncertainty with the distance to the decision threshold.

**Declaring a winner after one held-out batch.** A probability forecast and a thresholded decision can be scored in different ways. Under a [strictly proper scoring rule](module_08_EN.html#score), reporting the true distribution uniquely optimises the expected score. Keep forecasts issued before the outcome and compare performance across many batches.
