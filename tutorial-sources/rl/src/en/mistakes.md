---
title: Common mistakes
lead: Diagnose the errors that most often derail a solution or an agent.
---

## Bandits and Markov decision processes {#part1}

- **Trust the greedy choice after a few pulls.** One lucky pull of a worse arm can lock a greedy learner onto it for ever: with arms paying with probabilities 0.4 and 0.6, at least one learner in six. See [Module 1](module_01_EN.html#regret).
- **Expect ε-greedy's regret to level off.** Its random pulls cost about $(\varepsilon/k)\sum_a\Delta_a$ per step for as long as it runs. See [Module 1](module_01_EN.html#regret).
- **Add a constant to every reward of an episodic task.** Episodes of different lengths collect it a different number of times, which can change the best policy. See [Module 2](module_02_EN.html#ex-2-3).
- **Stop value iteration as soon as a sweep changes little.** With $\gamma=0.9$ the remaining error can be nine times the last change. See [Module 3](module_03_EN.html#contraction).
- **Head straight for the goal on a slippery grid.** Beside a pit, the best move may step away from it, or even bump into a wall. See [Module 3](module_03_EN.html#contraction).

## Learning from experience {#part2}

- **Trust an ordinary importance-sampling estimate from a few episodes.** Three episodes with weights 8, 0 and 16 give 66.7 for a game whose best score is 10. See [Module 4](module_04_EN.html#ex-4-2).
- **Evaluate a policy from data that never take its actions.** Without coverage the importance ratio is 0 for every episode the target would play, and nothing can be learned about it. See [Module 4](module_04_EN.html#off-policy).
- **Bootstrap from an estimate of a terminal state.** A terminal state is worth 0; a learned estimate there biases every value before it. See [Module 5](module_05_EN.html#td0).
- **Read Q-learning's greedy path as the path it follows while exploring.** On the cliff its shortest path earns −32.6 per episode while exploring, against −21.6 for SARSA's safer one. See [Module 6](module_06_EN.html#cliff).
- **Trust the largest of several noisy estimates.** Two estimates of actions worth 0 have a maximum of 0.564 on average. See [Module 6](module_06_EN.html#bias).

## Approximation and deep RL {#part3}

- **Expect semi-gradient TD to end where gradient Monte Carlo does.** With coarse features its targets carry the coarseness: an error of 0.130 against 0.080 on the 100-state walk. See [Module 7](module_07_EN.html#linear).
- **Combine off-policy updates, bootstrapping and function approximation without safeguards.** Two states with features 1 and 2 grow by a factor of 1.08 per update. See [Module 7](module_07_EN.html#divergence).
- **Credit a small problem's success to the target network.** On the 5 × 5 grid, DQN learns as well without one; its value shows on large problems. See [Module 8](module_08_EN.html#double).
- **Give REINFORCE the step size that suits actor–critic.** Whole-episode advantages are large: at 0.1 most REINFORCE runs on the corridor lock into a policy that never reaches the goal. See [Module 9](module_09_EN.html#actor-critic).
