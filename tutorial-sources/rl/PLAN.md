# Reinforcement Learning: plan

Agreed 25 December 2026, with the recommended choices; the decisions are at the end. Written as twelve lessons in English and Chinese.

## Why this series

The site teaches reinforcement learning only where language models use it. AI Module 9 (post-training)
and Maths for AI lessons 12–14 cover policy gradients, PPO's clipped objective, KL estimators,
Bradley–Terry rewards and DPO. Neither teaches what those methods are built on: Markov decision
processes, Bellman equations, dynamic programming, temporal-difference learning, Q-learning, function
approximation, actor–critic methods or planning. A survey of the sources (December 2026) shows where
the site touches the subject:

| Topic | Where it is taught now |
|---|---|
| Policy gradients and baselines, one step | Maths for AI 12; AI Module 9, "RLHF with PPO" |
| PPO's clipped objective, importance ratios, KL estimators | Maths for AI 13; AI Module 9, "RLHF with PPO" |
| Reward models, Bradley–Terry, DPO | Maths for AI 14; AI Module 9, "Preferences and reward models", "Direct preference optimisation", Labs 3–4 |
| Best-of-n, verifiable rewards, GRPO, reward hacking | AI Module 9, sections 8–9, Lab 5, "What goes wrong" |
| The token-level MDP of a language model | AI Module 9, "RLHF with PPO" (GAE is stated there, not derived) |
| Geometric series; matrix powers; contraction in one dimension | Calculus 14; Mathematical Foundations 13 and 15 |
| Monte Carlo standard errors; Hoeffding's bound; Beta–Bernoulli updating | Mathematical Foundations 24 and 25 |
| Dynamic programming as an algorithm design method | Computer Science Fundamentals 8 |

Bandit algorithms and regret, Bellman equations, policy and value iteration, Monte Carlo and TD
learning, Q-learning and SARSA, function approximation and the deadly triad, DQN, the policy gradient
theorem for multi-step episodes, trust regions, tree search, DAgger and offline RL appear nowhere. The
plan for Maths for AI lessons 9–20 left MDPs and Bellman equations out on purpose, for a series like
this one.

This series teaches those foundations from the start and ends where the existing material begins. A
reader can then go from a two-armed bandit to the RL fine-tuning of a language model without a gap.

## Who it is for

Readers who program in Python and know conditional probability and expectation (Mathematical
Foundations 21–23, or Maths for AI 1), and gradients (Calculus, or Foundations 16–19). Part 3 also
needs a small neural network (AI Module 2). No GPU and no RL library: every environment is a few lines
of Python written in the lessons.

## Where it lives

**Recommended:** a new series, `tutorial-sources/rl`, in the short-lesson format of Maths for AI, built
with the same toolchain (`course.json`, `src/en` and `src/zh`, `check.py`, `build.mjs`). It is
published at `docs/tutorials/rl`, with a card on the tutorials page after the AI series.

**Alternative:** long modules in the AI series' format (10–15 hours each, with labs and paper guides).
They would go deeper, but would take several times longer to write and could not be checked line by
line in the same way.

## Format

As in Maths for AI (see `tutorial-sources/ai-maths/src/en/module_12.md`):

- Front matter: `title`, `part`, `minutes` (80–90), `needs`, `lead`, `goals` (three).
- Two or three sections. Worked examples in `::: example` blocks, every number confirmed by a `check`
  block.
- One `::: compute` Python example per lesson, using the standard library and NumPy, seeded so that the
  recorded output is reproducible. Experiments that need other packages (PyTorch, Gymnasium) are
  optional `norun` blocks, run once here before publishing.
- Three exercises (★, ★★, ★★★) with worked solutions, and three self-check questions.
- A last section, "Elsewhere on this site", linking the AI series, Maths for AI and Mathematical
  Foundations.
- A formula sheet, a glossary and a guide to common mistakes.
- English and Simplified Chinese.

