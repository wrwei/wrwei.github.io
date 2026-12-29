---
title: Common mistakes in optimisation
lead: A useful test for a proposed argument is to construct a small example where it could fail.
---

## Can the answer exist? {#existence}

**The cost has a lower bound, so some point achieves it.** Try $f(x)=x$ on $(0,1]$. Every feasible point has a cheaper neighbour. Check for a [nonempty closed bounded sublevel set](module_01_EN.html#projection) and a continuous cost, or explicitly find a point attaining the infimum.

**A corner cannot be optimal because the derivative is missing.** At zero, $|x|$ has an entire [interval of supporting slopes](module_02_EN.html#support), including zero.

## Does the bound point the right way? {#direction}

**A feasible production plan proves no one can do better.** A plan gives a lower bound for a maximum. Find [resource prices](module_03_EN.html#dual) giving a matching upper bound. In the [transport minimisation](module_08_EN.html#potentials) the direction reverses.

**A nonzero gradient rules out optimality.** At a [fixed total](module_04_EN.html#readings), all feasible displacements can be orthogonal to the gradient. At a boundary, test feasible one-sided changes.

**A binding limit has a positive price.** The [quota](module_05_EN.html#quota) can coincide with the unconstrained optimum. Complementarity permits a zero multiplier there.

## Can you trust a numerical answer? {#numerics}

**Taking exponentials directly is harmless.** A log-sum-exp can be finite when individual exponentials overflow. [Subtract the maximum](module_06_EN.html#entropy) first, then restore it outside the logarithm.

**A small step proves convergence.** A tiny step size can cause tiny changes far from any optimum. For [sparse fitting](module_07_EN.html#dual), check a dual-feasible bound. State the tolerance in objective units.

**An integer search proves an optimum over all real shipments.** At the [transport price switch](module_08_EN.html#quote), only three integer solutions appear but a full segment of real-valued plans is optimal. Use the lower bound to cover the entire segment.
