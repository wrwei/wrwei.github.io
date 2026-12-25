---
title: Trust regions and PPO in practice
part: 4
minutes: 85
needs: Module 9; PPO's clipped objective and KL estimators
lead: Take the largest safe step in policy space, and assemble the PPO algorithm that language-model training builds on.
goals:
  - Explain why policy updates are limited by a trust region, and what a natural gradient does
  - Assemble PPO from rollouts, GAE, several epochs of clipped updates, a value loss and an entropy bonus
  - Read PPO's diagnostics, the clip fraction, the approximate KL and the explained variance
---

## Too large a step {#trust}

A policy-gradient step is only right locally. Worse, a step of a given size in the parameters can mean very different things for behaviour: near a uniform policy it changes little, while near a saturated softmax the same step can make an action almost impossible. A policy that stops trying an action can never learn that it was wrong, which is how REINFORCE locked up in [Module 9](module_09_EN.html#actor-critic). Steps should be limited by how much they change the policy, not the parameters.

Write $\pi_{\rm old}$ for the policy that collected the data and $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ for the importance ratio, as in [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio). The **surrogate objective** $L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ has the policy gradient as its gradient at $\theta=\theta_{\rm old}$, so it predicts improvement well near the old policy and badly far from it. **TRPO** maximises the surrogate subject to a **trust region**: the average KL divergence from the old policy to the new one, over the states visited, must stay below a small $\delta$.

Near $\theta_{\rm old}$ that divergence is about $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$, where $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ is the **Fisher information matrix**. The steepest ascent direction under this measure is the **natural gradient** $F^{-1}g$, where $g$ is the policy gradient; the largest step it allows within the trust region has length $\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}$ along it. Directions in which the policy is sensitive get small steps, and directions in which it barely changes get large ones.

::: example A step measured in behaviour
A policy chooses right with probability $p=\sigma(\theta)$ for one logit $\theta$. Then $\nabla\ln\pi$ is $1-p$ for right and $-p$ for left, so $F=p(1-p)$. With a KL budget of $\delta=0.01$, the logit may move by $\sqrt{2\delta/F}$: about $0.283$ when $p=0.5$, but about $1.42$ when $p=0.99$, where the policy is almost certain and hardly changes.
```check
p = symbols('p', positive=True)
F = p*(1 - p)**2 + (1 - p)*p**2
same(simplify(F - p*(1 - p)), 0)
rounds(sqrt(2*Rational(1, 100)/(Rational(1, 2)*Rational(1, 2))), "0.283")
rounds(sqrt(2*Rational(1, 100)/(Rational(99, 100)*Rational(1, 100))), "1.42")
```
:::

TRPO computes this step with conjugate gradients and a line search. **PPO** gets most of the benefit far more simply: it optimises the surrogate with clipped ratios, which removes the incentive to move a ratio outside $[1-\epsilon,1+\epsilon]$. Module 13 of Maths for AI works through the four cases of the clipped objective. Here $\epsilon$ is the clip range, not the exploration rate of ε-greedy.

::: widget name=ppo-clip
Set $A=1$ and move ρ beyond $1+\epsilon$, then set $A=-1$ and move ρ below $1-\epsilon$. In both cases the objective goes flat: what does that do to the gradient in the later epochs on the same batch?
:::

## PPO as an algorithm {#ppo}

PPO repeats four steps:

