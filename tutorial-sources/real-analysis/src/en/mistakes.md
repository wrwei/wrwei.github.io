---
title: Common mistakes
lead: Try to break each proposed argument before reading the counterexample or repair.
---

## Assuming a boundary is attained {#bounds}

A claim that $s=\sup A$ lets you choose $a\in A$ above $s-\varepsilon$. It does not let you choose $a=s$. For $A=(0,1)$ no member equals $1$. Use the [approximation property](module_01_EN.html#bounds) and pass to a limit only after checking the required closedness.

## Comparing only neighbours {#tails}

Small consecutive differences leave room for a long drift. In the [harmonic series](module_03_EN.html#tails) the next term tends to zero, but the sum from $n+1$ to $2n$ is at least $1/2$. Test every sufficiently late pair of indices in the Cauchy condition.

## Letting the tolerance depend on the wrong variable {#uniform}

In a proof of continuity at $a$, choosing $\delta=\varepsilon/\abs{x+a}$ for the square leaves the answer dependent on the input still to be tested and may divide by zero. [Restrict the neighbourhood first](module_04_EN.html#delta). For uniform continuity the final bound must also be independent of $a$.

## Using compactness in a larger space {#domain}

A bounded sequence in $(0,1)$ has a subsequence convergent in $\R$, but $1/(n+1)$ has no subsequence converging to a member of $(0,1)$. [Compactness](module_05_EN.html#compact) includes control of where the limit lands.

## Applying a theorem across a corner {#corner}

On $[-1,1]$, $\abs x$ has equal endpoint values. Its derivative is $-1$ to the left of zero and $1$ to the right. At zero the derivative does not exist. Check differentiability throughout the open interval before applying [Rolle’s theorem](module_06_EN.html#rolle).

## Sampling a single grid {#sample}

Sampling only rational points makes the indicator of the rationals appear constant. Its [upper and lower sums](module_07_EN.html#criterion) stay a full unit apart on $[0,1]$. For a function sequence a [shrinking spike](module_08_EN.html#spike) can disappear between fixed sample points while its integral remains one. Seek a bound valid between the samples.
