---
title: 用模型做规划：从 Dyna 到树搜索
part: 4
minutes: 85
needs: 模块 1 和 6
lead: 用一个环境模型（学习得到的或给定的）提前做规划，从 Dyna 一直到 AlphaZero 背后的树搜索。
goals:
  - 用 Dyna-Q 把真实经验和模拟经验结合起来
  - 运行采用 UCT 选择的蒙特卡洛树搜索
  - 描述 AlphaZero 如何把树搜索与策略–价值网络结合起来
---

## 用学到的模型做规划 {#dyna}

从模块 4 开始，每种方法都只从真实经验中学习：每个转移只使用一次，或者像 DQN 和 PPO 那样，按记录时的原样重复使用。环境的**模型**（model）预测一个动作会产生什么结果：由 $(s,a)$ 给出下一个状态和奖励。有了模型，智能体就可以**规划**（plan）：生成模拟经验，并把它当作真实经验来学习。模块 3 中的动态规划用一个完美的模型做规划；**基于模型的**（model-based）方法还要从经验中学习这个模型。

**Dyna-Q** 是最简单的组合。每走真实的一步之后，它做三件事：用这个真实的转移做一次 Q 学习更新；更新模型，这里只是记录 $(s,a)$ 的结果；再做 $n$ 次**规划更新**（planning update），每次都是在模型回放的一个转移上做的 Q 学习更新，这个转移对应的状态–动作对 $(s,a)$ 是从已经尝试过的状态–动作对中随机选出的。和模块 8 中 DQN 的回放缓冲区一样，真实经验被使用了许多次。如果环境发生变化，存储的模型就会过时；一种补救办法是给很久没有尝试过的状态–动作对一个小的奖励加成。

::: compute 迷宫上的 Dyna-Q
一个 6 × 9 的迷宫有几堵墙，起点在左侧，目标在右上角。到达目标得到 1，其他每一步得到 0，取 $\gamma=0.95$，$\varepsilon=0.1$，$\alpha=0.1$。以每步 0 次规划更新（即普通的 Q 学习）、5 次和 50 次分别运行 Dyna-Q 30 个回合，并对 10 次设定了随机种子的运行求每个回合步数的平均值。
```python
import random

ROWS, COLS = 6, 9
START, GOAL = (2, 0), (0, 8)
WALLS = {(1, 2), (2, 2), (3, 2), (4, 5), (0, 7), (1, 7), (2, 7)}
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]


def step(s, a):
    r, c = s[0] + MOVES[a][0], s[1] + MOVES[a][1]
    if not (0 <= r < ROWS and 0 <= c < COLS) or (r, c) in WALLS:
        r, c = s                                         # blocked: stay put
    return (r, c), (1.0 if (r, c) == GOAL else 0.0)


def greedy(Q, s, rng):
    best = max(Q[s])
    return rng.choice([a for a in range(4) if Q[s][a] == best])


def dyna_q(planning, episodes, rng, alpha=0.1, gamma=0.95, epsilon=0.1):
    Q = {(r, c): [0.0] * 4 for r in range(ROWS) for c in range(COLS)}
    model, lengths = {}, []
    for _ in range(episodes):
        s, steps = START, 0
        while s != GOAL:
            a = rng.randrange(4) if rng.random() < epsilon else greedy(Q, s, rng)
            nxt, r = step(s, a)
            Q[s][a] += alpha * (r + gamma * (0.0 if nxt == GOAL else max(Q[nxt])) - Q[s][a])
            model[(s, a)] = (nxt, r)                     # remember what this action did
            pairs = list(model)
            for _ in range(planning):                    # replay remembered transitions
                ps, pa = pairs[rng.randrange(len(pairs))]
                pn, pr = model[(ps, pa)]
                Q[ps][pa] += alpha * (pr + gamma * (0.0 if pn == GOAL else max(Q[pn])) - Q[ps][pa])
            s, steps = nxt, steps + 1
        lengths.append(steps)
    return lengths


for planning in (0, 5, 50):
    rng = random.Random(13)
    runs = [dyna_q(planning, 30, rng) for _ in range(10)]
    mean = [sum(r[i] for r in runs) / len(runs) for i in range(30)]
    print(f"{planning:2d} planning updates: steps in episodes 1, 2, 3, 5, 10 and 30:",
          [round(mean[i]) for i in (0, 1, 2, 4, 9, 29)])
```
```output
 0 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [955, 673, 482, 408, 97, 20]
 5 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [504, 146, 70, 25, 17, 17]
50 planning updates: steps in episodes 1, 2, 3, 5, 10 and 30: [714, 37, 18, 17, 16, 18]
```
:::

