---
title: Common mistakes in problem solving
lead: Each of these arguments sounds plausible. Try to give the smallest example that breaks it before reading the repair.
---

## A blocked route settles the question {#routes}

A failed reverse move only rules out paths using that move. If several predecessors exist, eliminate all of them or prove why the choice is forced. See how positivity forces the [last button](module_01_EN.html#last).

## Equal parity guarantees success {#parity}

On a four-by-four panel, light only two adjacent lamps on the top row. The total is even. A rectangle through the first and third columns and first two rows still has only one lit corner. [Check the relevant rectangles](module_02_EN.html#border).

## Strict decrease always terminates {#descent}

The positive real numbers $1,1/2,1/4,\ldots$ strictly decrease forever. [Four corners](module_03_EN.html#descent) uses integers, and [uncrossing](module_04_EN.html#uncross) has only finitely many matchings.

## The upper bound is one, so one is impossible {#strict}

A non-strict upper bound still allows equality. In the [grid argument](module_05_EN.html#sum) every actual initial layout omits terms from the infinite sum and every omitted term is positive. Those facts give strictness.

## A large average works for every order {#average}

Two scores 1 and 5 have mean 3. One is below the mean. [Averaging](module_06_EN.html#average) gives a witness somewhere in the family. Finding one efficiently may require a second idea.

## A few wins prove the strategy {#plans}

A winning plan has to handle every legal reply. [Classify positions](module_07_EN.html#proof) instead of relying on your opponent to follow a script. For the [coin project](module_08_EN.html#plan), include both possible directions of the mass difference and verify equal pan counts.
