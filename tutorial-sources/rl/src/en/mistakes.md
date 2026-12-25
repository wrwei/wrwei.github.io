---
title: Common mistakes
lead: Diagnose the errors that most often derail a solution or an agent.
---

## Bandits and Markov decision processes {#part1}

- **Trust the greedy choice after a few pulls.** One lucky pull of a worse arm can lock a greedy learner onto it for ever: with arms paying with probabilities 0.4 and 0.6, at least one learner in six. See [Module 1](module_01_EN.html#regret).
- **Expect ε-greedy's regret to level off.** Its random pulls cost about $(\varepsilon/k)\sum_a\Delta_a$ per step for as long as it runs. See [Module 1](module_01_EN.html#regret).
- **Read a discounted value as a count of rewards.** With $\gamma=0.9$, a reward of 1 at every step of a task that never ends is worth $1/(1-\gamma)=10$, and a reward 10 steps ahead counts for only $0.9^{10}\approx0.35$. See [Module 2](module_02_EN.html#mdp).
- **Add a constant to every reward of an episodic task.** Episodes of different lengths collect it a different number of times, which can change the best policy. See [Module 2](module_02_EN.html#ex-2-3).
- **Stop value iteration as soon as a sweep changes little.** With $\gamma=0.9$ the remaining error can be nine times the last change. See [Module 3](module_03_EN.html#contraction).
- **Head straight for the goal on a slippery grid.** Beside a pit, the best move may step away from it, or even bump into a wall. See [Module 3](module_03_EN.html#contraction).

## Learning from experience {#part2}

- **Trust an ordinary importance-sampling estimate from a few episodes.** Three episodes with weights 8, 0 and 16 give 66.7 for a game whose best score is 10. See [Module 4](module_04_EN.html#ex-4-2).
- **Evaluate a policy from data that never take its actions.** Without coverage, some episodes the target would play never occur in the data, and no reweighting can recover them. See [Module 4](module_04_EN.html#off-policy).
- **Bootstrap from an estimate of a terminal state.** A terminal state is worth 0; a learned estimate there biases every value before it. See [Module 5](module_05_EN.html#td0).
- **Read Q-learning's greedy path as the path it follows while exploring.** On the cliff its shortest path earns −32.6 per episode while exploring, against −21.6 for SARSA's safer one. See [Module 6](module_06_EN.html#cliff).
- **Trust the largest of several noisy estimates.** Two estimates with standard deviation 1 of actions worth 0 have a maximum of 0.564 on average. See [Module 6](module_06_EN.html#bias).

## Approximation and deep RL {#part3}

- **Expect semi-gradient TD to end where gradient Monte Carlo does.** With coarse features its targets carry the coarseness: an error of 0.130 against 0.080 on the 100-state walk. See [Module 7](module_07_EN.html#linear).
- **Combine off-policy updates, bootstrapping and function approximation without safeguards.** With two states of features 1 and 2, their shared weight grows by a factor of 1.08 per update ($\alpha=0.1$, $\gamma=0.9$). See [Module 7](module_07_EN.html#divergence).
- **Credit a small problem's success to the target network.** On the 5 × 5 grid, DQN learns as well without one; its value shows on large problems. See [Module 8](module_08_EN.html#double).
- **Treat a time limit as a terminal state.** A 50-move cut ends the episode, not the task, so the target must still bootstrap there. See [Module 8](module_08_EN.html#double).
- **Give REINFORCE the step size that suits actor–critic.** Whole-episode advantages are large: at 0.1 most REINFORCE runs on the corridor lock into a policy that never reaches the goal. See [Module 9](module_09_EN.html#actor-critic).

## Towards modern RL {#part4}

- **Measure a policy step by how far the parameters move.** For the same KL budget, a logit can move five times as far near a certain policy as near a uniform one: 1.42 against 0.283. See [Module 10](module_10_EN.html#trust).
- **Reuse a batch for many epochs without clipping.** With ten epochs and a large step, 3 of 50 runs on the corridor ended unsolved; with clipping, none did. See [Module 10](module_10_EN.html#ppo).
- **Ignore a high clip fraction.** Three of eight ratios outside the band, with an approximate KL of 0.019, mean that the epochs went on too long. See [Module 10](module_10_EN.html#diagnostics).
- **Expect planning to help before any reward has been seen.** Until the goal is first reached, every value is 0 and replaying transitions changes nothing. See [Module 11](module_11_EN.html#dyna).
- **Trust a cloned policy because it matches the expert on the demonstrations.** On the 9 × 9 grid it fails about one run in six, once slips take it off the expert's route. See [Module 12](module_12_EN.html#imitation).
- **Let Q-learning's maximum range over actions the data never contain.** Offline, their values are extrapolations that no trial will correct. See [Module 12](module_12_EN.html#offline).
- **Add intermediate rewards without asking what they reward.** They can change the best policy; only potential-based rewards are guaranteed not to. See [Module 12](module_12_EN.html#offline).

