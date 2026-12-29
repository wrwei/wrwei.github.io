---
title: Common mistakes
lead: Test an equation, a boundary condition and an error estimate independently.
---

## Data and direction {#data}

**I prescribed both ends for one-way transport.** Trace a [characteristic](module_01_EN.html#inflow) backwards. For positive speed the right end is already determined by the initial or left boundary data. A second independent time history may contradict them.

**I used $u u_x$ directly at a jump.** Test [the flux form](module_02_EN.html#weak) against smooth functions. Compute the jump speed by conservation, then check the entropy inequality. For Burgers an increasing step can conserve mass while failing the entropy test.

**The string was released from rest, so it travels right.** With zero initial velocity, [d’Alembert’s formula](module_03_EN.html#dalembert) gives two travellers of half amplitude. To obtain just the right-moving wave take $g=-cf'$.

## Regularity and limits {#limits}

**Each term solves the equation, so the infinite sum does too.** Check convergence of the required derivative series. The [heat solution](module_05_EN.html#series) has exponential damping for positive time. The [plucked string](module_04_EN.html#pluck) retains a corner at the initial instant. A finite approximation can converge in energy without converging in the classical derivative norm.

**A maximum principle constructs a solution.** Applying it to a difference proves uniqueness and a stability estimate. The disk problem still uses the [Poisson integral](module_06_EN.html#poisson) to establish existence.

**I imposed zero boundary data by changing a representative on a set of measure zero.** A weak Dirichlet problem uses an appropriate space such as [the closure of test functions](module_07_EN.html#space) in the first derivative norm together with the function norm. Individual boundary assignments do not change a square-integrable equivalence class.

## Numerical checks {#numerics}

**I refined space while leaving the explicit time step fixed.** Halving $h$ multiplies $r=\kappa\tau/h^2$ by four. Check the [largest grid modes](module_08_EN.html#stability) and verify that every new node uses the same old time level.

**A stable method must be accurate.** [Backward Euler](module_08_EN.html#implicit) controls growth for arbitrary positive steps here. Repeat with smaller time steps and a known solution to check the size of the discretisation error.
