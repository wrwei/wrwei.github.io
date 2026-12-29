---
title: Reinforcement Learning
lead: Would you take the shortest path beside a cliff if your next step could go wrong? Use twelve Python experiments to learn how an agent chooses, learns and plans.
---

## Start here {#start}

Pull one of three levers and you see its reward. What did the other two pay? You never find out for that round. The first experiment compares ways to spend a limited number of pulls while you learn which lever pays best on average.

On the cliff walk, a move also changes where you stand. A policy that looks good when followed perfectly can be costly while you are still exploring. The next experiments build up to this distinction. First compute values from a known model, then learn them from experience. Finally, train a neural network, adjust a policy directly and study what you can learn from demonstrations.

Review [conditional probability](../math/module_21_EN.html), [distributions](../math/module_22_EN.html) and [expectation](../math/module_23_EN.html), or use the [probability recap](../ai-maths/module_01_EN.html). From Module 7 you will also need gradients and [small neural networks](../ai/module_02_EN.html). Each module has worked examples, three exercises with solutions and a self-check.

Download the [twelve NumPy labs](rl-code.zip), extract the archive and open a terminal in `rl-code`. With a Python 3 virtual environment active, run `python -m pip install numpy` and then `python module_01.py`. Compare the output with the lesson before changing the seed.

| Try an experiment | Make a prediction first |
|---|---|
| [Three arms](module_01_EN.html#thompson) | Which rule will spend the most pulls on a poor arm? |
| [A slippery grid](module_03_EN.html#contraction) | How will more slipping change the best move beside a pit? |
| [The cliff walk](module_06_EN.html#cliff) | Which route works better if actions sometimes change? [Evaluate the frozen policies](module_06_EN.html#frozen). |
| [PPO clipping](module_10_EN.html#trust) | Which side of the curve flattens when the advantage changes sign? |

<!-- modules -->

## Reference {#reference}

Keep the [formula sheet](formulas_EN.html), [bilingual glossary](glossary_EN.html) and [guide to common mistakes](mistakes_EN.html) handy. For a fuller treatment of the foundations, see Sutton and Barto's [Reinforcement Learning, second edition](https://mitpress.mit.edu/9780262039246/reinforcement-learning/).

Explore [search and planning](../ai-search/index.html), [policy evaluation in recommender systems](../recommender-systems/module_06_EN.html#decision) or [language model post-training](../ai/module_09_EN.html). For the derivations, follow [policy gradients](../ai-maths/module_12_EN.html), [likelihood ratios and KL](../ai-maths/module_13_EN.html#kl) and [learning from preferences](../ai-maths/module_14_EN.html). Return to the [AI study path](../artificial-intelligence/study-path/#act).
