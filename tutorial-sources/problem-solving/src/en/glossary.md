---
title: Problem-solving vocabulary
lead: Pairs of ideas that are easy to confuse when moving from a pattern to a proof.
---

## Objects and moves {#moves}

**State · 状态.** Everything about the current situation needed to determine legal next steps. The lamp panel records which lamps are lit. A history also tells us how that pattern arose.

**Invariant · 不变量.** A function of the state which every move preserves. Corner parity is an invariant in [Module 2](module_02_EN.html#panel).

**Monovariant · 单调量.** A function which can only change in one direction. A nonincreasing weight can stay constant. To use it for termination, also account for ties and the possible chain of values.

**Period · 周期.** A positive number of steps after which a repeated pattern agrees again. The least such number distinguishes the three-corner cycle from a fixed row in [Module 3](module_03_EN.html#circle).

## From bounds to strategies {#bounds}

**Sharp bound · 最优界.** A guarantee that cannot be improved over the stated family. One example attaining a universal lower bound proves sharpness.

**Independent set · 独立集.** A set of graph vertices no two of which are adjacent. Independence of random events is a different concept. See [the marked vertices](module_06_EN.html#first).

**Strategy · 策略.** A rule specifying a legal move for every situation the player may have to face. One successful play is just one path through the possibilities.

**Adaptive test · 自适应检验.** A comparison chosen using previous observations. In a fixed design every comparison is determined before observing anything. [Three weighings](module_08_EN.html#columns) illustrate the distinction.
