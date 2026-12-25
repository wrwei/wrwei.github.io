---
title: Q 学习与 SARSA
part: 2
minutes: 85
needs: 模块 5
lead: 从单步经验中学会行动，分为同策略和异策略两种方式，并看清两者在哪里不同。
goals:
  - 应用 SARSA 和 Q 学习的更新，并说出各自评估的是哪个策略
  - 解释为什么两者沿着悬崖学到不同的路径
  - 识别最大化偏差，并用双 Q 学习消除它
---

## 两种更新 {#updates}

要在没有模型的情况下行动，就学习动作价值，并根据它们选择动作。从 $s$ 走一步到 $s'$ 并得到奖励 $r$ 之后，时序差分学习给出两种更新 $Q(s,a)$ 的方法。**SARSA** 得名于它所使用的五元组 $(s,a,r,s',a')$，它从智能体接下来实际采取的动作 $a'$ 自举：
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big].
$$
**Q 学习**（Q-learning）则从 $s'$ 处最好的动作自举，不管智能体接下来做什么：
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\Big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\Big].
$$
这个差别决定了它们各自学到什么。SARSA 是**同策略**（on-policy）的：如果智能体以 ε-贪心的方式探索，SARSA 学到的就是这个 ε-贪心策略的价值，探索也计算在内。Q 学习是**异策略**的：它的目标是[模块 3](module_03_ZH.html#optimal) 的贝尔曼最优方程，所以无论遵循哪个策略，只要这个策略不断尝试每个动作，它学到的都是 $q^*$。它不需要重要性比率，因为它的目标不取决于接下来采取哪个动作。第三种选择是**期望 SARSA**（expected SARSA），它改为对下一个动作求平均：$r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$。

Q 学习收敛到 $q^*$ 的条件是：每个状态–动作对都被尝试无穷多次，并且步长缩小得既不太快也不太慢，即 $\sum_n\alpha_n=\infty$ 且 $\sum_n\alpha_n^2<\infty$，其中 $n$ 是这个状态–动作对的更新次数，例如 $\alpha_n=1/n$（Watkins 和 Dayan，1992）。如果 SARSA 的探索还会逐渐消失，例如 $\varepsilon=1/t$，那么它也收敛到 $q^*$（Singh 等，2000）；ε 固定时，它学到的则是 ε-贪心策略的价值。实践中，常用一个小的固定步长。

::: example 一步，两个目标
$Q(s,a)=2$，这一步得到 $r=-1$，$\gamma=0.9$，$\alpha=0.5$。在 $s'$ 处，两个动作的价值分别为 4 和 6，而 ε-贪心的智能体碰巧在探索，采取了价值为 4 的动作。SARSA 的目标是 $-1+0.9\times4=2.6$，所以 $Q(s,a)$ 变为 $2+0.5\times0.6=2.3$。Q 学习的目标是 $-1+0.9\times6=4.4$，所以 $Q(s,a)$ 变为 $2+0.5\times2.4=3.2$。
```check
g, alpha, Q = Rational(9, 10), Rational(1, 2), 2
sarsa = -1 + g*4
qlearn = -1 + g*Max(4, 6)
same([sarsa, qlearn], [Rational(26, 10), Rational(44, 10)])
same([Q + alpha*(sarsa - Q), Q + alpha*(qlearn - Q)], [Rational(23, 10), Rational(32, 10)])
```
:::

## 沿着悬崖 {#cliff}

这个差别在一个 4 行 8 列的网格上显现出来。智能体从左下角出发，必须到达右下角。每次移动的代价为 1。底行上起点和终点之间的格子是悬崖：踏进其中一格的代价为 100，并把智能体送回起点。没有折扣（$\gamma=1$）。最短路径沿着紧挨悬崖上方的那一行走，需要 9 次移动；更安全的路径会再远离一两行。

两种方法都以 $\varepsilon=0.1$ 探索。Q 学习学到的是贪心策略的价值，所以它学到最短路径，紧贴着悬崖边缘。但在探索时，十次移动中有一次是随机的，而随机移动每四次有一次向下：在边缘上，大约每四十次移动就有一次掉下去。SARSA 学到的是它实际行为的价值，掉下去的情形也计算在内，所以它学会与悬崖保持距离。

::: widget name=cliff
演示用 ε = 0.1 把两种方法各训练 500 个回合：比较它们的路径和回报。然后把 ε 设为 0.01：SARSA 的路径会移得更靠近悬崖吗？两条学习曲线之间的差距会怎样变化？
:::

::: compute 悬崖上的 SARSA 与 Q 学习
取 $\varepsilon=0.1$ 和 $\alpha=0.5$，把每种方法训练 500 个回合，重复 20 次。打印最后 100 个回合在探索中获得的平均回报，以及第一次运行的贪心路径：S 是起点，G 是终点，C 是悬崖，* 是路径。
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
            a_next = choose(Q, nxt, epsilon, rng)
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


def draw(Q):
    s, path = START, {START}
    while s != GOAL and len(path) < ROWS * COLS:      # stop if the greedy path loops
        s, _ = step(s, Q[s].index(max(Q[s])))
        path.add(s)
    for r in range(ROWS):
        print("  " + "".join("S" if (r, c) == START else "G" if (r, c) == GOAL else "C" if (r, c) in CLIFF
                             else "*" if (r, c) in path else "." for c in range(COLS)))
    return len(path) - 1


for method in ("SARSA", "Q-learning"):
    rng = random.Random(8)
    runs = [train(method, 500, rng) for _ in range(20)]
    online = sum(sum(returns[-100:]) / 100 for _, returns in runs) / len(runs)
    print(f"{method}: average return while exploring {online:.1f}")
    print(f"  greedy path of {draw(runs[0][0])} moves")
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
:::

Q 学习的贪心路径最短，沿着边缘移动 9 次，但它在探索时得到的回报更少，因为它的随机步骤有时会掉下悬崖。SARSA 的路径远离悬崖，用时更长，但它在学习期间的回报更好。哪个是对的，取决于探索是否继续：如果智能体会一直以 ε-贪心的方式行动，SARSA 的谨慎就是对的；如果训练之后停止探索，Q 学习的路径就更好。

## 最大化偏差 {#bias}

Q 学习的目标对估计取最大值，而估计带有噪声。带噪声的估计的最大值偏高：$\mathbb E[\max_a\hat Q(a)]\ge\max_a\mathbb E[\hat Q(a)]$。即使每个动作的真实价值都是 0，估计的最大值平均来说仍是正的，而自举又会把这种高估从一个状态传给另一个状态。

**双 Q 学习**（double Q-learning）把最大值所做的两件事分开。它保留两张表 $Q_A$ 和 $Q_B$，每张表大约在一半的步骤上更新；用一张表选出最好的下一个动作，用另一张表评估它的价值，
$$
Q_A(s,a)\leftarrow Q_A(s,a)+\alpha\Big[r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)-Q_A(s,a)\Big],
$$
并在每一步随机交换两张表的角色。让 $Q_A$ 选中某个动作的噪声，不会同时抬高这个动作的价值，因为价值来自 $Q_B$。它的估计反而可能偏低，但不再向上累积。