Notation: lower case for one step of a trajectory (s_t, a_t, r_{t+1}), the return G_t, discount γ, step
size α, values v_π and q_π, as in most textbooks. Where the series meets the existing lessons it uses
their notation: π_θ for a parameterised policy, A for an advantage, ρ for an importance ratio, β for a
KL weight and ε for PPO's clip range, with ln and 𝔼 as in Maths for AI. Two clashes are named where
they arise: ε is also the exploration rate of ε-greedy (Lesson 10), and Maths for AI writes G for
GRPO's group size, which here is k because G_t is the return (Lesson 12).

## The lessons

Twelve lessons in four parts.

### Part 1: Decisions and values

#### 1. Bandits: explore or exploit

85 minutes. Needs: expectation and Bayes' rule (Foundations 21–23); Hoeffding's bound and
Beta–Bernoulli updating help (Foundations 24 and 25).
Lead: Choose again and again between options whose payoffs you must learn, and measure what exploring
costs.

Goals:
- Estimate action values incrementally, and explain why a constant step size tracks a changing problem.
- Compare ε-greedy, UCB and Thompson sampling by their regret.
- Update a Beta posterior and use samples from it to choose an arm.

Sections and worked examples:
1. *Learning what an action is worth.* The update Q ← Q + (r − Q)/n. Rewards 1, 0, 1, 1 give
   1, 0.5, 0.667 and 0.75. A constant step α weights past rewards by α(1 − α)^k instead.
2. *Exploration and regret.* Regret is the reward lost against always pulling the best arm. Arms
   paying 1 with probabilities 0.4 and 0.6: once the estimates are right, ε-greedy with ε = 0.1 still
   picks the worse arm 5% of the time and loses 0.01 per pull. UCB adds the bonus c√(ln t / N(a)), which
   comes from Hoeffding's bound: with c = 2 and t = 100 it is 1.357 for an arm pulled 10 times and 0.607
   for one pulled 50 times.
3. *Thompson sampling.* With a Beta(1, 1) prior, 3 successes in 4 pulls give Beta(4, 2), mean 2/3. Draw
   one sample per arm and pull the arm with the largest draw.

Python: ε-greedy, UCB and Thompson sampling on three Bernoulli arms (0.2, 0.5, 0.6), 2,000 pulls averaged
over 100 seeded runs; print each method's cumulative regret.
Demonstration: `bandit`.
Exercises: ★ the incremental mean of 2, 4 and 3; ★★ the weights a constant α = 0.5 gives the last three
rewards and the initial estimate; ★★★ a greedy learner that pulls each arm once locks onto the worse
arm with probability at least 0.16 in the two-arm example.

#### 2. Markov decision processes and value functions

85 minutes. Needs: Lesson 1; geometric series (Calculus 14); linear systems (Linear Algebra 1–3).
Lead: State a sequential decision problem precisely, and find what a policy is worth by solving a
linear system.

Goals:
- Define an MDP, a policy and the discounted return.
- Write the Bellman expectation equation and solve it as a linear system.
- Explain what the discount does to the horizon.

Sections and worked examples:
1. *States, actions and returns.* Dynamics p(s′, r | s, a), policy π(a | s), return
   G_t = r_{t+1} + γG_{t+1}. A reward of 1 forever with γ = 0.9 is worth 10; 1/(1 − γ) acts as a
   horizon.
2. *Value functions.* v_π and q_π, and the Bellman expectation equation.
3. *Solving it.* v = r_π + γP_π v, so v = (I − γP_π)^{-1} r_π, invertible whenever γ < 1. A two-state
   example with P_π = [[0.5, 0.5], [1, 0]], r_π = (2, 0) and γ = 0.9 gives v ≈ (13.79, 12.41).

Python: build P_π and r_π for the uniform random policy on a small grid with a goal, and solve with
`numpy.linalg.solve`.
Exercises: ★ the return of rewards 1, 0, 0, 5 with γ = 0.5 (1.625); ★★ the two-state values by hand;
★★★ adding c to every reward adds c/(1 − γ) to every value in a continuing task, but can change the
best policy in an episodic one.

