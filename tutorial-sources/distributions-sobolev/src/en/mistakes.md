---
title: Common mistakes
lead: Try these small counterexamples before relying on a formal derivative or a numerical result.
---

## Reading a distribution {#testing}

**Taking an almost everywhere limit inside an integral.** The [shrinking pulse](module_01_EN.html#pulse) tends to zero almost everywhere yet has unit mass. A test equal to one near the centre records that mass for every sufficiently small pulse. There is no common integrable majorant.

**Differentiating on each smooth piece and stopping.** The [step](module_02_EN.html#jump) has classical derivative zero away from its jump. Integration by parts on each side produces the missing endpoint term. For a continuous corner the extra mass first appears in the second derivative.

**Multiplying by a discontinuous material coefficient.** For [distributional products](module_02_EN.html#product), first ask whether the multiplier maps tests into tests. In the rod, form the integrable product $ku'$ before differentiating it.

## Choosing the space {#spaces}

**Smoothing through the boundary.** The constant one on $(0,1)$ has zero derivative there. Extending by zero to the line creates two jumps and derivative $\delta_0-\delta_1$. [Local smoothing](module_03_EN.html#mollifier) only needs data inside the domain when the window fits.

**Assuming $L^2$ approximation also controls slopes.** The [narrow ramp](module_04_EN.html#ex-4-2) approaches a step in $L^2$ while the squared slope integral diverges. Approximation in $H^1$ requires both errors to vanish.

**Treating a point force as bounded in any dimension.** A point value is bounded in the interval's slope norm. [Smooth peaks on a disk](module_05_EN.html#dimension) retain their centre value while their full $H^1$ norm tends to zero. Test boundedness of the load in the actual solution space.

## Checking the computation {#computation}

**Counting a nodal source twice.** When the source is a shared node, the [load vector](module_08_EN.html#matrix) receives one contribution there. Adding one from each adjacent element doubles the total work.

**Using correct nodal values as a certificate of accuracy.** In the [four-element example](module_08_EN.html#ex-8-1), every nodal value is correct and the true source temperature is underestimated by $1/18$. Check the profile between nodes and the energy error.
