---
title: Probabilistic Reasoning
lead: A community fair has a wet courtyard and a dry hall. Was it rain or the sprinkler? Follow a handful of observations through a Bayesian network, then decide how much the gardener’s log is worth.
---

## Begin with one ten-minute interval {#start}

You need fractions, [simple algebra](../precalculus/module_01_EN.html#domain) and Python [loops](../cs/module_03_EN.html#s2), [lists and dictionaries](../cs/module_03_EN.html#s3). For a refresher see [Probability and Mathematical Statistics](../probability-statistics/index.html). All probabilities, observations and losses in this course belong to a fictional fair. We take the local probability tables as given and infer hidden events. To study how unknown parameters themselves can be learned, see [Bayesian Statistics](../bayesian-statistics/index.html).

Keep a separate line in your notes for each question. Which event is hidden? What has actually been observed? Which variables must still be summed out? Try predicting how the answer will change before you reveal another observation in the [courtyard experiment](module_03_EN.html#lab).

<!-- modules -->

## Run the seven labs {#lab}

Extract the [Python examples](probabilistic-reasoning-code.zip). Run `python module_01.py` with Python 3.10 or later, keeping assertions enabled. Each script stands alone and uses the standard library. In [Module 5](module_05_EN.html#rare) try a different seed. In the [final project](module_07_EN.html#brief) change a transition probability and defend your revised choice. Keep the [reference sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) nearby. To use the same filter on something that moves, continue with [Robotics, Module 5](../robotics/module_05_EN.html#belief).

## Further reading {#reading}

For the general algorithms, see Poole and Mackworth’s *Artificial Intelligence: Foundations of Computational Agents*, third edition. The sections on [belief networks](https://artint.info/3e/html/ArtInt3e.Ch9.S3.html), [exact inference](https://artint.info/3e/html/ArtInt3e.Ch9.S5.html), [sequential models](https://artint.info/3e/html/ArtInt3e.Ch9.S6.html), [simulation](https://artint.info/3e/html/ArtInt3e.Ch9.S7.html) and [value of information](https://artint.info/3e/html/ArtInt3e.Ch12.S4.html) extend the methods used here. For a longer decision study continue to [Engineering Decisions and Trade Studies](../decision-analysis/index.html).