::: example 偏差有多大
两个动作的价值都是 0，它们的估计相互独立，服从分布 $\mathcal N(0,1)$。两者最大值的均值为 $1/\sqrt\pi\approx0.564$，比真实价值高出半个标准差以上。如果改用第二对独立的估计来评估所选的动作，均值就是 0：无论第一对估计选中哪个动作，它在第二对估计下的价值都是一个无偏的 $\mathcal N(0,1)$ 抽样。
```check
z = symbols('z', real=True)
pdf = exp(-z**2/4)/sqrt(4*pi)
same(integrate(Abs(z)*pdf, (z, -oo, oo))/2, 1/sqrt(pi))
rounds(1/sqrt(pi), "0.564")
y = symbols('y', real=True)
same(integrate(y*exp(-y**2/2)/sqrt(2*pi), (y, -oo, oo)), 0)
```
:::

## 本站相关内容 {#elsewhere}

[模块 4](module_04_ZH.html#off-policy) 说明了为什么异策略的回报需要重要性比率；单步 Q 学习则不需要。[AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 在 PPO 中使用同样的比率。本系列的模块 8 把 Q 学习推广到神经网络，在那里最大化偏差会再次出现，双 Q 学习则变成双 DQN。

## 练习 {#exercises}

:::: exercise 一次 Q 学习更新 {#ex-6-1} ★
$Q(s,a)=0$，这一步得到 $r=5$，$\gamma=0.5$，$\alpha=0.1$，下一个状态的各个动作价值为 2、8 和 4。进行一次 Q 学习更新。
::: solution
目标是 $5+0.5\times8=9$，所以 $Q(s,a)$ 变为 $0+0.1\times(9-0)=0.9$。
```check
same(0 + Rational(1, 10)*(5 + Rational(1, 2)*Max(2, 8, 4) - 0), Rational(9, 10))
```
:::
::::

:::: exercise 期望 SARSA 的目标 {#ex-6-2} ★★
和第一节的例子一样，这一步得到 $r=-1$，$\gamma=0.9$，下一步的两个动作价值分别为 4 和 6。智能体遵循 $\varepsilon=0.1$ 的 ε-贪心策略。计算期望 SARSA 的目标。
::: solution
价值为 6 的贪心动作的概率是 $1-\varepsilon+\varepsilon/2=0.95$，另一个动作的概率是 $\varepsilon/2=0.05$。目标为 $-1+0.9\times(0.95\times6+0.05\times4)=-1+0.9\times5.9=4.31$，介于 SARSA 的 2.6 和 Q 学习的 4.4 之间。它是 SARSA 两个可能目标的平均，即 $0.95\times4.4+0.05\times2.6$，所以它不取决于碰巧采样到哪个动作。
```check
g, eps = Rational(9, 10), Rational(1, 10)
p_best = 1 - eps + eps/2
same(p_best, Rational(95, 100))
same(-1 + g*(p_best*6 + (1 - p_best)*4), Rational(431, 100))
same(p_best*(-1 + g*6) + (1 - p_best)*(-1 + g*4), Rational(431, 100))
```
:::
::::

:::: exercise 两个估计的最大值 {#ex-6-3} ★★★
设 $X$ 和 $Y$ 相互独立，服从分布 $\mathcal N(0,1)$。证明 $\mathbb E[\max(X,Y)]=1/\sqrt\pi$。
::: solution
由于 $\max(X,Y)=\tfrac12(X+Y)+\tfrac12|X-Y|$，且 $\mathbb E[X+Y]=0$，我们需要求 $\tfrac12\mathbb E|X-Y|$。差 $X-Y$ 服从均值为 0、方差为 2 的正态分布，而对一个标准差为 $\sigma$ 的正态变量，$\mathbb E|Z|=\sigma\sqrt{2/\pi}$。所以 $\mathbb E[\max(X,Y)]=\tfrac12\sqrt2\sqrt{2/\pi}=1/\sqrt\pi$。
```check
same(Max(3, -1), (3 + (-1))/2 + Abs(3 - (-1))/2)
sigma = sqrt(2)
same(sigma*sqrt(2/pi)/2, 1/sqrt(pi))
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪种更新从智能体接下来实际采取的动作自举？
- [x] SARSA
- [ ] Q 学习
- [ ] 双 Q 学习
> SARSA 对采样得到的 $a'$ 使用 $Q(s',a')$，所以它学到的是它所遵循的策略的价值。

? 为什么 Q 学习的贪心路径紧贴悬崖边缘？
- [ ] 因为它从不探索
- [x] 因为它学到的是贪心策略的价值，忽略了让边缘变得危险的探索
- [ ] 因为它的步长太大
> 它的目标是最优方程，而最优方程假设每一步都采取最好的动作。

? 为什么双 Q 学习要保留两张表？
- [ ] 为了把奖励的方差减半
- [x] 为了让一张表选出下一个动作、另一张表评估它的价值，使一张表中的噪声不会抬高另一张表
- [ ] 为了同时学习两个不同的策略
> 用同一组带噪声的估计既做选择又做评估，会使最大值偏高。
```
