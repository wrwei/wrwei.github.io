---
title: Common mistakes
lead: Use these short tests when reviewing your own proof or a classmate's draft.
---

## Does the proof match the statement? {#target}

**Choosing too late.** The claim $\exists M\in\N\,\forall n\in\N,\ n<M$ is false. Choosing $M=n+1$ uses a number that has yet to be specified. Write the allowed dependencies next to each witness. See [Module 1](module_01_EN.html).

**Reversing an implication.** From “all squares are rectangles” one cannot infer that every rectangle is a square. A rectangle of sides 2 and 3 tests the missing direction. See [Module 4](module_04_EN.html).

**Comparing without constructing.** Assuming two real solutions of $e^x=0$ and showing they agree would leave the crucial question unresolved. In fact $e^x>0$ for every real $x$. See [Module 6](module_06_EN.html).

## Does every step work? {#steps}

**Cancelling a possible zero.** From $ax=ay$ we may infer $x=y$ over the reals if $a\ne0$. Set $a=0,x=1,y=2$ to test what goes wrong otherwise.

**Skipping a transition.** A step valid only when $k\ge2$ cannot connect a base case at 1 to a result at 2. Try [the tiles](module_07_EN.html#overlap) by hand.

**Testing instead of proving.** A single failure refutes a universal claim. Successful tests prove it only if they exhaust the domain or a proved reduction covers the other cases. Compare the [truth table](module_04_EN.html#implication) with [four stations](module_08_EN.html#lab).
