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

Dynamic programming needs the dynamics $p(s',r\mid s,a)$. We can often sample outcomes without knowing those probabilities, for example by playing a game or running a simulator. **Monte Carlo methods** learn from such experience. To estimate $v_\pi(s)$, follow $\pi$ for many episodes and average the returns that followed visits to $s$. **First-visit** Monte Carlo keeps one return from each episode that reaches $s$, the return after its first visit to $s$. It averages these returns. **Every-visit** Monte Carlo uses every visit. Returns are easy to compute backwards from the end of an episode, with $G\leftarrow r+\gamma G$.

Fix the policy and sample independent episodes with the same starting distribution. The Markov property gives each first-visit return the same mean $v_\pi(s)$. With $n$ such independent returns and finite standard deviation $\sigma$, the average is unbiased and its standard error is $\sigma/\sqrt n$. As in Module 1, update the average on sample $n$ by $V(s)\leftarrow V(s)+\big(G-V(s)\big)/n$. The target includes all the randomness until the episode ends and can have high variance.

Returns from repeated visits in one episode can overlap. The every-visit average can be biased in small samples. Across independent episodes with the same distribution, it still converges when the expected visit count is positive and finite and the expected sum of absolute returns per episode is finite.

::: example Two averages from one episode
A state pays 1 per step and then either repeats or terminates, each with probability $1/2$. There is no discount. The episode length $L$ has mean 2, since $\mathbb E[L]=1+\tfrac12\mathbb E[L]$. The first-visit estimate is $L$. The every-visit estimate averages $L,L-1,\ldots,1$, giving $(L+1)/2$. Its expectation for one episode is just $3/2$.
```check
k = symbols('k', positive=True, integer=True)
same(summation(k/2**k, (k, 1, oo)), 2)
same(summation((k+1)/2**(k+1), (k, 1, oo)), Rational(3, 2))
```
:::

For the rest of the module, play a small game. Start at 0. At each turn either stop, scoring your total, or roll a fair six-sided die and add the number rolled. If the total goes over 10, the game ends with score 0. The only reward is the final score. With $\gamma=1$ the value of a total is its expected final score under the chosen policy. Each roll increases the total, so no state repeats and dynamic programming can work backwards from 10.

::: example The game's exact values
At each total take the larger of stopping and rolling, assuming optimal play afterwards. From 10 down to 7, stopping wins. At 6, rolling is worth $(7+8+9+10+0+0)/6\approx5.67$, so stop. At 5, rolling is worth $(6+7+8+9+10+0)/6\approx6.67$, so roll. Below 5, one roll followed by stopping already beats stopping immediately. The optimal policy rolls below 6 and stops from 6 upwards. Its value at 0 is $40817/5832\approx6.999$.
```check
LIMIT = 10
v = {}
for s in range(LIMIT, -1, -1):
    roll = sum((v[s + d] if s + d <= LIMIT else 0) for d in range(1, 7))/Integer(6)
    v[s] = Max(s, roll)
rounds(Rational(34, 6), "5.67")
rounds(Rational(40, 6), "6.67")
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

Pure greed may leave an underestimated action untried. An **ε-greedy** policy chooses uniformly among the actions with probability $\varepsilon$ and takes a greedy action otherwise. With two actions and $\varepsilon=0.1$, breaking ties deterministically, this gives the preferred action probability 0.95 and the other 0.05. With exact action values, this allocation maximises the average subject to giving each action at least 0.05.

In the game, redo the backward calculation using $0.95\max(q_{\rm roll},q_{\rm stop})+0.05\min(q_{\rm roll},q_{\rm stop})$ at each total. The preferred action still switches at 6, but the starting value with this exploration is only about 6.283. The control code below uses sampled estimates, updating them after each episode. A finite run need not identify every preferred action. If you reduce $\varepsilon$ over time, make sure the state–action pairs you need keep getting sampled. Decay alone gives no such guarantee.

```check
explore = {}
for s in range(10, -1, -1):
    roll = sum(explore.get(s + d, 0) for d in range(1, 7))/Integer(6)
    holds(roll > s if s < 6 else roll < s)
    explore[s] = (19*max(roll, s) + min(roll, s))/20
rounds(explore[0], "6.283")
```

## Learning from another policy's data {#off-policy}

Sometimes the data come from one policy, the **behaviour policy** $b$, while we want the value of another, the **target policy** $\pi$: data logged by an older system, or exploratory play used to evaluate a cautious policy. This is **off-policy** learning. It needs **coverage**: $b(a\mid s)>0$ wherever $\pi(a\mid s)>0$, so that every action $\pi$ might take is sometimes taken.

For state-value prediction, use the first visit to $s$ in each independent episode that reaches it. Assume both policies terminate with probability one. Condition on starting the remaining trajectory in $s$. Weight its return $G_t$ by the probability of that trajectory under $\pi$ divided by its probability under $b$. The dynamics are the same and cancel. For an episode ending at $T$, multiply the [one-step ratios](../ai-maths/module_13_EN.html#ratio) from the visit at $t$ through the last action,
$$
\rho=\prod_{k=t}^{T-1}\frac{\pi(a_k\mid s_k)}{b(a_k\mid s_k)} .
$$
**Ordinary importance sampling** uses $\frac1n\sum_i\rho_iG_i$ over $n$ such returns. With coverage and finite expected absolute return under $\pi$ it is unbiased (Exercise 4.3), but a few large weights can dominate it.

**Weighted importance sampling** uses $\sum_i\rho_iG_i/\sum_i\rho_i$ when the total weight is positive. It stays within the range of the sampled returns. One large weight can still dominate, and if all weights are zero the ratio is undefined. The code reports that case separately. With one episode and strictly positive action probabilities the weight cancels. The estimate then has the behaviour policy’s mean, which can differ from the target value. Under coverage and independent sampling the average weight tends to 1 and the average weighted return tends to the target value. Their ratio is therefore consistent. For bounded returns the bias also vanishes, with any bounded fallback for zero total weight. Compare [Sutton and Barto, Section 5.5](https://www.andrew.cmu.edu/course/10-703/textbook/BartoSutton.pdf#page=127).

::: example A deterministic target
The target policy is deterministic, and the behaviour policy picks each of two actions with probability 1/2. Suppose every episode has exactly three decisions. Then each factor of $\rho$ is $1/(1/2)=2$ if the behaviour policy chose the target's action and 0 otherwise. So $\rho=2^3=8$ for an episode that matches the target throughout, and 0 for any other. With probability $7/8$ a single episode has zero weight.
```check
same((1/Rational(1, 2))**3, 8)
same((1/Rational(1, 2))**2*(0/Rational(1, 2)), 0)
same(1 - Rational(1, 2)**3, Rational(7, 8))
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
print(f"Monte Carlo: {mean(returns):.3f} +/- {stdev(returns) / len(returns) ** 0.5:.3f}  (exact 40817/5832)")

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
    mass = sum(weights)
    total = sum(weighted_scores)
    return total / n, total / mass if mass else None


rng = random.Random(6)
batches = [off_policy(1000, rng) for _ in range(200)]
for name, i in (("ordinary", 0), ("weighted", 1)):
    estimates = [b[i] for b in batches if b[i] is not None]
    if len(estimates) != len(batches):
        print(name, "batches with zero total weight:", len(batches) - len(estimates))
    if len(estimates) < 2:
        continue
    print(f"{name} importance sampling: mean {mean(estimates):.3f}, spread {stdev(estimates):.3f}")
```
```output
Monte Carlo: 7.025 +/- 0.021  (exact 40817/5832)
learned: 0:roll 1:roll 2:roll 3:roll 4:roll 5:roll 6:stop 7:stop 8:stop 9:stop 10:stop
ordinary importance sampling: mean 6.991, spread 0.783
weighted importance sampling: mean 7.014, spread 0.194
```
:::

The first line gives an estimate and one estimated standard error. The greedy choices printed by control match the best policy in this run. That line omits the random choices used during training. All 200 batches had positive total weight. The two off-policy estimates average close to 7, but the ordinary estimate's sample standard deviation across batches is about four times the weighted estimate's. The ordinary estimate is sensitive to how many matching episodes the batch contains. This comparison is specific to the game and policies.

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
In the dice game, the behaviour policy rolls or stops with probability 1/2 each, and the target policy rolls while the total is below 6. The behaviour policy stops after rolling 3 then 4 in the first episode, 4 alone in the second, and 2, 3 then 4 in the third. Compute each episode's weight, then both importance-sampling estimates.
::: solution
The first episode matches the target at three decisions: $\rho=2^3=8$, with score 7. The second stops at 4, where the target rolls: $\rho=0$. The third matches at four decisions: $\rho=16$, with score 9. Ordinary importance sampling gives $(8\times7+0+16\times9)/3=200/3\approx66.7$, an absurd value for a game whose best score is 10. Weighted importance sampling gives $200/24\approx8.33$. With few episodes, the ordinary estimate is at the mercy of its largest weights.
```check
weights, scores = [], []
for dice in [[3, 4], [4], [2, 3, 4]]:
    totals = [sum(dice[:k]) for k in range(len(dice) + 1)]
    match = all(t < 6 for t in totals[:-1]) and totals[-1] >= 6
    weights.append(2**len(totals) if match else 0)
    scores.append(totals[-1])
same(weights, [8, 0, 16])
same(scores, [7, 4, 9])
ordinary = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(3)
weighted = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(sum(weights))
same(ordinary, Rational(200, 3))
rounds(ordinary, "66.7")
rounds(weighted, "8.33")
```
:::
::::

:::: exercise Ordinary importance sampling is unbiased {#ex-4-3} ★★★
Show that $\mathbb E_b[\rho G]=\mathbb E_\pi[G]$ for complete episodes starting in the same state, assuming $b$ covers $\pi$ and the return under $\pi$ has finite absolute expectation.
::: solution
Sum over whole trajectories $\tau=(s_0,a_0,r_1,s_1,\dots)$. The probability of $\tau$ under a policy is a product of policy factors and transition factors, and the transition factors are the same for $\pi$ and $b$, so $P_\pi(\tau)=\rho(\tau)\,P_b(\tau)$ whenever $P_b(\tau)>0$. Coverage means that $P_\pi(\tau)>0$ only where $P_b(\tau)>0$. Hence $\mathbb E_b[\rho G]=\sum_\tau P_b(\tau)\rho(\tau)G(\tau)=\sum_\tau P_\pi(\tau)G(\tau)=\mathbb E_\pi[G]$.
```check
pb = [Rational(1, 4), Rational(1, 4), Rational(1, 2)]
ppi = [Rational(1, 2), 0, Rational(1, 2)]
G = [3, 5, -1]
rho = [p/q for p, q in zip(ppi, pb)]
same(sum(q*r for q, r in zip(pb, rho)), 1)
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
- [x] It can reduce variance and is consistent under the stated assumptions
- [ ] It does not need coverage
> Dividing by a positive total weight keeps the estimate within the range of sampled returns. A single large weight may still dominate.
```
