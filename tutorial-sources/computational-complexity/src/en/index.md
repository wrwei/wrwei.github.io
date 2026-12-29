---
title: Computational Complexity
lead: Which decisions can a computer make with limited time or space? Use encodings, certificates and reductions to distinguish evidence about an algorithm from a claim about a problem.
---

## How to approach the course {#start}

Review [algorithm analysis](../cs/module_05_EN.html) and [the limits of computation](../cs/module_13_EN.html) in Computer Science Fundamentals. You will also need [decision problems and machines](../computability/index.html), [Boolean logic](../formal-methods/module_02_EN.html) and [graph algorithms](../data-structures-algorithms/index.html). Be ready to justify both directions of an equivalence and to count the symbols in an output. The examples use explicit graphs and finite strings.

We begin with a table indexed by sums of prices, construct a Boolean formula describing an entire bounded computation, then examine how reusing memory or changing a budget affects a search. In the project, give a verifiable account of why a test suite meets its coverage target and how much smaller it might be.

<!-- modules -->

## Running the examples {#resources}

Use Python 3.10 or later and the standard library for the [seven experiments](computational-complexity-code.zip). Try each small counterexample before changing the input size. Enumeration examples are deliberately small so you can verify the results by hand.

Review the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html). For another use of a translation between decision problems see [mapping reductions in computability](../computability/module_07_EN.html).
