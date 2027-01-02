---
title: Scientific Computing
lead: Build and test a numerical experiment from the first grid to a prediction at unseen sensors.
---

## Start here {#start}

How much heat must a rod generate to explain a set of measured temperatures? Many source patterns can predict similar temperatures. We first build a forward solver with a known error, then explore the consequences of storing, parallelising and differentiating it. The final project shows which information survives the measurement process.

Use Numerical Analysis for the background on [rounding](../numerical-analysis/module_01_EN.html#rounding), [conditioning](../numerical-analysis/module_02_EN.html#conditioning) and [discretisation](../numerical-analysis/module_06_EN.html#differences), and Linear Algebra for [inner products](../linear-algebra/module_01_EN.html#dot) and [eigenvalues](../linear-algebra/module_09_EN.html#eigenpairs). Module 6 draws on [repeated sampling](../probability-statistics/module_05_EN.html#sampling), and Module 7 uses the [multivariable chain rule](../calculus/module_17_EN.html#chain-rule).

Modules 1–4 develop a solver and its tests. Modules 5–6 study reductions and random sampling. Modules 7–8 use gradients to verify an inverse problem. The [Python examples](scientific-computing-code.zip) run independently with the standard library. Each module includes solved exercises and a quiz. Before running an experiment, record which quantities should change and which should remain fixed.

<!-- modules -->

## Reference {#reference}

Keep the [formula sheet](formulas_EN.html) nearby for error bounds and update rules. Consult the [glossary](glossary_EN.html) for terminology and [Common mistakes](mistakes_EN.html) when a test fails.
