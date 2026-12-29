---
title: Measure-Theoretic Probability
lead: Learn why rare events can control expectations, which information a forecast uses and when averages of independent observations converge.
---

## A sequence of experiments on one probability space {#goal}

A monitor raises alarms with smaller and smaller probabilities. Will the alarms eventually cease? An estimator converges to zero on every sample path. Must its average error vanish? A simulator assigns positive probability to every finite binary record. Can it reproduce another law on infinite sequences by changing weights? Each question depends on the order of quantifiers, the information available or the type of limit.

This course builds on [Probability and Mathematical Statistics](../probability-statistics/index.html) and [Measure Theory](../measure-theory/index.html). Review [monotone convergence](../measure-theory/module_05_EN.html#mct), [dominated convergence](../measure-theory/module_06_EN.html#dct), [products](../measure-theory/module_07_EN.html#product) and [densities](../measure-theory/module_08_EN.html#rn). Module 7 also uses elementary complex exponentials.

Each lesson includes a proof to reconstruct, three solved exercises, a short quiz and a reproducible calculation. The [Python examples](measure-probability-code.zip) use the standard library. Run `python module_08.py` to see how a sampling law that makes a rare event nearly certain can still yield a poor estimate.

<!-- modules -->

## How to check your progress {#routes}

Try deriving the strong law from the finite-variance series argument before reading the truncation proof. For the central limit theorem, identify where independence, the second moment and a candidate limiting law are each used. In the final project compare the exact variance of an estimator with the variance it reports on one run.

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) while working. For applications to hitting times, alarms and continuous paths, continue with [Stochastic Processes](../stochastic-processes/index.html).
