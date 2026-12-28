---
title: Policy iteration and value iteration
part: 1
minutes: 90
needs: Module 2; fixed-point iteration helps
lead: Turn the Bellman equations into algorithms that find the best policy, and see why they converge.
goals:
  - State the Bellman optimality equations and read off a greedy policy
  - Run policy evaluation, policy iteration and value iteration
  - Bound the error after k sweeps with the contraction property
---

## The best policy {#optimal}

A policy is at least as good as another if its value is at least as large in every state. In a finite MDP with $\gamma<1$ there is always a policy that is best in this sense, and its values are the **optimal values**
$$
v^*(s)=\max_\pi v_\pi(s),\qquad q^*(s,a)=\max_\pi q_\pi(s,a).
$$
Acting optimally means taking, in each state, an action that leads to the best expected outcome, and acting optimally afterwards. That gives the **Bellman optimality equations**
$$
v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v^*(s')\big],\qquad
q^*(s,a)=\sum_{s',r}p(s',r\mid s,a)\Big[r+\gamma\max_{a'}q^*(s',a')\Big].
$$
They differ from the expectation equations of [Module 2](module_02_EN.html#values) in one place: a maximum over actions replaces the average under a policy. Once $v^*$ or $q^*$ is known, a best policy is **greedy** with respect to it: in each state, choose an action that attains the maximum.

The key step towards finding it is the **policy improvement theorem**. Let $\pi'$ be a **deterministic** policy, one that picks a single action $\pi'(s)$ in each state, greedy with respect to $q_\pi$. Then $q_\pi(s,\pi'(s))\ge v_\pi(s)$ in every state, since $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$ is an average of action values and no average exceeds the largest: following $\pi'$ for one step and $\pi$ afterwards is no worse than following $\pi$ throughout. Applying the same argument at the next state, and the next, shows that following $\pi'$ for ever is no worse either: $v_{\pi'}(s)\ge v_\pi(s)$ for every $s$. If nothing improves, $\pi$ already satisfies the optimality equation, so it is optimal, because that equation has only one solution (see below).

## Policy iteration and value iteration {#iteration}

**Policy iteration** alternates the two steps. Evaluate the current policy, by solving the linear system of Module 2 or by repeating the Bellman expectation update until it settles,
$$
v_{k+1}(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
Then make the policy greedy with respect to its own values, keeping the current action whenever it ties for best. Each round then gives a strictly better policy until the policy is optimal, so no policy repeats; a finite MDP has finitely many deterministic policies, so the process stops at an optimal one, usually after a handful of rounds.

**Value iteration** does not wait for an evaluation to finish. It updates every state at once from the old values, a **sweep**:
$$
v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
Each sweep combines one step of evaluation with one step of improvement. The values converge to $v^*$, and once they are close enough, their greedy policy is optimal.

::: example Values spread back from the goal
A corridor has four cells, and in each the agent moves left or right; a move left from the first cell stays put. The fourth cell is a goal that ends the episode and pays 1 on arrival, every other move pays 0, moves are certain, and $\gamma=0.9$. From $v_0=(0,0,0)$ for the first three cells, the first sweep gives $(0,0,1)$: only the cell next to the goal sees a reward. The second gives $(0,0.9,1)$ and the third $(0.81,0.9,1)$. The fourth changes nothing. Each sweep carries the goal's value one cell further back. Policy iteration from the policy "always left" takes the same route. Its values are $(0,0,0)$; improvement turns the third cell right, since 1 beats $0.9\times0$, while the other cells tie and keep left. The new policy is worth $(0,0,1)$, the next $(0,0.9,1)$ and the next $(0.81,0.9,1)$, after which no action improves.
```check
g = Rational(9, 10)
v = [0, 0, 0]
history = []
for sweep in range(4):
    new = []
    for i in range(3):
        right = 1 if i == 2 else g*v[i + 1]
        left = g*v[i - 1] if i > 0 else g*v[0]
        new.append(max(right, left))
    v = new
    history.append(v)
same(history[0], [0, 0, 1])
same(history[1], [0, Rational(9, 10), 1])
same(history[2], [Rational(81, 100), Rational(9, 10), 1])
same(history[3], history[2])
def evaluate(pol):
    w = [0, 0, 0]
    for _ in range(10):
        w = [(1 if i == 2 else g*w[i + 1]) if pol[i] == 'R' else g*w[max(i - 1, 0)] for i in range(3)]
    return w
policies = [['L', 'L', 'L'], ['L', 'L', 'R'], ['L', 'R', 'R'], ['R', 'R', 'R']]
same([evaluate(pp) for pp in policies], [[0, 0, 0], [0, 0, 1], [0, Rational(9, 10), 1], [Rational(81, 100), Rational(9, 10), 1]])
def improve(pol, w):
    out = []
    for i in range(3):
        qr = 1 if i == 2 else g*w[i + 1]
        ql = g*w[max(i - 1, 0)]
        out.append(pol[i] if (qr == ql) else ('R' if qr > ql else 'L'))
    return out
for k in range(3):
    same(improve(policies[k], evaluate(policies[k])), policies[k + 1])
same(improve(policies[3], evaluate(policies[3])), policies[3])
```
:::

## Why they converge {#contraction}

Write $\mathcal T$ for one sweep of value iteration, applied to a whole vector of values, and measure the distance between two value vectors by their largest difference, $\lVert v-u\rVert_\infty=\max_s|v(s)-u(s)|$. Then
$$
\lVert\mathcal Tv-\mathcal Tu\rVert_\infty\le\gamma\,\lVert v-u\rVert_\infty .
$$
When $\gamma<1$, $\mathcal T$ is a **contraction**: it brings any two value vectors at least a factor $\gamma$ closer. Two facts give this. The difference between two maxima is at most the largest difference between the things maximised, $|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$. And an average of differences, weighted by the transition probabilities, is at most the largest difference (Exercise 3.3 puts the steps together).

Since $v^*=\mathcal Tv^*$, the error of value iteration is multiplied by at most $\gamma$ at each sweep:
$$
\lVert v_k-v^*\rVert_\infty\le\gamma^k\,\lVert v_0-v^*\rVert_\infty .
$$
The same argument shows that $v^*$ is the only solution of the optimality equation. In practice you stop when a sweep changes little, and the change also bounds the error: from the contraction, $\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$. With $\gamma=0.9$ that factor is 9, so a last change of 0.001 can hide an error of 0.009.

::: example How many sweeps
With $\gamma=0.9$, a thousandfold reduction of the error is guaranteed once $0.9^k\le10^{-3}$, that is $k\ge\ln1000/\ln(1/0.9)\approx65.6$, so 66 sweeps.
```check
k_min = log(1000)/log(Rational(10, 9))
rounds(k_min, "65.6")
holds(Rational(9, 10)**66 <= Rational(1, 1000))
holds(Rational(9, 10)**65 > Rational(1, 1000))
same(Rational(9, 10)/(1 - Rational(9, 10)), 9)
```
:::

::: widget name=gridworld
Press Sweep a few times and watch the values spread back from the goal. Then raise γ to 0.99, or the slip probability to 0.2. The arrows next to the goal turn to point into the edge of the grid: why is bumping into the edge better than heading for the goal there? Finally lower γ to 0.5: how far from the goal do the values still matter?
:::

::: compute Value iteration on a slippery grid
A 4 × 4 grid has a goal (reward 1) in the top-right corner, a pit (reward −1) diagonally next to it, and a wall. Both the goal and the pit end the episode. A move goes the intended way with probability 0.8 and slips to each side with probability 0.1; bumping into an edge or the wall leaves you where you are. Run value iteration with $\gamma=0.9$, print the values with the greedy action in each cell, and check the error bound sweep by sweep.
```python
SIZE, GAMMA, SLIP = 4, 0.9, 0.1
GOAL, PIT, WALL = (0, 3), (1, 2), (2, 1)
MOVES = {"N": (-1, 0), "E": (0, 1), "S": (1, 0), "W": (0, -1)}
SIDES = {"N": "WE", "E": "NS", "S": "EW", "W": "SN"}
STATES = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != WALL]


def step(cell, move):
    r, c = cell[0] + MOVES[move][0], cell[1] + MOVES[move][1]
    if not (0 <= r < SIZE and 0 <= c < SIZE) or (r, c) == WALL:
        return cell                            # bumped: stay put
    return (r, c)


def q_value(cell, action, v):
    total = 0.0
    for p, move in [(1 - 2 * SLIP, action)] + [(SLIP, side) for side in SIDES[action]]:
        nxt = step(cell, move)
        reward = 1.0 if nxt == GOAL else -1.0 if nxt == PIT else 0.0
        total += p * (reward + GAMMA * v[nxt])
    return total


def sweep(v):
    return {s: 0.0 if s in (GOAL, PIT) else max(q_value(s, a, v) for a in MOVES) for s in STATES}


history = [{s: 0.0 for s in STATES}]
while True:
    history.append(sweep(history[-1]))
    if max(abs(history[-1][s] - history[-2][s]) for s in STATES) < 1e-12:
        break
v = history[-1]

for r in range(SIZE):
    row = []
    for c in range(SIZE):
        s = (r, c)
        if s == WALL or s in (GOAL, PIT):
            row.append({WALL: "wall", GOAL: "goal", PIT: "pit"}[s].center(6))
        else:
            row.append(f"{v[s]:.2f} " + max(MOVES, key=lambda a: q_value(s, a, v)))
    print("  ".join(row))

first = max(abs(history[0][s] - v[s]) for s in STATES)
bound_holds = all(max(abs(h[s] - v[s]) for s in STATES) <= GAMMA ** k * first + 1e-12
                  for k, h in enumerate(history))
print("sweeps:", len(history) - 1, " error bound held at every sweep:", bound_holds)
print("below the goal:", {a: round(q_value((1, 3), a, v), 3) for a in MOVES})
```
```output
0.57 E  0.65 E  0.77 E   goal
0.49 N  0.45 W   pit    0.77 N
0.43 N   wall   0.45 S  0.65 N
0.39 N  0.43 E  0.49 E  0.57 N
sweeps: 56  error bound held at every sweep: True
below the goal: {'N': 0.769, 'E': 0.713, 'S': 0.44, 'W': -0.641}
```
:::

Next to the pit the best moves step away from it: from the cell left of the pit the policy goes west, and from the cell below it, south, because a move towards the goal there could slip into the pit. The grid is symmetric about the diagonal through the goal, the pit and the wall, and so are the values. In the cell below the goal, heading north is worth 0.769, against 0.713 for bumping into the east edge, which is slower but can never slip into the pit; with a larger γ or slip the order reverses, as the demonstration shows. The contraction bound is a worst case: here episodes end, and the error shrank by about 0.6 per sweep, so 56 sweeps brought the change below $10^{-12}$.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 15](../math/module_15_EN.html#s6) proves the contraction theorem in one dimension and shows why a small last change can mislead a stopping rule. [Computer Science Fundamentals, Module 8](../cs/module_08_EN.html#s4) introduces dynamic programming as an algorithm design method; value iteration applies the same idea of reusing the answers to smaller problems. [Control Theory, Module 9](../control/module_09_EN.html#riccati) runs value iteration on a linear system with a quadratic cost, where every value function is a quadratic form $x^\top Px$ that one matrix holds exactly: each sweep is a step of the Riccati recursion, with costs for rewards, a minimum for the maximum and no discount, and it converges because the system can be stabilised, not because of a contraction. For $x_{k+1}=x_k+u_k$ with unit weights, the sweeps from $p=1$ give $3/2$, $8/5$, $21/13$ and $55/34$, ratios of Fibonacci numbers that converge to the golden ratio, 1.618.

## Exercises {#exercises}

:::: exercise A discount close to 1 {#ex-3-1} ★
How many sweeps of value iteration guarantee a thousandfold reduction of the error when $\gamma=0.99$?
::: solution
We need $0.99^k\le10^{-3}$, so $k\ge\ln1000/\ln(1/0.99)\approx687.3$: 688 sweeps, more than ten times as many as for $\gamma=0.9$. A longer horizon makes values slower to settle.
```check
k_min = log(1000)/log(Rational(100, 99))
rounds(k_min, "687.3")
holds(Rational(99, 100)**688 <= Rational(1, 1000))
holds(Rational(99, 100)**687 > Rational(1, 1000))
```
:::
::::

:::: exercise Is repairing the best policy? {#ex-3-2} ★★
Give the machine of [Module 2](module_02_EN.html#linear) a choice in both states: run it or repair it. Running a well machine earns 2 and wears it out with probability 0.5; running a worn machine earns 1 and leaves it worn; repairing earns 0 and leaves the machine well. The repair policy (run when well, repair when worn) has values $(400/29,\ 360/29)$ with $\gamma=0.9$. Carry out one policy-improvement step. Is the policy optimal?
::: solution
In the worn state, repairing is worth $q(2,\text{repair})=0+0.9\times400/29=360/29\approx12.41$ and running $q(2,\text{run})=1+0.9\times360/29=353/29\approx12.17$. In the well state, running is worth $400/29\approx13.79$ and repairing $0.9\times400/29\approx12.41$. The greedy action in each state is the one the policy already takes, so the improvement step changes nothing and the policy is optimal.
```check
g = Rational(9, 10)
v1, v2 = Rational(400, 29), Rational(360, 29)
q2_repair, q2_run = g*v1, 1 + g*v2
q1_run = 2 + g*(Rational(1, 2)*v1 + Rational(1, 2)*v2)
q1_repair = g*v1
same(q1_run, v1)
same([q2_repair, q2_run], [Rational(360, 29), Rational(353, 29)])
rounds(q2_run, "12.17")
holds(q2_repair > q2_run and q1_run > q1_repair)
```
:::
::::

:::: exercise The contraction property {#ex-3-3} ★★★
Prove that $\lVert\mathcal Tv-\mathcal Tu\rVert_\infty\le\gamma\lVert v-u\rVert_\infty$, using $|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$.
::: solution
Fix a state $s$ and write $Q_v(a)=\sum_{s',r}p(s',r\mid s,a)[r+\gamma v(s')]$, so that $(\mathcal Tv)(s)=\max_aQ_v(a)$, and write $p(s'\mid s,a)=\sum_rp(s',r\mid s,a)$. The rewards cancel in a difference:
$$
|Q_v(a)-Q_u(a)|=\gamma\Big|\sum_{s'}p(s'\mid s,a)\big(v(s')-u(s')\big)\Big|\le\gamma\sum_{s'}p(s'\mid s,a)\,\lVert v-u\rVert_\infty=\gamma\lVert v-u\rVert_\infty .
$$
Then $|(\mathcal Tv)(s)-(\mathcal Tu)(s)|=|\max_aQ_v(a)-\max_aQ_u(a)|\le\max_a|Q_v(a)-Q_u(a)|\le\gamma\lVert v-u\rVert_\infty$. This holds for every $s$, so it holds for the largest difference.
```check
g = Rational(9, 10)
# the machine of Exercise 3.2: (reward, probability of state 1 next) for each state and action
mdp = {1: {'run': (2, Rational(1, 2)), 'repair': (0, 1)}, 2: {'run': (1, 0), 'repair': (0, 1)}}
def T(v):
    return {s: max(r + g*(p1*v[1] + (1 - p1)*v[2]) for r, p1 in mdp[s].values()) for s in (1, 2)}
for v, u in (({1: 0, 2: 0}, {1: 5, 2: -3}), ({1: 10, 2: 4}, {1: -2, 2: 7})):
    Tv, Tu = T(v), T(u)
    holds(max(abs(Tv[s] - Tu[s]) for s in (1, 2)) <= g*max(abs(v[s] - u[s]) for s in (1, 2)))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does one sweep of value iteration do?
- [ ] It evaluates the current policy exactly
- [x] It applies the Bellman optimality update to every state
- [ ] It samples an episode and averages the returns
> $v_{k+1}(s)=\max_a\sum p\,[r+\gamma v_k(s')]$ for every $s$.

? One sweep multiplies the largest error by at most what?
- [x] $\gamma$
- [ ] $1-\gamma$
- [ ] $1/2$
> The update is a $\gamma$-contraction in the max norm.

? Why does policy iteration stop after finitely many rounds?
- [ ] Because the values converge geometrically
- [x] Because each round gives a strictly better policy until it is optimal, and there are finitely many deterministic policies
- [ ] Because the discount is less than 1
> With ties broken in favour of the current action, no policy can repeat, so the rounds must end at the optimum.
```
