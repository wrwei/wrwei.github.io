---
title: Computer Architecture
lead: Follow a program from logic gates to a running pipeline. Predict when doubling arithmetic capacity helps and when a different memory access order matters more.
---

## Where to start {#start}

Start after [Computer Science Fundamentals, Module 9](../cs/module_09_EN.html). You need [binary place value](../cs/module_02_EN.html#s1), Python [loops](../cs/module_03_EN.html#s2) and [lists](../cs/module_03_EN.html#s3). Build a byte adder and an instruction interpreter, then model the cost of executing instructions on a pipelined processor with a cache.

The machines are deliberately small. Distinguish what the instruction set guarantees from what our chosen implementation costs. The project tests this distinction on two scans of the same image.

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](computer-architecture-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library.

Trace the first three transitions by hand. Change one operand, latency or layout and predict which observations must stay fixed. Continue with [Operating Systems](../operating-systems/index.html) to see how a kernel shares these resources.

See the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html).
