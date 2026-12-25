---
title: Policy gradients and actor–critic
part: 3
minutes: 90
needs: Module 5; the log-derivative trick and baselines
lead: Optimise a policy directly over whole trajectories, and use a learned critic to cut the variance.
goals:
  - State the policy gradient theorem for episodes, with rewards-to-go and a state-value baseline
  - Run an actor–critic update with the TD error as its advantage
  - Compute generalised advantage estimates (GAE) and explain the role of λ
---

## From one answer to a trajectory {#theorem}

Value-based methods learn values and act greedily on them. **Policy-gradient methods** instead parameterise the policy itself, $\pi_\theta(a\mid s)$, and climb the gradient of its expected return $J(\theta)=\mathbb E_{\pi_\theta}[G_0]$. They handle large or continuous action sets naturally, can learn stochastic policies, and are the methods used to fine-tune language models.

[Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#log-derivative) derives the gradient for a single choice: $\nabla J=\mathbb E\big[R\,\nabla\ln\pi_\theta(a)\big]$. A trajectory $\tau=(s_0,a_0,r_1,s_1,\dots)$ is a sequence of choices. Its probability is
$$
P_\theta(\tau)=p(s_0)\prod_t\pi_\theta(a_t\mid s_t)\,p(s_{t+1},r_{t+1}\mid s_t,a_t),
$$
and only the policy factors depend on $\theta$, so $\nabla\ln P_\theta(\tau)=\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)$: the dynamics drop out, and the gradient can be estimated without a model. The same log-derivative trick then gives $\nabla J=\mathbb E\big[G_0\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\big]$.

Two refinements leave the expectation unchanged and usually cut the variance. An action cannot affect rewards that came before it: those rewards are fixed once $s_t$ is reached, and $\mathbb E\big[\nabla\ln\pi_\theta(a_t\mid s_t)\mid s_t\big]=0$, as in [Maths for AI and LLMs, Module 12](../ai-maths/module_12_EN.html#baseline), so their terms average to zero. Each term therefore needs only the rewards from $t$ on, $G_t$, the **reward-to-go**. By the same fact, a **baseline** that depends on the state but not on the action can be subtracted. With $\gamma=1$ this gives the **policy gradient theorem** for episodes:
$$
\nabla J(\theta)=\mathbb E_{\pi_\theta}\Big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,\big(G_t-b(s_t)\big)\Big].
$$
The usual baseline is an estimate $V(s_t)$ of $v_\pi(s_t)$. Then $G_t-V(s_t)$ estimates the **advantage** $A(s_t,a_t)=q_\pi(s_t,a_t)-v_\pi(s_t)$, how much better the action was than the policy's average in that state, without bias when $V=v_\pi$. **REINFORCE** with a baseline samples an episode, computes the returns backwards, and takes a step along this estimate. With a discount $\gamma<1$ the exact gradient also weights step $t$ by $\gamma^t$; implementations usually drop that factor, so their update is no longer exactly the gradient of $J$.

For a softmax policy with one logit per state and action, $\nabla\ln\pi_\theta(a\mid s)$ with respect to the logits of state $s$ is $e_a-\pi_\theta(\cdot\mid s)$, as in Module 12 of Maths for AI. When the advantage estimate is positive, the chosen action's logit goes up by $1-\pi_\theta(a\mid s)$ times the step size and the advantage, and the others go down; a negative advantage reverses this.

## Actor–critic {#actor-critic}

REINFORCE waits for the end of the episode, and $G_t$ carries all the noise of the rest of it. **Actor–critic** methods bootstrap instead, as TD does. A **critic** learns $V\approx v_\pi$ by TD(0), and the **actor** uses the TD error as its advantage estimate:
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),\qquad\theta\leftarrow\theta+\alpha\,\delta_t\,\nabla\ln\pi_\theta(a_t\mid s_t).
$$
If $V$ were exact, the expected TD error after taking $a_t$ in $s_t$ would be exactly the advantage (Exercise 9.3). The TD error depends on one step's randomness rather than the whole remaining episode, so it varies much less than $G_t-V(s_t)$, at the price of some bias while $V$ is wrong. The actor and the critic both update after every step.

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

