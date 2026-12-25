---
title: Foundation Models and Pre-training
lead: Follow a foundation model from tokens and objectives through data, scale and training to evaluation, adaptation and what is inside it.
---

## Start here {#start}

A foundation model is trained once, on a broad body of text, and then adapted to many tasks. This series follows such a model through its life. Part 1 says what a language model is and how it is measured, how the idea of pretraining grew, and how text becomes tokens. Part 2 builds the model and its objective: the transformer as a language model, a tiny one trained by hand, and the objectives other than predicting the next token. Part 3 is the data: where it comes from, how duplicates and test sets are kept out, and how sources are mixed and documented. Part 4 is scale: scaling laws, optimisation that survives growth, stability and the cost of a run. Part 5 uses the model and looks inside it: evaluating it, adapting it, extending it beyond text, and what to measure before releasing it. Part 6 goes deeper into today's recipe: the modern decoder, what pre-training learns along the way, how training sequences are built and contexts extended, and how a real run is staged and kept alive.

A synthetic language runs through the series. It has sentences such as "the small cat near some dogs sees a bird", produced by a small probabilistic grammar whose entropy is known exactly, so every model's loss can be set against the floor no model can beat. Every example runs in seconds on an ordinary computer with Python and NumPy. Each module has worked examples whose numbers are checked, three exercises with solutions and a short self-check.

You need probability and logarithms, from [Maths for AI and LLMs](../ai-maths/index.html) (Modules 1–3) or [Mathematical Foundations](../math/index.html) (Modules 21–23), vectors and matrices from [Linear Algebra](../linear-algebra/index.html) (Modules 1–4), and gradient descent ([Maths for AI and LLMs, Module 5](../ai-maths/module_05_EN.html)). From Module 4 on, a small neural network helps, as in [Module 2 of the AI series](../ai/module_02_EN.html). The [AI series](../ai/index.html) covers the transformer, pretraining, post-training and serving at real scale; this series links to it rather than repeating it.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises.
