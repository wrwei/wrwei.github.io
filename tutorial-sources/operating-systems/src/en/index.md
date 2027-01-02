---
title: Operating Systems
lead: How does a kernel share a processor, memory and persistent storage? Trace the decisions behind a slow read and see which delays another runnable job can hide.
---

## Where to start {#start}

Begin after [Computer Science Fundamentals, Module 10](../cs/module_10_EN.html). Review [registers and instruction execution](../computer-architecture/module_02_EN.html) if saving a program counter is unfamiliar. Use Python dictionaries, loops and queues to run the experiments.

The first two lessons ask who can run. Next, study how a waiting thread wakes, how a virtual address finds a page and which page leaves when memory fills. The final lessons recover an interrupted file update and combine CPU scheduling with a device wait.

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](operating-systems-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library.

Each script models a policy in memory. Mark events on paper and predict the first step at which changing one rule could affect the trace. For a closer study of coordination, continue with [Concurrency and Parallel Computing](../concurrency/index.html). When a correct result can also come too late, continue with [Embedded and Real-Time Systems](../embedded-systems/index.html).

See the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html).
