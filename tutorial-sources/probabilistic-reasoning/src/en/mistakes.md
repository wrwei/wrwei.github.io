---
title: Where probabilistic reasoning goes wrong
lead: When two answers disagree, stop at the first intermediate probability that differs. Each case below gives a small test you can run before inspecting a larger model.
---

## The volunteer is right 80% of the time {#report}

The gate table says an umbrella is seen in 80% of rainy intervals. That alone says little about the chance of rain after a positive report. In the [four-cell table](module_01_EN.html#mass), divide 16 by the column total 24 to answer the latter question. Replace the dry-weather report rate and check which denominator changes.

## Two messages imply two measurements {#twice}

Trace both messages to their origin. If the dashboard copies the gate report, set the probability of a matching copy given the original to one under either state. A jump from $2/3$ to $16/17$ then diagnoses double counting. For distinct sensors, check conditional independence separately in rainy and dry intervals.

## Independence survives every observation {#graph}

Hide the ground check in the [courtyard experiment](module_03_EN.html#lab). Both possible log entries leave rain at its prior. Restore the wet report and compare the same two entries. Conditioning on a shared effect can introduce dependence. A lower posterior after learning that the sprinkler ran does not establish that turning it on changes the weather.

## Every intermediate table must sum to one {#factor}

The two entries in the wetness message after eliminating the sprinkler are $3/16$ and $67/80$. They describe the same observation under different conditions. Normalising this vector by a common constant would preserve its ratios but lose the original scale. If that constant is discarded, the final evidence mass check of 0.149 will fail.

## No simulations matched, so the event is impossible {#sample}

Record both the attempted count and the retained count. With independent draws and match probability $m$, zero matches in $n$ attempts has probability $(1-m)^n$. Even a positive match probability can leave an empty batch. In the [sampling lab](module_05_EN.html#rare) try a small batch and compare with the known exact result. For weighted draws check that the sum of weights is positive before division.

## A blank field is a negative check {#gap}

Replace the planned gap in [Module 6](module_06_EN.html#replay) by an explicit negative. A scheduled gap keeps the forecast at $23/110$. A negative changes it to $46/829$. If weather affects the chance of a missing report, model the missingness before using either rule.

## The log helps even after choosing a location {#timing}

Write the latest time at which the action can change. In the [project](module_07_EN.html#value), the option to choose a different location after an “on” reply creates the saving. Once the booking is fixed, an accurate reply can still change a probability, yet its value for that booking is zero.
