---
title: 深度 Q 网络
part: 3
minutes: 85
needs: 模块 6 和 7；神经网络与反向传播
lead: 用神经网络学习 Q 值，并用回放和目标网络让训练保持稳定。
goals:
  - 写出 DQN 的损失，并解释经验回放和目标网络
  - 解释双 DQN 如何减少模块 6 中的高估
  - 训练一个小型 Q 网络，并把它的价值与精确值比较
---

## DQN 的损失 {#loss}

**深度 Q 网络**（deep Q-network，DQN）用一个神经网络 $Q(s,a;\theta)$ 代替 Q 学习的表格。它接收一个状态，为每个动作输出一个价值，就像 [AI 系列模块 2](../ai/module_02_ZH.html) 中的网络那样。训练它的方法是向 Q 学习的目标做回归。对一个转移 $(s,a,r,s')$，目标为
$$
y=r+\gamma\max_{a'}Q(s',a';\theta^-),
$$
如果 $s'$ 是终止状态，则 $y=r$。损失是平方误差 $\big(y-Q(s,a;\theta)\big)^2$ 在一个小批量上的平均。和模块 7 一样，求导时把目标当作固定的：这个更新是半梯度更新。许多实现使用 **Huber 损失**，它对小误差是二次的，对大误差是线性的，这样少数几个大误差就无法主导一次更新。目标中的权重 $\theta^-$ 将在下文解释。

DQN 把[模块 7](module_07_ZH.html#divergence) 中致命三要素的三个部分全都结合在一起：函数近似器、自举和异策略数据。2015 年，两个技巧让它足够稳定，能从像素中学会几十个 Atari 游戏。

## 经验回放与目标网络 {#stability}

**经验回放**（experience replay）把每个转移存入一个缓冲区，并在从中随机抽取的小批量上训练。同一个回合中相邻的步强烈相关，而梯度下降在更接近独立的样本上表现更好；回放打破了这种相关性。回放还把每个转移重复使用许多次，这在经验代价高昂时很重要。被回放的转移是由较旧的、探索更多的策略收集的，所以这些数据是异策略的；Q 学习的目标适用于这样的数据（[模块 6](module_06_ZH.html#updates)）。

**目标网络**（target network）是正在训练的网络的一个副本，权重为 $\theta^-$；正在训练的网络称为**在线网络**（online network）。$\theta^-$ 每隔 $C$ 步才从 $\theta$ 刷新一次。没有目标网络时，目标随每次更新而移动，因为提高 $Q(s,a;\theta)$ 往往也会提高相邻状态中的 $Q(s',a';\theta)$，网络就在追逐自己的预测。有了目标网络，在两次刷新之间，网络面对的是一个固定的回归问题。这样，每次刷新就像价值迭代的一次扫描（练习 8.3），但在函数近似下，这种扫描只是近似的，不一定收敛：在模块 7 的两状态例子中，每次刷新都把权重乘以 $2\gamma$。

探索采用 ε-贪心，在训练的前一段时间里，ε 从 1 降到一个较小的值。

## 双 DQN {#double}

DQN 的目标对带噪声的估计取最大值，所以它继承了[模块 6](module_06_ZH.html#bias) 中的最大化偏差，而自举又会把这些高估向后复制。**双 DQN**（double DQN）用 DQN 已有的两个网络来实现双 Q 学习的思想。在线网络选择下一个动作，目标网络评估它的价值：
$$
y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\ \theta^-\big).
$$
这样，一个仅仅因为在线网络的噪声才显得最好的动作，会由另一个网络来评估价值，而这个网络的噪声有一部分不同，因为 $\theta^-$ 是 $\theta$ 的一个较旧的副本。

::: example 三个目标，两种求法
取 $\gamma=0.9$，考虑三个转移。第一个得到 $-1$，到达的状态中在线网络给出 $(2,5,3)$，目标网络给出 $(4,1,3)$。DQN 的目标为 $-1+0.9\times4=2.6$。双 DQN 让在线网络选出第二个动作，再用目标网络评估它的价值：$-1+0.9\times1=-0.1$。第二个转移以奖励 0 结束回合，所以两个目标都是 0。第三个得到 1，到达的状态中在线网络给出 $(1,1.5)$，目标网络给出 $(1.2,1.4)$。两种方法都选第二个动作，两个目标都是 $1+0.9\times1.4=2.26$。只有当两个网络对最好的下一个动作看法不一致时，双 DQN 才会降低目标。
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

::: compute 小网格上的 Q 网络
一个 5 × 5 的网格，起点在左下角，目标在右上角。每次移动的代价为 1，撞向边缘会让智能体留在原地，回合在到达目标时或 50 次移动之后结束。50 次移动的上限不是终止状态，所以在那里目标值仍然要自举。网络有 25 个输入（每个格子一个）、32 个 ReLU 单元和 4 个输出，用 NumPy 训练 300 个回合；回放缓冲区容纳 2,000 个转移，每个小批量 32 个转移，目标网络每 100 步刷新一次。取 $\gamma=0.95$，最好的路线需要 8 次移动，所以起点的最优价值为 $-(1-0.95^8)/(1-0.95)\approx-6.73$，而撞向边缘的一次移动价值为 $-1+0.95\times(-6.73)\approx-7.40$。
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

回报逐步升向最好的可能值 $-8$，但一直略低于它，因为 ε 保持在 0.05。网络在起点给出的价值接近精确值：向北和向东都在最短路线上，接近 $-6.73$；两个撞向边缘的移动接近 $-7.40$。每一步之后都刷新目标网络，相当于没有目标网络，在这么小的问题上也学得一样好。经验回放和目标网络要在大问题上才显出用处，在那里网络要在许多状态之间泛化，价值在训练中也会变化很大。

## 本站相关内容 {#elsewhere}

[AI 系列模块 2](../ai/module_02_ZH.html) 构建小型神经网络，并用反向传播训练它们；它的实验使用 PyTorch，可以用 PyTorch 改写这个例子，以处理更大的问题。本系列的[模块 6](module_06_ZH.html#bias) 展示了双 DQN 所减少的最大化偏差。

## 练习 {#exercises}

:::: exercise 两个目标 {#ex-8-1} ★
一个转移得到 $r=2$，$\gamma=0.5$，在下一个状态，在线网络给出 $(3,7)$，目标网络给出 $(6,4)$。计算 DQN 的目标和双 DQN 的目标。
::: solution
DQN：$2+0.5\times6=5$。双 DQN：在线网络选择第二个动作，目标网络给它的价值是 4，所以目标为 $2+0.5\times4=4$。
```check
online, target = [3, 7], [6, 4]
same(2 + Rational(1, 2)*max(target), 5)
same(2 + Rational(1, 2)*target[online.index(max(online))], 4)
```
:::
::::

:::: exercise 一个转移被回放多少次 {#ex-8-2} ★★
缓冲区保存最近的 2,000 个转移，每一步在随机抽取的 32 个转移上训练。一个转移在离开缓冲区之前平均被使用多少次？它从未被使用的概率有多大？
::: solution
一个转移在缓冲区中停留 2,000 步，每一步被抽中的概率为 $32/2000$。平均而言，它被使用 $2000\times32/2000=32$ 次。它从未被使用的概率为 $(1-32/2000)^{2000}\approx e^{-32}\approx10^{-14}$。
```check
same(2000*Rational(32, 2000), 32)
p_never = (1 - Rational(32, 2000))**2000
holds(p_never < Rational(1, 10**13))
rounds(N(p_never), "9.78e-15")
```
:::
::::

:::: exercise 把刷新看作扫描 {#ex-8-3} ★★★
只有一个状态，它以奖励 1 回到自身，$\gamma=0.9$，$Q$ 是一个数 $\theta$。在两次刷新之间，训练把 $\theta$ 推到目标 $1+0.9\,\theta^-$。从 $\theta^-=0$ 出发，求前三次刷新各自之后的 $\theta$，以及它趋近的值。
::: solution
每次刷新都把 $\theta^-$ 设为训练好的 $\theta$，所以 $\theta_{k+1}=1+0.9\,\theta_k$：依次为 1、1.9 和 2.71。这就是单个状态上的价值迭代。它趋近不动点 $\theta=1+0.9\theta$，即 $\theta=10$，也就是真实价值 $1/(1-0.9)$，误差每次刷新缩小为原来的 $\gamma$ 倍。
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

## 自测 {#quiz}

```quiz
? 为什么 DQN 在从回放缓冲区中抽取的转移上训练？
- [x] 为了打破相邻步之间的相关性，并把每个转移重复使用许多次
- [ ] 为了让策略成为同策略的
- [ ] 因为网络无法一次处理一个转移
> 来自许多回合的随机小批量更接近独立样本。

? 在两次刷新之间，目标网络保持什么不变？
- [ ] 用于探索的策略
- [x] 用来计算目标的权重
- [ ] 学习率
> 没有它，每次更新都会移动它试图达到的目标。

? 双 DQN 如何构造它的目标？
- [ ] 它对在线网络和目标网络求平均
- [x] 在线网络选择下一个动作，目标网络评估它的价值
- [ ] 它使用两个回放缓冲区
> 把选择与评估分开，可以减少最大化偏差。
```
