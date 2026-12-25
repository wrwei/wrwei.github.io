---
title: Q-learning and SARSA
part: 2
minutes: 85
needs: Module 5
lead: Learn to act from single steps, on-policy and off-policy, and see where the two differ.
goals:
  - Apply the SARSA and Q-learning updates, and say which policy each one evaluates
  - Explain why the two learn different paths along a cliff
  - Recognise maximisation bias and remove it with double Q-learning
---

## Two updates {#updates}

To act without a model, learn action values and choose actions from them. Temporal-difference learning gives two ways to update $Q(s,a)$ after one step from $s$ to $s'$ with reward $r$. **SARSA**, named after the quintuple $(s,a,r,s',a')$ it uses, bootstraps from the action $a'$ that the agent actually takes next:
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big].
$$
**Q-learning** bootstraps from the best action at $s'$, whatever the agent does next:
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\Big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\Big].
$$
The difference decides what each one learns. SARSA is **on-policy**: if the agent explores ε-greedily, SARSA learns the values of that ε-greedy policy, exploration included. Q-learning is **off-policy**: its target is the Bellman optimality equation of [Module 3](module_03_EN.html#optimal), so it learns $q^*$ while following any policy that keeps trying every action. It needs no importance ratios, because its target does not depend on which action is taken next. A third choice, **expected SARSA**, averages over the next action instead: $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$.

Q-learning converges to $q^*$ if every state–action pair is tried infinitely often and the step sizes shrink neither too fast nor too slowly, $\sum_n\alpha_n=\infty$ and $\sum_n\alpha_n^2<\infty$, where $n$ counts the updates of that pair, as with $\alpha_n=1/n$ (Watkins and Dayan, 1992). SARSA converges to $q^*$ too if, in addition, its exploration fades, for example $\varepsilon=1/t$ (Singh and others, 2000); with a fixed ε it learns the values of the ε-greedy policy instead. In practice a small constant step size is common.

::: example One step, two targets
$Q(s,a)=2$, the step earns $r=-1$, $\gamma=0.9$ and $\alpha=0.5$. At $s'$ the two actions have values 4 and 6, and the ε-greedy agent happens to explore, taking the action worth 4. SARSA's target is $-1+0.9\times4=2.6$, so $Q(s,a)$ becomes $2+0.5\times0.6=2.3$. Q-learning's target is $-1+0.9\times6=4.4$, so $Q(s,a)$ becomes $2+0.5\times2.4=3.2$.
```check
g, alpha, Q = Rational(9, 10), Rational(1, 2), 2
sarsa = -1 + g*4
qlearn = -1 + g*Max(4, 6)
same([sarsa, qlearn], [Rational(26, 10), Rational(44, 10)])
same([Q + alpha*(sarsa - Q), Q + alpha*(qlearn - Q)], [Rational(23, 10), Rational(32, 10)])
```
:::

## Along a cliff {#cliff}

The difference shows on a grid of 4 rows and 8 columns. The agent starts in the bottom-left corner and must reach the bottom-right corner. Every move costs 1. The cells between start and goal on the bottom row are a cliff: stepping into one costs 100 and sends the agent back to the start. There is no discount ($\gamma=1$). The shortest path runs along the row just above the cliff, in 9 moves; safer paths keep a row or two further away.

Both methods explore with $\varepsilon=0.1$. Q-learning learns the values of the greedy policy, so it learns the shortest path, right along the edge. But while it explores, one move in ten is random, and a random move goes down one time in four: on the edge, about one move in forty is a fall. SARSA learns the values of what it actually does, falls included, so it learns to keep its distance.

::: widget name=cliff
The demonstration trains both methods for 500 episodes with ε = 0.1: compare their paths and returns. Then set ε to 0.01: does SARSA's path move closer to the cliff? What happens to the gap between the two learning curves?
:::

::: compute SARSA and Q-learning on the cliff
Train each method for 500 episodes with $\varepsilon=0.1$ and $\alpha=0.5$, repeated 20 times. Print the average return of the last 100 episodes, earned while exploring, and the greedy path of the first run: S is the start, G the goal, C the cliff and * the path.
```python
import random

ROWS, COLS = 4, 8
START, GOAL = (3, 0), (3, COLS - 1)
CLIFF = {(3, c) for c in range(1, COLS - 1)}
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]              # north, east, south, west


def step(s, a):
    r, c = s[0] + MOVES[a][0], s[1] + MOVES[a][1]
    r, c = min(max(r, 0), ROWS - 1), min(max(c, 0), COLS - 1)
    if (r, c) in CLIFF:
        return START, -100                              # fall, and start again
    return (r, c), -1


def choose(Q, s, epsilon, rng):
    if rng.random() < epsilon:
        return rng.randrange(4)
    return Q[s].index(max(Q[s]))


def train(method, episodes, rng, epsilon=0.1, alpha=0.5):
    Q = {(r, c): [0.0] * 4 for r in range(ROWS) for c in range(COLS)}
    returns = []
    for _ in range(episodes):
        s, total = START, 0
        a = choose(Q, s, epsilon, rng)
        while s != GOAL:
            nxt, reward = step(s, a)
            total += reward
            a_next = choose(Q, nxt, epsilon, rng)
            if nxt == GOAL:
                target = reward
            elif method == "SARSA":
                target = reward + Q[nxt][a_next]
            else:
                target = reward + max(Q[nxt])
            Q[s][a] += alpha * (target - Q[s][a])
            s, a = nxt, a_next
        returns.append(total)
    return Q, returns


def draw(Q):
    s, path = START, {START}
    while s != GOAL and len(path) < ROWS * COLS:      # stop if the greedy path loops
        s, _ = step(s, Q[s].index(max(Q[s])))
        path.add(s)
    for r in range(ROWS):
        print("  " + "".join("S" if (r, c) == START else "G" if (r, c) == GOAL else "C" if (r, c) in CLIFF
                             else "*" if (r, c) in path else "." for c in range(COLS)))
    return len(path) - 1


for method in ("SARSA", "Q-learning"):
    rng = random.Random(8)
    runs = [train(method, 500, rng) for _ in range(20)]
    online = sum(sum(returns[-100:]) / 100 for _, returns in runs) / len(runs)
    print(f"{method}: average return while exploring {online:.1f}")
    print(f"  greedy path of {draw(runs[0][0])} moves")
```
```output
SARSA: average return while exploring -21.6
  .******.
  **....**
  *......*
  SCCCCCCG
  greedy path of 13 moves
Q-learning: average return while exploring -32.6
  ........
  ........
  ********
  SCCCCCCG
  greedy path of 9 moves
```
:::

Q-learning's greedy path is the shortest, 9 moves along the edge, yet it earns less while it explores, because its random steps sometimes go over. SARSA's path keeps away from the cliff and takes longer, but its returns during learning are better. Which is right depends on whether exploration continues: if the agent will always act ε-greedily, SARSA's caution is correct; if exploration stops after training, Q-learning's path is the better one.

## Maximisation bias {#bias}

Q-learning's target takes a maximum of estimates, and estimates are noisy. The maximum of noisy estimates is biased upwards: $\mathbb E[\max_a\hat Q(a)]\ge\max_a\mathbb E[\hat Q(a)]$. If every action is truly worth 0, the maximum of the estimates is still positive on average, and bootstrapping then passes the overestimate from state to state.

**Double Q-learning** separates the two jobs the maximum does. It keeps two tables, $Q_A$ and $Q_B$, each updated on about half of the steps, uses one to choose the best next action and the other to value it,
$$
Q_A(s,a)\leftarrow Q_A(s,a)+\alpha\Big[r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)-Q_A(s,a)\Big],
$$
and swaps their roles at random on each step. Noise that makes $Q_A$ pick an action does not also inflate that action's value, because the value comes from $Q_B$. Its estimates can err on the low side instead, but they no longer compound upwards.

