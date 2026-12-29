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

A policy is at least as good as another if its value is at least as large in every state. Throughout this module assume a finite MDP with $0\le\gamma<1$. We update nonterminal states. At a terminal state we take both the value and the maximum over next-action values to be zero. There is always a deterministic policy that is best in this sense, and its values are the **optimal values**
$$
v^*(s)=\max_\pi v_\pi(s),\qquad q^*(s,a)=\max_\pi q_\pi(s,a).
$$
Acting optimally means taking, in each state, an action that leads to the best expected outcome, and acting optimally afterwards. That gives the **Bellman optimality equations**
$$
v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v^*(s')\big],\qquad
q^*(s,a)=\sum_{s',r}p(s',r\mid s,a)\Big[r+\gamma\max_{a'}q^*(s',a')\Big].
$$
They differ from the expectation equations of [Module 2](module_02_EN.html#values) in one place: a maximum over actions replaces the average under a policy. Once $v^*$ or $q^*$ is known, a best policy is **greedy** with respect to it: in each state, choose an action that attains the maximum.

The key step towards finding it is the **policy improvement theorem**. Let $\pi'$ be a **deterministic** policy, one that picks a single action $\pi'(s)$ in each state, greedy with respect to $q_\pi$. Then $q_\pi(s,\pi'(s))\ge v_\pi(s)$ in every state, since $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$ is an average of action values and no average exceeds the largest: following $\pi'$ for one step and $\pi$ afterwards is no worse than following $\pi$ throughout. Repeat the argument, extending the initial run of $\pi'$ by one step at a time. Each extension can only raise the expected return or leave it unchanged. If rewards have magnitude at most $R$, the part remaining after $n$ steps has magnitude at most $\gamma^nR/(1-\gamma)$, which tends to zero. Hence $v_{\pi'}(s)\ge q_\pi(s,\pi'(s))\ge v_\pi(s)$. If the two policies have equal values everywhere, $v_\pi$ already satisfies the optimality equation.

## Policy iteration and value iteration {#iteration}

**Policy iteration** starts from a deterministic policy. First evaluate it, by solving the linear system of Module 2 or taking the limit of the Bellman expectation updates
$$
v_{k+1}(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
Then make the policy greedy with respect to its own action values, retaining the current action whenever it ties for best. With exact evaluation, each change strictly increases the value in at least one state and decreases none. Thus no policy can repeat before the process stops. There are finitely many deterministic policies, so the process must stop at an optimal one. Stopping evaluation early can change which action looks best, so this finite-step argument requires care with approximate values.

**Value iteration** does not wait for an evaluation to finish. It updates every state at once from the old values, a **sweep**:
$$
v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
Each sweep combines one step of evaluation with one step of improvement. The values converge to $v^*$. An error of at most $e$ in each state value changes each one-step action score by at most $\gamma e$. Once $2\gamma e$ is smaller than the smallest positive gap $v^*(s)-q^*(s,a)$, no suboptimal action can win. There are only finitely many gaps. If none are positive, every action is optimal.

::: example Values spread back from the goal
A corridor has four cells, and in the first three the agent moves left or right; a move left from the first cell stays put. Reaching the fourth cell pays 1 and ends the episode. Every other move pays 0. Moves are deterministic and $\gamma=0.9$. From $v_0=(0,0,0)$ for the first three cells, the first sweep gives $(0,0,1)$: only the cell next to the goal sees a reward. The second gives $(0,0.9,1)$ and the third $(0.81,0.9,1)$. The fourth changes nothing. Each of the first three sweeps carries the effect of the arrival reward one cell further back. Policy iteration from the policy "always left" takes the same route. Its values are $(0,0,0)$; improvement turns the third cell right, since 1 beats $0.9\times0$, while the other cells tie and keep left. The new policy is worth $(0,0,1)$, the next $(0,0.9,1)$ and the next $(0.81,0.9,1)$, after which no action improves.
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
    for _ in range(4):
        updated = [(1 if i == 2 else g*w[i + 1]) if pol[i] == 'R' else g*w[max(i - 1, 0)] for i in range(3)]
        if updated == w:
            return w
        w = updated
    raise AssertionError("corridor policy has not settled")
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
When $\gamma<1$, $\mathcal T$ is a **contraction**: the new distance is at most $\gamma$ times the old one. Two facts give this. The difference between two maxima is at most the largest difference between the things maximised, $|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$. The absolute value of an average of differences, weighted by transition probabilities, is at most the largest absolute difference (Exercise 3.3 puts the steps together).

This also proves that the optimal policy exists. By the [contraction theorem](https://web.stanford.edu/class/msande235a/files/lectures/lecture05.pdf#page=4), repeated sweeps on a finite value vector converge to a unique fixed point $w$. Take a greedy policy for $w$. Its expectation equation has $w$ as a solution, so its value is exactly $w$ by Module 2. For any other policy the expectation update applied to $w$ gives at most $w$, since an average cannot exceed a maximum. Repeating that update preserves the inequality because the weights are nonnegative. It is a contraction by the same averaging argument, so it converges to that policy's value, which is at most $w$. Thus $w=v^*$.

Since $v^*=\mathcal Tv^*$, the error of value iteration is multiplied by at most $\gamma$ at each sweep
$$
\lVert v_k-v^*\rVert_\infty\le\gamma^k\,\lVert v_0-v^*\rVert_\infty .
$$
In practice, the distance to $v^*$ is unknown. Measure the last change $d=\lVert v_{k+1}-v_k\rVert_\infty$ instead. Successive changes are at most $\gamma d,\gamma^2d,\ldots$ by contraction. Adding them bounds the remaining error,
$$
\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}d .
$$
With $\gamma=0.9$ the factor is 9, so a last change of 0.001 can hide an error of 0.009. A single state that always returns to itself, paying 0.001 per move, attains this bound after one sweep from zero.

::: example How many sweeps
With $\gamma=0.9$, a thousandfold reduction of the error is guaranteed once $0.9^k\le10^{-3}$, that is $k\ge\ln1000/\ln(1/0.9)\approx65.6$, so 66 sweeps.
```check
k_min = log(1000)/log(Rational(10, 9))
rounds(k_min, "65.6")
holds(Rational(9, 10)**66 <= Rational(1, 1000))
holds(Rational(9, 10)**65 > Rational(1, 1000))
g, d = Rational(9, 10), Rational(1, 1000)
same(g/(1 - g), 9)
same(d/(1 - g) - d, Rational(9, 1000))
```
:::

::: widget name=gridworld
A move slips to each side with the probability shown. The top-right goal pays 1, the pit diagonally below it pays −1 and the grey cell is a wall. Press Sweep a few times, then Run to convergence. Raise γ alone to 0.99 and run again. Reset, raise the slip probability alone to 0.2 and run again. Changing a parameter resets the values. Why do the two arrows beside the goal now point into the grid edges? Finally reset and try γ = 0.5. How much is the far corner worth?
:::

::: compute Value iteration on a slippery grid
A 4 × 4 grid has a goal (reward 1) in the top-right corner, a pit (reward −1) diagonally next to it, and a wall. Both the goal and the pit end the episode. A move goes the intended way with probability 0.8 and slips to each side with probability 0.1; bumping into an edge or the wall leaves you where you are. Run value iteration with $\gamma=0.9$, print the values with the greedy action in each cell, and check that the largest change contracts from sweep to sweep.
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

changes = [max(abs(x[s] - y[s]) for s in STATES)
           for x, y in zip(history, history[1:])]
bound_holds = all(b <= GAMMA*a + 1e-15 for a, b in zip(changes, changes[1:]))
print("sweeps:", len(changes), " change bound held:", bound_holds)
print(f"last change: {changes[-1]:.2e}  error bound: {GAMMA/(1-GAMMA)*changes[-1]:.2e}")
print("below the goal:", {a: round(q_value((1, 3), a, v), 3) for a in MOVES})
```
```output
0.57 E  0.65 E  0.77 E   goal
0.49 N  0.45 W   pit    0.77 N
0.43 N   wall   0.45 S  0.65 N
0.39 N  0.43 E  0.49 E  0.57 N
sweeps: 56  change bound held: True
last change: 7.83e-13  error bound: 7.05e-12
below the goal: {'N': 0.769, 'E': 0.713, 'S': 0.44, 'W': -0.641}
```
:::

Directly left of the pit the greedy action is west, and directly below it, south. Heading north in the first cell or east in the second risks slipping into the pit. The values are symmetric about the diagonal through the goal, pit and wall. In the bottom-left corner north and east tie in exact arithmetic.

Below the goal, north is worth 0.769 and east 0.713. Heading east usually leaves the agent in place. A sideways slip can reach the goal or the cell to the south, with no chance of entering the pit on that move. This slower route wins at either of the two higher settings above. The widget stops once the largest change drops below $10^{-6}$, while the Python example uses $10^{-12}$. The code checks changes, which are observable even when $v^*$ is unknown. Ignoring floating-point roundoff, the last change bounds the remaining error by about $7.05\times10^{-12}$.

Use the bottom-left value to check your experiments. It is about 0.385 at the default settings. Raising only $\gamma$ to 0.99 gives 0.844 because the distant reward loses less value. Resetting and raising only the slip probability to 0.2 per side gives 0.241. With the original slip probability and $\gamma=0.5$, the corner is worth just 0.012. The shortest successful path takes six moves, so even a guaranteed reward on that path would contribute only $0.5^5=0.03125$.

## Elsewhere on this site {#elsewhere}

[Mathematical Foundations, Module 15](../math/module_15_EN.html#s6) proves the contraction theorem in one dimension and shows why a small last change can mislead a stopping rule. [Computer Science Fundamentals, Module 8](../cs/module_08_EN.html#s4) introduces dynamic programming as an algorithm design method; value iteration applies the same idea of reusing the answers to smaller problems. [Control Theory, Module 9](../control/module_09_EN.html#riccati) runs value iteration on a linear system with a quadratic cost, where every value function is a quadratic form $x^\top Px$ that one matrix holds exactly: each sweep is a step of the Riccati recursion, with costs for rewards, a minimum for the maximum and no discount. Its convergence guarantee uses stabilisability and detectability, as explained there. For $x_{k+1}=x_k+u_k$ with unit weights, the sweeps $p\leftarrow(1+2p)/(1+p)$ from $p=1$ give $3/2$, $8/5$, $21/13$ and $55/34$, ratios of Fibonacci numbers that converge to the golden ratio, 1.618.

```check
p = Integer(1)
for m, n in [(3, 2), (8, 5), (21, 13), (55, 34)]:
    p = (1 + 2*p)/(1 + p)
    same(p, Rational(m, n))
rounds((1 + sqrt(5))/2, "1.618")
```

## Exercises {#exercises}

:::: exercise A discount close to 1 {#ex-3-1} ★
How many sweeps of value iteration guarantee a thousandfold reduction of the error when $\gamma=0.99$?
::: solution
We need $0.99^k\le10^{-3}$, so $k\ge\ln1000/\ln(1/0.99)\approx687.3$: 688 sweeps, more than ten times as many as for $\gamma=0.9$. The worst-case guarantee weakens as the discount approaches one.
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

? Why does policy iteration with exact evaluation and the stated tie rule stop after finitely many rounds?
- [ ] Because the values converge geometrically
- [x] Because each round gives a strictly better policy until it is optimal, and there are finitely many deterministic policies
- [ ] Because the discount is less than 1
> With ties broken in favour of the current action, no policy can repeat, so the rounds must end at the optimum.
```