::: compute REINFORCE against actor–critic
A corridor of six cells has its goal at the right end. Each move left or right costs 1, a move left from the first cell stays put, and an episode ends at the goal or after 100 moves, so the best return is $-5$. Each method learns a softmax policy with one logit per cell and action, and a table of values as its baseline or critic. Average the return over 20 seeded runs.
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
    returns = []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for _ in range(MAX_STEPS):
            p = policy(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, done = step(s, a)
            trajectory.append((s, a, r))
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
            for s_, a_, r_ in reversed(trajectory):
                G += r_
                advantage = G - V[s_]
                V[s_] += 0.1 * advantage
                p = policy(theta, s_)
                for b in (0, 1):
                    theta[s_][b] += step_size * advantage * ((b == a_) - p[b])
        returns.append(total)
    return returns


for method, step_size in (("REINFORCE", 0.1), ("REINFORCE", 0.01), ("actor-critic", 0.1)):
    rng = random.Random(11)
    runs = [train(method, 300, rng, step_size) for _ in range(20)]
    means = [sum(sum(r[i:i + 50]) for r in runs) / (50 * len(runs)) for i in range(0, 300, 50)]
    print(f"{method:12s} step {step_size:<4}: return per 50 episodes", [round(m, 1) for m in means])
```
```output
REINFORCE    step 0.1 : return per 50 episodes [-80.7, -81.0, -81.0, -81.0, -81.0, -81.0]
REINFORCE    step 0.01: return per 50 episodes [-11.7, -6.7, -6.1, -5.8, -5.7, -5.6]
actor-critic step 0.1 : return per 50 episodes [-8.5, -5.4, -5.2, -5.1, -5.1, -5.1]
```
:::

With a step size of 0.1, REINFORCE fails: early returns near $-100$ give advantages of tens, each update moves a logit by several units, and most runs lock into a policy that never reaches the goal: the average of $-81$ means that 16 of the 20 runs score $-100$ in every episode, and the other four about $-5$. With a step size of 0.01 it learns, slowly. Actor–critic learns faster than either, with the larger step size, because its TD errors are small and much less noisy than whole-episode returns.

## Generalised advantage estimation {#gae}

The TD error is low in variance but biased unless $V=v_\pi$; the Monte Carlo advantage $G_t-V(s_t)$ gives an unbiased gradient for any $V$, but is noisy. As with the λ-return of [Module 5](module_05_EN.html#lambda), a weighted sum of future TD errors moves between the two:
$$
\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\,\delta_{t+l}.
$$
This is **generalised advantage estimation** (GAE). With $\lambda=0$ it is the TD error $\delta_t$; with $\lambda=1$ the sum telescopes to $G_t-V(s_t)$, as [Exercise 5.3](module_05_EN.html#ex-5-3) showed. In general, the $n$-step advantage $G_t^{(n)}-V(s_t)$ telescopes in the same way to $\sum_{l<n}\gamma^l\delta_{t+l}$, and averaging these with the weights $(1-\lambda)\lambda^{n-1}$ of the λ-return gives $\sum_l(\gamma\lambda)^l\delta_{t+l}$. So GAE is the λ-return minus the value: $\hat A_t=G_t^\lambda-V(s_t)$. Values between, often 0.9 to 0.97, trade a little bias for a lot less variance. It is computed backwards, $\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$, and it is the advantage estimate PPO uses in the next module.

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
An episode earns rewards 1, 0 and 2, with $\gamma=1$. Compute the reward-to-go at each step.
::: solution
$G_2=2$, $G_1=0+2=2$ and $G_0=1+2=3$.
```check
r = [1, 0, 2]
same([sum(r[t:]) for t in range(3)], [3, 2, 2])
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
? Why do the environment's dynamics not appear in the policy gradient?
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
