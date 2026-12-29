---
title: Common mistakes
lead: When an estimate, route or training curve looks surprising, check what was sampled and what the number measures.
---

## Bandits and Markov decision processes {#part1}

- **Trust the first winner.** Pull each Bernoulli arm once. With independent success probabilities 0.4 and 0.6, the worse arm succeeds and the better one fails with probability $0.4(1-0.6)=0.16$. The winner's sample average stays positive after any finite number of failures, so a purely greedy learner never tries the better arm again on this event. [Work through the two pulls](module_01_EN.html#ex-1-3).
- **Expect fixed exploration to become free.** With uniform exploration across $k$ arms, the random branch alone contributes $(\varepsilon/k)\sum_a\Delta_a$ in expected regret per step. Wrong greedy picks can add to it. [Compare the three strategies](module_01_EN.html#regret).
- **Discount the first reward.** In $G_t$, the weight of $r_{t+1}$ is 1. With $\gamma=0.9$, it is $r_{t+11}$ that gets weight $0.9^{10}\approx0.349$. [Expand the return](module_02_EN.html#mdp).
- **Add a bonus at every step.** Longer episodes collect it more often. Check whether the change rewards delay. [Compare two episode lengths](module_02_EN.html#ex-2-3).
- **Report the last change as the error.** At $\gamma=0.9$ the new table's maximum error can be nine times the largest change in a synchronous sweep. [Check the stopping rule](module_03_EN.html#contraction).
- **Head straight for the goal beside a pit.** Aiming at a wall can remove the risk of slipping directly into the pit. [Try a slip probability of 0.2 on each side](module_03_EN.html#contraction).

## Learning from experience {#part2}

- **Divide by the wrong denominator.** Scores 7, 4 and 9 with weights 8, 0 and 16 give an ordinary estimate of $200/3\approx66.7$, above the game's maximum of 10. The weighted estimate is $200/24\approx8.33$. Both calculations are valid. If all weights vanish, the second estimate is undefined. [Reconstruct the weights](module_04_EN.html#ex-4-2).
- **Try to reweight missing behaviour.** If the behaviour policy never takes an action the target needs in a reachable state, those trajectories cannot appear in the log. [Check coverage](module_04_EN.html#off-policy).
- **Discard the final reward.** On genuine termination keep the reward and set the continuation value to zero. [Write the last TD target](module_05_EN.html#td0).
- **Confuse the route with the training return.** In the first cliff run, greedy Q-learning and SARSA routes took 9 and 13 moves. The respective late-training means across 20 runs with exploration were −32.6 and −21.6. [Compare the two measurements](module_06_EN.html#cliff).
- **Trust the largest estimate.** Two independent standard normal estimates each have mean zero. Their maximum has mean $1/\sqrt{\pi}\approx0.564$. The number depends on the joint distribution. [Separate selection from evaluation](module_06_EN.html#bias).

## Approximation and deep RL {#part3}

- **Rank methods from one run.** On the 100-state walk the root-mean-square errors are 0.130 for TD and 0.080 for Monte Carlo. The runs use different trajectories. [Compare the expected updates with the same coarse features](module_07_EN.html#linear).
- **Assume a small step guarantees stability.** With $\alpha=0.1$ and $\gamma=0.9$, replaying only the transition from state 1 multiplies the weight by 1.08 each time. A smaller positive step only slows this growth. In the full-coverage example, updates from state 2 have factors 1 or 0.8. [Derive the multiplier](module_07_EN.html#divergence).
- **Attribute success to the target network.** The small grid can also be solved without one. [Check the comparison run](module_08_EN.html#double) before drawing conclusions about stability.
- **Treat a collection limit as termination.** At the external 50-move cutoff the task can continue. Use the actual next state to bootstrap. If a deadline belongs to the task, model the time remaining. [Inspect the DQN target](module_08_EN.html#double).
- **Infer failures from a mean.** In the corridor at step size 0.1, 7 of 20 REINFORCE runs missed the goal in all of the last 50 episodes. Count those runs directly. The mean alone cannot tell you how many there were. [Read the training log](module_09_EN.html#actor-critic).

## Towards modern RL {#part4}

- **Treat a local approximation as a hard limit.** For a Bernoulli logit with KL budget 0.01, the quadratic model permits a change of 0.283 at $p=0.5$ and 1.42 at $p=0.99$. Check the actual KL after the move. [Compute the local curvature](module_10_EN.html#trust).
- **Assume clipping guarantees success.** With step size 10 and ten epochs on the corridor, 3 of 50 unclipped runs and 0 of 50 clipped runs missed the criterion. These are sample counts. [Check the experiment's criterion](module_10_EN.html#ppo).
- **Read the clip fraction as the share of flat gradients.** For three of eight ratios outside the band, inspect the advantage signs. In the example the approximate KL of 0.019 exceeds a separate stopping threshold of 0.015. [Check both diagnostics](module_10_EN.html#diagnostics).
- **Expect planning to create information.** In the Dyna example every initial value is zero and every reward before the goal is zero. Replaying those transitions alone leaves every value at zero. [Find the first informative transition](module_11_EN.html#dyna).
- **Evaluate a clone only on demonstrations.** Slips can send it to unseen states. In 2,000 trials per evaluation, success rose from 0.844 after cloning to 0.988 after three rounds of DAgger. [Inspect the labelled states](module_12_EN.html#imitation).
- **Maximise over unsupported actions.** An offline learner can favour an overestimated action that the log never records at that state. [Check what the data cover](module_12_EN.html#offline).
- **Add intermediate rewards without checking the return.** Sum the discounted shaping terms along the trajectory. With the same discount and zero terminal potential, they telescope to $-\Phi(s_0)$ for every complete episode from the same start. [Verify the cancellation](module_12_EN.html#offline).
