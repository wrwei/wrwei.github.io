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

In an episodic task, Monte Carlo waits for the complete return $G_t$. For a fixed policy $\pi$, the Bellman equation of [Module 2](module_02_EN.html#values) gives $v_\pi(s_t)$ as the conditional expectation of $r_{t+1}+\gamma v_\pi(s_{t+1})$ given $s_t$. After one step under $\pi$ we know the reward and next state. **Temporal-difference learning** ([Sutton, 1988](https://mlanthology.org/mlj/1988/sutton1988mlj-learning/)) substitutes our estimate for the unknown next value and updates the current state.
$$
V(s_t)\leftarrow V(s_t)+\alpha\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big].
$$
This is **TD(0)**. The bracket is the **TD error**,
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),
$$
the difference between the one-step target and the old prediction. A terminal state has value 0. Using one estimate to update another is called **bootstrapping**. It lets TD learn during an episode and in continuing tasks.

For a finite Markov decision process with bounded rewards, suppose we sample under a fixed policy, visit each nonterminal state infinitely often and use the [step-size conditions](module_06_EN.html#updates) separately for each state. With $0\le\gamma<1$, tabular TD(0) converges to $v_\pi$ with probability one. We can also use $\gamma=1$ in repeated episodes if the policy reaches a terminal state almost surely from every state. See [Jaakkola, Jordan and Singh on convergence](https://papers.neurips.cc/paper_files/paper/1993/file/5807a685d1a9ab3b599035bc566ce2b9-Paper.pdf).

::: example Two updates
Every nonterminal state starts at $V=0.5$, and $\alpha=0.1$, $\gamma=1$. A step that earns 0 between two states with value 0.5 has $\delta=0+0.5-0.5=0$ and changes nothing. A final step that earns 1 and ends the episode has $\delta=1+0-0.5=0.5$, so the state it left moves to $0.5+0.1\times0.5=0.55$.
```check
alpha = Rational(1, 10)
same(0 + Rational(1, 2) - Rational(1, 2), 0)
delta = 1 + 0 - Rational(1, 2)
same(Rational(1, 2) + alpha*delta, Rational(55, 100))
```
:::

## TD against Monte Carlo {#comparison}

Fix the current state $s$ and the estimates $V$, and follow $\pi$ to termination. The Monte Carlo target $G_t$ has mean $v_\pi(s)$. Subtracting the Bellman equation from the mean TD target gives its bias,
$$
\gamma\,\mathbb E_\pi[V(s_{t+1})-v_\pi(s_{t+1})\mid s_t=s].
$$
Errors at different successors can cancel. With exact values the TD target is the conditional mean of $G_t$ given the first reward and successor as well as $s$, so averaging away later randomness cannot increase variance. With approximate values the TD target often still varies less, but there is no general ordering.

A standard test is a **random walk**. Five states, A to E, lie in a row between two exits. Each episode starts in the middle state C and moves left or right with equal probability until it leaves the row. Leaving on the right earns 1 and on the left 0, with $\gamma=1$. The value of a state is then the probability of leaving on the right, which for a fair walk is proportional to the distance from the left exit: $1/6$, $2/6$, $3/6$, $4/6$ and $5/6$.

::: example The true values
Average the two one-step targets at each state. At the left boundary the target for exiting is 0. At the right it is $1+0=1$ from the final reward and zero continuation. Thus the boundary entries in the calculation below are exit rewards. Both terminal states have value 0. The five values $k/6$ satisfy every equation.

At C the full return is 0 or 1 with equal probability, giving variance $1/4$. With exact values the TD target is $1/3$ or $2/3$ and its variance is $1/36$. Try deliberately poor estimates $V(B)=-0.5$ and $V(D)=1.5$. The TD target still averages $1/2$ but now has variance 1.
```check
v = [0] + [Rational(k, 6) for k in range(1, 6)] + [1]
for k in range(1, 6):
    same(v[k], (v[k - 1] + v[k + 1])/2)
for left, right, variance in [(v[0],v[6],Rational(1,4)), (v[2],v[4],Rational(1,36)), (-v[3],3*v[3],1)]:
    same((left + right)*Rational(1,2), v[3])
    same(((left - v[3])**2 + (right - v[3])**2)/2, variance)
```
:::

::: compute TD and Monte Carlo on the random walk
Initialise the five estimates at 0.5. After 100 episodes compute the root-mean-square error across the five states. Average that error over 100 runs. Resetting the seed for each configuration gives all methods and step sizes the same walks. Every-visit Monte Carlo updates once per visit, including repeats within an episode, using the same final reward each time.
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

Among the step sizes tested, TD gives its lowest mean error at $\alpha=0.05$ and Monte Carlo at $\alpha=0.02$. Here $0.034$ is less than half of $0.085$. A smaller step size can reduce noise at the cost of slower initial learning. The comparison is for this training budget and these constant step sizes.

## n-step and λ-returns {#lambda}

TD(0) looks one step ahead; Monte Carlo looks to the end. In between, the **n-step return** uses $n$ actual rewards and then bootstraps:
$$
G_t^{(n)}=r_{t+1}+\gamma r_{t+2}+\cdots+\gamma^{n-1}r_{t+n}+\gamma^nV(s_{t+n}).
$$
With $n=1$ this is the TD target. If the episode ends at $T$, set $G_t^{(n)}=G_t$ for all $n\ge T-t$. Keep $V$ fixed when comparing targets. The **λ-return** averages them with geometric weights for $0\le\lambda<1$.
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{\infty}\lambda^{n-1}G_t^{(n)},\qquad 0\le\lambda<1 .
$$
These weights sum to 1. Collect the identical full returns in the tail into one term. The resulting finite expression also defines the endpoint $\lambda=1$.
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t .
$$
With $\lambda=0$ only the one-step return remains. With $\lambda=1$ the finite formula gives the Monte Carlo return. On the last step the sum is empty and the final weight is 1 for every $\lambda$.

Subtract $V(s_t)$ from each n-step target and expand as in [Exercise 5.3](#ex-5-3). The TD error $\delta_{t+k}$ appears with discount $\gamma^k$ in all targets longer than $k$ steps. Their combined weight is $\lambda^k$. Hence
$$
G_t^\lambda-V(s_t)=\sum_{k=0}^{T-t-1}(\gamma\lambda)^k\delta_{t+k}.
$$
This explains both the advantage estimate in Module 9 and the **eligibility trace** in TD(λ). Each step, multiply each state's trace by $\gamma\lambda$ and add 1 to the current state's trace, starting from zeros each episode. Multiply the TD error by these traces to give earlier visits their share of the update. With a common step size and $V$ frozen until the accumulated updates are applied at episode end, this exactly reproduces the λ-return updates. Updating $V$ online can change the errors and break that identity. See [van Seijen and Sutton](https://proceedings.mlr.press/v32/seijen14.html).

## Elsewhere on this site {#elsewhere}

The AI series uses TD errors inside the advantage estimates of PPO for language models, in [Module 9](../ai/module_09_EN.html#s6), where they are stated rather than derived. [Mathematical Foundations, Module 24](../math/module_24_EN.html#s6) discusses the variance of Monte Carlo estimates.

## Exercises {#exercises}

:::: exercise TD errors along a trajectory {#ex-5-1} ★
An episode visits $s_1$, $s_2$ and $s_3$, then ends, with rewards 0, 0 and 1 and $\gamma=1$. The estimates are $V(s_1)=0.4$, $V(s_2)=0.5$ and $V(s_3)=0.6$. Compute the three TD errors and their sum. With the estimates held fixed, find the λ-return from $s_1$ for $\lambda=0.5$.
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
l = symbols('l')
mix = (1-l)*(r1 + g*V1 + l*(r1 + g*r2 + g**2*V2)) + l**2*G0
same(expand(mix - V0), expand(d0 + g*l*d1 + (g*l)**2*d2))
same(mix.subs(l,0), r1 + g*V1)
same(mix.subs(l,1), G0)
```
:::
::::

## Check yourself {#quiz}

```quiz
? In general, what is the TD(0) target for $V(s_t)$?
- [ ] The return $G_t$
- [x] $r_{t+1}+\gamma V(s_{t+1})$
- [ ] $r_{t+1}$ alone
> Add the discounted next estimate to the actual reward. At termination only the reward remains.

? At C with exact estimates, which target has variance $1/4$?
- [x] The Monte Carlo return
- [ ] The TD target
- [ ] The one-step reward
> The return is 0 or 1 with equal probability. The TD target has variance $1/36$ and the immediate reward is always 0.

? What do $\lambda=0$ and $\lambda=1$ give in the λ-return?
- [ ] Two Monte Carlo targets with different discounts
- [x] The TD(0) target and the Monte Carlo return
- [ ] The greedy and the random policy
> $G^\lambda$ puts all its weight on the one-step return when $\lambda=0$, and becomes the full return when $\lambda=1$.
```
