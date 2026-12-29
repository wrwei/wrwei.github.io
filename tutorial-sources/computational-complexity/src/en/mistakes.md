---
title: Common mistakes
lead: Test a proposed proof by changing the representation or reversing one logical step.
---

## The wrong measure {#time}

**A table of size $T$ is always polynomial.** A target written with $b$ binary bits may be as large as $2^b-1$. In [Module 1](module_01_EN.html#budget), the table length depends on the value.

**Many calls imply large memory.** Recursive calls executed one after the other can reuse their workspace. In [Module 5](module_05_EN.html#reach), count the largest stack of simultaneous calls.

**A fixed budget always gives a useful bound.** Even $2^kN^2$ can be enormous for $k=100$. Record actual parameter values and the operations being counted.

## The wrong implication {#logic}

**A rejected certificate proves a no instance.** A triangle rejects the all-zero colouring but accepts three distinct colours. To reject the instance, exclude all permitted certificates.

**Reducing my problem to a hard one proves hardness.** Even an easy question can be mapped to fixed yes or no instances after solving it. Follow the direction in [Module 3](module_03_EN.html#arrow).

**A greedy answer certifies minimum cost.** In the [coverage project](module_07_EN.html#audit), the largest set leaves two requirements that force distinct extra tests. A verified pair of smaller sets beats that greedy choice.
