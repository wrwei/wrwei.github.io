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
| Finite MDP | An MDP with finitely many states, actions and rewards. |
| Terminal state | A state that ends an episode; it has value 0. |
| Policy | The probabilities $\pi(a\mid s)$ of choosing each action in each state. |
| Deterministic policy | A policy that picks a single action $\pi(s)$ in each state. |
| Episode | One run of a task from a start to a terminal state. |
| Return | The discounted sum of future rewards, $G_t$. |
| Discount | The factor $\gamma$ that weighs a reward $k$ steps ahead by $\gamma^k$. |
| State value | $v_\pi(s)$, the expected return from state $s$ when following $\pi$. |
| Bellman equation | The value of a state written as the expected immediate reward plus the discounted value of the next state. |
| Greedy policy | A policy that chooses, in each state, an action with the largest action value. |
| Policy evaluation | Computing $v_\pi$ for a fixed policy, by solving the Bellman equation or iterating it. |
| Sweep | One update of every state's value, each computed from the values before the sweep. |
| Policy iteration | Alternating policy evaluation and greedy improvement until the policy stops changing. |
| Value iteration | Repeated sweeps of the Bellman optimality update over all states. |
| Contraction | A map that shrinks every distance by at least a fixed factor below 1. |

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

## Approximation and deep RL {#approx}

| Term | Meaning |
|---|---|
| Function approximation | Representing values or policies by a parameterised function instead of a table. |
| Feature vector | The numbers $x(s)$ that describe a state to a linear approximator. |
| State aggregation | Features that split the states into groups sharing one value each. |
| Semi-gradient | An update that differentiates the estimate but treats the bootstrapped target as fixed. |
| TD fixed point | The weights at which semi-gradient TD stops changing on average. |
| Deadly triad | Function approximation, bootstrapping and off-policy updates, which together can diverge. |
| Deep Q-network (DQN) | Q-learning with a neural network, trained with experience replay and a target network. |
| Experience replay | Storing transitions and training on random minibatches drawn from them. |
| Target network | A copy of the Q-network, refreshed only occasionally, used to compute the targets. |
| Huber loss | A loss that is quadratic for small errors and linear for large ones. |
| Double DQN | DQN whose target lets the online network choose the next action and the target network value it. |
| Policy-gradient method | A method that adjusts a parameterised policy along the gradient of its expected return. |
| Reward-to-go | The return from step $t$ on, $G_t$. |
| Baseline | A function of the state subtracted from the return to reduce the variance of the gradient. |
| Advantage | How much better an action is than the policy's average in that state, $q_\pi(s,a)-v_\pi(s)$. |
| REINFORCE | The Monte Carlo policy-gradient method, which uses whole-episode returns. |
| Actor–critic | A policy (the actor) trained with advantages from a learned value function (the critic). |
| Generalised advantage estimation (GAE) | A geometrically weighted sum of TD errors used as an advantage estimate. |
