---
title: 深度 Q 网络
part: 3
minutes: 85
needs: 模块 6 和 7；神经网络与反向传播
lead: 用神经网络学习 Q 值，考察回放和目标网络如何帮助稳定训练。
goals:
  - 写出 DQN 的损失，并解释经验回放和目标网络
  - 解释双 DQN 可以怎样减轻模块 6 中的高估
  - 训练一个小型 Q 网络，并把它的价值与精确值比较
---

## DQN 的损失 {#loss}

**深度 Q 网络**（deep Q-network，DQN）用一个神经网络 $Q(s,a;\theta)$ 代替 Q 学习的表格。它接收一个状态，为每个动作输出一个价值，就像 [AI 系列模块 2](../ai/module_02_ZH.html) 中的网络那样。训练它的方法是向 Q 学习的目标做回归。对一个转移 $(s,a,r,s')$，目标为
$$
y=r+\gamma\max_{a'}Q(s',a';\theta^-),
$$
若 $s'$ 是终止状态，则 $y=r$。实验中对小批量内的 $\tfrac12\big(y-Q(s,a;\theta)\big)^2$ 求平均。因子 $1/2$ 抵消求导产生的 2，所以在取平均前，损失对所选动作输出的导数为 $Q(s,a;\theta)-y$。和模块 7 一样，求导时固定目标。若目标来自单独冻结的 $\theta^-$，这就是普通的回归梯度。若用当前权重重新计算目标，却仍忽略目标的导数，得到的就是半梯度。

另一种选择是 **Huber 损失**。误差小时，损失是二次函数。误差大时，损失随误差绝对值线性增长。损失对残差的导数有界，但若网络输出对权重很敏感，一个样本仍可能产生很大的权重梯度。

DQN 具备[致命三要素](module_07_ZH.html#divergence)。它使用函数近似、自举和异策略数据。[2015 年的 DQN 研究](https://storage.googleapis.com/deepmind-media/dqn/DQNNaturePaper.pdf) 使用下面两种机制，训练智能体从像素中学习玩 Atari 游戏。两者都不能保证稳定性。

## 经验回放与目标网络 {#stability}

**经验回放**（experience replay）把转移存入缓冲区，再随机抽取小批量。相邻两步往往很相似。跨回合抽样可以减弱这种相关性，也能让一个转移参与多次更新。不过，抽到的样本仍可能来自同一条轨迹，也有转移可能一次都没被抽到。缓冲区可以混合不同行为策略收集的数据。只要环境对每个状态–动作对的响应分布不变，[单步 Q 学习目标](module_06_ZH.html#updates) 就能使用这些转移。回放无法提供缺失动作的结果。

**目标网络**（target network）是正在训练的**在线网络**（online network）的副本。每隔 $C$ 步，把 $\theta$ 复制到 $\theta^-$。两次复制之间，即使缓冲区发生变化，标准 DQN 对某个给定转移的目标仍然固定。没有这种延迟时，改变一个预测就可能通过共享权重立即改变下一次更新的目标。

若用表格表示价值，且每次复制前都精确拟合各个目标的期望，每次刷新就实现了价值迭代的一次扫描（[练习 8.3](#ex-8-3)）。用部分数据拟合网络时，即使回归拟合得完全准确，也未必收敛。在[两状态例子](module_07_ZH.html#divergence)中，只回放第一个转移，把目标权重固定为 $w^-$。回归目标为 $2\gamma w^-$。精确拟合得到 $w=2\gamma w^-$，所以每次刷新都把权重乘以 $2\gamma$。取 $\gamma=0.9$ 时，这个因子就是 1.8。

下面采用常见的 ε-贪心探索方案，在训练前期把 ε 从 1 降至一个较小的正数。

## 双 DQN {#double}

对带噪声的下一状态动作价值估计取最大值，可能导致[模块 6 中的向上偏差](module_06_ZH.html#bias)。自举又会把高估传回先前的状态。**双 DQN**（double DQN）利用 DQN 已有的两个网络，把选择和评估分开。若下一状态尚未终止，在线网络选择下一动作，目标网络评估它的价值。
$$
y=r+\gamma\,Q\big(s',\arg\max_{a'}Q(s',a';\theta);\ \theta^-\big).
$$
到达终止状态时，两种方法都取 $y=r$。在两次刷新之间，若在线网络改变选择，即使给定同一个转移，双 DQN 的目标也可能变化。刚复制完时两个网络一致，两种方法的目标相同。之后两个网络的误差仍可能相关。[Van Hasselt、Guez 和 Silver](https://arxiv.org/abs/1509.06461) 展示了分开这两种角色如何减轻高估。

::: example 三个目标，两种求法
取 $\gamma=0.9$，考虑三个转移。第一个得到 $-1$，到达的状态中在线网络给出 $(2,5,3)$，目标网络给出 $(4,1,3)$。DQN 的目标为 $-1+0.9\times4=2.6$。双 DQN 让在线网络选出第二个动作，再用目标网络评估它的价值：$-1+0.9\times1=-0.1$。第二个转移以奖励 0 结束回合，所以两个目标都是 0。第三个得到 1，到达的状态中在线网络给出 $(1,1.5)$，目标网络给出 $(1.2,1.4)$。两种方法都选第二个动作，两个目标都是 $1+0.9\times1.4=2.26$。固定这两个网络并取 $\gamma>0$，当且仅当所选动作在目标网络中的价值低于最大值时，双 DQN 的目标才严格更低。若所选动作与最大值并列，目标就相同。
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

::: example 折扣价值与回合奖励总和
在一个 5 × 5 的网格中，智能体从左下角出发，目标在右上角。每步代价为 1，试图越界时留在原地。到达目标时任务终止。采集数据时，走完 50 步也会停止这个回合。这个[时间上限](https://proceedings.mlr.press/v80/pardo18a.html) 只截断采样。因此，除非恰好到达目标，否则仍从最后到达的格子自举。

取 $\gamma=0.95$，最短路线需要 8 步。在起点向北和向东的最优动作价值都是 $v^* = -(1-0.95^8)/(1-0.95)\approx-6.73$。向南和向西都会浪费一步，价值为 $-1+0.95v^*\approx-7.40$。代入 $v^*$ 时要保留完整精度，最后再四舍五入。画学习曲线时，统计到达目标或截断采样前**未经折扣**的奖励总和。按这个口径，最短路线得 −8。
```check
discount = Rational(19,20)
v_start = -sum(discount**i for i in range(8))
same(v_start, -(1-discount**8)/(1-discount))
rounds(v_start, "-6.73")
rounds(-1+discount*v_start, "-7.40")
same(-1+discount*v_start, -sum(discount**i for i in range(9)))
```
:::

::: compute 小网格上的 Q 网络
用 NumPy 训练标准 DQN，共 300 个回合。网络采用 25 维独热输入，隐藏层有 32 个 ReLU 单元，输出层有 4 个单元。每步向容量为 2,000 的缓冲区加入一个转移。存满 32 条后，每步从中无放回地随机抽取 32 条组成小批量。每与环境交互 100 步刷新一次目标网络。对照实验改成每步复制，两次实验都使用回放。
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

两条曲线都接近 −8。ε = 0.05 时，探索仍可能浪费步数。使用 100 步延迟训练的网络把向北、向东的价值估为接近最优值 −6.73，把两个越界动作的价值估为接近 −7.40。每步都复制就消除了延迟，本次运行的奖励总和与前者相近。关闭探索后，两个训练好的网络都用 8 步到达目标。如果在 50 步内没有到达，程序会打印 `None`。仅凭一个随机种子无法证明两者等效。两次实验都使用了回放，也无法据此判断去掉回放的影响。

## 本站相关内容 {#elsewhere}

[AI 系列模块 2](../ai/module_02_ZH.html) 构建小型神经网络，并用反向传播训练它们；它的实验使用 PyTorch，可以用 PyTorch 改写这个例子，以处理更大的问题。本系列的[模块 6](module_06_ZH.html#bias) 展示了双 DQN 试图减轻的最大化偏差。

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
假设缓冲区已经存满，始终保留最近 2,000 个转移，每步加入一个新转移。每次加入后，等概率地无放回抽取 32 条，不同步之间独立抽样。训练持续到该新转移被移出缓冲区为止。它平均会被使用多少次？一次都没被使用的概率是多少？
::: solution
一个转移有 2,000 次被抽取的机会，每次入选概率为 $32/2000$。期望使用次数为 $2000\times32/2000=32$。一次也没被抽到的概率为 $(1-32/2000)^{2000}\approx 9.78\times10^{-15}$。缓冲区尚未存满或训练快结束时加入的转移，使用次数的期望可能不同。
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
- [x] 为了减弱相邻训练样本的相关性，并重复利用经验
- [ ] 为了让策略成为同策略的
- [ ] 因为网络无法一次处理一个转移
> 来自许多回合的随机小批量更接近独立样本。

? 在标准 DQN 中，两次刷新之间目标网络保持什么不变？
- [ ] 用于探索的策略
- [x] 用来计算目标的权重
- [ ] 学习率
> 目标网络的权重保持不变，因此在两次复制之间，同一个转移的标准 DQN 目标也保持不变。

? 双 DQN 如何构造它的目标？
- [ ] 它对在线网络和目标网络求平均
- [x] 在线网络选择下一个动作，目标网络评估它的价值
- [ ] 它使用两个回放缓冲区
> 把选择与评估分开，可以减轻最大化偏差。
```