1. Collect a batch of experience with the current policy, which becomes $\pi_{\rm old}$, and record $\pi_{\rm old}(a_t\mid s_t)$ for every step.
2. Compute advantages with GAE ([Module 9](module_09_EN.html#gae)), and value targets $\hat A_t+V(s_t)$. Normalise the advantages over the batch, to mean 0 and standard deviation 1, so that the step size does not depend on the scale of the rewards.
3. For several epochs, often 3 to 10, take gradient steps on minibatches to maximise the clipped objective, plus a value loss (the squared error of the critic against its targets) and a small entropy bonus that keeps the policy from becoming certain too soon.
4. Repeat with the updated policy.

Reusing each batch for several epochs is what makes PPO efficient with data; clipping is what makes the reuse safe. The comparison below shows both.

::: compute PPO on the corridor
The corridor of Module 9 again: six cells, a cost of 1 per move, the goal at the right end. Each iteration collects 10 episodes, computes GAE with $\gamma=1$ and $\lambda=0.95$, normalises the advantages, and updates a softmax table; the critic is a table of values. For brevity there is no entropy bonus. Four setups run 50 times each, for 40 iterations: one plain gradient step per batch; four clipped epochs per batch; and, with a ten-times larger step and ten epochs, the same with and without clipping.
```python
import math
import random

LENGTH, MAX_STEPS, CLIP = 6, 100, 0.2


def probs(theta, s):
    m = max(theta[s])
    e = [math.exp(z - m) for z in theta[s]]
    return [v / sum(e) for v in e]


def step(s, a):
    s = max(0, s - 1) if a == 0 else s + 1
    return s, -1.0, s == LENGTH - 1


def collect(theta, episodes, rng):
    batch, returns = [], []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for _ in range(MAX_STEPS):
            p = probs(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, done = step(s, a)
            trajectory.append((s, a, r, p[a], done, nxt))
            total += r
            s = nxt
            if done:
                break
        batch.append(trajectory)
        returns.append(total)
    return batch, sum(returns) / len(returns)


def train(rng, step_size, epochs, clip, iterations=40, lam=0.95):
    theta = [[0.0, 0.0] for _ in range(LENGTH)]
    V = [0.0] * LENGTH
    history = []
    for _ in range(iterations):
        batch, mean_return = collect(theta, 10, rng)
        history.append(mean_return)
        samples = []
        for trajectory in batch:                         # GAE, computed backwards
            A = 0.0
            for s, a, r, p_old, done, nxt in reversed(trajectory):
                A = r + (0.0 if done else V[nxt]) - V[s] + lam * A
                samples.append([s, a, p_old, A, A + V[s]])
        mean = sum(x[3] for x in samples) / len(samples)
        std = (sum((x[3] - mean) ** 2 for x in samples) / len(samples)) ** 0.5 + 1e-8
        for x in samples:
            x[3] = (x[3] - mean) / std                   # normalised advantages
        for s, a, p_old, A, target in samples:
            V[s] += 0.1 * (target - V[s])                # the critic
        for _ in range(epochs):
            grads = [[0.0, 0.0] for _ in range(LENGTH)]
            for s, a, p_old, A, target in samples:
                p = probs(theta, s)
                rho = p[a] / p_old
                if clip and ((A > 0 and rho > 1 + CLIP) or (A < 0 and rho < 1 - CLIP)):
                    continue                             # clipped: this sample has no gradient
                for b in (0, 1):
                    grads[s][b] += A * rho * ((b == a) - p[b])
            for s in range(LENGTH):
                for b in (0, 1):
                    theta[s][b] += step_size * grads[s][b] / len(samples)
    return history


setups = (("one step per batch, step 1", 1.0, 1, False),
          ("4 clipped epochs, step 1", 1.0, 4, True),
          ("10 epochs, no clipping, step 10", 10.0, 10, False),
          ("10 clipped epochs, step 10", 10.0, 10, True))
for name, step_size, epochs, clip in setups:
    rng = random.Random(12)
    runs = [train(rng, step_size, epochs, clip) for _ in range(50)]
    curve = [sum(r[i] for r in runs) / len(runs) for i in range(40)]
    finals = [sum(r[-10:]) / 10 for r in runs]
    print(f"{name:32s} return per 10 iterations {[round(sum(curve[i:i + 10]) / 10, 1) for i in range(0, 40, 10)]}"
          f"  runs not solved: {sum(f < -8 for f in finals)}, worst {min(finals):.1f}")
```
```output
one step per batch, step 1       return per 10 iterations [-20.0, -9.5, -6.7, -5.8]  runs not solved: 0, worst -6.2
4 clipped epochs, step 1         return per 10 iterations [-12.3, -5.6, -5.2, -5.1]  runs not solved: 0, worst -5.3
10 epochs, no clipping, step 10  return per 10 iterations [-12.4, -8.6, -8.0, -9.0]  runs not solved: 3, worst -100.0
10 clipped epochs, step 10       return per 10 iterations [-10.0, -5.3, -5.1, -5.1]  runs not solved: 0, worst -5.5
```
:::

With the same step size, four clipped epochs learn faster than one step per batch, because each batch is used four times. With ten epochs and a step ten times larger, the unclipped version overshoots: in some runs a bad action becomes nearly certain within one batch, is no longer tried, and the run never recovers. The clipped version takes the same aggressive settings and solves every run, because once a ratio leaves the band in the direction its advantage favours, that sample stops pushing.

## Diagnostics {#diagnostics}

Three numbers tell you whether PPO is healthy. The **clip fraction** is the share of samples whose ratio ended an update outside $[1-\epsilon,1+\epsilon]$; a few per cent is normal, while tens of per cent mean the steps are too large. The **approximate KL** from the old policy to the new one is the mean, over the batch, of Module 13's estimator $k_3=u-\ln u-1$ with $u=\rho$; implementations often stop the epochs early when it passes a threshold such as 0.01 to 0.02. The **explained variance** of the critic, $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$, is near 1 when the critic predicts the returns well and near 0 or below when it is no help.

::: example Reading a batch
After an update, eight samples have ratios 0.7, 0.95, 1.0, 1.1, 1.25, 1.3, 0.85 and 1.15. With $\epsilon=0.2$, three lie outside the band, a clip fraction of $3/8=0.375$, far too high. The approximate KL is the mean of $\rho-1-\ln\rho$, about 0.019: above a threshold of 0.015, so the epochs should have stopped earlier.
```check
rho = [Rational(7, 10), Rational(95, 100), 1, Rational(11, 10), Rational(5, 4), Rational(13, 10), Rational(85, 100), Rational(115, 100)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(3, 8))
kl = sum(r_ - 1 - log(r_) for r_ in rho)/len(rho)
rounds(kl, "0.019")
holds(kl > Rational(15, 1000))
```
:::

## Elsewhere on this site {#elsewhere}

[Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#kl) derives the clipped objective and the $k_3$ estimator. AI Module 9 runs PPO on a language model, with a reward model and a KL penalty to a reference model, in ["RLHF with PPO"](../ai/module_09_EN.html#s6).

## Exercises {#exercises}

:::: exercise A clip fraction {#ex-10-1} ★
With $\epsilon=0.2$, eight ratios are 1.05, 0.9, 1.3, 0.95, 1.0, 1.21, 0.95 and 1.1. What is the clip fraction?
::: solution
Two ratios, 1.3 and 1.21, lie outside $[0.8,1.2]$, so the clip fraction is $2/8=0.25$.
```check
rho = [Rational(105, 100), Rational(9, 10), Rational(13, 10), Rational(95, 100), 1, Rational(121, 100), Rational(95, 100), Rational(11, 10)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(1, 4))
```
:::
::::

:::: exercise Explained variance {#ex-10-2} ★★
Four returns are $-5$, $-7$, $-6$ and $-10$, and the critic predicted $-5.5$, $-6.5$, $-6$ and $-8$. Compute the explained variance.
::: solution
The returns have mean $-7$ and variance $(4+0+1+9)/4=3.5$. The errors $G-V$ are $0.5$, $-0.5$, $0$ and $-2$, with mean $-0.5$ and variance $(1+0+0.25+2.25)/4=0.875$. The explained variance is $1-0.875/3.5=0.75$: the critic accounts for three quarters of the spread of the returns.
```check
G, V = [-5, -7, -6, -10], [-Rational(11, 2), -Rational(13, 2), -6, -8]
def var(x):
    m = sum(x)/Integer(len(x))
    return sum((xi - m)**2 for xi in x)/len(x)
res = [g_ - v_ for g_, v_ in zip(G, V)]
same([var(G), var(res)], [Rational(7, 2), Rational(7, 8)])
same(1 - var(res)/var(G), Rational(3, 4))
```
:::
::::

:::: exercise Why normalise the advantages {#ex-10-3} ★★★
Every reward of a task is multiplied by 100. Show that, without normalisation, the policy-gradient step grows a hundredfold, and that with normalisation it does not change. Why does subtracting the batch mean not bias the gradient?
::: solution
With the critic scaled too, every advantage is multiplied by 100, and the step is linear in the advantages, so it grows a hundredfold. Normalising divides by the batch's standard deviation, which also grows a hundredfold, and subtracts the mean, which grows likewise, so the normalised advantages are unchanged. Subtracting a constant $c$ is a baseline that does not depend on the action: $\mathbb E[c\,\nabla\ln\pi_\theta(a\mid s)]=c\sum_a\nabla\pi_\theta(a\mid s)=0$.
```check
A = [Rational(3), Rational(-1), Rational(4), Rational(-2)]
def normalise(x):
    m = sum(x)/Integer(len(x))
    sd = sqrt(sum((xi - m)**2 for xi in x)/len(x))
    return [(xi - m)/sd for xi in x]
same(normalise([100*a_ for a_ in A]), normalise(A))
t1, t2 = symbols('t1 t2')
pi1 = exp(t1)/(exp(t1) + exp(t2))
same(simplify(diff(pi1, t1) + diff(1 - pi1, t1)), 0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does PPO's clipping stand in for?
- [x] TRPO's limit on the KL divergence between the old and new policies
- [ ] The discount factor
- [ ] The entropy bonus
> Both keep each update close to the policy that collected the data.

? After an update, the clip fraction is 0.4. What does that suggest?
- [ ] The critic is accurate
- [x] The steps are too large: lower the step size or the number of epochs
- [ ] The policy has converged
> A few per cent is normal; tens of per cent mean the policy moved too far.

? What does an explained variance near 0 mean?
- [ ] The returns have no variance
- [x] The critic predicts the returns no better than their average
- [ ] The advantages are normalised
> $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)\approx0$ when the errors vary as much as the returns.
```
