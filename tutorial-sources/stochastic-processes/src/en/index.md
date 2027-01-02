---
title: Stochastic Processes
lead: Follow packets through a finite buffer, estimate the chance that a signal crosses a limit and design a queue that meets a deadline.
---

## What can one record tell you? {#start}

A buffer is empty now. It might fill at least once during the next minute, or it might be full exactly one minute from now. Those probabilities can be very different. Working out why will take us from a three-state transition matrix to continuous paths, random observation times and a capacity decision with two competing targets.

Begin with [conditional probability](../math/module_21_EN.html#s3), [conditional expectations](../probability-statistics/module_03_EN.html#variance), [matrix multiplication](../linear-algebra/module_03_EN.html#composition) and basic [calculus](../calculus/index.html). Module 3 uses the strong law of large numbers. For the integration results used in the proofs, see [Measure Theory](../measure-theory/index.html). We state the existence of Brownian motion as a starting point and prove the passage formulas used in the examples.

Each lesson includes an interactive experiment, a calculation to reproduce, three solved exercises and a self-check. Try [a threshold alarm](module_06_EN.html#tradeoff) or [a hidden crossing](module_07_EN.html#intervals). The [Python examples](stochastic-processes-code.zip) use only the standard library. Extract the archive and run `python module_01.py` to compare the probability of filling by a deadline with the probability of being full at that deadline.

<!-- modules -->

## Choose a route {#routes}

For the queueing project, work through Modules 1–5 and [Module 8](module_08_EN.html#brief). For monitoring and first passage, study Modules 1–2 and 4 before [stopping times](module_06_EN.html#stopping) and [Brownian bridges](module_07_EN.html#bridge). Work through all eight to see where the same arguments recur.

Keep the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) nearby. For each answer state the initial law, what information is available and whether the clock runs in steps, ordinary time or events.
