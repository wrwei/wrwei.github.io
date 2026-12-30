---
title: Foundation Models and Pre-training
lead: Train a tiny language model, diagnose what it learns and plan a larger run with a fixed budget.
---

## Start here {#start}

“The small cat near some dogs …” Should the next word be *sees* or *see*? A model can predict most words well and still follow the nearest noun when it chooses a verb. [Train two small decoders](module_05_EN.html#training) and measure how much probability each gives the correct verb forms. Compare that result with their average loss.

A foundation model learns from broad data and can be adapted to many tasks. Here we start with a language whose grammar we know. In [Module 1](module_01_EN.html#floor) you can calculate the source's entropy rate, a lower bound on long-run expected loss. Short samples fluctuate. Later, use the same language to isolate the effects of duplicates, mixtures, architecture and the last steps of training.

Review [probability and logarithms](../ai-maths/index.html) or [Mathematical Foundations](../math/index.html) (Modules 21–23), then [vectors and matrices](../linear-algebra/index.html) (Modules 1–4). For Modules 4 and 5, review [neural networks](../ai/module_02_EN.html) and [gradient descent](../ai-maths/module_05_EN.html). Each lesson includes worked examples, three exercises with solutions and three self-check questions.

Download the [20 NumPy labs](llm-code.zip). Extract the archive and open a terminal in `llm-code`. With a Python 3 virtual environment active, run `python -m pip install numpy` and `python module_01.py`. Compare the output with the lesson before changing a parameter. Training results can vary slightly across numerical libraries.

New to array code? Review [NumPy basics](../math/numpy_primer_EN.html#arrays). In the optional [NumPy batch lab](../math/numpy_batches_EN.html), follow four next-token predictions from the input slices to the gradient of the output matrix.

| Try in your browser | Predict before changing the controls |
|---|---|
| [Merge tokens](module_03_EN.html#bpe) | How many overlapping pairs can one merge replace in `aaaa`? |
| [Find near duplicates](module_08_EN.html#minhash) | Which settings admit more weak matches? |
| [Allocate compute](module_10_EN.html#beyond) | At fixed compute, what happens to the token budget if you double the model size? |
| [Extend a context](module_19_EN.html#rope-window) | Which coordinate pairs change most when the RoPE base grows? |
| [Schedule checkpoints](module_20_EN.html#checkpoint-lab) | How does a slower save affect the best interval? |

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) as you work. The [AI series](../ai/index.html) also covers post-training and serving. For the next project, see the [AI study path](../artificial-intelligence/study-path/#train) and [Pretraining in Practice](../pretrain/index.html).
