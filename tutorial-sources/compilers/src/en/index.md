---
title: Compilers
lead: Follow a small integer language from source text to executable instructions. Along the way, decide which properties each translation must preserve.
---

## Trace the same calculation twice {#entry}

Start with `let x = 2 + 3 in x * (x - 1)`. A source interpreter should return 20. So should a machine running the compiled instructions. In between, the name `x` will become a slot, a temporary result or even a known constant. Each form is useful for a different decision.

You will need [Python and tree traversal](../cs/module_07_EN.html). [Programming Language Theory](../programming-languages/index.html) explains scope and evaluation. [Formal Methods Module 14](../formal-methods/module_14_EN.html) proves a stack compiler correct. Here you will also implement a front end, reason about branches, schedule instructions and test the translation across the entire pipeline.

<!-- modules -->

## Run the full pipeline {#work}

Use the [seven Python scripts](compilers-code.zip) with Python 3.10 or later and the standard library. Keep assertions enabled. The final script includes the earlier scanner, parser and resolver. Try a nested conditional whose branches disagree, then a shadowed name. Record the first representation that differs from your prediction.

Consult the [translation rules](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) when diagnosing the first difference.
