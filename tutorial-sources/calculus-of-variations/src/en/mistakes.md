---
title: Common mistakes
lead: Before accepting a minimiser, check which paths can be varied and which inequality establishes the conclusion.
---

## Deriving the conditions {#derive}

**Testing only one family.** A vanishing derivative along one direction may simply reflect cancellation. The [fundamental lemma](module_02_EN.html#lemma) uses a sufficiently rich family of local tests.

**Treating a total derivative as a partial derivative.** In the [Euler–Lagrange equation](module_02_EN.html#equation) both $u$ and $u'$ change with $x$. Expand $\dd F_p/\dd x=F_{px}+F_{py}u'+F_{pp}u''$ before cancelling any terms.

**Setting every boundary variation to zero.** A [free end with a spring](module_03_EN.html#spring) needs the endpoint term to balance the spring force. A moving terminal position also changes the integration limit.

**Assuming tangency guarantees feasibility.** For a [squared-norm constraint](module_04_EN.html#normalise), a tangent line leaves the constraint by a quadratic amount. Normalise the perturbed curve or construct another feasible family.

## Proving minimality and existence {#prove}

**Stopping at stationarity.** For $J_\lambda$ the zero curve solves the equation for every parameter, yet it becomes a saddle beyond the [first-mode threshold](module_05_EN.html#poincare). Compare full costs, use convexity or prove a suitable inequality.

**Assuming bounded slopes in norm guarantee uniform slope convergence.** The functions $\sin(n\pi x)/(n\pi)$ converge uniformly to zero while their slope norms stay fixed. The [direct method](module_06_EN.html#compact) uses weaker convergence of the slopes.

**Demanding smoothness where the model creates a corner.** For the [point load](module_06_EN.html#point), the tent can be approximated by smooth-slope curves of nearly the same energy. Excluding it can prevent attainment of the infimum.

## Interpreting a vibration calculation {#compute}

**Confusing frequency and eigenvalue.** For a [normal mode](module_07_EN.html#mode), the angular frequency is $\sqrt\lambda$. Frequency in cycles per unit time is $\sqrt\lambda/(2\pi)$.

**Keeping an upper-bound claim after changing the integral.** A quadrature approximation to the mass term changes the [discrete quotient](module_08_EN.html#convergence). Check the two-element tent before assuming the variational bound survives.
