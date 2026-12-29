---
title: Q-learning and SARSA
part: 2
minutes: 100
needs: Module 5
lead: Learn to act from single steps, on-policy and off-policy, and see where the two differ.
goals:
  - Apply SARSA and Q-learning and explain which next action each uses
  - Explain the different cliff routes and evaluate the trained policies under action noise
  - Recognise maximisation bias and explain how double Q-learning can reduce it
---

## Two updates {#updates}

To act without a model, learn action values and choose actions from them. Temporal-difference learning gives two ways to update $Q(s,a)$ after one step from $s$ to $s'$ with reward $r$. **SARSA**, named after the quintuple $(s,a,r,s',a')$ it uses, bootstraps from the action $a'$ that the agent actually takes next:
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big].
$$
**Q-learning** bootstraps from the highest current estimate at $s'$, whatever the agent does next.
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\Big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\Big].
$$
For a terminal successor both targets reduce to $r$. Otherwise SARSA is **on-policy**. It samples the next action from the policy it follows. In ε-greedy control that policy changes with $Q$, and its exploratory actions count in the target. **Expected SARSA** averages over the next action under a specified policy $\pi$, using $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$.

Q-learning is **off-policy**. Its target samples the [Bellman optimality update](module_03_EN.html#optimal) even if the agent explores. Conditional on the current pair $(s,a)$, the environment supplies the same reward and next-state distribution regardless of the behaviour policy. The maximum uses the table directly, so no importance ratio for the next action is needed.

For a finite tabular problem with bounded rewards and $0\le\gamma<1$, assume every state–action pair is tried infinitely often. On the $n$th update of each pair use a positive step size satisfying $\sum_n\alpha_n=\infty$ and $\sum_n\alpha_n^2<\infty$, for example $\alpha_n=1/n$. Then [Q-learning](https://www.gatsby.ucl.ac.uk/~dayan/papers/wd92.html) converges to $q^*$ with probability one. Undiscounted problems need additional termination assumptions.

[SARSA](https://sites.ualberta.ca/~szepesva/papers/singh98convergence.pdf) also converges to $q^*$ under these conditions if its policy becomes greedy in the limit. Together these requirements are called **greedy in the limit with infinite exploration** (GLIE). A global schedule $\varepsilon=1/t$ can leave some pairs rarely or never visited, especially when reaching them takes several exploratory moves in a row. A fixed positive ε keeps exploration in SARSA's target. The following experiment uses a constant step size, outside the convergence guarantee.

::: example One step, two targets
$Q(s,a)=2$, the step earns $r=-1$, $\gamma=0.9$ and $\alpha=0.5$. At $s'$ the two actions have values 4 and 6, and the ε-greedy agent happens to explore, taking the action worth 4. SARSA's target is $-1+0.9\times4=2.6$, so $Q(s,a)$ becomes $2+0.5\times0.6=2.3$. Q-learning's target is $-1+0.9\times6=4.4$, so $Q(s,a)$ becomes $2+0.5\times2.4=3.2$.
```check
g, alpha, Q = Rational(9, 10), Rational(1, 2), 2
sarsa = -1 + g*4
qlearn = -1 + g*Max(4, 6)
same([sarsa, qlearn], [Rational(26, 10), Rational(44, 10)])
same([Q + alpha*(sarsa - Q), Q + alpha*(qlearn - Q)], [Rational(23, 10), Rational(32, 10)])
same(Rational(1,10)/4, Rational(1,40))
same(1 + (8-1) + 1, 9)
```
:::

## Along a cliff {#cliff}

On a grid of 4 rows and 8 columns the agent starts in the bottom-left corner and must reach the bottom-right corner. It can move north, east, south or west. A move beyond the boundary leaves it in place. The six cells between start and goal on the bottom row are a cliff. Falling costs 100 in total and returns the agent to the start within the same episode. Every other move costs 1. There is no discount ($\gamma=1$). The shortest route goes up once, right seven times just above the cliff and down once, in 9 moves.

Both methods explore with $\varepsilon=0.1$, drawing uniformly from all four actions on an exploratory step. At any of the six cells directly above the cliff, if the greedy action is safe, the probability of falling on the next move is $0.1/4=1/40$. This is a per-visit risk. Q-learning's maximum assumes greedy continuation. SARSA samples the exploratory continuation too, so taking a longer route away from the edge can look better.

::: widget name=cliff
The demonstration trains both methods for 500 episodes with ε = 0.1. Compare the displayed greedy path with the returns collected while exploring. The curves smooth over 20 episodes and average five runs. Try ε = 0.01. Does SARSA's path move closer to the cliff? Change the seed and check whether the gap persists.
:::

## Would you deploy the shortest route? {#frozen}

Suppose you have to choose a frozen table for a controller. The controller sometimes substitutes a uniformly random move for the requested one. With probability $\varepsilon$ of substitution, this is the same action distribution as ε-greedy exploration with a fixed table. Would your recommendation change if you reduced $\varepsilon$ from 0.10 to 0.01?

First decide how to score the tables once training ends. Use the known grid to [evaluate each policy](module_02_EN.html#linear). Keep the 24 cells in the upper three rows and the start. A fall returns to the start. Omit the goal from the transition matrix $P$, since arriving there ends the episode. A row sum can now be less than one.

For $0<\varepsilon\le1$, every cell has a route to the goal in at most ten moves. Even if the table always chooses badly, the probability of finishing within the next ten moves is at least $(\varepsilon/4)^{10}$. The probability of surviving repeated blocks decays at least geometrically, so the expected duration is finite. At $\varepsilon=0$ check for a greedy loop separately.

Solve three equations together. Each row of $B$ records the expected immediate move count, fall count and reward. The columns of $X$ give expected totals to the goal.
$$
X=B+PX,\qquad (I-P)X=B.
$$
A fall already counts as a move. If an episode has $M$ moves and $F$ falls, the return is $-M-99F$. This gives an independent check on the reward column.

::: example Build one row
Stand immediately above the cliff with a greedy move east and $\varepsilon=0.10$. East has probability $0.925$ and each other move has probability $0.025$. South is a fall, so the start column of $P$ gets $0.025$. Every action uses one move, giving row $(1,0.025,-3.475)$ in $B$. Even a move into the goal counts towards the number of moves and the reward.
```check
p_fall = Rational(1, 10)/4
same(1 - 3*p_fall, Rational(925, 1000))
same(-100*p_fall - (1-p_fall), -Rational(3475, 1000))
same(-1 - 99*p_fall, -Rational(3475, 1000))
```
:::

::: compute SARSA and Q-learning on the cliff
Train each method for 500 episodes with $\varepsilon=0.1$ and $\alpha=0.5$, repeated 20 times. Print the mean return over the last 100 episodes of each run, averaged over runs. Separately, draw the first run's final greedy path. S marks the start, G the goal, C the cliff and `*` the path. For both methods we sample the next behaviour action before updating the current entry. Ties go to the first action in the listed order.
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
            a_next = choose(Q, nxt, epsilon, rng)         # unused at GOAL, keeps the random stream fixed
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


def greedy_path(Q):
    s, path = START, {START}
    while s != GOAL:
        s, _ = step(s, Q[s].index(max(Q[s])))
        if s in path:                                   # a deterministic greedy policy will repeat
            return None
        path.add(s)
    return path


def draw(Q):
    path = greedy_path(Q)
    if path is None:
        return None
    for r in range(ROWS):
        print("  " + "".join("S" if (r, c) == START else "G" if (r, c) == GOAL else "C" if (r, c) in CLIFF
                             else "*" if (r, c) in path else "." for c in range(COLS)))
    return len(path) - 1


assert greedy_path({START: [0, 1, 0, 0]}) is None         # moving east falls back to START
frozen = {}
for method in ("SARSA", "Q-learning"):
    rng = random.Random(8)
    runs = [train(method, 500, rng) for _ in range(20)]
    frozen[method] = [Q for Q, _ in runs]
    online = sum(sum(returns[-100:]) / 100 for _, returns in runs) / len(runs)
    print(f"{method}: average return while exploring {online:.1f}")
    length = draw(runs[0][0])
    print("  greedy path loops" if length is None else f"  greedy path of {length} moves")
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

In the first run Q-learning finds a 9-move greedy route and SARSA a 13-move route. Without exploration these give returns of −9 and −13. Across the 20 runs, SARSA earns the higher late-training mean while exploring (−21.6 versus −32.6). A fall costs more than either complete route. To choose a policy for continued exploration, evaluate each frozen table with the intended ε. The training averages mix many different tables.

**Evaluate the twenty frozen tables per method**

Continue the preceding script. Average over tables with equal weight. The last number on each line is the lowest expected return of any one table at that setting.
```python
import numpy as np

cells = [(r, c) for r in range(ROWS) for c in range(COLS)
         if (r, c) not in CLIFF and (r, c) != GOAL]
index = {s: i for i, s in enumerate(cells)}


def evaluate(Q, epsilon):
    assert 0 < epsilon <= 1
    n = len(cells)
    P = np.zeros((n, n))
    immediate = np.zeros((n, 3))                         # moves, falls, reward
    for i, s in enumerate(cells):
        greedy = Q[s].index(max(Q[s]))
        for a in range(4):
            p = epsilon / 4 + (1 - epsilon if a == greedy else 0)
            nxt, r = step(s, a)
            immediate[i] += p * np.array([1, int(r == -100), r])
            if nxt != GOAL:
                P[i, index[nxt]] += p                    # a fall goes to START
    values = np.linalg.solve(np.eye(n) - P, immediate)
    assert np.allclose(values, immediate + P @ values)
    assert np.allclose(values[:, 2], -values[:, 0] - 99 * values[:, 1])
    return values[index[START]]


for method, tables in frozen.items():
    loops = sum(greedy_path(Q) is None for Q in tables)
    print(f"{method}: greedy loops in {loops} of {len(tables)} runs")
    for epsilon in (0.01, 0.10):
        results = np.array([evaluate(Q, epsilon) for Q in tables])
        moves, falls, reward = results.mean(axis=0)
        print(f"  epsilon {epsilon:.2f}: moves {moves:.2f}, falls {falls:.4f}, return {reward:.2f},"
              f" worst return {results[:, 2].min():.2f}")
```
```output
SARSA: greedy loops in 1 of 20 runs
  epsilon 0.01: moves 33.45, falls 0.0032, return -33.77, worst return -414.43
  epsilon 0.10: moves 17.00, falls 0.0380, return -20.76, worst return -58.96
Q-learning: greedy loops in 0 of 20 runs
  epsilon 0.01: moves 9.44, falls 0.0178, return -11.20, worst return -12.47
  epsilon 0.10: moves 11.46, falls 0.2053, return -31.78, worst return -33.31
```
:::

At 0.10 the average return favours SARSA. At 0.01 it favours Q-learning. One SARSA table loops when followed greedily. With rare random moves the agent can spend a long time waiting to escape. Lowering the noise reduces falls but raises the mean duration for this collection of tables. The expected number of falls can include several falls in one episode. It does not give the probability of falling at least once.

Before selecting a particular table, inspect its own result under the intended noise level. The averages answer a different question. They describe the outcome of choosing uniformly among these twenty trained tables per method. A new grid or another training seed can change the ranking.

## Maximisation bias {#bias}

For each action $b$, the largest estimate is at least $\hat Q(b)$. Taking expectations and then maximising over $b$ gives $\mathbb E[\max_a\hat Q(a)]\ge\max_a\mathbb E[\hat Q(a)]$. If each estimate is unbiased, the right side is the true best action value. The gap can be positive when noise changes which action wins. If one action always wins, equality holds even with noise. Bootstrapping can pass an overestimate back to earlier states.

**Double Q-learning** separates the two jobs the maximum does. It keeps two tables, $Q_A$ and $Q_B$, each updated on about half of the steps, uses one to choose the best next action and the other to value it,
$$
Q_A(s,a)\leftarrow Q_A(s,a)+\alpha\Big[r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)-Q_A(s,a)\Big],
$$
and swaps their roles at random on each step. If the evaluating table is independent of the selection and unbiased for each action, it gives the chosen action's true value on average. Choosing a suboptimal action can then cause underestimation. In training, the two tables can share errors. [Double Q-learning](https://proceedings.neurips.cc/paper_files/paper/2010/hash/091d584fced301b442654dd8c23b3fc9-Abstract.html) can reduce overestimation without guaranteeing zero bias.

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

[Module 4](module_04_EN.html#off-policy) reweights Monte Carlo returns for a different policy. [Maths for AI and LLMs, Module 13](../ai-maths/module_13_EN.html#ratio) uses a related policy ratio in PPO. Module 8 applies the separation of selection and evaluation to neural networks in double DQN.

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
Since $\max(X,Y)=\tfrac12(X+Y)+\tfrac12|X-Y|$ and $\mathbb E[X+Y]=0$, we need $\tfrac12\mathbb E|X-Y|$. The difference $X-Y$ is normal with mean 0 and variance 2, and for a zero-mean normal variable with standard deviation $\sigma$, $\mathbb E|Z|=\sigma\sqrt{2/\pi}$. So $\mathbb E[\max(X,Y)]=\tfrac12\sqrt2\sqrt{2/\pi}=1/\sqrt\pi$.
```check
same(Max(3, -1), (3 + (-1))/2 + Abs(3 - (-1))/2)
sigma = sqrt(2)
same(sigma*sqrt(2/pi)/2, 1/sqrt(pi))
```
:::
::::

## Check yourself {#quiz}

```quiz
? On a nonterminal transition, which update bootstraps from the action the agent actually takes next?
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
- [x] So that one table selects the next action for the target and the other estimates its value
- [ ] To learn two different policies at once
> Using the same noisy estimates to select and evaluate can push the maximum upwards.
```
