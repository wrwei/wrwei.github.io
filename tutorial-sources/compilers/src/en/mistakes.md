---
title: Common mistakes
lead: Try a small input that distinguishes a correct pass from a plausible incorrect one.
---

## Before code generation {#source}

**Skipping a bad character.** A search may find 2 and 4 in `2 @ 4` while silently losing `@`. In [the scanner](module_01_EN.html#spans), require a match precisely at the current offset.

**Accepting a prefix.** Parsing the first integer in `2 4` succeeds. The outer driver must still demand the end of input. Try both a trailing numeral and an unmatched closing parenthesis.

**Extending the table too early.** In `let x=2 in let x=x+1 in x` the inner initializer reads the outer value 2. Visit the body with the extended table as in [name resolution](module_03_EN.html#shadow).

## After translation {#target}

**Reading both phi operands.** One path might never define the value from the other path. Check the predecessor at [the join](module_04_EN.html#path) first.

**Changing subtraction while saving registers.** Test $9-(2+3)$. Right-first scheduling should give 4. Getting $-4$ suggests the emitter confused evaluation order with operand position.

**Patching a jump to the last instruction of a branch.** The target needs to be the first instruction after the skipped code. Use the current instruction count as in [the project](module_07_EN.html#patch). Check both taken and untaken jumps.
