---
title: Common mistakes
lead: Use these small tests to diagnose a calculation that looks plausible but has lost accuracy.
---

## Errors that hide in arithmetic {#arithmetic}

### Trusting every displayed digit {#digits}

In binary64, adding $10^{-16}$ to 1 can round back to 1. Printing more digits after subtracting 1 will still display zero. Try changing the formula before changing the output format. See [cancellation](module_01_EN.html#cancellation).

### Blaming precision for a sensitive problem {#input}

For $f(x)=x-1$, changing $x$ from $1.0001$ to $1.0002$ doubles the output even with exact arithmetic. Assess [conditioning](module_02_EN.html#conditioning) using the actual data uncertainty.

## Solvers and fits {#solvers}

### Accepting a sign change across a pole {#pole}

The values of $1/(x-1)$ at 0 and 2 have opposite signs. The midpoint is a pole. Before [bisection](module_03_EN.html#bisection), check continuity over the entire bracket.

### Treating a tiny residual as the final answer {#residual}

For $\operatorname{diag}(1,10^{-8})$ a unit error in the second solution component can create a residual of only $10^{-8}$. Recompute the [condition estimate](module_04_EN.html#residual) in the same norm as the relative residual.

### Testing only the interpolation nodes {#nodes}

An exact interpolant has zero error at its nodes by construction. Use independent points, especially near the boundaries. A small observed maximum on a finite grid still leaves gaps to examine. See the [Runge experiment](module_05_EN.html#barycentric).

## Refinement and stability {#step}

### Always choosing the smallest step {#difference}

With central differences, bounded sample uncertainty $\eta$ can produce derivative errors up to $\eta/h$ in addition to truncation error. Plot error against step size across several orders of magnitude. See the [derivative experiment](module_06_EN.html#differences).

### Using a local order as a global one {#order}

A step of forward Euler has a second-order local error for a smooth solution. Doubling the step count halves the width but doubles the number of errors being accumulated. Expect first-order [global accuracy](module_07_EN.html#euler).

### Refining only space in a heat solver {#heat}

Halving $h$ at fixed $\tau$ changes $r=\kappa\tau/h^2$ from $1/4$ to 1. A stable computation can become unstable. Recompute [the stability ratio](module_08_EN.html#stability) whenever a grid changes.
