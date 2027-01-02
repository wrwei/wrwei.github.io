---
title: Maths for AI and LLMs
lead: Work from next-token probability to training loss, gradient updates and rounding, then on to the maths of generative models, post-training, attention and serving.
---

## Start here {#start}

The first eight modules follow one question. How do we assign a probability to a token sequence, fit the model, and compute the result reliably? The examples use tiny vocabularies and linear predictors so you can work the arithmetic by hand. Begin with fractions, [sums](../math/module_01_EN.html#s5) and [logarithms](../precalculus/module_07_EN.html#log). Module 2 uses the [derivative of the logarithm](../calculus/module_06_EN.html#logarithms). From Module 5 on you need [vectors](../linear-algebra/module_01_EN.html#vectors) and [gradients](../calculus/module_17_EN.html#gradient).

Modules 9 to 20 develop the maths used in the [AI series](../ai/index.html). Start with variational bounds, diffusion and contrastive learning. Then study how models learn from feedback and how attention, rotary position embeddings, convolutions and graph networks work. The final modules show how to compare models and estimate the cost of training and serving them. Each module links to applications in the AI series.

Start at Module 1 if conditional probability is new to you. If you already know probability, try the exercises in Module 3 and then follow the modules on optimisation and numerical computing. Each module ends with worked solutions and a self-check. The [Python examples](ai-maths-code.zip) run with the Python standard library.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises. [Mathematical Foundations](../math/index.html) expands on probability distributions, statistical inference and numerical analysis. The [AI series](../ai/index.html) applies the mathematical ideas to broader machine learning and language modelling.
