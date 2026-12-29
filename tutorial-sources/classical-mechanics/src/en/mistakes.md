---
title: Common mistakes
lead: Test a prediction against its signs, units, limiting cases and physical assumptions.
---

## Drawing the forces {#forces}

**Counting a radial force twice.** A string tension may already supply all the inward force needed for [circular motion](module_01_EN.html#newton). Resolve actual interactions into components first, then equate the radial total to the required mass times radial acceleration.

**Using a resistance with a fixed sign.** In the [linear model](module_01_EN.html#drag) resistance opposes velocity relative to the medium. For upward motion through still air with downward positive, $v<0$ gives a positive drag force.

**Setting static friction equal to its maximum.** Solve the translation, rotation and [rolling constraint](module_06_EN.html#rolling) together. Compare the resulting force with the static bound before accepting the solution.

## Using conserved quantities {#conserved}

**Calling every root of $U=E$ a reversal.** At a [stationary point of the potential](module_02_EN.html#turning), the force also vanishes. For a locally Lipschitz force a nonconstant trajectory of this energy cannot arrive there in finite time. It would arrive at rest, contradicting uniqueness backwards from equilibrium. Inspect the time integral.

**Solving a collision with momentum alone.** On a line two final velocities require more information. Specify the [restitution law](module_03_EN.html#impact) or a physically justified alternative and verify that the particles separate or move together after impact.

**Replacing the total mass by the larger mass in the exact two-body law.** The relative acceleration uses $G(m_1+m_2)$. Dropping one mass in the [period formula](module_04_EN.html#period) is an approximation whose effect depends on the mass ratio.

## Checking the formulation {#formulation}

**Confusing virtual work with power.** The [rotating hoop](module_05_EN.html#hoop) has a moving constraint. Its reaction does zero virtual work and can still change mechanical energy. Include the explicit time derivative of position when computing velocity.

**Assuming a symplectic step preserves the exact energy.** For the [symplectic Euler oscillator](module_07_EN.html#euler) the conserved ellipse has a cross term. At large steps even boundedness can fail.

**Validating an orbit from its plot alone.** Compare the state at a known [return time](module_08_EN.html#experiment), record the worst invariant errors and repeat after halving the step. A visually convincing ellipse can still be traversed at the wrong rate.
