---
title: Formal Methods with Isabelle
lead: A sorting program returns the scores in order but drops a pupil’s mark. How would you rule that out for every input? Learn to state exactly what a program must do, then prove it in Isabelle/HOL.
---

## Who this series is for {#who}

You need a little programming experience in any language and school algebra. We introduce logic,
proof and the proof assistant from the beginning. Start with [Module 1](module_01_EN.html) to see
why sorting `[80, 55, 80]` requires more than getting the order right. Later you will
[prove insertion sort correct](module_12_EN.html#isort-theorem) for lists of any length.

## What you will be able to do {#outcomes}

- Write precise specifications in propositional and predicate logic, and reason with sets, relations,
  functions and induction.
- Build natural-deduction proofs by hand and replay them in Isabelle.
- Define functions and data types in Isabelle/HOL and prove their properties with automation,
  structured Isar proofs and induction.
- Verify functional programs, [prove state invariants](module_13_EN.html#invariants) and
  [prove a small compiler correct](module_14_EN.html#proof).

## How it works {#how}

Plan for about 51 hours across 14 modules. Each module opens with its prerequisites and ends with
exercises at three levels, worked solutions and a quiz. Mark a module as done to resume here in
either language. Progress stays in this browser when local storage is available.

1. **Set up.** [Install Isabelle2026](module_01_EN.html#install) and
   [create your first theory](module_01_EN.html#first-file).
2. **Predict.** Before running a command, write down the result or the proof goal you expect.
   Some examples fail on purpose. Compare the first error with the explanation below it.
3. **Check.** Try each exercise before opening its solution. Use the
   [proof methods](cheatsheet_EN.html) and [message lookup](troubleshooting_EN.html) when you get stuck.

<!-- modules -->

## Applied project {#model-verification}

[Isabelle for model verification](model-verification/index.html) uses the same Isabelle2026
installation. Decide whether a request to change a lid’s angle should be allowed, prove the guard
preserves the angle invariant and check a translation between two representations. The
[eight exercises](model-verification/exercises/) lead to an optional
[trace lab](model-verification/exercises/#trace-lab). Discover why two identical readings can hide
different decisions and prove a property of every state in a finite run.

## Reference and downloads {#reference}

- [Cheat sheet](cheatsheet_EN.html) for notation, commands and proof rules.
- [Troubleshooting](troubleshooting_EN.html) for 62 diagnostics and symptoms. Search by a few words from the Output panel.
- [Bilingual glossary](glossary_EN.html) with 368 terms. Search in either language, then follow a link to the explanation.
- [Theories and solutions for Modules 1–14](formal-methods-theories.zip). Each module has its own theory and a second file importing it for the solutions. Deliberate failures and unchecked templates stay on the pages.
- [Project and solutions](../isabelle/examples/isabelle-tutorial.zip) and [trace lab](../isabelle/lid-traces.zip). Extract each ZIP to a separate folder. Both include the same base theory.

The proofs and exercise solutions were checked with Isabelle2026. Commands marked **fails on purpose**
were checked separately for the expected errors. Results marked as examples of a single run can vary,
particularly when Isabelle searches for proofs.

## Going further {#further}

For more practice with Part I, try [Mathematical Foundations](../math/index.html). To compare a proof
with evidence from a recorded run, investigate the [locker timing lab](../mde/locker_EN.html#experiment).
Which assumptions about the log would you need before drawing a conclusion about the system?

The Documentation panel in Isabelle/jEdit includes Tobias Nipkow’s *Programming and Proving in Isabelle/HOL*.
His book *Concrete Semantics*, written with Gerwin Klein, develops the semantics of programming languages
in Isabelle. The [Archive of Formal Proofs](https://www.isa-afp.org) collects machine-checked developments.