#### 3. Dynamic programming: policy and value iteration

90 minutes. Needs: Lesson 2; contraction and fixed-point iteration (Foundations 15) helps.
Lead: Turn the Bellman equations into algorithms that find the best policy, and see why they converge.

Goals:
- State the Bellman optimality equations and read off a greedy policy.
- Run policy evaluation, policy iteration and value iteration.
- Bound the error after k sweeps with the contraction property.

Sections and worked examples:
1. *Optimality.* v* and q*, the greedy policy, and the policy improvement theorem.
2. *Policy iteration and value iteration,* worked by hand on a corridor of four cells.
3. *Why they converge.* The Bellman operator is a γ-contraction in the max norm, so after k sweeps the
   error is at most γ^k times the first. With γ = 0.9, shrinking it a thousandfold takes 66 sweeps.

Python: value iteration on a slippery 4×4 grid with a goal and a pit; print the values and the greedy
arrows, and check the contraction bound sweep by sweep.
Demonstration: `gridworld`.
Exercises: ★ the sweeps needed with γ = 0.99 (688); ★★ one policy-improvement step on a two-state MDP;
★★★ prove the contraction property from |max f − max g| ≤ max |f − g|.

### Part 2: Learning from experience

#### 4. Monte Carlo methods

80 minutes. Needs: Lesson 3; Monte Carlo standard errors (Foundations 24); importance ratios (Maths
for AI 13).
Lead: Estimate values from whole episodes without knowing the dynamics, and learn about one policy from
another's data.

Goals:
- Estimate v_π by averaging sampled returns.
- Improve a policy with ε-greedy Monte Carlo control.
- Correct for a behaviour policy with ordinary and weighted importance sampling, and compare their
  variance.

Sections and worked examples:
1. *Averaging returns.* Returns computed backwards, G ← r + γG; first-visit estimates and their
   standard error.
2. *Control.* Estimates of q, and ε-greedy improvement that keeps exploring.
3. *Learning off-policy.* The ratio ρ = ∏ π(a_t | s_t) / b(a_t | s_t). With a deterministic target and a
   behaviour policy that picks one of two actions at random, a three-step episode gets weight 8 or 0.

Python: a small stop-or-roll dice game. Its exact values come from Lesson 3's dynamic programming;
compare them with Monte Carlo estimates and with both importance-sampling estimates.
Exercises: ★ returns of a four-step episode, computed backwards; ★★ the weights of three episodes under
both estimators; ★★★ show that ordinary importance sampling is unbiased.

#### 5. Temporal-difference learning

85 minutes. Needs: Lesson 4.
Lead: Update an estimate after every step, instead of waiting for the episode to end.

Goals:
- Apply the TD(0) update and compute TD errors.
- Compare the bias and variance of TD and Monte Carlo targets.
- Form n-step and λ-returns, the basis of the advantage estimates in Lesson 9.

Sections and worked examples:
1. *Bootstrapping.* V(s) ← V(s) + α[r + γV(s′) − V(s)] and the TD error δ. From V = 0.5 everywhere, a
   final step with reward 1 and α = 0.1 moves V(s) to 0.55.
2. *A random walk.* Five states between two exits, true values 1/6 to 5/6; TD and Monte Carlo compared.
3. *n-step and λ-returns.* The λ-return as a weighted average of n-step returns.

Python: the error of TD(0) and of Monte Carlo after 100 episodes of the random walk, averaged over
seeded runs.
Exercises: ★ TD errors along a short trajectory; ★★ a 2-step return; ★★★ with V fixed, the Monte Carlo
error G_t − V(s_t) is the discounted sum of the TD errors.

#### 6. Q-learning and SARSA

85 minutes. Needs: Lesson 5.
Lead: Learn to act from single steps, on-policy and off-policy, and see where the two differ.

