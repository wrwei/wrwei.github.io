---
title: Pretraining in Practice
lead: Run a pretraining job with the tools real teams use, from one device to many, and from a budget to a model card.
---

## Start here {#start}

Foundation Models and Pre-training explains what pretraining does and why; this series is about doing it. One project runs through it, a trainer of a few hundred lines that grows from Foundation Models' toy decoder to a GPT-2-small-class model of about 124 million parameters. Part 1 works on one device: the model in PyTorch, data stored as tokens and read back exactly, the levers that make a device fast, and the modern decoder trained with a sweep and a schedule. Part 2 spreads the work over many devices: data parallelism, sharding with ZeRO and FSDP, tensor, pipeline and context parallelism, and the clusters and jobs that run them. Part 3 is the run itself: planning it from a budget, running and steering it, evaluating and releasing the model, and a capstone recipe from budget to model card.

The numerical labs use Python, NumPy, tokenizers and a CPU build of PyTorch. Several processes on one CPU stand in for several GPUs, so data, sharded, tensor and pipeline parallelism run for real at toy size, with their memory and communication measured. The same scripts, configured for GPUs and clusters, appear beside them, with the figures that published runs report. Each module has worked examples whose numbers are checked, three exercises with solutions and a short self-check.

**Running the multiprocessing labs.** The scripts for Modules 5–8 and 12 use `fork`. Use Linux with Gloo and local loopback communication for those examples. Windows lacks `fork`, and the [Python documentation](https://docs.python.org/3/library/multiprocessing.html#contexts-and-start-methods) warns that it can crash child processes on macOS. Mac users can follow the [Module 7 launch instructions](module_07_EN.html#mac-launch) to reproduce that experiment.

You need [Foundation Models and Pre-training](../llm/index.html), at least Modules 4, 5, 11, 12 and 17, or [AI Module 8](../ai/module_08_EN.html), and Python. [Systems for AI](../ai-systems/index.html), on GPUs, communication and the anatomy of a training step, helps from Part 2 on.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises.
