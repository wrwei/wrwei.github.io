---
title: Concurrency and Parallel Computing
lead: Two gates count two visitors as one. A transfer waits forever. A fast worker puts a later frame first. Trace each failure and build a program that preserves the order clients expect.
---

## What to know first {#start}

You should be familiar with Python [lists](../cs/module_03_EN.html#s3) and [functions](../cs/module_03_EN.html#s4), [basic graphs](../graph-theory/module_01_EN.html#layers) and the [introduction to operating systems](../cs/module_10_EN.html). A useful habit for this course is to keep separate columns for shared state, private values and what a client has observed. Try the gate simulator before reading its complete list of histories.

<!-- modules -->

## Make predictions before timing {#run}

Extract the [Python examples](concurrency-code.zip) and run `python module_01.py` with Python 3.10 or later. Most examples control the schedule explicitly. Modules 3 and 7 use real threads. Check that the result meets the specification whichever thread finishes first. For timing and caches see [Computer Architecture](../computer-architecture/index.html). For a producer that cannot wait for space, see [the ring buffer](../embedded-systems/module_06_EN.html#ring) in Embedded and Real-Time Systems.

Use the [reference sheet](formulas_EN.html) for bounds, the [glossary](glossary_EN.html) for terminology and [common mistakes](mistakes_EN.html) to challenge a proposed fix.
