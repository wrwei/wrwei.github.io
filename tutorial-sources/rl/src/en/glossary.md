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
| Importance sampling | Reweighting returns by the ratio of the episode's probabilities under the target and behaviour policies. |
| Temporal-difference learning | Updating an estimate towards a target built from the next reward and the next estimate. |
| TD error | $\delta_t$, the difference between the one-step target and the current estimate. |
| Bootstrapping | Updating an estimate from other estimates. |
| n-step return | $n$ actual rewards followed by the discounted estimate of the state reached. |
| λ-return | A geometrically weighted average of all the n-step returns. |
| Eligibility trace | A decaying record of recently visited states, which lets TD(λ) update step by step. |
| SARSA | On-policy temporal-difference control that bootstraps from the action taken next. |
| Q-learning | Off-policy temporal-difference control that bootstraps from the best next action. |
| Expected SARSA | Temporal-difference control that bootstraps from the average of the next action values under the policy. |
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
| Online network | The Q-network being trained, as opposed to the target network. |
| Target network | A copy of the Q-network, refreshed only occasionally, used to compute the targets. |
| Huber loss | A loss that is quadratic for small errors and linear for large ones. |
| Double DQN | DQN whose target lets the online network choose the next action and the target network value it. |
| Policy-gradient method | A method that adjusts a parameterised policy along the gradient of its expected return. |
| Reward-to-go | The return from step $t$ on, $G_t$. |
| Baseline | A function of the state subtracted from the return to reduce the variance of the gradient without changing its expectation. |
| Advantage | How much better an action is than the policy's average in that state, $q_\pi(s,a)-v_\pi(s)$. |
| REINFORCE | The Monte Carlo policy-gradient method, which uses whole-episode returns. |
| Actor–critic | A policy (the actor) trained with advantages from a learned value function (the critic). |
| Generalised advantage estimation (GAE) | A geometrically weighted sum of TD errors used as an advantage estimate. |

## Towards modern RL {#modern}

| Term | Meaning |
|---|---|
| Importance ratio | An action's probability under the new policy divided by its probability under the policy that collected the data. |
| Surrogate objective | The ratio-weighted advantage, whose gradient at the old policy is the policy gradient. |
| Trust region | A limit on how far an update may move the policy, measured by the KL divergence from the old policy. |
| TRPO | Trust-region policy optimisation: maximise the surrogate subject to a limit on the average KL divergence. |
| Fisher information matrix | The expected outer product of $\nabla\ln\pi_\theta$ with itself; the curvature of the KL divergence near the old policy. |
| Natural gradient | The steepest-ascent direction when steps are measured by the KL divergence, $F^{-1}g$. |
| PPO | Proximal policy optimisation: several epochs of minibatch steps on a clipped surrogate. |
| Clip range | The $\epsilon$ of PPO, beyond which moving a ratio earns nothing more. |
| Clip fraction | The share of samples whose ratio lies outside $[1-\epsilon,1+\epsilon]$ during the epochs of an update. |
| Approximate KL | The batch mean of $\rho-1-\ln\rho$, an estimate of $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$. |
| Explained variance | The share of the variance of the returns that the critic's values account for. |
| Model | A prediction of the next state and reward from a state and an action. |
| Planning | Improving values or a policy with simulated experience from a model. |
| Dyna-Q | Q-learning that adds planning updates on transitions recalled from a learned model. |
| Monte Carlo tree search (MCTS) | Search that grows a tree of positions by repeated simulations of selection, expansion, rollout and backup. |
| UCT | The UCB rule applied to choosing a child in a search tree. |
| Rollout | Playing on from a position to the end of the game, often at random, to estimate its value. |
| PUCT | AlphaZero's selection rule, which weights exploration by the network's prior over moves. |
| Self-play | Training a game-playing agent on games against itself. |
| Behaviour cloning | Supervised learning of an expert's actions from demonstrations. |
| Compounding errors | The growth of a cloned policy's mistakes once a mistake has taken it to states the expert never showed. |
| DAgger | Dataset aggregation: label the states the learner visits with the expert's actions, add them to the data and retrain. |
| Offline reinforcement learning | Learning a policy from a fixed dataset, without new experience. |
| Credit assignment | Deciding which earlier actions deserve the credit for a delayed reward. |
| Reward shaping | Adding intermediate rewards to make learning easier. |
| Potential-based shaping | Added rewards $\gamma\Phi(s')-\Phi(s)$, which leave the best policy unchanged when $\Phi$ is 0 at terminal states. |
| Reward hacking | Maximising a learned or checked reward by exploiting its errors. |

