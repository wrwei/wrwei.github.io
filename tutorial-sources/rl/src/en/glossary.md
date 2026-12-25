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

## Learning from experience {#experience}

| Term | Meaning |
|---|---|
| Monte Carlo method | Estimating values by averaging the returns of complete sampled episodes. |
| First-visit and every-visit | Averaging the return after only the first visit to a state in each episode, or after every visit. |
| Behaviour policy | The policy that generates the data. |
| Target policy | The policy being evaluated or improved. |
| On-policy and off-policy | Learning about the policy that generates the data, or about a different one. |
| Coverage | The behaviour policy gives positive probability to every action the target policy might take. |
| Importance sampling | Reweighting returns by the ratio of their probabilities under the target and behaviour policies. |
| Temporal-difference learning | Updating an estimate towards a target built from the next reward and the next estimate. |
| TD error | $\delta_t$, the difference between the one-step target and the current estimate. |
| Bootstrapping | Updating an estimate from other estimates. |
| n-step return | $n$ actual rewards followed by the discounted estimate of the state reached. |
| λ-return | A geometrically weighted average of all the n-step returns. |
| Eligibility trace | A decaying record of recently visited states, which lets TD(λ) update step by step. |
| SARSA | On-policy temporal-difference control that bootstraps from the action taken next. |
| Q-learning | Off-policy temporal-difference control that bootstraps from the best next action. |
| Maximisation bias | The upward bias of a maximum taken over noisy estimates. |
| Double Q-learning | Q-learning with two tables, one choosing the next action and the other valuing it. |
