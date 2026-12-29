---
title: Numerical Analysis
lead: Learn how approximation, roundoff and model sensitivity affect a computed answer, from one arithmetic operation to a grid of temperatures.
---

## Predict an error before running the program {#start}

How accurate is a result displayed to ten decimal places? Work from the quantities that the calculation uses, identify the steps where errors enter, then ask how much those errors can grow. Each lesson leads to a Python experiment you can reproduce with [the example scripts](numerical-analysis-code.zip). Use Python 3.8 or later with its standard library. The examples assume ordinary binary64 floating-point arithmetic.

Review [differentiation](../calculus/module_04_EN.html), [Taylor expansion](../calculus/module_15_EN.html) and [linear systems](../linear-algebra/module_02_EN.html). The last two lessons use [Differential Equations](../differential-equations/index.html). Those who already work with matrix solvers may want to start with the [pivoting experiment](module_04_EN.html#pivoting).

Try each set of three exercises before opening the solutions. Each lesson has a quiz and an interactive experiment. Try [changing the rounding precision](module_01_EN.html#grid), [moving interpolation nodes](module_05_EN.html#noise) or [amplifying a small grid perturbation](module_08_EN.html#modes).

<!-- modules -->

## Use the reference pages {#resources}

Consult the [formula sheet](formulas_EN.html) for bounds, the [glossary](glossary_EN.html) for terminology and [common mistakes](mistakes_EN.html) for diagnostic examples. Finish with the [heat solver project](module_08_EN.html#project). Compare the predicted mode amplification with a measured value and explain any difference.
