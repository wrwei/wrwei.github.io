---
title: Temporal-difference learning
part: 2
minutes: 85
needs: Module 4
lead: Update an estimate after every step, instead of waiting for the episode to end.
goals:
  - Apply the TD(0) update and compute TD errors
  - Compare the bias and variance of temporal-difference and Monte Carlo targets
  - Form n-step and λ-returns, the basis of the advantage estimates in Module 9
---

## Learning from the next step {#td0}

Monte Carlo waits for the return $G_t$, which is known only when the episode ends. But the Bellman equation of [Module 2](module_02_EN.html#values) says that $v_\pi(s_t)$ is the expected value of $r_{t+1}+\gamma v_\pi(s_{t+1})$. After a single step you already have a sample of that, with the current estimate standing in for $v_\pi(s_{t+1})$. **Temporal-difference learning** moves the estimate towards it:
$$
V(s_t)\leftarrow V(s_t)+\alpha\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big].
$$
This is **TD(0)**. The bracket is the **TD error**,
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),
$$
the surprise of one step: how much better or worse things turned out than the estimate predicted. A terminal state has value 0. Using one estimate to update another is called **bootstrapping**. It lets TD learn during an episode, and in tasks that never end. For a fixed policy and step sizes that shrink as in [Module 6](module_06_EN.html#updates), tabular TD(0) converges to $v_\pi$ (Sutton, 1988; Jaakkola, Jordan and Singh, 1994).

::: example Two updates
Every state starts at $V=0.5$, and $\alpha=0.1$, $\gamma=1$. A step that earns 0 between two states with value 0.5 has $\delta=0+0.5-0.5=0$ and changes nothing. A final step that earns 1 and ends the episode has $\delta=1+0-0.5=0.5$, so the state it left moves to $0.5+0.1\times0.5=0.55$.
```check
alpha = Rational(1, 10)
same(0 + Rational(1, 2) - Rational(1, 2), 0)
delta = 1 + 0 - Rational(1, 2)
same(Rational(1, 2) + alpha*delta, Rational(55, 100))
```
:::

## TD against Monte Carlo {#comparison}

The two methods use different targets. The Monte Carlo target $G_t$ is an unbiased sample of $v_\pi(s_t)$, but it depends on every random event until the end of the episode, so it varies a lot. The TD target $r_{t+1}+\gamma V(s_{t+1})$ depends on one random step, so it varies less, but it is biased as long as $V(s_{t+1})$ is wrong. As the estimates improve, the bias shrinks. In many problems the lower variance wins, and TD learns faster.

A standard test is a **random walk**. Five states, A to E, lie in a row between two exits. Each episode starts in the middle state C and moves left or right with equal probability until it leaves the row. Leaving on the right earns 1 and on the left 0, with $\gamma=1$. The value of a state is then the probability of leaving on the right, which for a fair walk is proportional to the distance from the left exit: $1/6$, $2/6$, $3/6$, $4/6$ and $5/6$.

::: example The true values
The value of each inner state is the average of its neighbours' values, with the left exit worth 0 and the right exit worth 1. The values $k/6$ for $k=1,\dots,5$ satisfy every one of these equations.
```check
v = [0] + [Rational(k, 6) for k in range(1, 6)] + [1]
for k in range(1, 6):
    same(v[k], (v[k - 1] + v[k + 1])/2)
```
:::

::: compute TD and Monte Carlo on the random walk
Start every estimate at 0.5, run 100 episodes, and measure the root-mean-square error against the true values. Repeat 100 times for each method and step size, and average. The Monte Carlo update moves each visited state towards the episode's return with a constant step size.
```python
import random

TRUE = [k / 6 for k in range(1, 6)]           # states A to E


def episode(rng):
    """Steps (state, reward, next state) from C until the walk leaves; -1 and 5 are the exits."""
    s, steps = 2, []
    while True:
        nxt = s + rng.choice((-1, 1))
        steps.append((s, 1.0 if nxt == 5 else 0.0, nxt))
        if nxt in (-1, 5):
            return steps
        s = nxt


def rms_error(V):
    return (sum((V[k] - TRUE[k]) ** 2 for k in range(5)) / 5) ** 0.5


def learn(method, alpha, episodes, rng):
    V = [0.5] * 5
    for _ in range(episodes):
        steps = episode(rng)
        G = steps[-1][1]                      # with gamma = 1 the return is the final reward
        for s, r, nxt in steps:
            if method == "TD":
                target = r + (V[nxt] if 0 <= nxt < 5 else 0.0)
            else:
                target = G
            V[s] += alpha * (target - V[s])
    return rms_error(V)


for method, alphas in (("TD", (0.02, 0.05, 0.1)), ("Monte Carlo", (0.01, 0.02, 0.03))):
    for alpha in alphas:
        rng = random.Random(7)
        error = sum(learn(method, alpha, 100, rng) for _ in range(100)) / 100
        print(f"{method:12s} alpha = {alpha:.2f}: error after 100 episodes {error:.3f}")
```
```output
TD           alpha = 0.02: error after 100 episodes 0.069
TD           alpha = 0.05: error after 100 episodes 0.034
TD           alpha = 0.10: error after 100 episodes 0.052
Monte Carlo  alpha = 0.01: error after 100 episodes 0.098
Monte Carlo  alpha = 0.02: error after 100 episodes 0.085
Monte Carlo  alpha = 0.03: error after 100 episodes 0.098
```
:::

Each method is tried near its own best step size, and TD's best error after 100 episodes is less than half of Monte Carlo's. A smaller step size gives a less noisy estimate but learns more slowly, so for each method there is a best step size for a given number of episodes.

## n-step and λ-returns {#lambda}

TD(0) looks one step ahead; Monte Carlo looks to the end. In between, the **n-step return** uses $n$ actual rewards and then bootstraps:
$$
G_t^{(n)}=r_{t+1}+\gamma r_{t+2}+\cdots+\gamma^{n-1}r_{t+n}+\gamma^nV(s_{t+n}).
$$
With $n=1$ it is the TD target, and once $t+n$ reaches the end of the episode it is the Monte Carlo return. Rather than choose one $n$, the **λ-return** averages all of them, with weights that fall geometrically:
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{\infty}\lambda^{n-1}G_t^{(n)},\qquad 0\le\lambda\le1 .
$$
The weights add up to 1. In an episode that ends at time $T$, $G_t^{(n)}=G_t$ once $t+n\ge T$, so the tail collects into one term:
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t .
$$
With $\lambda=0$ only the one-step return remains, and $\lambda=1$ gives the Monte Carlo return. An algorithm called TD(λ) reaches nearly the same updates step by step, exactly if $V$ changes only at the end of each episode, with a decaying record of recently visited states called an eligibility trace; TD(0) is its case $\lambda=0$. Module 9 applies the same averaging to advantages, as generalised advantage estimation.

## Elsewhere on this site {#elsewhere}

The AI series uses TD errors inside the advantage estimates of PPO for language models, in [Module 9](../ai/module_09_EN.html#s6), where they are stated rather than derived. [Mathematical Foundations, Module 24](../math/module_24_EN.html#s6) discusses the variance of Monte Carlo estimates.

## Exercises {#exercises}

:::: exercise TD errors along a trajectory {#ex-5-1} ★
An episode visits $s_1$, $s_2$ and $s_3$, then ends, with rewards 0, 0 and 1 and $\gamma=1$. The estimates are $V(s_1)=0.4$, $V(s_2)=0.5$ and $V(s_3)=0.6$. Compute the three TD errors and their sum.
::: solution
$\delta_1=0+0.5-0.4=0.1$, $\delta_2=0+0.6-0.5=0.1$ and $\delta_3=1+0-0.6=0.4$. Their sum is 0.6, which equals the Monte Carlo error $G_1-V(s_1)=1-0.4$. With $\lambda=0.5$, the λ-return from $s_1$ is $0.5\times0.5+0.25\times0.6+0.25\times1=0.65$, which equals $V(s_1)+\delta_1+\lambda\delta_2+\lambda^2\delta_3$: the same weighted sum of TD errors reappears as GAE in Module 9.
```check
V = [Rational(2, 5), Rational(1, 2), Rational(3, 5), 0]
r = [0, 0, 1]
deltas = [r[i] + V[i + 1] - V[i] for i in range(3)]
same(deltas, [Rational(1, 10), Rational(1, 10), Rational(2, 5)])
same(sum(deltas), 1 - V[0])
lam = Rational(1, 2)
G1, G2, G3 = 0 + V[1], 0 + 0 + V[2], 1
same((1 - lam)*(G1 + lam*G2) + lam**2*G3, Rational(65, 100))
same(V[0] + deltas[0] + lam*deltas[1] + lam**2*deltas[2], Rational(65, 100))
```
:::
::::

:::: exercise A two-step return {#ex-5-2} ★★
With $\gamma=0.9$, rewards $r_{t+1}=1$ and $r_{t+2}=2$, and $V(s_{t+2})=5$, compute $G_t^{(2)}$.
::: solution
$G_t^{(2)}=1+0.9\times2+0.81\times5=6.85$.
```check
g = Rational(9, 10)
same(1 + g*2 + g**2*5, Rational(685, 100))
```
:::
::::

:::: exercise The Monte Carlo error is a sum of TD errors {#ex-5-3} ★★★
Keep $V$ fixed during an episode. Show that $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$, summing to the end of the episode.
::: solution
Write $G_t=r_{t+1}+\gamma G_{t+1}$ and add and subtract $\gamma V(s_{t+1})$:
$$
G_t-V(s_t)=\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big]+\gamma\big(G_{t+1}-V(s_{t+1})\big)=\delta_t+\gamma\big(G_{t+1}-V(s_{t+1})\big).
$$
Repeat until the terminal state, where both the return and the value are 0. The values in between cancel in pairs, a telescoping sum.
```check
g, V0, V1, V2, r1, r2, r3 = symbols('g V0 V1 V2 r1 r2 r3')
G0 = r1 + g*r2 + g**2*r3
d0, d1, d2 = r1 + g*V1 - V0, r2 + g*V2 - V1, r3 + g*0 - V2
same(expand(G0 - V0), expand(d0 + g*d1 + g**2*d2))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What is the TD(0) target for $V(s_t)$?
- [ ] The return $G_t$
- [x] $r_{t+1}+\gamma V(s_{t+1})$
- [ ] $r_{t+1}$ alone
> One real reward, then the current estimate of where you landed.

? Which target is unbiased but has the larger variance?
- [x] The Monte Carlo return
- [ ] The TD target
- [ ] The one-step reward
> The return depends on every random event to the end of the episode.

? What do $\lambda=0$ and $\lambda=1$ give in the λ-return?
- [ ] Two Monte Carlo targets with different discounts
- [x] The TD(0) target and the Monte Carlo return
- [ ] The greedy and the random policy
> $G^\lambda$ puts all its weight on the one-step return when $\lambda=0$, and becomes the full return when $\lambda=1$.
```
