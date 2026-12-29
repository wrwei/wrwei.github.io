---
title: Proof Theory
lead: Treat proofs as mathematical objects. Track assumptions, shorten a detour, reconstruct a proof without lemmas and check a counterexample when a proposed inference fails.
---

## Three ways to examine a proof {#start}

In Modules 1–2 write a proof as an expression with named assumptions. In Modules 3–5 work backwards in a classical sequent calculus. Prove that a finite search finds a proof whenever a propositional sequent is valid. In Modules 6–7 watch what changes when you change the logic or allow quantifiers. In Module 8 return to classical propositions and check a submitted proof without trusting the search that produced it.

Review [induction and contradiction](../mathematical-proof/index.html) and [the meaning of derivability](../set-theory-logic/module_07_EN.html#consequence). You will use truth tables, finite trees and a little Python. Module 7 also assumes [first-order semantics](../set-theory-logic/module_06_EN.html).

<!-- modules -->

## What the examples establish {#resources}

The [eight Python experiments](proof-theory-code.zip) need only the standard library. The final checker uses the sequent rules developed here. Its finite tests complement the mathematical proofs. Our completeness and cut elimination arguments apply to the classical propositional calculus specified in Module 3. The later lessons on intuitionistic deduction and quantifiers prove soundness for their stated rules.

Review the [rule sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html). To study how a proof assistant checks a formal argument, try [Formal Methods with Isabelle](../formal-methods/index.html).