::: example How large the bias is
Two actions are both worth 0, and their estimates are independent with distribution $\mathcal N(0,1)$. Their maximum has mean $1/\sqrt\pi\approx0.564$, more than half a standard deviation above the true value. Valuing the chosen action with a second, independent pair of estimates instead gives mean 0: whichever action the first pair picks, its value under the second pair is an unbiased $\mathcal N(0,1)$ draw.
```check
z = symbols('z', real=True)
pdf = exp(-z**2/4)/sqrt(4*pi)
same(integrate(Abs(z)*pdf, (z, -oo, oo))/2, 1/sqrt(pi))
rounds(1/sqrt(pi), "0.564")
y = symbols('y', real=True)
same(integrate(y*exp(-y**2/2)/sqrt(2*pi), (y, -oo, oo)), 0)
```
:::

## Elsewhere on this site {#elsewhere}

[Module 4](module_04_EN.html#off-policy) showed why off-policy returns need importance ratios; one-step Q-learning needs none. [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio) uses the same ratios in PPO. Module 8 of this series carries Q-learning over to neural networks, where the maximisation bias returns and double Q-learning becomes double DQN.

## Exercises {#exercises}

:::: exercise One Q-learning update {#ex-6-1} ★
$Q(s,a)=0$, the step earns $r=5$, $\gamma=0.5$, $\alpha=0.1$, and the next state's actions have values 2, 8 and 4. Apply one Q-learning update.
::: solution
The target is $5+0.5\times8=9$, so $Q(s,a)$ becomes $0+0.1\times(9-0)=0.9$.
```check
same(0 + Rational(1, 10)*(5 + Rational(1, 2)*Max(2, 8, 4) - 0), Rational(9, 10))
```
:::
::::

:::: exercise The expected-SARSA target {#ex-6-2} ★★
As in the example of the first section, the step earns $r=-1$, $\gamma=0.9$, and the two next actions are worth 4 and 6. The agent follows an ε-greedy policy with $\varepsilon=0.1$. Compute the expected-SARSA target.
::: solution
The greedy action, worth 6, has probability $1-\varepsilon+\varepsilon/2=0.95$, and the other $\varepsilon/2=0.05$. The target is $-1+0.9\times(0.95\times6+0.05\times4)=-1+0.9\times5.9=4.31$, between SARSA's 2.6 and Q-learning's 4.4. It is the average of SARSA's two possible targets, $0.95\times4.4+0.05\times2.6$, so it does not depend on which action happens to be sampled.
```check
g, eps = Rational(9, 10), Rational(1, 10)
p_best = 1 - eps + eps/2
same(p_best, Rational(95, 100))
same(-1 + g*(p_best*6 + (1 - p_best)*4), Rational(431, 100))
same(p_best*(-1 + g*6) + (1 - p_best)*(-1 + g*4), Rational(431, 100))
```
:::
::::

:::: exercise The maximum of two estimates {#ex-6-3} ★★★
Let $X$ and $Y$ be independent with distribution $\mathcal N(0,1)$. Show that $\mathbb E[\max(X,Y)]=1/\sqrt\pi$.
::: solution
Since $\max(X,Y)=\tfrac12(X+Y)+\tfrac12|X-Y|$ and $\mathbb E[X+Y]=0$, we need $\tfrac12\mathbb E|X-Y|$. The difference $X-Y$ is normal with mean 0 and variance 2, and for a normal variable with standard deviation $\sigma$, $\mathbb E|Z|=\sigma\sqrt{2/\pi}$. So $\mathbb E[\max(X,Y)]=\tfrac12\sqrt2\sqrt{2/\pi}=1/\sqrt\pi$.
```check
same(Max(3, -1), (3 + (-1))/2 + Abs(3 - (-1))/2)
sigma = sqrt(2)
same(sigma*sqrt(2/pi)/2, 1/sqrt(pi))
```
:::
::::

## Check yourself {#quiz}

```quiz
? Which update bootstraps from the action the agent actually takes next?
- [x] SARSA
- [ ] Q-learning
- [ ] Double Q-learning
> SARSA uses $Q(s',a')$ for the sampled $a'$, so it learns the values of the policy it follows.

? Why does Q-learning's greedy path run along the cliff edge?
- [ ] Because it never explores
- [x] Because it learns the values of the greedy policy, ignoring the exploration that makes the edge dangerous
- [ ] Because its step size is too large
> Its target is the optimality equation, which assumes the best action is taken at every step.

? Why does double Q-learning keep two tables?
- [ ] To halve the variance of the rewards
- [x] So that one table picks the next action and the other values it, and noise in one does not inflate the other
- [ ] To learn two different policies at once
> Using the same noisy estimates to choose and to evaluate biases the maximum upwards.
```
