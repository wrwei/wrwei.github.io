---
title: Common mistakes
lead: Diagnose the errors that most often derail a solution or an agent.
---

## Bandits and Markov decision processes {#part1}

- **Trust the greedy choice after a few pulls.** One lucky pull of a worse arm can lock a greedy learner onto it for ever: with arms paying with probabilities 0.4 and 0.6, about one learner in six. See [Module 1](module_01_EN.html#regret).
- **Expect ε-greedy's regret to level off.** Its random pulls cost about $(\varepsilon/k)\sum_a\Delta_a$ per step for as long as it runs. See [Module 1](module_01_EN.html#regret).
- **Add a constant to every reward of an episodic task.** Episodes of different lengths collect it a different number of times, which can change the best policy. See [Module 2](module_02_EN.html#ex-2-3).
- **Stop value iteration as soon as a sweep changes little.** With $\gamma=0.9$ the remaining error can be nine times the last change. See [Module 3](module_03_EN.html#contraction).
- **Head straight for the goal on a slippery grid.** Beside a pit, the best move may step away from it, or even bump into a wall. See [Module 3](module_03_EN.html#contraction).
