---
title: Glossary
lead: Look up the terms used in the lessons.
---

## Bandits {#bandits}

| Term | Meaning |
|---|---|
| Multi-armed bandit | Repeated choice among actions, or arms, whose rewards depend only on the action chosen. |
| Action value | The expected reward of an action, $q(a)$; in an MDP, the expected return $q_\pi(s,a)$. |
| Exploration | Choosing an action to learn more about it. |
| Exploitation | Choosing the action that currently looks best. |
| Regret | The reward lost against always choosing the best action. |
| ε-greedy | Choosing a random action with probability ε, and the greedy one otherwise. |
| UCB | Choosing the action with the largest estimate plus a bonus that shrinks as the action is tried. |
| Thompson sampling | Drawing one value from each action's posterior and choosing the largest draw. |

## Markov decision processes and dynamic programming {#mdp}

| Term | Meaning |
|---|---|
| Markov decision process (MDP) | States, actions, rewards and dynamics $p(s',r\mid s,a)$, where the next step depends only on the current state and action. |
| Markov property | The current state and action carry all the information about what happens next. |
| Policy | The probabilities $\pi(a\mid s)$ of choosing each action in each state. |
| Episode | One run of a task from a start to a terminal state. |
| Return | The discounted sum of future rewards, $G_t$. |
| Discount | The factor $\gamma$ that weighs a reward $k$ steps ahead by $\gamma^k$. |
| State value | $v_\pi(s)$, the expected return from state $s$ when following $\pi$. |
| Bellman equation | The value of a state written as the expected immediate reward plus the discounted value of the next state. |
| Greedy policy | A policy that chooses, in each state, an action with the largest action value. |
| Policy iteration | Alternating policy evaluation and greedy improvement until the policy stops changing. |
| Value iteration | Repeated sweeps of the Bellman optimality update over all states. |
| Contraction | A map that brings any two points at least a fixed factor closer together. |
