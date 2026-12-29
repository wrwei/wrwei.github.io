---
title: Common reliability mistakes
lead: Read a surprising forecast backwards to find its hidden assumptions.
---

## Identify the event {#event}

**A good minute fraction means a good show fraction.** Move one outage across a booking boundary. [Count interruptions](module_01_EN.html#log) as well as minutes.

**A rate is a probability.** Multiplying a constant rate by a long duration can exceed one. Use the [survival model](module_02_EN.html#rate) and take its complement.

**Two copies square the total failure probability.** Draw the [shared file](module_03_EN.html#cause) once and condition on its state. Check the selection mechanism too.

## Check the clock {#clock}

**Mean repair time is the outage.** Reconstruct waiting, active work and the [return check](module_04_EN.html#task). Compare deadlines as well as means.

**Only failed units carry information.** A running unit provides [exposure time](module_06_EN.html#censor). Omitting its record can inflate the fitted hazard.

**The rounded bid meets target.** Compare unrounded predictions before formatting the [decision table](module_07_EN.html#screen). Then check whether uncertain inputs could reverse the choice.
