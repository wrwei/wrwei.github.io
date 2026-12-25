---
title: Deep Q-networks
part: 3
minutes: 85
needs: Modules 6 and 7; neural networks and backpropagation
lead: Learn Q-values with a neural network, and keep its training stable with replay and a target network.
goals:
  - Write the DQN loss, and explain experience replay and the target network
  - Explain how double DQN reduces the overestimation of Module 6
  - Train a small Q-network and compare its values with the exact ones
---

## The DQN loss {#loss}

A **deep Q-network** (DQN) replaces Q-learning's table with a neural network $Q(s,a;\theta)$ that takes a state and outputs one value per action, as in the networks of [AI Module 2](../ai/module_02_EN.html). It is trained by regression towards Q-learning's target. For a transition $(s,a,r,s')$, the target is
$$
y=r+\gamma\max_{a'}Q(s',a';\theta^-),
$$
or $y=r$ if $s'$ is terminal, and the loss is the squared error $\big(y-Q(s,a;\theta)\big)^2$, averaged over a minibatch. As in Module 7, the target is treated as fixed when differentiating: the update is a semi-gradient. Many implementations use the **Huber loss**, which is quadratic for small errors and linear for large ones, so that a few large errors cannot dominate an update. The weights $\theta^-$ in the target are explained below.

DQN combines all three parts of the deadly triad of [Module 7](module_07_EN.html#divergence): a function approximator, bootstrapping, and off-policy data. Two devices made it stable enough to learn dozens of Atari games from pixels in 2015.

## Replay and the target network {#stability}

**Experience replay** stores each transition in a buffer and trains on random minibatches drawn from it. Consecutive steps of one episode are strongly correlated, and gradient descent behaves better on samples closer to independent; replay breaks the correlation. It also reuses each transition many times, which matters when experience is expensive. Replayed transitions were collected by older, more exploratory policies, so the data are off-policy; Q-learning's target is valid for such data ([Module 6](module_06_EN.html#updates)).

The **target network** is a copy, with weights $\theta^-$, of the network being trained, which is called the **online network**; $\theta^-$ is refreshed from $\theta$ only every $C$ steps. Without it the target moves with every update, since raising $Q(s,a;\theta)$ also tends to raise $Q(s',a';\theta)$ in nearby states, and the network chases its own predictions. With it, the network works on a fixed regression problem between refreshes. Each refresh then acts like one sweep of value iteration (Exercise 8.3), but with function approximation the sweep is only approximate and need not converge: in the two-state example of Module 7, each refresh multiplies the weight by $2\gamma$.

Exploration is ε-greedy, with ε lowered from 1 to a small value over the first part of training.

## Double DQN {#double}

DQN's target takes a maximum over noisy estimates, so it inherits the maximisation bias of [Module 6](module_06_EN.html#bias), and the overestimates are copied backwards by bootstrapping. **Double DQN** applies the idea of double Q-learning with the two networks DQN already has. The online network chooses the next action and the target network values it:
$$
y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\ \theta^-\big).
$$
An action that looks best only because of the online network's noise is then valued by a network whose noise is partly different, since $\theta^-$ is an older copy of $\theta$.

::: example Three targets, two ways
With $\gamma=0.9$, take three transitions. The first earns $-1$ and reaches a state where the online network gives $(2,5,3)$ and the target network $(4,1,3)$. DQN's target is $-1+0.9\times4=2.6$. Double DQN lets the online network choose the second action and values it with the target network: $-1+0.9\times1=-0.1$. The second transition ends the episode with reward 0, so both targets are 0. The third earns 1 and reaches a state where the online network gives $(1,1.5)$ and the target network $(1.2,1.4)$. Both methods pick the second action, and both targets are $1+0.9\times1.4=2.26$. Double DQN lowers a target only where the two networks disagree about the best next action.
```check
g = Rational(9, 10)
online1, target1 = [2, 5, 3], [4, 1, 3]
same(-1 + g*max(target1), Rational(26, 10))
same(-1 + g*target1[online1.index(max(online1))], -Rational(1, 10))
online3, target3 = [1, Rational(3, 2)], [Rational(6, 5), Rational(7, 5)]
same(1 + g*max(target3), 1 + g*target3[online3.index(max(online3))])
same(1 + g*Rational(7, 5), Rational(226, 100))
```
:::

::: compute A Q-network on a small grid
A 5 × 5 grid has its start in the bottom-left corner and its goal in the top-right corner. Every move costs 1, moving into an edge leaves the agent where it is, and an episode ends at the goal or after 50 moves. The 50-move limit is not a terminal state, so targets still bootstrap there. The network has 25 inputs, one per cell, 32 ReLU units and 4 outputs, and is trained with NumPy for 300 episodes with a replay buffer of 2,000 transitions, minibatches of 32 and a target network refreshed every 100 steps. With $\gamma=0.95$ the best route takes 8 moves, so the optimal value of the start is $-(1-0.95^8)/(1-0.95)\approx-6.73$, and a move into the edge is worth $-1+0.95\times(-6.73)\approx-7.40$.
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
        grad_Q[rows, actions] = (Q[rows, actions] - targets) / len(actions)
        grad_H = grad_Q @ self.W2 * (H > 0)                  # backpropagate through the ReLU
        self.W2 -= lr * grad_Q.T @ H
        self.b2 -= lr * grad_Q.sum(axis=0)
        self.W1 -= lr * grad_H.T @ X
        self.b1 -= lr * grad_H.sum(axis=0)


def train(sync_every):
    rng = random.Random(10)
    online, target = QNetwork(rng), QNetwork(rng)
    target.copy_from(online)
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
                online.train_step(X, np.array([t[1] for t in batch]), y, lr=0.05)
            if steps_done % sync_every == 0:
                target.copy_from(online)
            if done:
                break
        returns.append(total)
    return online, [round(sum(returns[i:i + 50]) / 50, 1) for i in range(0, 300, 50)]


online, curve = train(sync_every=100)
print("average return per 50 episodes:", curve)
q = online.forward(encode(START)[None])[1][0]
print("Q at the start (north, east, south, west):", [round(float(v), 2) for v in q])
_, curve = train(sync_every=1)                              # the targets move with every update
print("the same without a target network:", curve)
```
```output
average return per 50 episodes: [-34.8, -16.3, -9.6, -8.2, -8.5, -8.5]
Q at the start (north, east, south, west): [-6.67, -6.68, -7.29, -7.24]
the same without a target network: [-35.2, -15.3, -9.5, -8.2, -8.4, -8.5]
```
:::

The returns climb towards $-8$, the best possible, and stay a little below it because ε stays at 0.05. The network's values at the start are close to the exact ones: north and east, both on a shortest route, near $-6.73$, and the two moves into an edge near $-7.40$. Refreshing the target network after every step, which amounts to having none, learns just as well on a problem this small. Replay and target networks earn their place on large problems, where the network generalises across many states and the values change a great deal during training.

## Elsewhere on this site {#elsewhere}

[AI Module 2](../ai/module_02_EN.html) builds and trains small neural networks by backpropagation, and its labs use PyTorch, in which this example could be rewritten for larger problems. [Module 6](module_06_EN.html#bias) of this series shows the maximisation bias that double DQN reduces.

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
The buffer holds the last 2,000 transitions, and each step trains on 32 drawn at random. How many times is a transition used, on average, before it leaves the buffer? How likely is it never to be used?
::: solution
A transition stays for 2,000 steps, and at each step it is drawn with probability $32/2000$. On average it is used $2000\times32/2000=32$ times. It is never used with probability $(1-32/2000)^{2000}\approx e^{-32}\approx10^{-14}$.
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
- [x] To break the correlation between consecutive steps and to reuse each transition many times
- [ ] To make the policy on-policy
- [ ] Because the network cannot process one transition at a time
> Random minibatches from many episodes are closer to independent samples.

? What does the target network keep fixed between refreshes?
- [ ] The policy used for exploration
- [x] The weights used to compute the targets
- [ ] The learning rate
> Without it, every update would move the targets it is trying to reach.

? How does double DQN form its target?
- [ ] It averages the online and target networks
- [x] The online network chooses the next action and the target network values it
- [ ] It uses two replay buffers
> Separating choice from evaluation reduces the maximisation bias.
```
