---
title: Fourier Analysis
lead: A square wave has infinitely many harmonics. Follow them through approximation, sampling and diffusion to see what frequency information can and cannot recover.
---

## Start here {#start}

One approximation to a square wave always rises too high beside a jump, even while its total squared error goes to zero. Another stays inside the allowed range. Heat flow also stays in range and smooths the jumps immediately. The differences come from the weight each method assigns to a frequency.

Start with [integration](../calculus/module_09_EN.html#definite-integral), [geometric sums](../precalculus/module_08_EN.html#sum) and [Euler's formula](../complex-analysis/module_02_EN.html#exponential). [Real Analysis](../real-analysis/index.html) reviews limits and uniform convergence. Modules 4–8 use [Measure Theory](../measure-theory/index.html) for Lebesgue integration and convergence theorems. [Functional Analysis](../functional-analysis/index.html) gives more background on orthogonal projection. All complex inner products here are linear in the first argument.

Read Modules 1–4 in order for Fourier series. Modules 5–6 move to the line, where angular frequency is continuous. Module 7 connects the two settings to a discrete grid. The final heat equation draws on Modules 1–6. Each lesson includes three solved exercises and a self-check. The [Python examples](fourier-analysis-code.zip) use only the standard library.

<!-- modules -->

## Reference {#reference}

Check the [formula sheet](formulas_EN.html) before moving between normalisations, use the [glossary](glossary_EN.html) to locate proofs and consult [Common mistakes](mistakes_EN.html) when a reconstruction has the right shape but the wrong scale.
