---
title: Common mistakes
lead: Change one detail in a model and see whether the calculation still answers the intended question.
---

## A state can conceal history {#states}

**Treating a display as a state.** In the [two-slot example](module_01_EN.html#state), after two busy readings the next reading is empty with probability $1/6$ from an empty start. If the last two readings were empty then busy, the probability is $1/4$. Compare histories ending in the same display before fitting a transition matrix.

**Reading an endpoint as a first hit.** From zero, a path $0,1,2,1$ has reached two by step three but is absent from $(P^3)_{02}$. For an ever-hit probability, [remove paths when they first reach the target](module_02_EN.html#equations) and track the remaining mass.

**Equating a stationary law with convergence.** A deterministic flip preserves a uniform initial law. A fixed start still alternates forever. Before using a limit from a specified start, check [communication and periods](module_03_EN.html#mixing).

## Change the observation clock {#clocks}

**Assuming disjoint counts stay independent after fixing the total.** If a ten-minute window contains exactly five packets, the final six minutes contain five minus the first four minutes' count. Use the [conditional binomial law](module_04_EN.html#positions) to locate the packets.

**Taking a rate as a transition probability.** A repair rate of three per hour gives a waiting time below one hour with probability $1-e^{-3}$. The [generator](module_05_EN.html#generator) can have entries larger than one. The transition matrix over an hour cannot.

**Sampling only at changes.** A device can alternate regularly between repair and working states while spending only a quarter of its time in repair. Weight visits by [mean holding times](module_05_EN.html#observation) before estimating ordinary time fractions.

## Check the limiting argument {#stopping}

**Taking expectations through any almost sure limit.** In [the fair walk stopped at one](module_06_EN.html#exits) every truncated expectation is zero and the limiting expectation is one. Find a valid integrable bound or another argument before exchanging limit and expectation.

**Using a finer simulation to fix the wrong quantity.** More runs on a fixed observation grid estimate the grid crossing probability precisely. They can still underestimate the continuous crossing probability. Use the [Brownian bridge correction](module_07_EN.html#bridge) when its assumptions apply.

## Compare the same population {#capacity}

**Dividing a late count by all attempts.** Out of 100 attempts suppose 20 were rejected and nine completed late. The admitted late fraction is $9/80=11.25\%$. Dividing by 100 would incorrectly pass a 10% deadline requirement. Put both denominators in the [capacity decision](module_08_EN.html#brief).
