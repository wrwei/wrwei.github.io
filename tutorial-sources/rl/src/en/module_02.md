---
title: Markov decision processes and value functions
part: 1
minutes: 85
needs: Module 1; geometric series; solving a linear system
lead: State a sequential decision problem precisely, and find what a policy is worth by solving a linear system.
goals:
  - Define a Markov decision process, a policy and the discounted return
  - Write the Bellman expectation equation and solve it as a linear system
  - Explain what the discount does to the horizon of a decision
---

## States, actions and returns {#mdp}

In a bandit, a choice affects only its own reward. In most problems a choice also changes the situation that comes next: a move in a game, a turn in a maze, a step of a robot. A **Markov decision process** (MDP) describes such problems. At step $t$ the agent observes a **state** $s_t$ and chooses an **action** $a_t$; the environment responds with a reward $r_{t+1}$ and a next state $s_{t+1}$. The **dynamics** give the probability of each outcome,
$$
p(s',r\mid s,a)=P(s_{t+1}=s',\ r_{t+1}=r\mid s_t=s,\ a_t=a),
$$
and the **Markov property** says that nothing earlier matters: the current state and action carry all the information about what happens next. A **policy** $\pi(a\mid s)$ is the probability of choosing action $a$ in state $s$.

Some tasks end, in a **terminal state**, and are split into **episodes**; others continue for ever. The agent seeks a large expected **return**, the discounted sum of future rewards,
$$
G_t=r_{t+1}+\gamma r_{t+2}+\gamma^2r_{t+3}+\cdots=\sum_{k=0}^{\infty}\gamma^kr_{t+k+1},
$$
with a **discount** $0\le\gamma\le1$, and $\gamma<1$ for a task that never ends. Two facts follow at once. The return satisfies $G_t=r_{t+1}+\gamma G_{t+1}$, which lets you compute returns backwards from the end of an episode. And a reward of 1 at every step is worth $1+\gamma+\gamma^2+\cdots=1/(1-\gamma)$, so $1/(1-\gamma)$ acts as the agent's horizon: rewards much further ahead than that count for little. With $\gamma=0.5$, a reward 10 steps ahead weighs $0.5^{10}\approx0.001$, against $0.9^{10}\approx0.35$ with $\gamma=0.9$. In an episodic task, rewards after the terminal state count as 0, so a terminal state has value 0.

::: example Two returns
With $\gamma=0.9$, a reward of 1 at every step for ever is worth $1/(1-0.9)=10$. An episode with rewards 0, 0 and 1 has, computed backwards, $G_2=1$, $G_1=0+0.9\times1=0.9$ and $G_0=0+0.9\times0.9=0.81$.
```check
g = Rational(9, 10)
k = symbols('k', integer=True, nonnegative=True)
same(summation(g**k, (k, 0, oo)), 10)
G2 = 1
G1 = 0 + g*G2
G0 = 0 + g*G1
same([G0, G1, G2], [Rational(81, 100), Rational(9, 10), 1])
rounds(Rational(1, 2)**10, "0.001")
rounds(Rational(9, 10)**10, "0.35")
```
:::

## Value functions {#values}

