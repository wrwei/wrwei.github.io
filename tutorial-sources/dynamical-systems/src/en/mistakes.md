---
title: Common mistakes
lead: Check the state space, the time variable and the quantifiers before interpreting a trajectory.
---

## Returns and periods {#periods}

**A near-return proves periodicity.** An [irrational rotation](module_01_EN.html#rotation) returns arbitrarily close to the starting point but never exactly. A finite grid of observations also has limited precision. Prove an exact identity whenever claiming an exact period.

**Every root of $F^2(x)=x$ belongs to a two-cycle.** First remove fixed points. At the logistic [period doubling](module_06_EN.html#flip) the two new branches meet an existing fixed point. A root of the return equation can have smaller least period.

**Any closed orbit is a limit cycle.** The [linear centre](module_07_EN.html#cycle) has nested periodic orbits, none isolated. Check neighbouring trajectories before identifying a limit cycle.

## Which stability test? {#tests}

**A negative derivative always attracts.** For the map $F(x)=-2x$ the magnitude of a perturbation doubles. For the flow $\dot x=-2x$ it decays. Compare the [map test](module_02_EN.html#derivative) with the [phase line](module_03_EN.html#phase).

**Every stable trajectory must move closer at every instant.** Even a [linear sink](module_04_EN.html#transient) can amplify the Euclidean norm over a bounded time interval. Stability requires a sufficiently close initial state for each prescribed tolerance.

**A vanishing energy derivative implies equilibrium.** The [damped pendulum](module_05_EN.html#pendulum) can have zero velocity and nonzero acceleration. Find which trajectories remain entirely in the zero-derivative set.

## Reading computations {#experiments}

**A large Euler step reveals population oscillation.** Check the [exact logistic flow](module_03_EN.html#logistic). Trajectories starting strictly between zero and carrying capacity approach capacity from below. Those starting above capacity approach it from above. Changing the time step can change the stability of the approximation.

**An irregular numerical trace proves chaos.** Specify the invariant set, then prove the claimed properties. In the [symbolic example](module_08_EN.html#experiment) a rational orbit of period three separates quickly from its rounded copy. A single trace cannot establish density of periodic points or topological mixing.
