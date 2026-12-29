---
title: Common mistakes
lead: Test each claim on a word short enough to trace completely.
---

## Lost paths {#machines}

**Ignoring the initial closure.** In [Module 1](module_01_EN.html#guess), S has no consuming edge. Without the silent move to A the scanner would reject even 10.

**Swapping the accepting and nonaccepting states of an NFA.** A word may have two runs, one ending in an accepting state and the other in a nonaccepting state. Swapping makes the second run accept, so the word is still accepted. Build a complete DFA first.

**Confusing no words with one empty word.** Concatenating with $\{\varepsilon\}$ leaves a language unchanged. Concatenating with $\varnothing$ yields $\varnothing$.

## Faulty evidence {#grammar}

**Two orders, one tree.** Expand the two occurrences of $S$ on the right of $S\to(S)S$ in opposite orders. The same tree can result. Show two different trees or two distinct leftmost derivations for the same word to establish ambiguity.

**Pumping only one piece.** In [Module 6](module_06_EN.html#repeat) the two side pieces use the same exponent. Deleting only one may create a string the lemma never promised.

**Stopping at a local match.** The word `abab` contains `ab` twice. In [the project](module_07_EN.html#example) both matches succeed locally but cannot combine to form S over the entire word.
