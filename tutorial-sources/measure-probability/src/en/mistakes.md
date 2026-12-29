---
title: Common mistakes
lead: Try to produce a counterexample before using an implication in reverse.
---

## Which space carries the event? {#laws}

**Using only an ordinary density for every real law.** The [clipped sensor](module_01_EN.html#space) reports zero with probability $1/3$. An integral of an ordinary density over the singleton zero is always zero. Check that your formula gives total mass one and the correct mass to every jump.

**Replacing equal laws by equal random variables.** If $U$ is uniform on $(0,1)$, then $1-U$ has the same law, yet the two are equal only at a single null input. To compare their difference, state their [joint construction](module_01_EN.html#joint).

**Applying the second Borel–Cantelli lemma without dependence information.** For a shared uniform $U$, the events $U<1/n$ have divergent total probability but occur only finitely often almost surely. Check independence or establish another [recurrence argument](module_02_EN.html#infinitely).

## What information is available? {#conditioning}

**Testing a prediction only by its overall average.** The constant $E[X]$ passes the whole-space test. If the report reveals $X$, an exact prediction is available and the constant generally fails the smaller event tests. Check [measurability and all available events](module_04_EN.html#partition).

**Dividing by a null event probability.** An exact continuous measurement can have probability zero. Derive a conditional version from event integrals or from the [ratio of densities](module_04_EN.html#continuous) where the marginal density is positive and finite. A version's value at a single null input needs a convention.

## Which limit can be exchanged? {#limits}

**Using a bounded first moment as uniform integrability.** The variables $n\mathbf1_{(0,1/n)}$ on the uniform interval tend to zero pointwise on $(0,1)$ and all have mean one. Their expected absolute tails never become uniformly small. Check the [tail criterion](module_03_EN.html#tails) before exchanging expectation and limit.

**Treating martingale increments as independent.** With independent fair signs $\xi_1,\xi_2$, take first increment $\xi_1$ and second increment $(2+\xi_1)\xi_2$. The second has conditional mean zero. Its size reveals the first sign. Use [orthogonality](module_05_EN.html#orthogonal) for variance calculations without inferring independence.

**Invoking a Gaussian standard error after proving the strong law.** The [power-law example](module_06_EN.html#pareto) has mean three and infinite variance. Sample averages converge almost surely but the finite-variance [central limit theorem](module_07_EN.html#clt) cannot be applied.

## Which law generated the sample? {#weighting}

**Using a finite-record density on the entire sequence.** Fair and biased coin models agree on which finite records are possible, while the [limiting success frequency](module_08_EN.html#infinity) separates their infinite path laws. Specify the sigma-algebra on which a likelihood ratio is defined.

**Choosing the proposal with the most successes.** Large weights for neglected paths can dominate the second moment. In the [twenty-toss experiment](module_08_EN.html#coin), compare exact second moments and count how often the largest weighted contributions were actually sampled.
