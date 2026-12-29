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

模块 4 至 10 的无模型方法从观测到的转移中学习。环境的**模型**（model）根据 $(s,a)$ 预测下一个状态和奖励。若环境有随机性，就预测它们的分布。智能体可以用这些预测评估决策，这就是**规划**（planning）。**基于模型的**（model-based）方法既可以使用给定模型，如模块 3 的动态规划，也可以从经验中学习模型。

**Dyna-Q** 结合了两种更新。每走真实的一步，先用这次转移做一次 Q 学习更新，再更新模型，最后做 $n$ 次**规划更新**（planning update）。在这个确定性迷宫里，只需记录每个试过的 $(s,a)$ 的最近一次结果。每次规划更新从这些状态–动作对中等概率抽取一对，向模型查询结果，再做一次 Q 学习更新。这样，试过一次和试过许多次的状态–动作对被抽中的机会相同，与从回放缓冲区中均匀抽取记录有所区别。环境会变时，可以在规划奖励中给很久未尝试的状态–动作对加分，鼓励智能体检查有无变化。参见 [Sutton 的 Dyna-Q 实验](https://papers.nips.cc/paper_files/paper/1990/file/d9fc5b73a8d78fad3d6dffe419384e70-Paper.pdf#page=5)。

::: compute 迷宫上的 Dyna-Q
一个 6 × 9 的迷宫有几堵墙，起点在左侧，目标在右上角。到达目标得到 1，其他每一步得到 0，取 $\gamma=0.95$，$\varepsilon=0.1$，$\alpha=0.1$。以每步 0 次规划更新（即普通的 Q 学习）、5 次和 50 次分别运行 Dyna-Q 30 个回合，每种设置用一个固定种子的随机数流做 10 次运行，对每个回合的步数求平均。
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


reachable = {START}
for _ in range(14):
    assert GOAL not in reachable
    reachable |= {step(s, a)[0] for s in reachable for a in range(4)}
assert GOAL in reachable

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

初次到达目标之前，见到的奖励和所有价值均为零。规划不会影响首次随机游走的分布，但会消耗随机数，所以三组各十次的游走样本不同。到达目标后，规划沿记住的转移向后传播奖励。实验中，每走一步做 50 次规划更新，使第二回合的平均步数从 673 降至 37，第三回合为 18。可达性检查验证了最短路线为 14 步。探索可能导致绕路。普通 Q 学习在第 30 回合平均需要 20 步。规划节省了真实交互的步数，也增加了计算量。

## 蒙特卡洛树搜索 {#mcts}

当模型是给定的（比如游戏规则）时，智能体可以在决策时做规划：每走一步之前，从当前状态向前搜索。**蒙特卡洛树搜索**（Monte Carlo tree search，MCTS）每次做一次模拟，逐步生长出一棵局面树。这里采用 UCT 选择，用随机走棋完成模拟。每次模拟有四步。

1. **选择**（selection）。在所有走法都已试过的非终止节点，选取 [**UCT**](https://aima.cs.berkeley.edu/~russell/classes/cs294/s11/readings/Kocsis%2BSzepesvari%3A2006.pdf) 得分 $W/N+c\sqrt{\ln N_{\rm parent}/N}$ 最高的走法。在这里的无和局游戏中，$N$ 是这步走法的尝试次数，$W$ 是走出这一步的一方获胜的次数。父节点的计数是从那里出发的总尝试次数。这是在每个节点应用[模块 1](module_01_ZH.html#regret) 的 UCB 思路。重复选择，直到对局结束或遇到尚有走法未试过的局面。
2. **扩展**（expansion）。若还有未试过的走法，尝试其中一种，将这条边加入搜索结构。
3. **推演**（rollout）。若对局已结束，直接使用结果。否则随机走棋直到结束。
4. **回传**（backup）。给搜索路径上每条边的访问次数加一。若走出这一步的一方获胜，这条边的胜场数也加一。双方各自从自己的角度统计胜场。

用完模拟预算后，选根节点下访问次数最多的走法。有希望的走法通常会获得更多访问，但有限次搜索也可能漏掉关键的应对办法。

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
两名玩家轮流从一堆物品中取走 1、2 或 3 个，取走最后一个物品的一方获胜。这种减法游戏也叫限取 Nim。从 10 个物品开始，用随机推演分别做两次搜索。代码让到达同一剩余数量的路径共享统计量，搜索结构因此是有向无环图。这样做可行，是因为对轮到走的一方而言，合法走法和胜负前景只取决于剩余数量。每条边 $(p,m)$ 都从走出这一步的一方的角度记录胜场。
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
    assert sum(visits[(pile, m)] for m in moves(pile)) == simulations
    assert all(0 <= wins[k] <= visits[k] for k in visits)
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

取走 2 个会留下 8 个。在双方都采取最优策略时，这对下一位玩家是必败局面（练习 11.3）。两次搜索都偏向这一走法，它分别获得了 200 次访问中的 157 次和 2,000 次中的 1,936 次。观察到的胜率 0.80 和 0.96 反映了搜索和推演策略的变化。必胜的证明来自游戏规则。

## AlphaZero {#alphazero}

在国际象棋或围棋中，随机推演可能难以反映局面优劣。[**AlphaZero**](https://arxiv.org/abs/1712.01815) 使用有两个输出的神经网络。对每个局面，**价值** $v(s)$ 估计轮到走的一方的期望结果，**策略** $P(s,\cdot)$ 给出各种走法的先验。搜索用 $v(s)$ 评估新的非终止局面，在终止局面直接使用对局结果。若双方交替行动，胜、和、负分别记为 $+1,0,-1$，则价值每回传一步就要变号。**PUCT** 选择得分的一种常见形式为
$$
Q(s,a)+c\,P(s,a)\,\frac{\sqrt{N(s)}}{1+N(s,a)},
$$
其中 $N(s)=\sum_b N(s,b)$ 是从该局面出发的总尝试次数，$N(s,a)$ 是走法 $a$ 的尝试次数，$Q(s,a)$ 是从走出这一步的一方来看回传价值的平均数。当 $N(s)>0$ 时，其他条件相同则先验越大，探索加成越大。实际搜索还要规定未访问走法的初值及平局处理办法。例如，把所有 $Q$ 值初始化为零，则 $N(s)=0$ 时所有走法都得零分。在**自我对弈**（self-play）中，网络学习预测由根节点各走法访问次数得到的概率分布，同时从每个局面轮到走的一方的角度预测最终结果。这类似于策略迭代。搜索的目标是改进策略，但有限次搜索未必能改进每个决定。[MuZero](https://arxiv.org/abs/1911.08265) 还学习用于在潜在状态空间中规划的模型。

## 本站相关内容 {#elsewhere}

[模块 1](module_01_ZH.html#regret) 介绍了 UCT 在每个节点上使用的 UCB 加成项，[模块 3](module_03_ZH.html#iteration) 用动态规划在完美的模型上做规划。AI 系列模块 9 在[“最简单的强化学习”](../ai/module_09_ZH.html#s8)中用“采样、验证、保留”训练语言模型：和 AlphaZero 一样，它借助搜索生成模仿学习的目标。[控制理论，模块 11](../control/module_11_ZH.html#receding) 同样在决策时做规划：模型预测控制用已知的线性模型和二次代价规划接下来的 $N$ 个输入，执行第一个，测量系统实际到了哪里，再重新规划，例子中的小型二次规划用数值方法在几毫秒内求解。[它的终端代价](../control/module_11_ZH.html#lqr)起着 AlphaZero 价值网络的作用，评估规划停止处的状态：在无约束双积分器的例子中，取精确的剩余代价时，即使只规划一步也能得到最优的 LQR 增益。若终端权重取普通状态权重 $Q_f=Q$，规划 20 步时增益各分量的最大绝对误差为 $7.1\times10^{-4}$。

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
从一个节点出发的三种走法总计尝试了 16 次，$c=1$。走法 $a$ 的 $Q=0.5$，先验 $P=0.6$，访问了 6 次；走法 $b$ 的 $Q=0.7$，先验为 $0.1$，访问了 9 次。走法 $d$ 的 $Q=0$，先验为 $0.3$，访问了 1 次。PUCT 选择哪一个？
::: solution
走法 $a$ 的得分为 $0.5+0.6\times4/7\approx0.843$，走法 $b$ 的得分为 $0.7+0.1\times4/10=0.74$，走法 $d$ 的得分为 $0+0.3\times4/2=0.6$。所以 PUCT 选择 $a$：与 $b$ 相比，它的平均价值较低，但先验更大，访问次数也更少。
```check
pa = Rational(1, 2) + Rational(6, 10)*sqrt(16)/(1 + 6)
pb = Rational(7, 10) + Rational(1, 10)*sqrt(16)/(1 + 9)
rounds(pa, "0.843")
same(pb, Rational(74, 100))
pd = Rational(3, 10)*sqrt(16)/(1 + 1)
same(pd, Rational(3, 5))
same(sum([Rational(6, 10), Rational(1, 10), Rational(3, 10)]), 1)
holds(pa > pb > pd)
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

? 本例的 UCT 搜索在已完全扩展的非终止节点怎样选择走法？
- [ ] 随机选择
- [x] 选 UCT 得分最大的走法，得分是平均结果加上探索加成
- [ ] 选访问次数最多的子节点
> 每个节点都被当作一个以其各种走法为臂的老虎机。

? AlphaZero 把它的策略网络训练得趋向什么？
- [ ] 人类专家的走法
- [x] 根据自身搜索中根节点各走法的访问次数得到的概率分布
- [ ] 均匀的概率
> 搜索结合了策略先验和模拟对局的估计。
```
