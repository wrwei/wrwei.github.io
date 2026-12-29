---
title: Policy gradients and actor–critic
part: 3
minutes: 90
needs: Module 5; the log-derivative trick and baselines
lead: Optimise a policy over whole trajectories and study how a learned critic affects bias and variance.
goals:
  - State the policy gradient theorem for episodes, with rewards-to-go and a state-value baseline
  - Run an actor–critic update with the TD error as its advantage
  - Compute generalised advantage estimates (GAE) and explain the role of λ
---

## From one answer to a trajectory {#theorem}

Value-based methods use learned values to choose actions, often with some exploration. **Policy-gradient methods** instead parameterise the policy itself, $\pi_\theta(a\mid s)$, and climb the gradient of its expected return $J(\theta)=\mathbb E_{\pi_\theta}[G_0]$. They handle large or continuous action sets naturally, can learn stochastic policies, and are used in some language-model fine-tuning methods.

[Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#log-derivative) derives the gradient for a single choice: $\nabla J=\mathbb E\big[R\,\nabla\ln\pi_\theta(a)\big]$. For the derivation take a finite horizon, bounded rewards and a differentiable policy with positive probabilities on a fixed finite set of actions in each state. A trajectory $\tau=(s_0,a_0,r_1,s_1,\dots)$ is a sequence of choices. Its probability is
$$
P_\theta(\tau)=p(s_0)\prod_t\pi_\theta(a_t\mid s_t)\,p(s_{t+1},r_{t+1}\mid s_t,a_t),
$$
where the initial distribution and dynamics are fixed. Only the policy factors depend on $\theta$, so $\nabla\ln P_\theta(\tau)=\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)$: the dynamics still determine which trajectories we see, but we need no model to evaluate this log-probability gradient, called the **score**. The same log-derivative trick then gives $\nabla J=\mathbb E\big[G_0\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\big]$.

Two refinements preserve the expectation and can reduce variance. Condition on the entire history $H_t$ up to and including $s_t$, before drawing $a_t$. Past rewards are now fixed, even if different routes to $s_t$ have earned different amounts. As in [Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#baseline), $\mathbb E[\nabla\ln\pi_\theta(a_t\mid s_t)\mid H_t]=\sum_a\nabla\pi_\theta(a\mid s_t)=0$. So past rewards times this score average to zero. We can keep just the **reward-to-go** $G_t$ and subtract a **baseline** $b(s_t)$ fixed before sampling the action. Treat the baseline as a number when computing the actor update. For $\gamma=1$ the episodic **policy gradient theorem** then takes the form
$$
\nabla J(\theta)=\mathbb E_{\pi_\theta}\Big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,\big(G_t-b(s_t)\big)\Big].
$$
The usual baseline is an estimate $V(s_t)$ of $v_\pi(s_t)$. Then $G_t-V(s_t)$ estimates the **advantage** $A(s_t,a_t)=q_\pi(s_t,a_t)-v_\pi(s_t)$, how much better the action was than the policy's average in that state, without bias when $V=v_\pi$. **REINFORCE** with a baseline samples an episode, computes the returns backwards, and takes a step along this estimate. With a discount $\gamma<1$ the exact gradient also weights step $t$ by $\gamma^t$; it comes from writing $G_0$ as past rewards plus $\gamma^t G_t$. Omitting it when summing over steps generally changes the expected update.

For a softmax policy with one logit per state and action, $\nabla\ln\pi_\theta(a\mid s)$ with respect to the logits of state $s$ is $e_a-\pi_\theta(\cdot\mid s)$, as in Module 12 of Maths for AI. For a single term with $\gamma=1$ and a positive advantage estimate, the chosen action's logit goes up by $1-\pi_\theta(a\mid s)$ times the step size and the advantage, and the others go down; a negative advantage reverses this.

## Actor–critic {#actor-critic}

REINFORCE waits for the end of the episode, and $G_t$ carries all the noise of the rest of it. The one-step **actor–critic** method bootstraps as TD does. A **critic** learns $V\approx v_\pi$ by TD(0), and the **actor** uses the TD error as its advantage estimate:
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),\qquad\theta\leftarrow\theta+\alpha\,\delta_t\,\nabla\ln\pi_\theta(a_t\mid s_t).
$$
Use $V=0$ at a terminal state. If $V=v_\pi$, the expected TD error given $s_t,a_t$ is exactly the advantage (Exercise 9.3). In this case replacing the random continuation by its conditional mean cannot increase conditional variance. An inaccurate critic can introduce bias and need not reduce variance. The actor and critic here update after every step, using the same pre-update TD error. The actor rule shown omits the outer $\gamma^t$ factor, which equals one in our experiment.

