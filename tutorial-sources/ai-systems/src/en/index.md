---
title: Systems for AI
lead: A training step takes nine seconds. Will more workers, fewer memory transfers or a different split across GPUs help? Trace one batch through the system to decide.
---

## Start here {#start}

A worker prepares a batch. A queue holds it until the GPU is ready. A kernel reads its data, and several GPUs exchange gradients before the next update. A delay anywhere along this route can leave expensive hardware waiting. In eight modules you will model each stage, then compare five ways to train the same model on 32 GPUs.

You can complete the main course on a CPU. Extract the [eight Python labs](ai-systems-code.zip), open a terminal in `ai-systems-code` and activate a Python 3 virtual environment. Run `python -m pip install numpy` followed by `python module_01.py`. The download contains the reproducible calculations. Separate experiments in the lessons use local timings, extra packages or a GPU. Their results depend on your machine.

### What to review first

Start with Python. For Modules 1–3, review [processes and threads](../cs/module_10_EN.html#s1) and try [two concurrent increments](../concurrency/module_01_EN.html). Before Module 4, review [caches](../cs/module_09_EN.html), [memory bandwidth](../computer-architecture/module_06_EN.html) and [matrix products](../ai/module_02_EN.html). For the final comparison, use [transformers](../ai/module_06_EN.html), [parallel training](../ai/module_08_EN.html) and [the roofline model](../ai-maths/module_20_EN.html).

### Four experiments in your browser

| Try this | Predict the result before changing the setting |
|---|---|
| [Interleave two updates](module_02_EN.html#interleavings) | In the CAS loop, let both threads read the old value. Which thread has to retry? |
| [Trace a warp's addresses](module_04_EN.html#coalescing) | Shift a contiguous load by one word. How many sectors does it touch? |
| [Compare a ring and a tree](module_07_EN.html#alpha-beta) | Double the latency. Where do the cost curves meet now? |
| [Choose a training layout](module_08_EN.html#layouts) | Tighten the memory budget. Which of the five layouts still fit? |

<!-- modules -->

## Reference {#reference}

Check the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html). Then trace a [data pipeline](../pretrain/module_02_EN.html), [measure a Triton kernel](../triton/module_09_EN.html) or explore [serving a language model](../ai/module_10_EN.html). Return to the [AI study path](../artificial-intelligence/study-path/#systems).
