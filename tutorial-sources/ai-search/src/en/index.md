---
title: Search and Planning
lead: A travelling shadow show needs a working projector on stage. Find a route, schedule the preparations and decide whether to scan for the slide before choosing a drawer.
---

## Start with a rehearsal {#start}

You need [sets](../math/module_03_EN.html#s1), [simple inequalities](../precalculus/module_01_EN.html#sign) and Python [loops](../cs/module_03_EN.html#s2), [tuples and dictionaries](../cs/module_03_EN.html#s3). [Graph theory](../graph-theory/module_01_EN.html) supplies the language of paths and edges. Each room fits on a card. Keep separate cards for two visits whenever what the cart can do next depends on how it got there.

The rehearsal counts actions. The main hall measures minutes. First trace the search on a fixed map. Then derive a lower bound, generate new states from action rules and finally plan around a hidden slide. All rules and timings describe a fictional show.

<!-- modules -->

## Work through the case {#workshop}

Extract the [seven scripts](ai-search-code.zip) and run `python module_01.py` with Python 3.10 or later and assertions enabled. Only the standard library is needed. Before changing a rule, predict the first entry in the trace that will differ. Use the [A* experiment](module_03_EN.html#reopen) to isolate one such change.

Use the [reference sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) to audit the [final plan](module_07_EN.html#project). For a different setting where outcomes have probabilities, compare [reinforcement learning](../rl/index.html). To plan a way for a body that takes up room, continue with [Robotics, Module 6](../robotics/module_06_EN.html#grow).
