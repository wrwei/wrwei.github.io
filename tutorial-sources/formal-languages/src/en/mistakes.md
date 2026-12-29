---
title: Common mistakes
lead: Test each claim on a word short enough to trace completely.
---

## Lost paths {#machines}

**Ignoring the initial closure.** In [Module 1](module_01_EN.html#guess), S has no consuming edge. Without the silent move to A the scanner would reject even 10.

**Swapping NFA final states.** A word with two runs ending on opposite sides of the acceptance boundary could be accepted both before and after the swap. Determinise first.

**Confusing no words with one empty word.** Concatenating with $\varepsilon$ leaves a language unchanged. Concatenating with $\varnothing$ yields $\varnothing$.

## Faulty evidence {#grammar}

**Two orders, one tree.** Expand the two children of $S\to(S)S$ in opposite orders. The same tree can result. Show two structures or two leftmost derivations to establish ambiguity.

**Pumping only one piece.** In [Module 6](module_06_EN.html#repeat) the two side pieces use the same exponent. Deleting only one may create a string the lemma never promised.

**Stopping at a local match.** The word `abab` contains `ab` twice. In [the project](module_07_EN.html#example) both matches succeed locally but cannot combine to form S over the entire word.