::: example One actor–critic step
In a state with logits $(0,0)$ for left and right, the agent moves right and pays $r=-1$. The critic's values are $V(s)=-4$ and $V(s')=-2$, with $\gamma=1$. The TD error is $\delta=-1+(-2)-(-4)=1$: the move went better than the critic expected. The critic, with step 0.1, moves $V(s)$ to $-4+0.1\times1=-3.9$. The actor, with $\alpha=0.1$, adds $0.1\times1\times\big((0,1)-(0.5,0.5)\big)$ to the logits, which become $(-0.05,0.05)$, so the probability of moving right rises from 0.5 to about 0.525.
```check
delta = -1 + (-2) - (-4)
same(delta, 1)
same(-4 + Rational(1, 10)*delta, -Rational(39, 10))
logits = Matrix([0, 0]) + Rational(1, 10)*delta*(Matrix([0, 1]) - Matrix([Rational(1, 2), Rational(1, 2)]))
same(logits, Matrix([-Rational(1, 20), Rational(1, 20)]))
rounds(exp(logits[1])/(exp(logits[0]) + exp(logits[1])), "0.525")
```
:::

::: example Visiting the same cell twice
Consider a two-move task. The first move is left into a wall, so the agent stays put. The second is right. Both cost 1, $\gamma=1$, the baseline is zero and both actions have probability 0.5 at each visit. For the right logit the scores are $-0.5$ and $0.5$. The REINFORCE contribution is $(-2)(-0.5)+(-1)(0.5)=0.5$. At step size 0.1 this adds 0.05 to that logit. Both scores use the policy that produced the episode, even if we compute them in reverse order.
```check
p_right = Rational(1, 2)
scores = [a_ - p_right for a_ in (0, 1)]
change = sum(z_*g_ for z_, g_ in zip(scores, (-2, -1)))
same(change, Rational(1, 2))
same(Rational(1, 10)*change, Rational(1, 20))
```
:::

