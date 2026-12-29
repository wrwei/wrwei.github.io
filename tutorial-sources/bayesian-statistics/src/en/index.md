---
title: Bayesian Statistics
lead: Follow a synthetic inspection problem from two possible line settings to a hierarchy of batches, a sampling algorithm and a decision evaluated on unseen data.
---

## Which batch are you predicting? {#plan}

An inspector finds two defective items among ten sampled from a larger batch. What is the chance the next item has a defect? What is the chance of at least three defects among five more items from the same batch? Would an extra inspection be worth its cost? The questions change when the workshop receives items from a new batch. We will track precisely which observations share an unknown probability and how the answers depend on the production model.

Start with [Probability and Mathematical Statistics](../probability-statistics/index.html) and [Statistical Inference](../statistical-inference/index.html). The general conditioning proof uses [conditional expectation](../measure-probability/module_04_EN.html#existence). For the simulation chapter, review [finite Markov chains](../stochastic-processes/module_03_EN.html#mixing). The numerical examples use positive beta shapes, gamma distributions in the shape–rate convention and the Python standard library.

Each lesson includes a derivation, three solved exercises, a short quiz and a reproducible calculation. Download the [Python examples](bayesian-statistics-code.zip). Run `python module_05.py` to investigate the original pattern of defects, then `python module_06.py` and `python module_07.py` to compare exact summation with sampling for the revised model.

<!-- modules -->

## Keep the final inspection separate {#project}

By Module 5 you will have the eight complete training batches. Write down a predictive distribution and action for the [new batch](module_08_EN.html#brief) before reading the held-out result. Compare what the unusually high defect count in the training data tells you with the forecast score and the cost of the chosen action on the new batch. Explain why they need not point in the same direction.

Consult the [formula sheet](formulas_EN.html), [glossary](glossary_EN.html) and [common mistakes](mistakes_EN.html) as you work.
