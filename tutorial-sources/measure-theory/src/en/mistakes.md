---
title: Common mistakes
lead: A counterexample often reveals the role of a hypothesis more quickly than another calculation.
---

## Taking arbitrary unions {#unions}

A singleton has Lebesgue measure zero, yet the union of all singletons in $[0,1]$ has measure one. Both [countable additivity](module_02_EN.html#measure) and the rule for combining statements that hold almost everywhere require attention to countability.

## Subtracting infinite measures {#infinity}

Under counting measure the integers from $n$ onward have infinite measure and decrease to the empty set. To use [continuity from above](module_02_EN.html#continuity), first find a member of the decreasing sequence with finite measure.

## Using signs without integrability {#signs}

On the positive integers, $(-1)^{k-1}/k$ has convergent partial sums in the given order. Its positive and negative parts both have infinite integral under counting measure. The [signed integral](module_06_EN.html#signed) is undefined.

## Confusing bounds on integrals with domination {#domination}

For $f_n=n\mathbf1_{(0,1/n)}$ all integrals are one, but the pointwise limit is zero. [Dominated convergence](module_06_EN.html#dct) needs a single integrable function bounding all the magnitudes. A uniform bound on the numbers $\int\abs{f_n}$ alone gives no such function.

## Changing the order of a signed sum {#order}

A matrix can have a finite sum in each row and column yet give two different iterated sums. See the [two-diagonal example](module_07_EN.html#matrix). Sum absolute values before invoking Fubini.

## Reversing the reference measure {#direction}

A [density](module_08_EN.html#density) $\dd\nu/\dd\mu$ requires $\nu\ll\mu$. For a two-point space, a source law giving both points positive mass can be reweighted to concentrate on one. The reverse transformation is impossible because the omitted point has become null.
