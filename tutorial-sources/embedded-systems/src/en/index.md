---
title: Embedded and Real-Time Systems
lead: A greenhouse controller takes a reading every tenth of a second, stops a motor within ten milliseconds and keeps a record of both. Build it in simulation, find out why it runs late and repair it.
---

## Would you trust this log? {#start}

A school greenhouse has a small controller with one processor. It reads a temperature sensor, stops the vent motor when the vent reaches its end stop, writes each record to flash memory and sends a report over a slow serial line. On most days the log looks perfect. One night a single write takes 250 ms. Two readings start late, the motor stops late and nothing in the log says so.

Over seven lessons you will trace that controller in Python, replay the bad night and test the repaired program. Everything is simulated, so you need no hardware. Time in the scripts is a number that the program counts. Each run therefore gives the same answer on every computer. The last lesson asks what such a simulation cannot tell you.

You need Python lists, dictionaries and functions from [Computer Science Fundamentals, Module 3](../cs/module_03_EN.html). [Binary numbers](../cs/module_02_EN.html#s2) help in Modules 2 and 3. Module 5 builds on [scheduling a single core](../operating-systems/module_02_EN.html#slices), and one script in Module 6 uses a small [class](../cs/module_06_EN.html).

<!-- modules -->

## Run the experiments {#resources}

Download the [seven Python scripts](embedded-systems-code.zip) and extract them. Run `python module_01.py` with Python 3.10 or later. All examples use the standard library. Write down what you expect before each run. When a prediction fails, find the first line of the trace where you and the program disagree.

Keep the [timing sheet and formulas](formulas_EN.html), the [glossary](glossary_EN.html) and the [common mistakes](mistakes_EN.html) nearby.

## Where to go next {#next}

- How does a general-purpose system share memory, files and processor time? Continue with [Operating Systems](../operating-systems/index.html) and [Concurrency and Parallel Computing](../concurrency/index.html).
- How often should a controller look at the process it controls? [Control Theory, Module 7](../control/module_07_EN.html#period) chooses the sample period and shows what sampling costs.
- What else can such a controller do? [Robotics](../robotics/index.html) sends a small cart through the same greenhouse at night.
- How do you test a time limit when your clock is uncertain? Try [the 296 ms recording](../systems-integration/module_04_EN.html#clock).
- What could hurt somebody? Meeting every deadline does not make a system safe. Start with [System Safety and Assurance](../system-safety/index.html).
