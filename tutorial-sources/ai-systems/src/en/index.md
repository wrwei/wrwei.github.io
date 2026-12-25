---
title: Systems for AI
lead: Learn the layer of computing that AI runs on, from Python threads to GPU kernels and the links between devices, and cost a whole training step.
---

## Start here {#start}

The AI series explains how large models are trained and served across many devices: memory accounting, parallel layouts, batching and the roofline. This series teaches the layer underneath. Part 1 is concurrency on one machine: threads, processes and asyncio in Python, the atomic operations and memory ordering beneath locks, and pipelines that keep a GPU fed. Part 2 goes inside the GPU: how a kernel runs, why tiling and fusion make kernels fast, and how to measure performance honestly. Part 3 is communication: the cost of collectives over different links, and a model of a whole training step that puts compute, memory, communication and overlap together.

No GPU is needed. Behaviour that depends on the machine is shown as a deterministic simulation whose numbers are checked, followed by a real experiment for you to run. Each module has worked examples, three or four exercises with solutions and a short self-check.

You need Python, and to know what a matrix product and a transformer are, from [AI Modules 2](../ai/module_02_EN.html) and [6](../ai/module_06_EN.html). [Computer Science Fundamentals, Modules 9 and 10](../cs/module_10_EN.html#s1), on caches, processes and threads, and [Maths for AI and LLMs, Module 20](../ai-maths/module_20_EN.html), on FLOPs and the roofline, help. The series meets [AI Module 8](../ai/module_08_EN.html), on parallel training, and [Module 10](../ai/module_10_EN.html), on serving, and links to them rather than repeating them.

<!-- modules -->

## Reference {#reference}

Use the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) while solving the exercises.