对每种方法来说，第一个回合都是随机游走，因为还没有见到任何奖励，所有价值都是 0。一旦到达过目标，规划就会通过记住的转移把目标的价值向后传播：每步做 50 次规划更新时，第二个回合只需 37 步，而不是 673 步；从第三个回合起约为 17 步，在最短路线为 14 次移动的迷宫上，这已经是 ε-贪心探索所允许的最少步数。普通的 Q 学习大约需要 30 个回合才能接近到这个程度。

## 蒙特卡洛树搜索 {#mcts}

当模型是给定的（比如游戏规则）时，智能体可以在决策时做规划：每走一步之前，从当前状态向前搜索。**蒙特卡洛树搜索**（Monte Carlo tree search，MCTS）每次做一次模拟，逐步生长出一棵局面树。每次模拟有四步：

1. **选择**（selection）。从根节点出发，反复移到 **UCT** 得分 $W/N+c\sqrt{\ln N_{\rm parent}/N}$ 最大的子节点，其中 $N$ 是这个子节点的访问次数，$W$ 是其中以走这步棋的一方获胜而告终的次数。每个节点都是一个以其各种走法为臂的老虎机，UCT 就是[模块 1](module_01_ZH.html#regret) 的 UCB 规则。
2. **扩展**（expansion）。到达一个还有未尝试走法的局面时，把这种走法通向的局面加入树中。
3. **推演**（rollout）。从那里开始随机走棋，直到对局结束。
4. **回传**（backup）。把结果计入路径上每个节点的访问次数和获胜次数，每个节点都从走到那里的一方的角度计算。

经过许多次模拟之后，走访问次数最多的那种走法。树在有希望的地方生长，那里的估计也变得可靠；而弱的走法只被访问到足以确认它们弱的程度。

::: example 选择子节点
一个节点被访问了 30 次。它的三个子节点分别在 10 次访问中赢了 6 次、在 15 次访问中赢了 9 次、在 5 次访问中赢了 1 次。取 $c=\sqrt2$，它们的得分为 $0.6+\sqrt2\sqrt{\ln30/10}\approx1.425$、$0.6+\sqrt2\sqrt{\ln30/15}\approx1.273$ 和 $0.2+\sqrt2\sqrt{\ln30/5}\approx1.366$。第一个子节点被选中：它的平均值和第二个相同，但访问次数更少。
```check
c = sqrt(2)
uct = [Rational(w, n) + c*sqrt(log(30)/n) for w, n in ((6, 10), (9, 15), (1, 5))]
rounds(uct[0], "1.425")
rounds(uct[1], "1.273")
rounds(uct[2], "1.366")
holds(uct[0] > uct[2] and uct[2] > uct[1])
```
:::

::: compute Nim 游戏的树搜索
在这个 Nim 游戏中，两名玩家轮流从一堆物品中取走 1、2 或 3 个，取走最后一个物品的一方获胜。从一堆 10 个物品开始，用随机推演运行 MCTS，并对每种第一步走法，打印它的访问次数，以及其中获胜所占的比例。
```python
import math
import random


def moves(pile):
    return [m for m in (1, 2, 3) if m <= pile]


def mcts(pile, simulations, rng, c=math.sqrt(2)):
    visits, wins, node_visits = {}, {}, {}

    def rollout(p, to_move):                     # random play; returns the winner (0 or 1)
        while True:
            p -= rng.choice(moves(p))
            if p == 0:
                return to_move
            to_move = 1 - to_move

    for _ in range(simulations):
        p, player, path = pile, 0, []
        while True:
            untried = [m for m in moves(p) if (p, m) not in visits]
            if untried:                              # expansion, then a rollout
                m = rng.choice(untried)
                visits[(p, m)], wins[(p, m)] = 0, 0
                path.append((p, m, player))
                p -= m
                winner = player if p == 0 else rollout(p, 1 - player)
                break
            total = node_visits[p]                   # selection by UCT
            m = max(moves(p), key=lambda m: wins[(p, m)] / visits[(p, m)]
                    + c * math.sqrt(math.log(total) / visits[(p, m)]))
            path.append((p, m, player))
            p -= m
            if p == 0:
                winner = player
                break
            player = 1 - player
        for q, m, mover in path:                     # backup
            visits[(q, m)] += 1
            node_visits[q] = node_visits.get(q, 0) + 1
            wins[(q, m)] += winner == mover
    return {m: (visits[(pile, m)], round(wins[(pile, m)] / visits[(pile, m)], 2)) for m in moves(pile)}


rng = random.Random(14)
for simulations in (200, 2000):
    print(f"{simulations} simulations, (visits, win share) for taking 1, 2, 3:", mcts(10, simulations, rng))
```
```output
200 simulations, (visits, win share) for taking 1, 2, 3: {1: (28, 0.43), 2: (157, 0.8), 3: (15, 0.2)}
2000 simulations, (visits, win share) for taking 1, 2, 3: {1: (33, 0.36), 2: (1936, 0.96), 3: (31, 0.32)}
```
:::

取走 2 个会留下 8 个，这是 4 的倍数，对轮到走的一方是必败的（练习 11.3），所以这是制胜的走法。搜索用几百次模拟就找到了它；模拟次数更多时，几乎把所有访问都放在这里。随着树用好的走法取代随机推演，搜索对这种走法的获胜估计逐渐升向 1。

## AlphaZero {#alphazero}

在国际象棋或围棋这样的游戏中，随机推演是很差的向导。**AlphaZero** 用一个神经网络代替它们：对一个局面，网络输出一个**价值** $v(s)$，即期望的结果，以及一个**策略** $P(s,\cdot)$，即对各种走法的先验。搜索用 $v(s)$ 而不是推演来评估一个新局面，并按 **PUCT** 得分选择子节点：
$$
Q(s,a)+c\,P(s,a)\,\frac{\sqrt{N(s)}}{1+N(s,a)},
$$
其中 $N(s)$ 是这个局面的访问次数，$N(s,a)$ 是走法 $a$ 的访问次数，$Q(s,a)$ 是采取走法 $a$ 的那些模拟的平均价值，从走这步棋的一方的角度计算。它先探索网络评价高的走法，再探索其他走法。网络通过**自我对弈**（self-play）学习：在与自己对弈的每个局面中，网络的策略被训练得趋向搜索的访问次数（它们构成的策略比网络自身的策略更好），网络的价值则被训练得趋向对局的最终结果。这是策略迭代的一种新形式：搜索改进策略，网络学习这种改进。MuZero 更进一步，连模型也一起学习，在学到的游戏表示中做规划。

## 本站相关内容 {#elsewhere}

[模块 1](module_01_ZH.html#regret) 介绍了 UCT 在每个节点上使用的 UCB 加成项，[模块 3](module_03_ZH.html#iteration) 用动态规划在完美的模型上做规划。AI 系列模块 9 在[“最简单的强化学习”](../ai/module_09_ZH.html#s8)中用“采样、验证、保留”训练语言模型：和 AlphaZero 一样，它先用搜索改进样本，再模仿这些样本。[控制理论，模块 11](../control/module_11_ZH.html#receding) 同样在决策时做规划：模型预测控制用已知的线性模型和二次代价规划接下来的 $N$ 个输入，执行第一个，测量系统实际到了哪里，再重新规划，所以它的搜索是一个在几毫秒内精确求解的二次规划，而不是靠采样长出的一棵树。[它的终端代价](../control/module_11_ZH.html#lqr)起着 AlphaZero 价值网络的作用，评估规划停止处的状态：终端代价取精确的剩余代价时，只有一步的规划就已给出最优的无限时域控制器；没有终端代价时，20 步规划的增益仍与最优增益相差 $7.1\times10^{-4}$。

## 练习 {#exercises}

:::: exercise UCT 得分 {#ex-11-1} ★
一个节点被访问了 14 次。它的两个子节点分别在 4 次访问中赢了 3 次、在 10 次访问中赢了 5 次。取 $c=1$，UCT 选择哪个子节点？
::: solution
$0.75+\sqrt{\ln14/4}\approx1.562$，$0.5+\sqrt{\ln14/10}\approx1.014$，所以选择第一个子节点，它的平均值更好，访问次数也更少。
```check
s1 = Rational(3, 4) + sqrt(log(14)/4)
s2 = Rational(1, 2) + sqrt(log(14)/10)
rounds(s1, "1.562")
rounds(s2, "1.014")
holds(s1 > s2)
```
:::
::::

:::: exercise 得分中的先验 {#ex-11-2} ★★
一个节点被访问了 16 次，$c=1$。走法 $a$ 的 $Q=0.5$，先验 $P=0.6$，访问了 6 次；走法 $b$ 的 $Q=0.7$，先验为 $0.1$，访问了 9 次。PUCT 选择哪一个？
::: solution
走法 $a$ 的得分为 $0.5+0.6\times4/7\approx0.843$，走法 $b$ 的得分为 $0.7+0.1\times4/10=0.74$，所以 PUCT 选择 $a$：它目前的价值较低，但网络对它评价很高，而且它被探索得较少。
```check
pa = Rational(1, 2) + Rational(6, 10)*sqrt(16)/(1 + 6)
pb = Rational(7, 10) + Rational(1, 10)*sqrt(16)/(1 + 9)
rounds(pa, "0.843")
same(pb, Rational(74, 100))
holds(pa > pb)
```
:::
::::

:::: exercise Nim 中谁会赢 {#ex-11-3} ★★★
证明：一堆物品的个数是 4 的倍数时，轮到走的一方必败；个数为其他值时，轮到走的一方必胜。
::: solution
对堆的大小用归纳法。一堆 0 个物品对轮到走的一方是必败的，因为对手刚刚取走了最后一个物品。假设结论对每个小于 $p$ 的堆都成立。如果 $p$ 是 4 的正倍数，每种走法都留下 $p-1$、$p-2$ 或 $p-3$ 个，它们都不是 4 的倍数，所以对手每次都必胜，$p$ 是必败的。否则，取走 $p\bmod4$ 个物品会留下一个更小的 4 的倍数，对手必败，所以 $p$ 是必胜的。从 10 出发，制胜的走法是取走 2 个。
```check
win = {0: False}
for p in range(1, 21):
    win[p] = any(not win[p - m] for m in (1, 2, 3) if m <= p)
holds(all(win[p] == (p % 4 != 0) for p in range(21)))
holds(not win[10 - 2])
```
:::
::::

## 自测 {#quiz}

```quiz
? Dyna-Q 用它的模型做什么？
- [ ] 完全取代 Q 学习
- [x] 回放记住的转移，做额外的 Q 学习更新
- [ ] 挑选要探索的动作
> 每走真实的一步之后，都在来自模型的转移上做 $n$ 次规划更新。

? 在选择步骤中，MCTS 如何选择子节点？
- [ ] 随机选择
- [x] 选 UCT 得分最大的：它的平均结果加上一个随访问次数增加而缩小的加成项
- [ ] 选访问次数最多的子节点
> 每个节点都被当作一个以其各种走法为臂的老虎机。

? AlphaZero 把它的策略网络训练得趋向什么？
- [ ] 人类专家的走法
- [x] 它自己的树搜索的访问次数
- [ ] 均匀的概率
> 搜索的访问次数是比网络的策略更好的策略，所以网络学习的是这种改进。
```
