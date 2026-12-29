---
title: Common mistakes
lead: When an estimate seems persuasive, test its quantifiers and ask which neighbourhood it actually covers.
---

## Limits and approximations {#limits}

**Taking one line at a time.** The [curved probe](module_01_EN.html#curve) has zero derivative along every fixed line at the origin. The normalised error along a parabola tends to one half. Bound the error on a whole small ball.

**Expecting a vector mean value equality.** A circle returns to its starting point at nonzero speed. Use a [scalar projection or segment integral](module_02_EN.html#segment) to compare endpoints.

**Interchanging mixed derivatives by notation.** Continuous second partials justify the interchange. Check the [alternating corner quotient](module_03_EN.html#mixed) when continuity is in doubt.

## Solving equations {#solving}

**Using local inversion globally.** The exponential polar map has positive determinant everywhere but repeats every full turn. Specify a [branch](module_04_EN.html#ex-4-3) before solving.

**Treating the entire kernel as feasible at a singular point.** At the origin $x^2+y^2=0$ has a zero derivative yet only a single feasible point. Check [regularity](module_05_EN.html#tangent).

**Discarding the constraint Hessian.** On the [circle](module_06_EN.html#circle) the correction changes the tangent curvature from $2c$ to $2c-1$. It can reverse the sign.

## Volume {#volume}

**Counting both inverse branches for one image.** Removing a critical line can still leave two sheets covering the same region. In [substitution](module_07_EN.html#patches) verify injectivity on the actual integration domain.

**Extending a linear error model through a fold.** For the [sensors](module_08_EN.html#area), test the minimum radicand over the full box. If it reaches zero, use the clipped height integral. Even on the smooth side, compare the predicted area with the required tolerance.
