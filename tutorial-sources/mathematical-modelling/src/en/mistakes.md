---
title: Common modelling mistakes
lead: For each claim, try to produce the counterexample before reading the check.
---

## Choosing the equations {#equations}

**One tankful always replaces the original liquid.** Compare [a sharp front](module_01_EN.html#question) with [complete mixing](module_02_EN.html#solution). In the latter case the remaining fraction is $e^{-1}$.

**The units work, so the equation is right.** Both $V(1-r)/q$ and $-V\log(r)/q$ have units of time. An observation or an argument about flow distinguishes them.

**A negative concentration proves the physical model is wrong.** Check the [Euler time step](module_03_EN.html#euler). The exact exponential can stay positive even while the approximation oscillates.

## Reading the data {#data}

**Logging measurements always improves the fit.** A [log fit](module_04_EN.html#loss) changes how relative and absolute errors are weighted. State which error matters and what the instrument can measure near zero.

**A perfect curve identifies every parameter.** Under [simultaneous fading and rinsing](module_05_EN.html#confounding), the curve reveals $q/V+d$. Repeat with a different flow to learn more.

**The lowest validation error is an independent final score.** Once you choose among candidates using these data, evaluate the chosen procedure on [fresh runs](module_06_EN.html#selection).

## Recommending a plan {#plan}

**Four corners always settle a rectangle.** The function $1-x^2-y^2$ on $[-1,1]^2$ has its maximum at the centre. The [rinse time](module_07_EN.html#corners) has derivative signs that justify checking just two corners.

**A feasible schedule must be the cheapest.** A 309 L plan succeeds. So does a 308 L plan. The [exchange argument](module_08_EN.html#exchange) and the failure at 307 L together certify the minimum.