::: compute REINFORCE against actor–critic
The agent starts at the left end of a six-cell corridor and pays 1 per move. Moving left at the start leaves it there. Reaching the right end or using up 100 moves ends the task, so the best return is $-5$ at $\gamma=1$. This [deadline](https://arxiv.org/abs/1712.00378) is part of the task. We set the continuation value to zero there. The full state includes the remaining time, but our softmax and value tables share entries across times at the same cell. This limits the accuracy of the critic.
REINFORCE stores the action probabilities from the rollout and freezes the baseline for the actor. Even on a repeat visit, the gradient uses the original policy and baseline. The value table learns separately for the next episode. Each setting uses one seeded stream for 20 runs. We report mean returns in blocks of 50 episodes and count runs with no goal in the final block.
```python
import math
import random

LENGTH, MAX_STEPS = 6, 100


def policy(theta, s):
    m = max(theta[s])
    e = [math.exp(z - m) for z in theta[s]]
    return [v / sum(e) for v in e]                  # probabilities of left and right


def step(s, a):
    s = max(0, s - 1) if a == 0 else s + 1
    return s, -1.0, s == LENGTH - 1


def train(method, episodes, rng, step_size):
    theta = [[0.0, 0.0] for _ in range(LENGTH)]
    V = [0.0] * LENGTH
    returns, timed_out = [], []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for t in range(MAX_STEPS):
            p = policy(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, goal = step(s, a)
            done = goal or t + 1 == MAX_STEPS      # a true deadline in this task
            trajectory.append((s, a, r, p))
            total += r
            if method == "actor-critic":
                delta = r + (0.0 if done else V[nxt]) - V[s]          # gamma = 1
                V[s] += 0.1 * delta
                for b in (0, 1):
                    theta[s][b] += step_size * delta * ((b == a) - p[b])
            s = nxt
            if done:
                break
        if method == "REINFORCE":
            G = 0.0
            baseline = V[:]                        # fixed before using this episode
            for s_, a_, r_, p in reversed(trajectory):
                G += r_
                advantage = G - baseline[s_]
                V[s_] += 0.1 * (G - V[s_])
                for b in (0, 1):
                    theta[s_][b] += step_size * advantage * ((b == a_) - p[b])
        returns.append(total)
        timed_out.append(not goal)
    return returns, timed_out


for method, step_size in (("REINFORCE", 0.1), ("REINFORCE", 0.01), ("actor-critic", 0.1)):
    rng = random.Random(11)
    runs = [train(method, 300, rng, step_size) for _ in range(20)]
    means = [sum(sum(r[i:i + 50]) for r, _ in runs) / (50 * len(runs)) for i in range(0, 300, 50)]
    failed = sum(all(flags[-50:]) for _, flags in runs)
    print(f"{method:12s} step {step_size:<4}: means", [round(m, 1) for m in means],
          "runs with no goal in last 50:", failed)
```
```output
REINFORCE    step 0.1 : means [-40.5, -38.3, -38.3, -38.3, -38.3, -38.3] runs with no goal in last 50: 7
REINFORCE    step 0.01: means [-10.9, -6.6, -6.2, -5.9, -5.7, -5.6] runs with no goal in last 50: 0
actor-critic step 0.1 : means [-8.5, -5.4, -5.2, -5.1, -5.1, -5.1] runs with no goal in last 50: 0
```
:::

With step size 0.1, REINFORCE misses the goal throughout the last 50 episodes in 7 of 20 runs. We count these runs directly. The mean of $-38.3$ alone cannot tell us how many failed. A long episode can give a large summed gradient, pushing action probabilities so close to zero that exploration stalls. At 0.01, REINFORCE improves more steadily. In this experiment actor–critic reaches a mean near $-5$ sooner. It updates online from one-step errors. These returns alone cannot establish the variance of the gradients or which method will do better elsewhere.

## Generalised advantage estimation {#gae}

For a complete episode with an action-independent baseline, the Monte Carlo term $G_t-V(s_t)$ gives an unbiased policy-gradient estimate with the appropriate time weights. Its conditional mean as an estimate of the advantage can still be wrong when $V$ is wrong. Bootstrapping from an approximate future value can bias even the gradient. As with the λ-return of [Module 5](module_05_EN.html#lambda), we can interpolate by summing future TD errors, with the critic fixed throughout the calculation.
$$
\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\,\delta_{t+l}.
$$
This is [**generalised advantage estimation**](https://arxiv.org/abs/1506.02438) (GAE). Stop the sum at the end of the episode. With $\lambda=0$ it is $\delta_t$. With $\lambda=1$ it telescopes to $G_t-V(s_t)$, as in [Exercise 5.3](module_05_EN.html#ex-5-3). In general the $n$-step advantage $G_t^{(n)}-V(s_t)$ equals $\sum_{l=0}^{n-1}\gamma^l\delta_{t+l}$. With $m=T-t$ steps left, give each $n<m$ weight $(1-\lambda)\lambda^{n-1}$ and the final $m$-step return all remaining weight $\lambda^{m-1}$. The weights of terms containing $\delta_{t+l}$ sum to $\lambda^l$, giving $\hat A_t=G_t^\lambda-V(s_t)$.

Compute backwards with $\hat A_T=0$ and $\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$. If a rollout stops early while the task continues, end the recursion there but bootstrap from the last observed state in the final TD error. Even $\lambda=1$ then uses this bootstrap. The next module tries $\lambda=0.95$ in PPO.

::: example GAE on three steps
Rewards $(0,0,1)$, values $V=(0.5,0.6,0.8)$ for the three states visited, $\gamma=1$ and $\lambda=0.5$. The TD errors are $0+0.6-0.5=0.1$, $0+0.8-0.6=0.2$ and $1+0-0.8=0.2$. Backwards, $\hat A_2=0.2$, $\hat A_1=0.2+0.5\times0.2=0.3$ and $\hat A_0=0.1+0.5\times0.3=0.25$. The λ-return from the first state is $0.5\times(0.6+0.5\times0.8)+0.25\times1=0.75$, and $0.75-0.5=0.25$ again. With $\lambda=1$, $\hat A_0=0.1+0.2+0.2=0.5=G_0-V(s_0)$.
```check
r, V = [0, 0, 1], [Rational(1, 2), Rational(3, 5), Rational(4, 5), 0]
d = [r[t] + V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(1, 10), Rational(1, 5), Rational(1, 5)])
lam = Rational(1, 2)
A2 = d[2]
A1 = d[1] + lam*A2
A0 = d[0] + lam*A1
same([A0, A1, A2], [Rational(1, 4), Rational(3, 10), Rational(1, 5)])
same((1 - lam)*(V[1] + lam*V[2]) + lam**2*1 - V[0], A0)
same(sum(d), sum(r) - V[0])
```
:::

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#baseline) proves that a baseline leaves the gradient unbiased and measures how much it cuts the variance. AI Module 9 uses a value model and GAE to fine-tune language models with PPO, in ["RLHF with PPO"](../ai/module_09_EN.html#s6). It writes the reward of step $t$ as $r_t$, so its TD error is $r_t+\gamma V(s_{t+1})-V(s_t)$; this series writes $r_{t+1}$.

## Exercises {#exercises}

:::: exercise Rewards-to-go {#ex-9-1} ★
An episode earns rewards 1, 0 and 2, with $\gamma=1$. Compute the reward-to-go at each step. If $\gamma=0.5$ instead, what multiplies each score in the exact gradient of $\mathbb E[G_0]$ without a baseline?
::: solution
$G_2=2$, $G_1=0+2=2$ and $G_0=1+2=3$. With discount the returns are $(1.5,1,2)$. Multiplying them by $(1,0.5,0.25)$ gives the coefficients $(1.5,0.5,0.5)$.
```check
r = [1, 0, 2]
same([sum(r[t:]) for t in range(3)], [3, 2, 2])
g = Rational(1, 2)
returns = [sum(g**j * v_ for j, v_ in enumerate(r[t:])) for t in range(3)]
same(returns, [Rational(3, 2), 1, 2])
same([g**t * v_ for t, v_ in enumerate(returns)], [Rational(3, 2), g, g])
```
:::
::::

:::: exercise GAE by hand {#ex-9-2} ★★
Rewards $(1,0,1)$, values $V=(2,1.5,1)$ for the three states visited, after which the episode ends, $\gamma=0.9$ and $\lambda=0.8$. Compute the three TD errors and the three advantage estimates.
::: solution
$\delta_0=1+0.9\times1.5-2=0.35$, $\delta_1=0+0.9\times1-1.5=-0.6$ and $\delta_2=1+0-1=0$. With $\gamma\lambda=0.72$, backwards: $\hat A_2=0$, $\hat A_1=-0.6$ and $\hat A_0=0.35+0.72\times(-0.6)=-0.082$. The first action looked good one step later, but the step after it went badly, and GAE takes that into account.
```check
g, lam = Rational(9, 10), Rational(4, 5)
r, V = [1, 0, 1], [2, Rational(3, 2), 1, 0]
d = [r[t] + g*V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(35, 100), -Rational(6, 10), 0])
A2 = d[2]
A1 = d[1] + g*lam*A2
A0 = d[0] + g*lam*A1
same([A0, A1, A2], [-Rational(82, 1000), -Rational(6, 10), 0])
w = [1-lam, lam*(1-lam), lam**2]
targets = [sum(g**j*r[j] for j in range(n)) + g**n*V[n] for n in (1, 2, 3)]
same(sum(w), 1)
same(sum(wi*gi for wi, gi in zip(w, targets)) - V[0], A0)
```
:::
::::

:::: exercise The TD error estimates the advantage {#ex-9-3} ★★★
Show that if $V=v_\pi$, then $\mathbb E\big[\delta_t\mid s_t=s,\ a_t=a\big]=q_\pi(s,a)-v_\pi(s)$.
::: solution
$\mathbb E[\delta_t\mid s,a]=\mathbb E\big[r_{t+1}+\gamma v_\pi(s_{t+1})\mid s,a\big]-v_\pi(s)$. The first term is $\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$, which is $q_\pi(s,a)$ by the relation between action values and state values in [Module 2](module_02_EN.html#values).
```check
p = [Rational(1, 4), Rational(3, 4)]
rew, vnext, g, vs = [2, -1], [3, 5], Rational(1, 2), 1
q = sum(pi_*(ri + g*vi) for pi_, ri, vi in zip(p, rew, vnext))
expected_delta = sum(pi_*(ri + g*vi - vs) for pi_, ri, vi in zip(p, rew, vnext))
same(expected_delta, q - vs)
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why do the dynamics drop out of the trajectory score $\nabla\ln P_\theta(\tau)$?
- [x] They do not depend on $\theta$, so they drop out of $\nabla\ln P_\theta(\tau)$
- [ ] Because the environment is deterministic
- [ ] Because the critic estimates them
> Only the policy factors of the trajectory's probability depend on $\theta$.

? What does the critic contribute in actor–critic?
- [ ] The actions to take
- [x] A value estimate, from which the TD error is formed and used as the advantage
- [ ] A model of the rewards
> The actor steps along $\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$.

? What is the GAE estimate when $\lambda=0$?
- [x] The one-step TD error $\delta_t$
- [ ] The Monte Carlo advantage $G_t-V(s_t)$
- [ ] Zero
> All the weight falls on the first term of $\sum_l(\gamma\lambda)^l\delta_{t+l}$.
```
