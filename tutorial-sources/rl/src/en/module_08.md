---
title: Deep Q-networks
part: 3
minutes: 85
needs: Modules 6 and 7; neural networks and backpropagation
lead: Learn Q-values with a neural network, and investigate how replay and a target network can stabilise training.
goals:
  - Write the DQN loss, and explain experience replay and the target network
  - Explain how double DQN can reduce the overestimation of Module 6
  - Train a small Q-network and compare its values with the exact ones
---

## The DQN loss {#loss}

A **deep Q-network** (DQN) replaces Q-learning's table with a neural network $Q(s,a;\theta)$ that takes a state and outputs one value per action, as in the networks of [AI Module 2](../ai/module_02_EN.html). It is trained by regression towards Q-learning's target. For a transition $(s,a,r,s')$, the target is
$$
y=r+\gamma\max_{a'}Q(s',a';\theta^-),
$$
or $y=r$ if $s'$ is terminal. In the lab we average $\tfrac12\big(y-Q(s,a;\theta)\big)^2$ over a minibatch. The factor $1/2$ cancels the 2 from differentiation, giving derivative $Q(s,a;\theta)-y$ with respect to the selected output before averaging. The target is held fixed as in Module 7. With a separate, frozen $\theta^-$ this is an ordinary regression gradient. If we recompute the target with the current weights and still ignore its derivative, we get a semi-gradient.

Another choice is the **Huber loss**, quadratic for small errors and linear in the magnitude of large errors. Its derivative with respect to the residual is bounded. A sample can still have a large weight gradient if the network output is very sensitive to the weights.

DQN combines all three parts of the [deadly triad](module_07_EN.html#divergence). It uses a function approximator, bootstraps and learns from off-policy data. The [2015 DQN study](https://storage.googleapis.com/deepmind-media/dqn/DQNNaturePaper.pdf) used the two devices below in training agents to play Atari games from pixels. Neither guarantees stability.

## Replay and the target network {#stability}

**Experience replay** stores transitions in a buffer and draws random minibatches. Consecutive steps often resemble one another. Sampling across episodes can reduce this dependence and lets a transition contribute to several updates. The samples can still share a trajectory, and some transitions may never be drawn. A buffer can mix data collected under different behaviour policies. The [one-step Q-learning target](module_06_EN.html#updates) can use these transitions if the environment's response to each state–action pair is unchanged. Replay cannot supply outcomes for missing actions.

The **target network** is a copy of the **online network** being trained. Copy $\theta$ into $\theta^-$ every $C$ steps. Between copies, the standard DQN target for any given transition stays fixed even as the buffer changes. Without this delay a change to one prediction can immediately change the next target through shared weights.

If training fits every expected target exactly in a table before each copy, each refresh implements one sweep of value iteration ([Exercise 8.3](#ex-8-3)). A network fitted to partial data need not converge even with perfect regression. In the [two-state example](module_07_EN.html#divergence), replay only the first transition and freeze the target weight at $w^-$. The regression target is $2\gamma w^-$. Fitting it exactly sets $w=2\gamma w^-$, so each refresh multiplies the weight by $2\gamma$. At $\gamma=0.9$ that factor is 1.8.

A common exploration schedule, used below, lowers ε from 1 to a small positive value during the first part of training.

## Double DQN {#double}

Maximising over noisy next-state estimates can introduce the [upward bias of Module 6](module_06_EN.html#bias). Bootstrapping can carry overestimates back to earlier states. **Double DQN** uses DQN's two networks to separate selection and evaluation. For a nonterminal successor the online network chooses the next action and the target network values it.
$$
y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\ \theta^-\big).
$$
For terminal transitions both methods use $y=r$. Between refreshes even a fixed transition's double-DQN target can change if the online network changes its choice. Immediately after a copy the two networks agree, so the two targets coincide. Later their errors can remain correlated. [Van Hasselt, Guez and Silver](https://arxiv.org/abs/1509.06461) show how separating these roles can reduce overestimation.

::: example Three targets, two ways
With $\gamma=0.9$, take three transitions. The first earns $-1$ and reaches a state where the online network gives $(2,5,3)$ and the target network $(4,1,3)$. DQN's target is $-1+0.9\times4=2.6$. Double DQN lets the online network choose the second action and values it with the target network: $-1+0.9\times1=-0.1$. The second transition ends the episode with reward 0, so both targets are 0. The third earns 1 and reaches a state where the online network gives $(1,1.5)$ and the target network $(1.2,1.4)$. Both methods pick the second action, and both targets are $1+0.9\times1.4=2.26$. For the same networks with $\gamma>0$, double DQN gives a strictly lower target exactly when the chosen action is below the target network's maximum. An action tied for that maximum gives the same target.
```check
g = Rational(9, 10)
online1, target1 = [2, 5, 3], [4, 1, 3]
same(-1 + g*max(target1), Rational(26, 10))
same(-1 + g*target1[online1.index(max(online1))], -Rational(1, 10))
online3, target3 = [1, Rational(3, 2)], [Rational(6, 5), Rational(7, 5)]
same(1 + g*max(target3), 1 + g*target3[online3.index(max(online3))])
same(1 + g*Rational(7, 5), Rational(226, 100))
same(0 + g*0*max(target1), 0)
tie = [4, 4, 1]
same(max(tie), tie[online1.index(max(online1))])
q, y = symbols("q y")
same(((q-y)**2/2).diff(q), q-y)
same(2*g, Rational(9,5))
```
:::

::: example A discounted value and an episode total
In a 5 × 5 grid the agent starts in the bottom-left corner and aims for the top-right corner. Each move costs 1. Trying to cross the boundary leaves the agent where it is. Reaching the goal ends the task. We also stop collecting an episode after 50 moves. This [time limit](https://proceedings.mlr.press/v80/pardo18a.html) only truncates the data, so we still bootstrap from the reached cell unless it is the goal.

With $\gamma=0.95$, a shortest route takes 8 moves. North and east at the start both have optimal action value $v^* = -(1-0.95^8)/(1-0.95)\approx-6.73$. South and west waste one step, giving $-1+0.95v^*\approx-7.40$. Keep the full precision of $v^*$ until the last step. For the learning curve we record the **undiscounted** reward total up to the goal or cutoff. A shortest route scores −8 on that scale.
```check
discount = Rational(19,20)
v_start = -sum(discount**i for i in range(8))
same(v_start, -(1-discount**8)/(1-discount))
rounds(v_start, "-6.73")
rounds(-1+discount*v_start, "-7.40")
same(-1+discount*v_start, -sum(discount**i for i in range(9)))
```
:::

::: compute A Q-network on a small grid
Train a standard DQN for 300 episodes with NumPy. The network has 25 one-hot inputs, 32 ReLU hidden units and 4 outputs. Each step adds a transition to a buffer of capacity 2,000. Once there are 32 entries, draw a minibatch of 32 without replacement at each step. Refresh the target network every 100 environment steps. The comparison run copies after every step, keeping replay in both runs.
```python
import random
import numpy as np

SIZE, START, GOAL, MAX_STEPS, GAMMA = 5, (4, 0), (0, 4), 50, 0.95
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]                  # north, east, south, west


def step(s, a):
    r = min(max(s[0] + MOVES[a][0], 0), SIZE - 1)
    c = min(max(s[1] + MOVES[a][1], 0), SIZE - 1)
    return (r, c), -1.0, (r, c) == GOAL


def encode(s):
    x = np.zeros(SIZE * SIZE)
    x[s[0] * SIZE + s[1]] = 1.0
    return x


class QNetwork:
    def __init__(self, rng, hidden=32):
        self.W1 = np.array([[rng.gauss(0, 0.3) for _ in range(SIZE * SIZE)] for _ in range(hidden)])
        self.b1 = np.zeros(hidden)
        self.W2 = np.array([[rng.gauss(0, 0.3) for _ in range(hidden)] for _ in range(4)])
        self.b2 = np.zeros(4)

    def forward(self, X):
        H = np.maximum(0.0, X @ self.W1.T + self.b1)
        return H, H @ self.W2.T + self.b2

    def copy_from(self, other):
        for name in ("W1", "b1", "W2", "b2"):
            setattr(self, name, getattr(other, name).copy())

    def train_step(self, X, actions, targets, lr):
        H, Q = self.forward(X)
        rows = np.arange(len(actions))
        grad_Q = np.zeros_like(Q)
        grad_Q[rows, actions] = (Q[rows, actions] - targets) / len(actions)  # half squared error
        grad_H = grad_Q @ self.W2 * (H > 0)                  # backpropagate through the ReLU
        self.W2 -= lr * grad_Q.T @ H
        self.b2 -= lr * grad_Q.sum(axis=0)
        self.W1 -= lr * grad_H.T @ X
        self.b1 -= lr * grad_H.sum(axis=0)


def train(sync_every):
    rng = random.Random(10)
    online, target = QNetwork(rng), QNetwork(rng)
    target.copy_from(online)
    assert not np.shares_memory(target.W1, online.W1)
    buffer, steps_done, returns = [], 0, []
    for episode in range(300):
        epsilon = max(0.05, 1.0 - episode / 150)
        s, total = START, 0.0
        for _ in range(MAX_STEPS):
            if rng.random() < epsilon:
                a = rng.randrange(4)
            else:
                a = int(np.argmax(online.forward(encode(s)[None])[1][0]))
            nxt, r, done = step(s, a)
            buffer = (buffer + [(s, a, r, nxt, done)])[-2000:]
            total, s, steps_done = total + r, nxt, steps_done + 1
            if len(buffer) >= 32:
                batch = rng.sample(buffer, 32)
                X = np.array([encode(t[0]) for t in batch])
                X_next = np.array([encode(t[3]) for t in batch])
                not_done = np.array([0.0 if t[4] else 1.0 for t in batch])
                q_next = target.forward(X_next)[1].max(axis=1)
                y = np.array([t[2] for t in batch]) + GAMMA * q_next * not_done
                assert np.all(y[not_done == 0] == -1.0)    # no continuation at the goal
                online.train_step(X, np.array([t[1] for t in batch]), y, lr=0.05)
            if steps_done % sync_every == 0:
                target.copy_from(online)
            if done:
                break
        returns.append(total)
    return online, [round(sum(returns[i:i + 50]) / 50, 1) for i in range(0, 300, 50)]


def greedy_length(network):
    s = START
    for moves in range(1, MAX_STEPS + 1):
        a = int(np.argmax(network.forward(encode(s)[None])[1][0]))
        s, _, done = step(s, a)
        if done:
            return moves
    return None


assert step(START, 2) == (START, -1.0, False)
assert step((0, 3), 1) == (GOAL, -1.0, True)
online, curve = train(sync_every=100)
print("mean undiscounted total per 50-episode block:", curve)
q = online.forward(encode(START)[None])[1][0]
print("Q at the start (north, east, south, west):", [round(float(v), 2) for v in q])
immediate, curve = train(sync_every=1)                      # copy after every step
print("same measure with a copy every step:", curve)
print("greedy moves to goal (100, 1):", greedy_length(online), greedy_length(immediate))
```
```output
mean undiscounted total per 50-episode block: [-34.8, -16.3, -9.6, -8.2, -8.5, -8.5]
Q at the start (north, east, south, west): [-6.67, -6.68, -7.29, -7.24]
same measure with a copy every step: [-35.2, -15.3, -9.5, -8.2, -8.4, -8.5]
greedy moves to goal (100, 1): 8 8
```
:::

Both curves approach −8. Exploration at ε = 0.05 can still waste moves. The network trained with a 100-step delay puts north and east near the optimal −6.73 and both boundary moves near −7.40. Copying every step removes the delay, giving similar totals in this run. With exploration off, each final network reaches the goal in 8 moves. A missing finish within 50 moves would print `None`. One seed cannot establish equivalence, and both runs use replay, so this comparison says nothing about removing replay.

## Elsewhere on this site {#elsewhere}

[AI Module 2](../ai/module_02_EN.html) builds and trains small neural networks by backpropagation, and its labs use PyTorch, in which this example could be rewritten for larger problems. [Module 6](module_06_EN.html#bias) of this series shows the maximisation bias that double DQN can reduce.

## Exercises {#exercises}

:::: exercise Two targets {#ex-8-1} ★
A transition earns $r=2$, $\gamma=0.5$, and at the next state the online network gives $(3,7)$ and the target network $(6,4)$. Compute the DQN and double-DQN targets.
::: solution
DQN: $2+0.5\times6=5$. Double DQN: the online network chooses the second action, worth 4 to the target network, so $2+0.5\times4=4$.
```check
online, target = [3, 7], [6, 4]
same(2 + Rational(1, 2)*max(target), 5)
same(2 + Rational(1, 2)*target[online.index(max(online))], 4)
```
:::
::::

:::: exercise How often a transition is replayed {#ex-8-2} ★★
Assume the buffer is already full, holds the latest 2,000 transitions and receives one new transition per step. After insertion draw a fresh uniform sample of 32 distinct entries at each step, independently across steps. Training continues through the new transition's whole lifetime. How many times is it used on average? What is the chance it is never used?
::: solution
A transition is eligible for 2,000 draws, each with inclusion probability $32/2000$. Its expected count is $2000\times32/2000=32$. Its probability of never being drawn is $(1-32/2000)^{2000}\approx 9.78\times10^{-15}$. Entries during warm-up or near the end of training can have different counts.
```check
same(2000*Rational(32, 2000), 32)
p_never = (1 - Rational(32, 2000))**2000
holds(p_never < Rational(1, 10**13))
rounds(N(p_never), "9.78e-15")
```
:::
::::

:::: exercise Refreshes as sweeps {#ex-8-3} ★★★
A single state loops back to itself with reward 1 and $\gamma=0.9$, and $Q$ is one number $\theta$. Between refreshes, training drives $\theta$ to the target $1+0.9\,\theta^-$. Starting from $\theta^-=0$, find $\theta$ after each of the first three refreshes, and the value it approaches.
::: solution
Each refresh sets $\theta^-$ to the trained $\theta$, so $\theta_{k+1}=1+0.9\,\theta_k$: 1, 1.9, 2.71. This is value iteration on one state. It approaches the fixed point $\theta=1+0.9\theta$, that is $\theta=10$, the true value $1/(1-0.9)$, with the error shrinking by $\gamma$ per refresh.
```check
t = [0]
for k in range(3):
    t.append(1 + Rational(9, 10)*t[-1])
same(t[1:], [1, Rational(19, 10), Rational(271, 100)])
th = symbols('th')
same(solve(Eq(th, 1 + Rational(9, 10)*th), th), [10])
```
:::
::::

## Check yourself {#quiz}

```quiz
? Why does DQN train on transitions drawn from a replay buffer?
- [x] To reduce dependence between successive training examples and reuse experience
- [ ] To make the policy on-policy
- [ ] Because the network cannot process one transition at a time
> Random minibatches from many episodes are closer to independent samples.

? In standard DQN, what does the target network keep fixed between refreshes?
- [ ] The policy used for exploration
- [x] The weights used to compute the targets
- [ ] The learning rate
> Its weights stay frozen, so the same transition has the same standard DQN target between copies.

? How does double DQN form its target?
- [ ] It averages the online and target networks
- [x] The online network chooses the next action and the target network values it
- [ ] It uses two replay buffers
> Separating choice from evaluation can reduce maximisation bias.
```
