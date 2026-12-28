---
title: From control to language models and agents
part: 4
minutes: 90
needs: Modules 9 and 10; AI Module 9
lead: Read the post-training methods of AI Module 9 through the ideas of this series, then learn about imitation, learning from fixed data and credit assignment in agents, which it leaves out.
goals:
  - Map RLHF with PPO, best-of-n, GRPO and DPO onto the ideas of this series
  - Explain behaviour cloning, why its errors compound over a long task, and how DAgger fixes it
  - Explain why learning from a fixed dataset overestimates unseen actions, and treat a multi-turn agent as an MDP with a delayed reward
---

## The map {#map}

[AI Module 9](../ai/module_09_EN.html) post-trains language models with reinforcement learning. Its methods are this series' methods applied to one particular MDP. A language model generating an answer is a policy: the **state** is the prompt and the tokens so far, the **action** is the next token, the transition simply appends that token, and the episode ends with an end-of-answer token. The score of a reward model or a checker usually arrives only at the end, and there is no discount. The table connects each method to the lesson that explains it.

| AI Module 9 | In this series |
|---|---|
| The token-level MDP of ["RLHF with PPO"](../ai/module_09_EN.html#s6) | An episodic MDP ([Module 2](module_02_EN.html#mdp)) with known, deterministic transitions |
| PPO with a value model and GAE | PPO ([Module 10](module_10_EN.html#ppo)), with a critic and GAE ([Module 9](module_09_EN.html#gae)); the KL penalty to the reference model is part of the reward |
| A reward model trained on preferences ([s5](../ai/module_09_EN.html#s5)) | A learned reward; its Bradley–Terry model is in [Maths for AI and LLMs, Module 14](../ai-maths/module_14_EN.html#bradley-terry) |
| Best-of-n, then sample, verify, keep ([s8](../ai/module_09_EN.html#s8)) | Improve the policy by search, then imitate the improved samples, as AlphaZero does ([Module 11](module_11_EN.html#alphazero)) |
| GRPO ([s9](../ai/module_09_EN.html#s9)) | A policy gradient whose baseline is a Monte Carlo estimate ([Module 4](module_04_EN.html#prediction)): the mean reward of $k$ answers to the same prompt (Maths for AI writes $G$, a letter kept here for the return); GRPO also divides by their standard deviation, which reweights prompts |
| DPO ([s7](../ai/module_09_EN.html#s7)) | The best policy near a reference, $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$ ([Maths for AI and LLMs, Module 14](../ai-maths/module_14_EN.html#optimum)), fitted to preference data offline, without sampling |
| Reward hacking | Maximising a learned or checked reward also maximises its errors, the maximisation bias of [Module 6](module_06_EN.html#bias) |

What the table shows is that nothing about language models changes the mathematics. What changes is scale: the action set is a vocabulary of tens or hundreds of thousands of tokens, episodes run to hundreds or thousands of tokens, and the policy has billions of weights. Sampling and training are expensive at this scale, which is why post-training reuses samples with PPO, drops the critic with GRPO, or avoids sampling altogether with DPO.

## Imitation {#imitation}

Before any reinforcement learning, a language model is fine-tuned on demonstrations: prompts paired with good answers. Supervised learning of an expert's actions is **behaviour cloning**, and supervised fine-tuning is behaviour cloning of the demonstrated answers.

Behaviour cloning has a weakness that supervised learning on fixed inputs does not. Its errors change its own inputs. A cloned policy that makes a mistake with probability $\varepsilon$ at each step of the expert's route finishes $T$ steps without a mistake only with probability $(1-\varepsilon)^T$, about 37% for $\varepsilon=0.01$ and $T=100$ (here $\varepsilon$ is an error rate, not an exploration rate or a clip range). After a mistake it is in a state the expert never showed, where it has no data to act well, so it tends to make further mistakes. Ross and Bagnell (2010) showed that, with $\varepsilon$ measured on the expert's own states, its expected number of mistakes over the task can grow like $\varepsilon T^2$ rather than $\varepsilon T$: one early mistake can be followed by a mistake at every remaining step.

**DAgger**, for dataset aggregation, fixes this by asking the expert about the states the learner actually reaches. Run the current learner; for every state it visits, record the expert's action; add these to the data, retrain, and repeat. The data then cover the mistakes the learner really makes, and the learner learns to recover from them. Ross, Gordon and Bagnell (2011) showed what this buys: if some policy fits the aggregated data, the expert's labels on the states the learners reached, with error $\varepsilon$ per step, then after enough rounds one of the policies DAgger produces makes about $\varepsilon T$ mistakes over the task. Its error is measured where it actually goes, so it no longer compounds.

::: compute Cloning an expert, then asking it
On a 9 × 9 grid, an expert walks from the bottom-left corner up the left edge and along the top to the goal in the top-right corner, 16 moves. The learner gets 24 moves, and each of its moves goes in a random direction with probability 0.1. Behaviour cloning learns a table of the expert's actions from one demonstration, and acts at random in states it has not seen. DAgger then runs the learner 20 times per round and asks the expert what it would do in every state visited. Success rates are measured over 2,000 runs.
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
print(f"expert: {success(lambda s, rng: expert(s), rng):.3f}")
print(f"behaviour cloning, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
for round_ in range(1, 4):
    for _ in range(20):
        visited = []
        run(cloned(data), rng, visited)
        data.update({v: expert(v) for v in visited})      # ask the expert about every state visited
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

The expert, given the same random slips, almost always arrives, because it knows what to do everywhere. The cloned policy fails about one run in six: after a slip it is off the route, where it has no data. DAgger labels the states the learner actually reaches, 48 of the 81 by the third round, and brings the learner to within about a percentage point of the expert.

## Offline data and agents {#offline}

**Offline reinforcement learning** learns from a fixed dataset, with no new experience. It is attractive whenever trying things is expensive or unsafe, and it has a specific failure. Q-learning's maximum picks the actions that look best, including actions the data rarely or never contain, whose values are pure extrapolation. This is the maximisation bias of Module 6, but now it cannot be corrected by trying the action and being disappointed. Offline methods therefore stay close to the data: they penalise the values of actions outside it, or keep the learned policy near the policy that collected it, which is the role the KL penalty to a reference model plays in post-training. DPO is offline in this sense: it fits fixed preference data and never samples.

An **agent** that uses tools over several turns, as in ["Tools and agents"](../ai/module_09_EN.html#s11), is also an MDP. The state is the conversation so far, with the results of earlier tool calls; an action is a message or a tool call; and the reward often arrives only at the end, when the task succeeds or fails. The difficulty is **credit assignment**: which of many turns deserved the final reward? A critic and GAE spread the final reward back over the turns, as they spread it over steps in Module 9; a group baseline, as in GRPO, judges whole episodes against other attempts at the same task. Intermediate rewards, for instance for passing a test along the way, help, but they can change the problem being solved, as [Exercise 2.3](module_02_EN.html#ex-2-3) showed for a shifted reward. Only added rewards of the form $\gamma\Phi(s')-\Phi(s)$, for a function $\Phi$ of the state that is 0 at terminal states, are guaranteed to leave the best policy unchanged (Ng, Harada and Russell 1999). The added rewards telescope: along any episode from a state $s$, $\sum_t\gamma^t\big(\gamma\Phi(s_{t+1})-\Phi(s_t)\big)=\gamma^T\Phi(s_T)-\Phi(s)=-\Phi(s)$ when $\Phi$ is 0 at the terminal state, so every return from $s$ changes by the same amount, whatever the policy.

## Elsewhere on this site {#elsewhere}

AI Module 9 is the destination of this series: supervised fine-tuning in ["Templates, masking, packing and the limits of SFT"](../ai/module_09_EN.html#s3), and reinforcement learning from its section on reward models onwards. [Maths for AI and LLMs, Modules 12–14](../ai-maths/module_12_EN.html) give the mathematics of its gradients, ratios and preferences, and the [AI Agents series](../agent/index.html) builds agents that use tools over many turns. At the other end of the map is continuous control: [Control Theory, Module 9](../control/module_09_EN.html#benchmark) follows Recht's survey, which treats reinforcement learning as optimal control with unknown dynamics and scores learned controllers against the linear quadratic regulator, whose optimum is known exactly. On a sampled double integrator, a model fitted by least squares from one episode of 10 steps gives a controller whose cost is within a relative $1.7\times10^{-5}$ of the optimum, while random search over the gains is still 26 times further away after 16,000 samples.

## Exercises {#exercises}

:::: exercise A long task without a mistake {#ex-12-1} ★
A cloned policy errs with probability 0.01 at each step. How likely is it to finish 100 steps without a mistake?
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
The TD errors are $0.4-0.2=0.2$, $0.7-0.4=0.3$ and $1-0.7=0.3$. With $\lambda=1$ the advantages are the Monte Carlo ones, $1-V$: 0.8, 0.6 and 0.3. With $\lambda=0.9$, backwards: $\hat A_2=0.3$, $\hat A_1=0.3+0.9\times0.3=0.57$ and $\hat A_0=0.2+0.9\times0.57=0.713$. Every turn gets credit for the final success, the earliest most, since the critic was least sure of success there.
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
A cloned policy errs independently with probability $\varepsilon$ at each step. Show that its first mistake comes, on average, at step $1/\varepsilon$.
::: solution
The first mistake is at step $k$ with probability $(1-\varepsilon)^{k-1}\varepsilon$, a geometric distribution, whose mean is $\sum_{k\ge1}k(1-\varepsilon)^{k-1}\varepsilon=\varepsilon/\varepsilon^2=1/\varepsilon$. For $\varepsilon=0.01$ that is step 100: the policy typically leaves the expert's states within a long task, which is why recovering matters.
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
> Leaving the answer out of the mean would give an exact baseline; including it only scales the expected gradient by $(k-1)/k$, as Maths for AI and LLMs, Module 12 shows.

? Why do behaviour cloning's errors compound?
- [ ] Because its training loss is biased
- [x] After a mistake it reaches states the expert never showed, where it has no data to act well
- [ ] Because the expert makes mistakes too
> DAgger fixes this by labelling the states the learner actually visits.

? Why does Q-learning on a fixed dataset overestimate?
- [ ] Because the dataset is too large
- [x] Its maximum picks actions the data rarely or never contain, whose values cannot be checked by trying them
- [ ] Because offline data have no rewards
> Offline methods stay close to the data to avoid relying on such extrapolated values.
```
