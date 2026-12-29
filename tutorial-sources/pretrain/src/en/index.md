---
title: Pretraining in Practice
lead: Train a small decoder on a CPU, recover it from a failed job and use the measurements to plan a larger run.
---

## Start here {#start}

Suppose a training job stops halfway through the night. When you restart it, how do you know which tokens the model will see next? We will build a trainer in three stages. Each stage has a result you can check before going further.

1. **One device, Modules 1–4.** [Port the NumPy decoder](module_01_EN.html#tensors), check gradients, save the loader state and compare two runs on the same tokens. Then measure the cost of a training step and tune a small model.
2. **Many devices, Modules 5–8.** Give each worker its share of the data, parameters or computation. [Inject a failure](module_08_EN.html) and compare the recovered model with an uninterrupted run.
3. **The run, Modules 9–12.** Set a budget, investigate a bad batch and evaluate held-out text. The [capstone](module_12_EN.html) plans a model with about 124 million parameters. You check its initial loss, then rehearse training, recovery and release with a smaller model.

**Before you begin.** You need Python and familiarity with the [decoder](../llm/module_04_EN.html) and [training loop](../llm/module_05_EN.html#training). [AI Module 8](../ai/module_08_EN.html) gives a shorter introduction. Revisit Modules 11, 12 and 17 of [Foundation Models and Pre-training](../llm/index.html) for schedules, numerical stability and the modern decoder, and [Systems for AI](../ai-systems/index.html) for GPU and communication costs.

**Run the labs.** Extract the [Python scripts and data](pretrain-code.zip) together, install the dependencies in `README.txt` and run `python module_01.py` from that directory. Modules 5–8 and 12 use CPU processes with Gloo and local loopback networking. See [running the scripts on Linux and macOS](module_07_EN.html#mac-launch). The separate GPU and cluster examples illustrate deployment. Each module includes worked examples, three solved exercises and a quiz.

<!-- modules -->

## Reference {#reference}

Keep the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) nearby. The [AI study path](../artificial-intelligence/study-path/#train) connects this course to evaluation and deployment.