Goals:
- Apply the SARSA and Q-learning updates, and say which policy each one evaluates.
- Explain why the two learn different paths along a cliff.
- Recognise maximisation bias and remove it with double Q-learning.

Sections and worked examples:
1. *Two updates.* SARSA's target r + γQ(s′, a′) and Q-learning's r + γ max Q(s′, ·), worked by hand.
2. *Along a cliff.* With ε-greedy exploration, SARSA learns the safe path and Q-learning the shortest,
   which earns less while exploring.
3. *Maximisation bias.* The maximum of noisy estimates overestimates: for two independent N(0, 1)
   estimates of true values 0, E[max] = 1/√π ≈ 0.564. Double Q-learning.

Python: SARSA and Q-learning on a 4×8 cliff grid with ε = 0.1; print each one's average return over the
last 100 episodes and its greedy path.
Demonstration: `cliff`.
Exercises: ★ one Q-learning update; ★★ the expected-SARSA target; ★★★ derive E[max] = 1/√π.

### Part 3: Approximation and deep RL

#### 7. Value-function approximation

85 minutes. Needs: Lesson 5; gradient descent (Maths for AI 5).
Lead: Replace the table with a parameterised function, and see when bootstrapping makes learning
diverge.

Goals:
- Apply semi-gradient TD(0) with linear features.
- Explain why the semi-gradient is not the gradient of a fixed loss.
- Work through a two-state example where off-policy TD diverges, and name the deadly triad.

Sections and worked examples:
1. *Linear features.* v̂(s, w) = wᵀx(s), the update w ← w + αδx(s), state aggregation.
2. *A divergence.* Two states with features 1 and 2, so their values are w and 2w. Updating only the
   transition from the first to the second, with reward 0, multiplies w by 1 + α(2γ − 1). For α = 0.1
   and γ = 0.9 that is 1.08 per update, about 2,200 after 100 updates.
3. *The deadly triad.* Function approximation, bootstrapping and off-policy data together; any two are
   safe. On-policy linear TD converges.

Python: semi-gradient TD with state aggregation on a 100-state random walk, and the divergence of
section 2.
Exercises: ★ one semi-gradient update; ★★ the growth factor for α = 0.5 and γ = 0.6 (1.1); ★★★ sampling
both transitions on-policy makes the two-state example converge.

#### 8. Deep Q-networks

85 minutes. Needs: Lesson 7; neural networks and backpropagation (AI Module 2).
Lead: Learn Q-values with a neural network, and keep its training stable with replay and a target
network.

Goals:
- Write the DQN loss, and explain experience replay and the target network.
- Explain how double DQN reduces the overestimation of Lesson 6.
- Train a small Q-network and read its learning curve.

Sections and worked examples:
1. *The loss.* (r + γ max_{a′} Q(s′, a′; θ⁻) − Q(s, a; θ))², and the Huber loss.
2. *Replay and target networks.* Why correlated samples and a moving target destabilise training.
3. *Double DQN.* Choose the next action with the online network and evaluate it with the target network.
   A minibatch of targets worked both ways.

Python: a two-layer NumPy Q-network on a small grid, with a replay buffer and a target network; print
the average return every 50 episodes. Optional: the same in PyTorch on Gymnasium's CartPole (`norun`).
Exercises: ★ DQN and double-DQN targets for three transitions; ★★ how often, on average, each
transition is replayed; ★★★ a one-parameter example of a target computed with the online network
chasing itself.

#### 9. Policy gradients and actor–critic

90 minutes. Needs: Lesson 5; the log-derivative trick and baselines (Maths for AI 12).
Lead: Optimise a policy directly over whole trajectories, and use a learned critic to cut the variance.

Goals:
- State the policy gradient theorem for episodes, with rewards-to-go and a state-value baseline.
- Run an actor–critic update with the TD error as its advantage.
- Compute generalised advantage estimates (GAE) and explain the role of λ.

