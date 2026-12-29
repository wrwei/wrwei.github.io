---
title: Common mistakes in search and planning
lead: Reproduce the smallest trace that exhibits the fault before changing the search algorithm.
---

## A good route disappears {#search}

**Winding makes no difference.** Compare the state keys immediately before and after winding at [the bench](module_01_EN.html#histories). A key containing only the room removes the very action the goal requires.

**The first solution takes eleven minutes just to travel.** Check whether the search counts edges or stops as soon as a goal is generated. On the [hall map](module_02_EN.html#orders) the best goal cost improves from eleven to six while the goal waits.

**The estimate never overstates the time but A* returns eight.** Inspect [B–A](module_03_EN.html#reopen). A drop of five in an estimate over a one-minute edge breaks consistency. Reopen A when a cheaper prefix arrives. Also check the stopping rule if a goal was generated early.

**Two good estimates add up to an impossible bound.** Mark the operations charged by each estimate. If both charge travel, try their [maximum](module_04_EN.html#maximum) or show how every step’s cost is split between the estimates.

## A plan looks better on paper {#plans}

**The cart can wind at a room it has left.** Check the deletion of the previous location. A [delete relaxation](module_05_EN.html#forward) may help estimate costs but can retain contradictory locations. Replay each proposed action with all deletions enabled.

**Two separate worlds both admit quick solutions.** Lay the two traces side by side. If the plans first disagree before any [distinguishing observation](module_06_EN.html#order), the operator lacks the information to choose between them.

**Both tests finish on time, so the plan must be optimal.** Check that every possible outcome has a continuation and that the clock includes starting the projector. Then derive a [lower bound](module_07_EN.html#bound) applying to all policies, including those that skip the scan.
