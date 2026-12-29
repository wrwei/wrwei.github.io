---
title: GPU Kernels with Triton
lead: Write a kernel, check its arithmetic against PyTorch and read what the compiler produced for a specific GPU.
---

## Start here {#start}

Suppose a softmax row is too wide to hold on chip. Can you split it into pieces without changing any probabilities? Try the [two-block experiment](module_02_EN.html#online-lab). Carry the same idea into [FlashAttention](module_07_EN.html), where it saves writing an entire matrix of scores to memory. In the [capstone](module_12_EN.html), work out why a faster kernel in isolation can still make a training step slower.

You will need Python, PyTorch and some familiarity with tensor shapes and strides. Review [Systems for AI](../ai-systems/index.html), especially Modules 4–6, or [the cost of a training step](../pretrain/module_03_EN.html). No CUDA C++ is required. The [AI study path](../artificial-intelligence/study-path/#systems) connects these courses.

## Running the examples {#setup}

The browser experiments need no installation. For the [Python labs](triton-code.zip), unzip the download and follow the instructions in `README.txt`. We tested the scripts on Linux with Python 3.12, NumPy 2.4.6, CPU PyTorch 2.16.0 and [Triton 3.9.0](https://pypi.org/project/triton/3.9.0/). Run each script in a fresh process so the [interpreter setting](module_01_EN.html#testing) takes effect before import. Start with `python module_01.py`.

The interpreter runs programs in sequence on the CPU. Offline compilation reveals instructions and resource use for the selected target. Small numerical differences across CPUs are normal. Neither check can establish how parallel writes interact on a GPU or how long a kernel takes there. [Module 9](module_09_EN.html) explains how to measure that time on hardware.

<!-- modules -->

## Reference {#reference}

Keep the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) nearby while solving the exercises.