Sections and worked examples:
1. *From one answer to a trajectory.* Maths for AI 12 differentiated the expected reward of one answer;
   here the same trick runs over every step, with rewards-to-go and a baseline v(s_t). AI Module 9
   states GAE for language models; this lesson derives it.
2. *Actor–critic.* A critic learned by TD; the actor steps along δ_t ∇ ln π(a_t | s_t).
3. *GAE.* Â_t = Σ_l (γλ)^l δ_{t+l}. Rewards (0, 0, 1), values (0.5, 0.6, 0.8), γ = 1 and λ = 0.5 give
   TD errors (0.1, 0.2, 0.2) and advantages (0.25, 0.3, 0.2); λ = 1 gives the Monte Carlo advantage 0.5.

Python: REINFORCE with a baseline against actor–critic, with a softmax policy on a small corridor; print
both learning curves.
Exercises: ★ rewards-to-go; ★★ GAE by hand; ★★★ with λ = 1, GAE telescopes to G_t − V(s_t).

### Part 4: Towards modern RL

#### 10. Trust regions and PPO in practice

85 minutes. Needs: Lesson 9; PPO's clipped objective and KL estimators (Maths for AI 13). AI Module 9
("RLHF with PPO") applies PPO to language models; this lesson runs it on the classic tasks of the
series and adds what that section leaves out: trust regions, natural gradients and the diagnostics.
Lead: Take the largest safe step in policy space, and assemble the PPO algorithm that language-model
training builds on.

Goals:
- Explain why updates are limited by a KL trust region, and what a natural gradient does.
- Assemble PPO: rollouts, GAE, several epochs of clipped updates, a value loss and an entropy bonus.
- Read PPO's diagnostics: approximate KL, clip fraction and explained variance.

Sections and worked examples:
1. *Too large a step.* The surrogate objective, a KL constraint (TRPO) and the natural gradient, in
   outline.
2. *PPO as an algorithm.* Maths for AI 13 derives the clipped objective; this lesson builds the loop
   around it.
3. *Diagnostics.* The clip fraction and approximate KL of a batch, worked from its ratios.

Python: PPO and plain policy gradient on the corridor of Lesson 9; print returns and the clip fraction.
Demonstration: the existing `ppo-clip` widget.
Exercises: ★ the clip fraction of eight ratios; ★★ explained variance of a critic; ★★★ why advantages
are normalised per batch, and what that does to the effective step size.

#### 11. Planning with models: Dyna and tree search

85 minutes. Needs: Lessons 1 and 6.
Lead: Use a model of the environment, learned or given, to plan ahead: from Dyna to the tree search
behind AlphaZero.

Goals:
- Mix real and simulated experience with Dyna-Q.
- Run Monte Carlo tree search with UCT selection.
- Describe how AlphaZero combines search with a policy–value network.

