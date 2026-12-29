---
title: Maths for AI and LLMs
lead: Work from next-token probability to training loss, gradient updates and rounding, then on to the maths of generative models, post-training, attention and serving.
---

## Start here {#start}

The first eight modules follow one question. How do we assign a probability to a token sequence, fit the model, and compute the result reliably? The examples use tiny vocabularies and linear predictors so you can work the arithmetic by hand. Begin with fractions, sums and logarithms. [Calculus](../calculus/index.html) and [Linear Algebra](../linear-algebra/index.html) cover the derivative of the logarithm used in Module 2 and the gradients and vectors used from Module 5 on.

Modules 9 to 20 teach the maths that the later modules of the [AI series](../ai/index.html) rely on: variational bounds, diffusion and contrastive learning; policy gradients, PPO and DPO; attention scaling, rotary positions, convolutions and graphs; and the statistics and arithmetic of comparing, training and serving models. They build on the first eight, and each ends with links to the AI sections that use it.

Start at Module 1 if conditional probability is new to you. If you already know probability, try the exercises in Module 3 and then follow the modules on optimisation and numerical computing. Each module ends with worked solutions and a self-check. The [Python examples](ai-maths-code.zip) run with the Python standard library.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises. [Mathematical Foundations](../math/index.html) expands on probability distributions, statistical inference and numerical analysis. The [AI series](../ai/index.html) applies the mathematical ideas to broader machine learning and language modelling.
