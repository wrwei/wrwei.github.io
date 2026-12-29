---
title: Statistical Inference
lead: Work out what a sample can identify, which errors an estimator can avoid and how the observation rule changes a test.
---

## Two incomplete records {#aim}

A detector reports six events per hour but misses an unknown fraction of arrivals. Can a longer run reveal the underlying intensity? A laboratory reports four failures. The four units ran for a total of ten hours before they failed. Should we raise an alarm? The detector needs a calibration experiment. The laboratory may need to retrieve the records for units that were still operating. In both cases the first calculation is the probability law of what was recorded.

This course builds on [Probability and Mathematical Statistics](../probability-statistics/index.html). The proofs use [conditional expectation](../measure-probability/module_04_EN.html#tools), convergence and the central limit theorem from [Measure-Theoretic Probability](../measure-probability/index.html), plus calculus and elementary matrix algebra. For a first reading, use the binomial and Poisson proofs of completeness before returning to the general exponential family argument.

Each lesson includes a worked derivation, three solved exercises, a short quiz and a calculation. The [Python examples](statistical-inference-code.zip) use only the standard library. Run `python module_07.py` and `python module_08.py` together after reading the final case. Explain why the same four times are compatible with different conclusions.

<!-- modules -->

## What you should be able to defend {#practice}

For a new problem, name the estimand, observations and sampling assumptions. Look for parameter pairs with the same law. When proposing an estimator, specify the comparison class and loss. When reporting an interval, identify which repeated experiments provide its coverage and whether that claim is exact or asymptotic. Try writing these statements for the [fixed-deadline lifetime experiment](module_08_EN.html#observed) before opening the solution.

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) to check hypotheses while working. For the connection between gamma laws and independent waiting times, see [Stochastic Processes](../stochastic-processes/module_04_EN.html#arrivals).
