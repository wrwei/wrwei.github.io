---
title: Common mistakes
lead: Use a short input or a change of quantifiers to locate the first unjustified inference.
---

## Losing a case {#cases}

**“A machine starting in an accepting state accepts every word.”** It accepts the empty word. It can leave the accepting state on the first symbol. Always follow transitions to the end in a finite automaton.

**“Equal counts prove membership in the two-block language.”** Try 0101. The [marking algorithm](module_03_EN.html#proof) also checks the order by refusing to cross a used one on the way to another zero.

**“Reject and loop mean the same thing.”** They both exclude a word from the recognised language. One contributes a yes instance of the halting problem and the other contributes a no instance.

## Losing a quantifier {#quantifiers}

**“My search kept running, so the problem is undecidable.”** A search for an integer square root by equality alone diverges on 2. Testing for an overshoot gives a decider for the same language. Undecidability rules out every candidate decider.

**“A reduction may wait until the source answer is known.”** A mapping reduction must finish producing the target instance on every input. Write a description containing the simulation as in [Module 7](module_07_EN.html#emptiness).

**“The state and head have returned, so the run repeats.”** The head may have changed the tape. Check the complete configuration in the [window project](module_08_EN.html#certificate). An exit from a finite window also leaves open whether the machine will ever return.