The **value** of a state under a policy is the expected return from it:
$$
v_\pi(s)=\mathbb E_\pi\big[G_t\mid s_t=s\big],\qquad q_\pi(s,a)=\mathbb E_\pi\big[G_t\mid s_t=s,\ a_t=a\big].
$$
The second, the **action value**, fixes the first action and then follows $\pi$. Split the return into its first reward and the rest, $G_t=r_{t+1}+\gamma G_{t+1}$, and condition on the first action, reward and next state, using the total-expectation rule. The first step happens with the probabilities of $\pi$ and $p$; by the Markov property, the expected rest of the return, from the next state $s'$, is $v_\pi(s')$. So
$$
v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_\pi(s')\big].
$$
This is the **Bellman expectation equation**: the value of a state is the expected immediate reward plus the discounted value of where you land. The same step gives $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$ and $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$.

## Solving it as a linear system {#linear}

For a finite MDP, one with finitely many states, actions and rewards, and a fixed policy, collect the values into a vector $v$. Let $r_\pi(s)$ be the expected reward of one step from $s$ and $P_\pi(s,s')$ the probability of moving from $s$ to $s'$, both under $\pi$. The Bellman equation for every state at once reads
$$
v=r_\pi+\gamma P_\pi v,\qquad\text{so}\qquad(I-\gamma P_\pi)\,v=r_\pi .
$$
When $\gamma<1$ this system always has exactly one solution. Each entry of $P_\pi x$ is a probability-weighted average of the entries of $x$, so it is no larger in size than the largest entry of $x$. If $(I-\gamma P_\pi)x=0$, then $x=\gamma P_\pi x$, so the largest entry of $x$ in size is at most $\gamma$ times itself, which forces $x=0$. A square system whose only solution with right-hand side 0 is $x=0$ has exactly one solution for every right-hand side.

::: example A machine and its repairs
A machine is either working well (state 1) or worn (state 2). The policy runs it when it works well, earning 2, after which it stays well with probability 0.5 and wears out otherwise; when it is worn the policy repairs it, earning nothing, and it is well again at the next step. So $P_\pi=\begin{bmatrix}0.5&0.5\\1&0\end{bmatrix}$ and $r_\pi=(2,0)$. With $\gamma=0.9$, solving $(I-0.9P_\pi)v=r_\pi$ gives $v=(400/29,\ 360/29)\approx(13.79,\ 12.41)$. The worn state is worth less, but not much: one step of no reward, then back to work.
```check
P = Matrix([[Rational(1, 2), Rational(1, 2)], [1, 0]])
rpi = Matrix([2, 0])
v = (eye(2) - Rational(9, 10)*P).solve(rpi)
same(v, Matrix([Rational(400, 29), Rational(360, 29)]))
rounds(v[0], "13.79")
rounds(v[1], "12.41")
same(rpi + Rational(9, 10)*P*v, v)
```
:::

::: compute A random walk to a goal
On a 3 × 3 grid, a walker moves north, east, south or west with equal probability, staying put if it bumps into an edge, until it reaches the goal in the top-right corner. Each move earns −1, and there is no discount ($\gamma=1$). The goal has value 0, so moves into it are left out of $P$. The system still has one solution, because from every cell the walker reaches the goal with probability 1; then $-v(s)$ is the expected number of moves.
```python
import numpy as np

SIZE, GOAL = 3, (0, 2)
cells = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != GOAL]
index = {cell: i for i, cell in enumerate(cells)}

P = np.zeros((len(cells), len(cells)))      # moves between non-terminal cells
reward = np.full(len(cells), -1.0)          # every move costs 1
for (r, c) in cells:
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
        nr, nc = r + dr, c + dc
        if not (0 <= nr < SIZE and 0 <= nc < SIZE):
            nr, nc = r, c                   # bumped into an edge
        if (nr, nc) != GOAL:
            P[index[(r, c)], index[(nr, nc)]] += 0.25

v = np.linalg.solve(np.eye(len(cells)) - P, reward)
for r in range(SIZE):
    print("  ".join(f"{0.0 if (r, c) == GOAL else v[index[(r, c)]]:6.1f}" for c in range(SIZE)))
```
```output
 -22.5   -16.0     0.0
 -25.0   -21.5   -16.0
 -27.0   -25.0   -22.5
```
:::

From the far corner the walker needs 27 moves on average to reach the goal. The values are symmetric about the diagonal through the goal, as the grid is.

## Elsewhere on this site {#elsewhere}

[Calculus, Module 14](../calculus/module_14_EN.html#geometric) sums the geometric series behind $1/(1-\gamma)$, and [Linear Algebra, Module 2](../linear-algebra/module_02_EN.html#solutions) solves linear systems. [Mathematical Foundations, Module 13](../math/module_13_EN.html#s5) relates matrix powers to eigenvalues, and [Module 23](../math/module_23_EN.html#s5) gives the total-expectation rule used to derive the Bellman equation. The AI series writes a language model's generation as an MDP whose state is the prompt and the tokens so far, in [Module 9](../ai/module_09_EN.html#s6).

## Exercises {#exercises}

:::: exercise A discounted return {#ex-2-1} ★
An episode has rewards 1, 0, 0 and 5. Compute its return $G_0$ with $\gamma=0.5$.
::: solution
$G_0=1+0.5\times0+0.25\times0+0.125\times5=1.625$.
```check
same(1 + Rational(1, 2)*0 + Rational(1, 4)*0 + Rational(1, 8)*5, Rational(13, 8))
rounds(Rational(13, 8), "1.625")
```
:::
::::

:::: exercise Never repair {#ex-2-2} ★★
Change the machine's policy: when the machine is worn, keep running it, earning 1 and staying worn for ever. Find both values with $\gamma=0.9$, and compare them with the repair policy.
::: solution
The worn state now satisfies $v(2)=1+0.9\,v(2)$, so $v(2)=10$. Then $v(1)=2+0.9\,(0.5\,v(1)+0.5\times10)$, so $0.55\,v(1)=6.5$ and $v(1)=130/11\approx11.82$. Both values are lower than under the repair policy (13.79 and 12.41), so repairing is better in both states.
```check
v1, v2 = symbols('v1 v2')
sol = solve([Eq(v2, 1 + Rational(9, 10)*v2), Eq(v1, 2 + Rational(9, 10)*(Rational(1, 2)*v1 + Rational(1, 2)*v2))], [v1, v2])
same(sol[v2], 10)
same(sol[v1], Rational(130, 11))
rounds(sol[v1], "11.82")
holds(sol[v1] < Rational(400, 29) and sol[v2] < Rational(360, 29))
```
:::
::::

:::: exercise A shifted reward changes the answer {#ex-2-3} ★★★
In a continuing task, show that adding a constant $c$ to every reward adds $c/(1-\gamma)$ to every value, so the best policy does not change. Then take an episodic task: a goal three moves away ends the episode, every move costs 1, and $\gamma=0.9$. Compare going straight to the goal with wandering for ever, before and after adding 2 to every reward.
::: solution
Every return gains $c+\gamma c+\gamma^2c+\cdots=c/(1-\gamma)$, whatever the policy, so all values shift by the same amount. In the episodic task, going straight earns $-1-0.9-0.81=-2.71$ and wandering for ever earns $-1/(1-0.9)=-10$, so the agent heads for the goal. After adding 2, each move earns $+1$: going straight earns $2.71$ and wandering earns $10$, so the agent avoids the goal. Episodes of different lengths collect different numbers of the added constant, which is why the shift changes the best policy.
```check
g = Rational(9, 10)
k = symbols('k', integer=True, nonnegative=True)
same(summation(2*g**k, (k, 0, oo)), 2/(1 - g))
go = -(1 + g + g**2)
stay = -1/(1 - g)
same([go, stay], [-Rational(271, 100), -10])
holds(go > stay)
same([1 + g + g**2, 1/(1 - g)], [Rational(271, 100), 10])
holds(1 + g + g**2 < 1/(1 - g))
```
:::
::::

## Check yourself {#quiz}

```quiz
? What does the Markov property say?
- [x] The next state and reward depend only on the current state and action
- [ ] The policy must be deterministic
- [ ] The rewards are independent of the actions
> Everything earlier is summarised by the current state: $p(s',r\mid s,a)$ is all you need.

? With $\gamma=0.99$, what is a reward of 1 at every step for ever worth?
- [ ] 99
- [x] 100
- [ ] It has no finite value
> $1/(1-\gamma)=1/0.01=100$.

? Why does $(I-\gamma P_\pi)v=r_\pi$ have exactly one solution when $\gamma<1$?
- [ ] Because $P_\pi$ is symmetric
- [x] Because $x=\gamma P_\pi x$ forces $x=0$: averaging cannot enlarge the largest entry, and $\gamma<1$ shrinks it
- [ ] Because the rewards are bounded
> Each entry of $P_\pi x$ is an average of entries of $x$, so $\max|x|\le\gamma\max|x|$, which only $x=0$ satisfies.
```