Sections and worked examples:
1. *Dyna.* Q-learning plus n planning updates from a learned model.
2. *Monte Carlo tree search.* Selection by UCT (Lesson 1's bonus on a tree), expansion, rollout and
   backup. UCT scores of three children worked by hand.
3. *AlphaZero.* Prior-weighted selection (PUCT), and self-play targets: visit counts for the policy,
   game outcomes for the value.

Python: MCTS on a game of Nim (take 1 to 3 from a pile; whoever takes the last object wins) finds the
winning move from a pile of 10 (take 2). Dyna-Q against Q-learning on a small maze.
Exercises: ★ UCT scores; ★★ PUCT scores with priors; ★★★ prove by induction that piles that are
multiples of 4 are lost for the player to move.

#### 12. From control to language models: imitation, offline data and agents

90 minutes. Needs: Lessons 9 and 10; AI Module 9.
Lead: Read the post-training methods of AI Module 9 through the ideas of this series, then learn what
it leaves out: imitation, learning from fixed data, and credit assignment in agents.

Goals:
- Map RLHF with PPO, best-of-n, GRPO and DPO onto this series: an episodic MDP, a critic, a baseline and
  the KL-regularised optimum.
- Explain behaviour cloning, why its errors compound over a long task, and how DAgger fixes it.
- Explain why learning from a fixed dataset overestimates unseen actions, and treat a multi-turn agent
  as an MDP with a delayed reward.

Sections and worked examples:
1. *The map.* A table from each method of AI Module 9 to the lessons here: its token-level MDP is
   Lesson 2's episodic MDP with deterministic transitions, its value model is Lesson 9's critic, GRPO's
   group mean is a Monte Carlo baseline (Lesson 4), and DPO solves the KL-regularised problem without
   sampling.
2. *Imitation.* Supervised fine-tuning is behaviour cloning. A policy that errs with probability ε per
   step finishes T steps without a mistake with probability (1 − ε)^T, and once off the expert's path it
   has no data to recover from: its cost grows like εT², DAgger's like εT.
3. *Offline data and agents.* Without new samples, a maximum over poorly estimated actions overestimates
   them (Lesson 6's bias, with no way to correct it). A multi-turn agent with a final reward needs credit
   assigned to each turn, as GAE does for steps.

Python: behaviour cloning against DAgger on a small grid where the expert's demonstrations never show
recovery; print each one's success rate (checked, seeded).
Exercises: ★ the chance of an error-free run for ε = 0.01 and T = 100; ★★ per-turn advantages for a
three-turn agent episode with a final reward; ★★★ the expected number of steps before a cloned policy
first leaves the expert's states.

## Demonstrations

In the shared widget script, `tutorial-sources/math/assets/widgets.js`, tested like the existing ones:

1. `bandit` (Lesson 1): choose ε-greedy, UCB or Thompson sampling, run 1,000 pulls on three arms, and
   watch the pull counts and the cumulative regret.
2. `gridworld` (Lesson 3): step value iteration on a grid with a goal, a pit and slippery moves; see the
   values and the greedy arrows change with γ and the slip probability.
3. `cliff` (Lesson 6): train SARSA and Q-learning live on the cliff grid and compare their paths and
   returns as ε changes.

Lesson 10 reuses `ppo-clip`.

## Series files

- `course.json` (id `rl`, Python requirement NumPy), `src/en` and `src/zh` with an introduction,
  twelve lessons, a formula sheet, a glossary and a guide to common mistakes.
- Mistakes to include: treating a discounted value as a sum of undiscounted rewards; bootstrapping from
  the value of a terminal state; reading Q-learning's greedy path as the path it follows while
  exploring; trusting a maximum of noisy estimates; an ordinary importance-sampling estimate with a
  handful of long episodes.
- A card on `docs/tutorials/index.md`, and the Python download.

## Links back

A one-line "RL refresher" tip in the AI series where it uses these ideas (Module 9 mainly), in English
and Chinese, like the maths refreshers. Maths for AI lessons 12–14 get a line pointing to the lessons
that put their results in context.

## Checking and review

- Every number in a `check` block. `check.py` passes in both languages and the build succeeds.
- Every seeded Python example reproduces its recorded output. `norun` blocks are run here once before
  publishing.
- A fresh-eyes review of each part: correctness, agreement with the AI series and Maths for AI, and the
  lesson format. Fixes applied before translation.
- Demonstrations tested against their formulas in both languages; every page checked for maths
  rendering, page errors and broken links.

## Order of work

Part by part, 1 to 4, each published on the branch for review with its Chinese edition.

## Out of scope

Continuous control and robotics, multi-agent RL, inverse RL, and the convergence proofs of TD and
Q-learning (stated, with references, but not proved).

## Decisions (25 December 2026)

1. The short-lesson format of Maths for AI, with its toolchain.
2. Python with NumPy on an ordinary CPU; optional PyTorch experiments; no GPU needed.
3. Chinese alongside each part, the three demonstrations, and the links back from the AI series.
4. Reinforcement Learning is written first, then Systems for AI.
5. Nothing added or dropped.
