---
title: Programming Language Theory
lead: Build a precise model of function calls. Follow a name through a rewrite, turn evaluation rules into Python and prove a safety guarantee for a typed language.
---

## Start with a puzzling calculation {#start}

Two calculators disagree on `9 - 3 - 1`. Finding the first point where they disagree leads to three questions. What tree represents the text? Which operation runs next? Which behaviours can we exclude before execution? These questions return in the project when you design pairs and projections for a language with functions.

You will need [recursive functions and trees](../cs/module_07_EN.html) and [induction](../mathematical-proof/index.html). Read the examples as definitions for a small language. Python provides a way to test those definitions. Its own evaluation rules can differ.

<!-- modules -->

## Keep a trace and a derivation {#practice}

Download the [seven Python experiments](programming-languages-code.zip). Use Python 3.10 or later with the standard library and assertions enabled. For each new constructor draw a tree and predict one result before running the script. Then construct a case that ought to fail.

Keep the [rules](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) beside your notes. Continue with [Compilers](../compilers/index.html) to see how an implementation can preserve the meaning of a tree.
