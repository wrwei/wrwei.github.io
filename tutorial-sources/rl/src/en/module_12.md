---
title: From control to language models and agents
part: 4
minutes: 90
needs: Modules 9 and 10; [AI Module 9](../ai/module_09_EN.html)
lead: Connect the post-training methods of AI Module 9 to imitation, learning from fixed data and credit assignment in multi-turn agents.
goals:
  - Map RLHF with PPO, best-of-n, GRPO and DPO onto the ideas of this series
  - Explain behaviour cloning, why its errors can compound over a long task, and how DAgger addresses it
  - Explain why learning from a fixed dataset can overestimate unseen actions, and treat a multi-turn agent as an MDP with a delayed reward
---

## The map {#map}

[AI Module 9](../ai/module_09_EN.html) post-trains language models with reinforcement learning. Several of its methods share a useful MDP description. A language model generating an answer is a policy: the **state** is the prompt and the tokens so far, the **action** is the next token, the transition simply appends that token, and the episode ends with an end-of-answer token or at an imposed length limit. The score of a reward model or a checker usually arrives only at the end, and we use no discount here. The table connects each method to the lesson that explains it.

| AI Module 9 | In this series |
|---|---|
| The token-level MDP of ["RLHF with PPO"](../ai/module_09_EN.html#s6) | An episodic MDP ([Module 2](module_02_EN.html#mdp)) with known, deterministic transitions |
| PPO with a value model and GAE | PPO ([Module 10](module_10_EN.html#ppo)), with a critic and GAE ([Module 9](module_09_EN.html#gae)); the KL penalty to the reference model is part of the reward |
| A reward model trained on preferences ([s5](../ai/module_09_EN.html#s5)) | A learned reward; its Bradley–Terry model is in [Maths for AI and LLMs, Module 14](../ai-maths/module_14_EN.html#bradley-terry) |
| Best-of-n, then sample, verify, keep ([s8](../ai/module_09_EN.html#s8)) | Best-of-n selects an answer at inference time. Training on verified samples adds an imitation step, analogous to learning from search in AlphaZero ([Module 11](module_11_EN.html#alphazero)) |
| GRPO ([s9](../ai/module_09_EN.html#s9)) | In [outcome-based GRPO](https://arxiv.org/abs/2402.03300), centre each reward on the mean of $k$ answers to the same prompt, a Monte Carlo estimate ([Module 4](module_04_EN.html#prediction)). Dividing by the group standard deviation reweights prompts. A group of tied rewards gives no contrast, so guard against division by zero. |
| DPO ([s7](../ai/module_09_EN.html#s7)) | The KL-regularised optimum $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$ ([Maths for AI and LLMs, Module 14](../ai-maths/module_14_EN.html#optimum)) motivates [DPO’s preference loss](https://arxiv.org/abs/2305.18290). Fitting finite preference pairs need not recover this ideal policy. |
| Reward hacking | [Optimising a proxy](https://arxiv.org/abs/2210.10760) may reward behaviour that defeats the real goal. Selecting overestimated scores resembles [maximisation bias](module_06_EN.html#bias). Even a deterministic checker can reward a loophole. |

Two policies play different roles in RLHF. PPO compares the new policy to the **old** policy that generated the batch. Its KL diagnostic looks from old to new. A separate penalty discourages deviation from a **reference** model, often the frozen starting policy, using KL from the current policy to that reference. The old policy changes with each batch. The reference can stay fixed.

## Imitation {#imitation}

Before reinforcement learning, a language model is often fine-tuned on demonstrations: prompts paired with good answers. Supervised learning of an expert's actions is **behaviour cloning**, and supervised fine-tuning is behaviour cloning of the demonstrated answers.

A cloned policy’s errors can change its own inputs. Suppose that **given no earlier error**, the probability of a mistake on each step of the expert’s route is $\varepsilon$. Then the chance of no mistake for $T$ steps is $(1-\varepsilon)^T$, about 37% for $\varepsilon=0.01$ and $T=100$. A mistake can take the learner to an unfamiliar state and lead to further mistakes. [Ross and Bagnell (2010)](https://proceedings.mlr.press/v9/ross10a.html) analyse this compounding effect. An average error rate measured on expert states alone does not imply a constant conditional error probability.

::: example A route with no recovery
Suppose every step after the first mistake is also wrong. Under the constant conditional error assumption the expected number of mistakes is $\sum_{t=1}^T[1-(1-\varepsilon)^t]$. At $\varepsilon=0.01$ and $T=100$ this is about 37.24, even though independent mistakes throughout would give just one on average. For small $\varepsilon T$, the summands are approximately $t\varepsilon$, giving quadratic growth $\varepsilon T(T+1)/2$. The count can never exceed $T$.
```check
eps, T = Rational(1, 100), 100
mistakes = sum(1-(1-eps)**t for t in range(1, T+1))
rounds(mistakes, "37.24")
same(mistakes, sum((T-j+1)*(1-eps)**(j-1)*eps for j in range(1, T+1)))
same(eps*T, 1)
```
:::

What if we know only the average disagreement rate $\varepsilon$ on expert states? Imagine running a deterministic expert and the clone with the same environmental randomness until their first disagreement. By the union bound, the probability of any disagreement along that expert path distribution is at most $T\varepsilon$. Even if every later step goes wrong, there are at most $T$ mistakes. So the expected number is bounded by $\min(T,\varepsilon T^2)$.

**DAgger**, for dataset aggregation, asks the expert about states the learner reaches. Run the learner, label the visited states with the expert’s actions, add them to the data, retrain and repeat. This gives the learner examples of how to recover. [Ross, Gordon and Bagnell (2011)](https://proceedings.mlr.press/v15/ross11a.html) analyse this procedure with a no-regret learner. Consider a fixed horizon $T$ and the state distribution reached by each learner on its own. Let $\varepsilon$ denote the best fixed policy’s average disagreement with the expert across those state distributions. If the learner’s average regret (excess disagreement over that best fixed policy) is at most $\eta$, at least one iterate has expected mistakes at most $T(\varepsilon+\eta)$ on its own trajectories. This follows because the best iterate does at least as well as the average. With finite data, estimation error also matters. The bound concerns disagreements. The last policy may still fail.

::: compute Cloning an expert, then asking it
On a 9 × 9 grid an expert goes from the bottom-left corner up the left edge and along the top to the goal in the top-right corner, 16 moves. We record one slip-free demonstration. At evaluation and during data collection, the agent has 24 moves. With probability 0.1, a uniform random direction replaces the intended move. This can select the same direction, so the chance of a different direction is $0.1\times3/4=0.075$. A wall blocks movement. The cloned policy uses the demonstration table and acts randomly elsewhere. This online version of DAgger updates the table after each training rollout. Each reported round groups 20 such rollouts. Each success estimate uses 2,000 fresh runs.
```python
import random

SIZE, MAX_STEPS, SLIP = 9, 24, 0.1
START, GOAL = (SIZE - 1, 0), (0, SIZE - 1)
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]                # north, east, south, west


def step(s, a):
    return (min(max(s[0] + MOVES[a][0], 0), SIZE - 1), min(max(s[1] + MOVES[a][1], 0), SIZE - 1))


def expert(s):
    return 0 if s[0] > 0 else 1                           # north until the top row, then east


def run(policy, rng, visited=None):
    s = START
    for _ in range(MAX_STEPS):
        if visited is not None:
            visited.append(s)
        a = policy(s, rng)
        if rng.random() < SLIP:
            a = rng.randrange(4)                          # the move goes astray
        s = step(s, a)
        if s == GOAL:
            return True
    return False


def cloned(table):
    return lambda s, rng: table[s] if s in table else rng.randrange(4)


def success(policy, rng, runs=2000):
    return sum(run(policy, rng) for _ in range(runs)) / runs


rng = random.Random(15)
demonstration, s = [], START
while s != GOAL:
    demonstration.append(s)
    s = step(s, expert(s))
data = {s: expert(s) for s in demonstration}
assert len(data) == 2 * (SIZE - 1) == 16 and GOAL not in data
print(f"expert: {success(lambda s, rng: expert(s), rng):.3f}")
print(f"behaviour cloning, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
for round_ in range(1, 4):
    for _ in range(20):
        visited = []
        run(cloned(data), rng, visited)
        data.update({v: expert(v) for v in visited})      # ask the expert about every state visited
    assert all(v != GOAL and action == expert(v) for v, action in data.items())
    print(f"DAgger round {round_}, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
```
```output
expert: 0.997
behaviour cloning, 16 states labelled: 0.844
DAgger round 1, 34 states labelled: 0.940
DAgger round 2, 39 states labelled: 0.981
DAgger round 3, 48 states labelled: 0.988
```
:::

The expert almost always arrives under this noise model. The clone initially fails about one run in six. A slip can take it off the route, where its action table is empty. By round three, 48 states have labels, and the observed gap to the expert is about one percentage point. The demonstration never included a slip. This experiment illustrates the effect of unfamiliar states under execution noise. It does not measure the theoretical mistake bound.

## Offline data and agents {#offline}

**Offline reinforcement learning** learns from a fixed dataset without further interaction. Q-learning’s maximum can select an action whose value is poorly estimated because it rarely or never appears at that state. An unseen table entry may still hold its initial value. A function approximator may [extrapolate](https://proceedings.mlr.press/v97/fujimoto19a.html) from other inputs. Either error can enter earlier targets through bootstrapping. For example, if a known action is worth $-1$ and an untried action worth $-4$ still has estimate 0, the maximum overestimates the best value by 1 even without random estimation noise.

Unlike an online learner, the offline learner cannot test the action to correct its estimate. Some methods [penalise unsupported values](https://arxiv.org/abs/2006.04779) or keep the policy close to the behaviour policy. An RLHF reference penalty can also restrict drift, but the reference need not have generated the data. Standard DPO trains on fixed preference pairs without generating new responses during each update.

For an **agent** using [tools over several turns](../ai/module_09_EN.html#s11), actions include messages and tool calls. The underlying state can include hidden tool or workspace state, so the current message alone need not be Markov. One can model decisions using the full history of actions and observations, including earlier tool results. A shortened transcript may discard useful information.

The reward often arrives only at the end. **Credit assignment** asks how earlier actions contributed. A critic and GAE estimate advantages at individual turns. A group baseline compares entire attempts on the same task. Neither identifies a unique cause of success. Intermediate rewards for passing a test along the way can change what the agent optimises, as [Exercise 2.3](module_02_EN.html#ex-2-3) illustrated with a shifted reward.

One sufficient safeguard is [potential-based reward shaping](https://people.eecs.berkeley.edu/~pabbeel/cs287-fa09/readings/NgHaradaRussell-shaping-ICML1999.pdf) (Ng, Harada and Russell, 1999). Add $\gamma\Phi(s_{t+1})-\Phi(s_t)$ to each reward, with $\Phi=0$ at all terminal states. Over any complete episode starting from $s$ the discounted additions telescope to $\gamma^T\Phi(s_T)-\Phi(s)=-\Phi(s)$. All policies’ returns from that start shift equally, even for episodes of different lengths.

::: example Two routes, one shift
With $\gamma=0.5$ and initial potential 2, a direct path to the terminal state adds $-2$. Going via a state with potential 6 adds $1$ and then $-6$. After discounting, the shift is $1+0.5(-6)=-2$ again.
```check
g = Rational(1, 2)
def shift(potential):
    return sum(g**j*(g*y_-x_) for j, (x_, y_) in enumerate(zip(potential, potential[1:])))
same([shift(route) for route in ([2,0],[2,6,0],[2,-1,3,0])], [-2]*3)
```
:::

## Elsewhere on this site {#elsewhere}

AI Module 9 is the destination of this series: supervised fine-tuning in ["Templates, masking, packing and the limits of SFT"](../ai/module_09_EN.html#s3), and reinforcement learning from its section on reward models onwards. [Maths for AI and LLMs, Modules 12–14](../ai-maths/module_12_EN.html) give the mathematics of its gradients, ratios and preferences, and the [AI Agents series](../agent/index.html) builds agents that use tools over many turns. At the other end of the map is continuous control: [Control Theory, Module 9](../control/module_09_EN.html#benchmark) follows Recht's survey, which treats reinforcement learning as optimal control with unknown dynamics and scores learned controllers against the linear quadratic regulator, whose optimum is known exactly. In one seeded comparison on a sampled double integrator, a model fitted by least squares from one episode of 10 steps gives a controller whose cost is within a relative $1.7\times10^{-5}$ of the optimum, while random search over the gains is still about 26 times further away after 16,000 samples. These gaps use noise-free evaluation on the true dynamics.

## Exercises {#exercises}

:::: exercise A long task without a mistake {#ex-12-1} ★
Given no earlier error, a cloned policy errs with probability 0.01 at each step. How likely is it to finish 100 steps without a mistake?
::: solution
$(1-0.01)^{100}=0.99^{100}\approx0.366$, a little over one chance in three.
```check
rounds(Rational(99, 100)**100, "0.366")
```
:::
::::

:::: exercise Credit across turns {#ex-12-2} ★★
An agent's episode has three turns, rewards 0, 0 and 1, and critic values 0.2, 0.4 and 0.7 at the three turns, with $\gamma=1$. Compute the per-turn advantages with GAE for $\lambda=1$ and for $\lambda=0.9$.
::: solution
The TD errors are $0.4-0.2=0.2$, $0.7-0.4=0.3$ and $1-0.7=0.3$. With $\lambda=1$ the advantages are the Monte Carlo ones, $1-V$: 0.8, 0.6 and 0.3. With $\lambda=0.9$, backwards: $\hat A_2=0.3$, $\hat A_1=0.3+0.9\times0.3=0.57$ and $\hat A_0=0.2+0.9\times0.57=0.713$. In this example the earliest advantage is largest for both settings. That turn had the lowest predicted return. This ranking need not hold for other values of λ.
```check
V, r = [Rational(1, 5), Rational(2, 5), Rational(7, 10), 0], [0, 0, 1]
d = [r[t] + V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(1, 5), Rational(3, 10), Rational(3, 10)])
same([1 - V[t] for t in range(3)], [Rational(4, 5), Rational(3, 5), Rational(3, 10)])
lam = Rational(9, 10)
A2 = d[2]
A1 = d[1] + lam*A2
A0 = d[0] + lam*A1
same([A0, A1, A2], [Rational(713, 1000), Rational(57, 100), Rational(3, 10)])
```
:::
::::

:::: exercise The first mistake {#ex-12-3} ★★★
Starting at step 1 and continuing indefinitely, a cloned policy errs independently with probability $0<\varepsilon<1$ at each step. Show that its first mistake comes, on average, at step $1/\varepsilon$.
::: solution
The first mistake is at step $k$ with probability $(1-\varepsilon)^{k-1}\varepsilon$, a geometric distribution, whose mean is $\sum_{k\ge1}k(1-\varepsilon)^{k-1}\varepsilon=\varepsilon/\varepsilon^2=1/\varepsilon$. For $\varepsilon=0.01$ that mean is step 100. A 100-step task can still end without a mistake, as Exercise 12.1 shows.
```check
eps, k = symbols('eps k', positive=True)
mean = summation(k*(1 - eps)**(k - 1)*eps, (k, 1, oo))
same(simplify(mean.subs(eps, Rational(1, 100))), 100)
same(simplify(mean.subs(eps, Rational(1, 4))), 4)
```
:::
::::

## Check yourself {#quiz}

```quiz
? In the map, what is GRPO's group mean?
- [ ] A learned critic
- [x] A Monte Carlo baseline: the mean reward of several answers to the same prompt
- [ ] The KL penalty
> For $k>1$ independent answers to the same prompt, subtracting the group mean alone scales the expected on-policy score update by $(k-1)/k$. Leaving out the current answer avoids this effect. Division by the group standard deviation and clipping change the calculation.

? Why can behaviour cloning’s errors compound?
- [ ] Because its training loss is biased
- [x] A mistake can lead to unfamiliar states where the policy makes more mistakes
- [ ] Because the expert makes mistakes too
> DAgger adds expert labels on states the learner actually visits.

? Why can Q-learning on a fixed dataset overestimate?
- [ ] Because the dataset is too large
- [x] The maximum can select an overestimated action that the learner cannot test
- [ ] Because offline data have no rewards
> Offline methods stay close to the data to avoid relying on such extrapolated values.
```
