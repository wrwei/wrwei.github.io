---
title: Monte Carlo methods
part: 2
minutes: 80
needs: Module 3; Monte Carlo standard errors; importance ratios
lead: Estimate values from whole episodes without knowing the dynamics, and learn about one policy from another's data.
goals:
  - Estimate a policy's values by averaging sampled returns
  - Improve a policy with ε-greedy Monte Carlo control
  - Correct for a behaviour policy with ordinary and weighted importance sampling, and compare their variance
---

## Averaging returns {#prediction}

Dynamic programming needs the dynamics $p(s',r\mid s,a)$. Often nobody can write them down, but anyone can play: a game can be played, a robot can try, a simulator can run. **Monte Carlo methods** learn from such experience. To estimate $v_\pi(s)$, follow $\pi$ for many episodes and average the returns that followed visits to $s$. **First-visit** Monte Carlo averages the return after the first visit to $s$ in each episode; **every-visit** Monte Carlo uses every visit. Returns are easy to compute backwards from the end of an episode, with $G\leftarrow r+\gamma G$.

First-visit returns are independent samples of $v_\pi(s)$, never built from other estimates, so their average is unbiased, and after $n$ returns its standard error is about $\sigma/\sqrt n$, where $\sigma$ is the standard deviation of a single return. Every-visit averages are slightly biased, but they also converge. As in Module 1, the average can be kept incrementally: $V(s)\leftarrow V(s)+\big(G-V(s)\big)/n$. The price is variance, since a return depends on every random event until the episode ends. And nothing is learned until an episode ends.

The examples in this module use a small game. Start with a total of 0. At each turn either stop, scoring your total, or roll a fair die and add the number rolled; if your total goes over 10 you score 0. With $\gamma=1$ the value of a total is the expected score from it, and since the total only grows, dynamic programming (Module 3) can work backwards from 10. Stopping at 6 is worth 6, and rolling from 6 is worth $(7+8+9+10+0+0)/6\approx5.67$, so you stop. From 5, rolling is worth $(6+7+8+9+10+0)/6\approx6.67$, more than stopping, so you roll. From 7 up, stopping is also best. The best policy is to roll while the total is below 6, and from a total of 0 it is worth $40817/5832\approx6.999$.

::: example The game's exact values
Working backwards from 10, the best value of each total is the larger of stopping and rolling. At 6, stopping (6) beats rolling (34/6); at 5, rolling (40/6) beats stopping (5). The value from a total of 0 is $40817/5832\approx6.999$.
```check
LIMIT = 10
v = {}
for s in range(LIMIT, -1, -1):
    roll = sum((v[s + d] if s + d <= LIMIT else 0) for d in range(1, 7))/Integer(6)
    v[s] = Max(s, roll)
same(sum((s6 if s6 <= LIMIT else 0) for s6 in range(7, 13))/Integer(6), Rational(34, 6))
holds(Rational(34, 6) < 6)
same(sum((v[5 + d] if 5 + d <= LIMIT else 0) for d in range(1, 7))/Integer(6), Rational(40, 6))
same(v[0], Rational(40817, 5832))
holds(all((v[s_] > s_) == (s_ < 6) for s_ in range(11)))
rounds(v[0], "6.999")
```
:::

## Control {#control}

To improve a policy without a model, state values are not enough: choosing the best action from $v$ needs a one-step look-ahead with $p$. Monte Carlo control therefore estimates **action values** $Q(s,a)$, averaging the returns that followed taking $a$ in $s$. It then improves the policy as in policy iteration, making it greedy with respect to $Q$, and repeats.

A greedy policy never tries the actions it currently rates low, so their estimates never improve. The usual fix is to keep exploring with an **ε-greedy** policy, as in Module 1: in each state, choose a random action with probability $\varepsilon$ and the greedy one otherwise. Monte Carlo control then finds the best policy among those that explore at rate $\varepsilon$; letting $\varepsilon$ shrink slowly towards 0 over time gives the optimal policy.

## Learning from another policy's data {#off-policy}

Sometimes the data come from one policy, the **behaviour policy** $b$, while we want the value of another, the **target policy** $\pi$: data logged by an older system, or exploratory play used to evaluate a cautious policy. This is **off-policy** learning. It needs **coverage**: $b(a\mid s)>0$ wherever $\pi(a\mid s)>0$, so that every action $\pi$ might take is sometimes taken.

As in [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio), reweight the return $G_t$ after a visit at time $t$ by how much more likely the rest of the episode is under $\pi$ than under $b$. The transition probabilities are the same under both policies and cancel, leaving, for an episode that ends at time $T$,
$$
\rho=\prod_{k=t}^{T-1}\frac{\pi(a_k\mid s_k)}{b(a_k\mid s_k)} .
$$
**Ordinary importance sampling** averages $\rho G$ over all $n$ episodes, $\frac1n\sum_i\rho_iG_i$: it is unbiased (Exercise 4.3), but a few episodes with large weights can dominate it. **Weighted importance sampling** divides by the total weight instead, $\sum_i\rho_iG_i/\sum_i\rho_i$. It is a weighted average of the returns, so it never leaves their range, and its variance is usually far smaller. But from a single episode it returns that episode's $G$ whatever the weight, so it is biased; the bias vanishes as data accumulate.

::: example A deterministic target
The target policy is deterministic, and the behaviour policy picks each of two actions with probability 1/2. In an episode of three decisions, each factor of $\rho$ is $1/(1/2)=2$ if the behaviour policy chose the target's action and 0 otherwise. So $\rho=2^3=8$ for an episode that matches the target throughout, and 0 for any other.
```check
same((1/Rational(1, 2))**3, 8)
same((1/Rational(1, 2))**2*(0/Rational(1, 2)), 0)
```
:::

::: compute Three estimates for the dice game
Evaluate the policy "roll while the total is below 6" by Monte Carlo, run Monte Carlo control with $\varepsilon=0.1$, and estimate the same policy's value off-policy, from the play of a behaviour policy that rolls or stops at random. The two importance-sampling estimates are each repeated on 200 batches of 1,000 episodes, to see how much they vary.
```python
import random
from statistics import mean, stdev

LIMIT, TARGET = 10, 6          # bust above 10; the target policy stops at 6 or more


def play(policy, rng):
    """Play one episode; return the (total, action) pairs and the score."""
    total, steps = 0, []
    while True:
        action = policy(total, rng)
        steps.append((total, action))
        if action == "stop":
            return steps, total
        total += rng.randint(1, 6)
        if total > LIMIT:
            return steps, 0


def target(total, rng):
    return "roll" if total < TARGET else "stop"


def behaviour(total, rng):
    return rng.choice(("roll", "stop"))


rng = random.Random(4)
returns = [play(target, rng)[1] for _ in range(10_000)]
print(f"Monte Carlo: {mean(returns):.3f} +/- {stdev(returns) / len(returns) ** 0.5:.3f}  (exact 6.999)")

# Monte Carlo control with epsilon-greedy exploration
Q = {(s, a): 0.0 for s in range(LIMIT + 1) for a in ("roll", "stop")}
N = dict.fromkeys(Q, 0)


def epsilon_greedy(total, rng, epsilon=0.1):
    if rng.random() < epsilon:
        return rng.choice(("roll", "stop"))
    return max(("roll", "stop"), key=lambda a: Q[(total, a)])


rng = random.Random(5)
for _ in range(50_000):
    steps, score = play(epsilon_greedy, rng)
    for s, a in steps:          # totals only grow, so each pair occurs at most once
        N[(s, a)] += 1
        Q[(s, a)] += (score - Q[(s, a)]) / N[(s, a)]
print("learned:", " ".join(f"{s}:{max(('roll', 'stop'), key=lambda a: Q[(s, a)])}" for s in range(LIMIT + 1)))


def off_policy(n, rng):
    weights, weighted_scores = [], []
    for _ in range(n):
        steps, score = play(behaviour, rng)
        rho = 1.0
        for s, a in steps:
            rho *= (1.0 if a == target(s, rng) else 0.0) / 0.5
        weights.append(rho)
        weighted_scores.append(rho * score)
    return sum(weighted_scores) / n, sum(weighted_scores) / sum(weights)


rng = random.Random(6)
batches = [off_policy(1000, rng) for _ in range(200)]
for name, i in (("ordinary", 0), ("weighted", 1)):
    estimates = [b[i] for b in batches]
    print(f"{name} importance sampling: mean {mean(estimates):.3f}, spread {stdev(estimates):.3f}")
```
```output
Monte Carlo: 7.025 +/- 0.021  (exact 6.999)
learned: 0:roll 1:roll 2:roll 3:roll 4:roll 5:roll 6:stop 7:stop 8:stop 9:stop 10:stop
ordinary importance sampling: mean 6.991, spread 0.783
weighted importance sampling: mean 7.014, spread 0.194
```
:::

The Monte Carlo estimate lies about one standard error from the exact value. Control's greedy choices match the best policy: roll below 6 and stop from 6. Both off-policy estimates are centred near 7, but the ordinary ones spread four times as much as the weighted ones: a batch's ordinary estimate depends heavily on how many of its rare matching episodes it happens to contain.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 24](../math/module_24_EN.html#s6) reports Monte Carlo estimates with their standard errors and seeds. [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio) introduces importance ratios for reusing samples from an older policy, which is where PPO uses them.

## Exercises {#exercises}

:::: exercise Returns computed backwards {#ex-4-1} ★
An episode has rewards −1, −1, −1 and 10. With $\gamma=0.9$, compute $G_3$, $G_2$, $G_1$ and $G_0$.
::: solution
$G_3=10$, $G_2=-1+0.9\times10=8$, $G_1=-1+0.9\times8=6.2$ and $G_0=-1+0.9\times6.2=4.58$.
```check
g = Rational(9, 10)
G3 = 10
G2 = -1 + g*G3
G1 = -1 + g*G2
G0 = -1 + g*G1
same([G0, G1, G2, G3], [Rational(458, 100), Rational(62, 10), 8, 10])
```
:::
::::

:::: exercise Three episodes, two estimates {#ex-4-2} ★★
In the dice game, the behaviour policy rolls or stops with probability 1/2 each, and the target policy rolls while the total is below 6. Three behaviour episodes are: roll, roll, stop at 7; roll, stop at 4; roll, roll, roll, stop at 9, with every roll before the stop made from a total below 6. Compute each episode's weight, then both importance-sampling estimates.
::: solution
The first episode matches the target at three decisions: $\rho=2^3=8$, with score 7. The second stops at 4, where the target rolls: $\rho=0$. The third matches at four decisions: $\rho=16$, with score 9. Ordinary importance sampling gives $(8\times7+0+16\times9)/3=200/3\approx66.7$, an absurd value for a game whose best score is 10. Weighted importance sampling gives $200/24\approx8.33$. With few episodes, the ordinary estimate is at the mercy of its largest weights.
```check
weights, scores = [8, 0, 16], [7, 4, 9]
ordinary = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(3)
weighted = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(sum(weights))
same(ordinary, Rational(200, 3))
rounds(ordinary, "66.7")
rounds(weighted, "8.33")
```
:::
::::

:::: exercise Ordinary importance sampling is unbiased {#ex-4-3} ★★★
Show that $\mathbb E_b[\rho G]=\mathbb E_\pi[G]$ when $b$ covers $\pi$.
::: solution
Sum over whole trajectories $\tau=(s_0,a_0,r_1,s_1,\dots)$. The probability of $\tau$ under a policy is a product of policy factors and transition factors, and the transition factors are the same for $\pi$ and $b$, so $P_\pi(\tau)=\rho(\tau)\,P_b(\tau)$ whenever $P_b(\tau)>0$. Coverage means that $P_\pi(\tau)>0$ only where $P_b(\tau)>0$. Hence $\mathbb E_b[\rho G]=\sum_\tau P_b(\tau)\rho(\tau)G(\tau)=\sum_\tau P_\pi(\tau)G(\tau)=\mathbb E_\pi[G]$.
```check
pb = [Rational(1, 4), Rational(1, 4), Rational(1, 2)]
ppi = [Rational(1, 2), 0, Rational(1, 2)]
G = [3, 5, -1]
rho = [p/q for p, q in zip(ppi, pb)]
same(sum(q*r*g_ for q, r, g_ in zip(pb, rho, G)), sum(p*g_ for p, g_ in zip(ppi, G)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does Monte Carlo estimation of $v_\pi$ need in place of the dynamics $p(s',r\mid s,a)$?
- [x] Complete episodes of experience
- [ ] A discount below 1
- [ ] An exact model of the rewards
> It averages actual returns, so it needs episodes that end.

? Why does Monte Carlo control estimate $Q(s,a)$ rather than $V(s)$?
- [ ] Because $q$ has lower variance
- [x] Because without a model, state values alone do not say which action is best
- [ ] Because returns are only defined for actions
> Choosing an action from $V$ would need $p$ to look one step ahead.

? Why is weighted importance sampling often preferred to ordinary importance sampling?
- [ ] It is unbiased
- [x] Its estimates vary much less, and its bias vanishes as data accumulate
- [ ] It does not need coverage
> Dividing by the total weight stops a few large weights from dominating.
```
