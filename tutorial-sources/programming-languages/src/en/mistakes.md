---
title: Common mistakes
lead: Change one name, one argument or one field and look for the first rule that stops applying.
---

## Names and evaluation {#names}

**Renaming every matching letter.** In $\lambda x.(\lambda x.x)$ the inner binder shadows the outer one. Renaming just the outer binder to $z$ leaves the whole inner lambda unchanged. See [binding](module_02_EN.html#substitute).

**Evaluating both the argument and the body in the saved environment.** In [the closure example](module_04_EN.html#trace) that would give 20. The argument uses the caller's 100 while the body retains 10.

**Counting demands as actual evaluations.** In the [demand experiment](module_03_EN.html#duplicate), three uses under call by need compute the argument once. Distinguish a lookup of the saved result from its first computation.

## Proof obligations {#proof}

**Applying progress to an open body.** A lambda is already a value. Its body can refer to a parameter whose argument has yet to be supplied. Use substitution before reasoning about execution of that body.

**Taking preservation as the entire safety proof.** A machine with no steps preserves every type vacuously. It gets stuck on $1+2$. The [zero example](module_06_EN.html#experiment) is a less extreme failure.

**Checking only the type of an answer.** Swapping fields of a pair of integers preserves the result type of each projection. Also check the result against the intended semantics in [the project](module_07_EN.html#proof).
