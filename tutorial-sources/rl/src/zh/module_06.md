---
title: Q 学习与 SARSA
part: 2
minutes: 100
needs: 模块 5
lead: 从单步经验中学会行动，分为同策略和异策略两种方式，并看清两者在哪里不同。
goals:
  - 应用 SARSA 和 Q 学习，解释各自用哪个后续动作计算目标
  - 解释为什么两者沿着悬崖学到不同的路径，并在执行动作有噪声时评估训练好的策略
  - 识别最大化偏差，解释双 Q 学习如何减轻它
---

## 两种更新 {#updates}

要在没有模型的情况下行动，就学习动作价值，并根据它们选择动作。从 $s$ 走一步到 $s'$ 并得到奖励 $r$ 之后，时序差分学习给出两种更新 $Q(s,a)$ 的方法。**SARSA** 得名于它所使用的五元组 $(s,a,r,s',a')$，它从智能体接下来实际采取的动作 $a'$ 自举：
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\big[r+\gamma Q(s',a')-Q(s,a)\big].
$$
**Q 学习**（Q-learning）使用 $s'$ 处当前最高的动作价值估计来自举，无论智能体接下来采取什么动作。
$$
Q(s,a)\leftarrow Q(s,a)+\alpha\Big[r+\gamma\max_{a'}Q(s',a')-Q(s,a)\Big].
$$
若到达终止状态，两种目标都简化为 $r$。在非终止状态，SARSA 用实际遵循的策略采样下一个动作，因此是**同策略**（on-policy）方法。采用 ε-贪心控制时，该策略随 $Q$ 改变，探索动作也会影响目标。**期望 SARSA**（expected SARSA）按指定策略 $\pi$ 对下一动作取平均，目标为 $r+\gamma\sum_{a'}\pi(a'\mid s')Q(s',a')$。

Q 学习是**异策略**（off-policy）方法。即使智能体在探索，目标仍是[贝尔曼最优更新](module_03_ZH.html#optimal) 的一个样本。给定当前状态与动作 $(s,a)$，无论行为策略如何，环境产生奖励和下一状态的分布都相同。取最大值时直接查表，无须用重要性比率修正下一动作。

考虑奖励有界的有限表格型问题，取 $0\le\gamma<1$。假设每个状态–动作对都被尝试无穷多次。对每一对，按其自身的更新次数 $n$ 选取正步长，满足 $\sum_n\alpha_n=\infty$ 和 $\sum_n\alpha_n^2<\infty$，例如 $\alpha_n=1/n$。此时 [Q 学习](https://www.gatsby.ucl.ac.uk/~dayan/papers/wd92.html) 以概率 1 收敛到 $q^*$。无折扣任务还需要额外的终止条件。

若在上述条件下策略还趋于贪心，[SARSA](https://sites.ualberta.ca/~szepesva/papers/singh98convergence.pdf) 也会收敛到 $q^*$。这两个条件合称 **GLIE**，即保持无限次探索，同时在极限下趋于贪心。按全局时间取 $\varepsilon=1/t$，有些状态–动作对可能只被访问寥寥几次，甚至从未被访问，尤其是需要连续几步探索才能到达的地方。固定正的 ε 会让 SARSA 的目标一直计入探索。下面的实验使用固定步长，不在上述收敛保证的范围内。

::: example 一步，两个目标
$Q(s,a)=2$，这一步得到 $r=-1$，$\gamma=0.9$，$\alpha=0.5$。在 $s'$ 处，两个动作的价值分别为 4 和 6，而 ε-贪心的智能体碰巧在探索，采取了价值为 4 的动作。SARSA 的目标是 $-1+0.9\times4=2.6$，所以 $Q(s,a)$ 变为 $2+0.5\times0.6=2.3$。Q 学习的目标是 $-1+0.9\times6=4.4$，所以 $Q(s,a)$ 变为 $2+0.5\times2.4=3.2$。
```check
g, alpha, Q = Rational(9, 10), Rational(1, 2), 2
sarsa = -1 + g*4
qlearn = -1 + g*Max(4, 6)
same([sarsa, qlearn], [Rational(26, 10), Rational(44, 10)])
same([Q + alpha*(sarsa - Q), Q + alpha*(qlearn - Q)], [Rational(23, 10), Rational(32, 10)])
same(Rational(1,10)/4, Rational(1,40))
same(1 + (8-1) + 1, 9)
```
:::

## 沿着悬崖 {#cliff}

在一个 4 行 8 列的网格上，智能体从左下角出发，必须到达右下角。可以向北、东、南、西移动，试图越界时留在原地。底行起点和终点之间的六个格子是悬崖。掉下悬崖这一步的总代价为 100，智能体回到起点，继续同一个回合。其余每步代价为 1。没有折扣（$\gamma=1$）。最短路线是先向上一步，紧贴悬崖上方向右走七步，最后向下一步，共 9 步。

两种方法都以 $\varepsilon=0.1$ 探索，探索时在全部四个动作中等概率抽取一个。站在悬崖正上方六个格子中的任一个时，若贪心动作安全，下一步掉下悬崖的概率就是 $0.1/4=1/40$。这是每次到访时的风险。Q 学习取最大值，假设后续按贪心策略行动。SARSA 还会采样到后续的探索动作，因此远离边缘的较长路线可能更有吸引力。

::: widget name=cliff
演示用 ε = 0.1 把两种方法各训练 500 个回合。比较图中所选的贪心路径与探索时获得的回报。曲线对 20 个回合做滑动平均，并对五次运行取平均。把 ε 改为 0.01，SARSA 的路径会更靠近悬崖吗？换一组随机种子，看看两条曲线间的差距是否依然存在。
:::

## 部署时要选最短路线吗？ {#frozen}

假设你要为控制器挑选一张训练好的表。控制器有时会把指定动作替换成从四个方向中均匀抽取的动作。若替换概率为 $\varepsilon$，动作分布就与使用固定表的 ε-贪心探索相同。把 $\varepsilon$ 从 0.10 降到 0.01，会改变推荐结果吗？

先确定训练结束并固定表后如何评分。利用已知网格[评估各个策略](module_02_ZH.html#linear)。保留上面三行的 24 个格子和起点，跌落后回到起点。到达目标时回合结束，所以转移矩阵 $P$ 中不含目标，行和可以小于 1。

当 $0<\varepsilon\le1$ 时，每个格子都有一条至多十步到达目标的路线。即使表中给出的动作总是很差，接下来十步内到达目标的概率仍至少为 $(\varepsilon/4)^{10}$。每十步为一段，经历多段仍未完成的概率有一个呈几何衰减的上界，因此期望时长有限。当 $\varepsilon=0$ 时，需单独检查贪心路线是否陷入循环。

把三个方程放在一起求解。$B$ 的每一行记录当前一步的期望移动次数、跌落次数和奖励。$X$ 的三列分别给出到达目标为止这三个量的期望总和。
$$
X=B+PX,\qquad (I-P)X=B.
$$
跌落本身也算一步。若一个回合走了 $M$ 步、跌落 $F$ 次，回报就是 $-M-99F$。用这个等式可以独立核对奖励列。

::: example 写出矩阵中的一行
设智能体正站在悬崖上方，贪心动作是向东，且 $\varepsilon=0.10$。向东的概率是 $0.925$，其余三个方向各占 $0.025$。向南会跌落，因此 $P$ 在起点那一列的元素为 $0.025$。执行任意动作都算一步，所以 $B$ 的对应行是 $(1,0.025,-3.475)$。若走到终点，仍要将这一步计入移动次数和奖励。
```check
p_fall = Rational(1, 10)/4
same(1 - 3*p_fall, Rational(925, 1000))
same(-100*p_fall - (1-p_fall), -Rational(3475, 1000))
same(-1 - 99*p_fall, -Rational(3475, 1000))
```
:::

::: compute 悬崖上的 SARSA 与 Q 学习
取 $\varepsilon=0.1$ 和 $\alpha=0.5$，把每种方法训练 500 个回合，重复 20 次。先算每次运行最后 100 个回合的平均回报，再对各次运行取平均。另外画出第一次运行结束后的贪心路径。S 表示起点，G 表示终点，C 表示悬崖，`*` 表示路径。两种方法都先按行为策略采样下一动作，再更新当前表项。若多个动作并列最优，就取列表中最靠前的一个。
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
            a_next = choose(Q, nxt, epsilon, rng)         # unused at GOAL, keeps the random stream fixed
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


def greedy_path(Q):
    s, path = START, {START}
    while s != GOAL:
        s, _ = step(s, Q[s].index(max(Q[s])))
        if s in path:                                   # a deterministic greedy policy will repeat
            return None
        path.add(s)
    return path


def draw(Q):
    path = greedy_path(Q)
    if path is None:
        return None
    for r in range(ROWS):
        print("  " + "".join("S" if (r, c) == START else "G" if (r, c) == GOAL else "C" if (r, c) in CLIFF
                             else "*" if (r, c) in path else "." for c in range(COLS)))
    return len(path) - 1


assert greedy_path({START: [0, 1, 0, 0]}) is None         # moving east falls back to START
frozen = {}
for method in ("SARSA", "Q-learning"):
    rng = random.Random(8)
    runs = [train(method, 500, rng) for _ in range(20)]
    frozen[method] = [Q for Q, _ in runs]
    online = sum(sum(returns[-100:]) / 100 for _, returns in runs) / len(runs)
    print(f"{method}: average return while exploring {online:.1f}")
    length = draw(runs[0][0])
    print("  greedy path loops" if length is None else f"  greedy path of {length} moves")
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

第一次运行中，Q 学习找到了 9 步的贪心路线，SARSA 找到了 13 步的路线。停止探索后，两条路线的回报分别为 −9 和 −13。对 20 次运行取平均，SARSA 在训练后期继续探索时获得的平均回报更高（−21.6 对 −32.6）。掉下悬崖一次的代价就超过走完任何一条路线。若以后仍要探索，应固定各自学到的表，用计划采用的 ε 分别评估。训练期的平均回报混合了许多不同的表。

**评估每种方法训练得到的二十张固定表**

接着运行上面的脚本。每张表权重相同。每行最后一个数是该设置下各张表期望回报的最小值。
```python
import numpy as np

cells = [(r, c) for r in range(ROWS) for c in range(COLS)
         if (r, c) not in CLIFF and (r, c) != GOAL]
index = {s: i for i, s in enumerate(cells)}


def evaluate(Q, epsilon):
    assert 0 < epsilon <= 1
    n = len(cells)
    P = np.zeros((n, n))
    immediate = np.zeros((n, 3))                         # moves, falls, reward
    for i, s in enumerate(cells):
        greedy = Q[s].index(max(Q[s]))
        for a in range(4):
            p = epsilon / 4 + (1 - epsilon if a == greedy else 0)
            nxt, r = step(s, a)
            immediate[i] += p * np.array([1, int(r == -100), r])
            if nxt != GOAL:
                P[i, index[nxt]] += p                    # a fall goes to START
    values = np.linalg.solve(np.eye(n) - P, immediate)
    assert np.allclose(values, immediate + P @ values)
    assert np.allclose(values[:, 2], -values[:, 0] - 99 * values[:, 1])
    return values[index[START]]


for method, tables in frozen.items():
    loops = sum(greedy_path(Q) is None for Q in tables)
    print(f"{method}: greedy loops in {loops} of {len(tables)} runs")
    for epsilon in (0.01, 0.10):
        results = np.array([evaluate(Q, epsilon) for Q in tables])
        moves, falls, reward = results.mean(axis=0)
        print(f"  epsilon {epsilon:.2f}: moves {moves:.2f}, falls {falls:.4f}, return {reward:.2f},"
              f" worst return {results[:, 2].min():.2f}")
```
```output
SARSA: greedy loops in 1 of 20 runs
  epsilon 0.01: moves 33.45, falls 0.0032, return -33.77, worst return -414.43
  epsilon 0.10: moves 17.00, falls 0.0380, return -20.76, worst return -58.96
Q-learning: greedy loops in 0 of 20 runs
  epsilon 0.01: moves 9.44, falls 0.0178, return -11.20, worst return -12.47
  epsilon 0.10: moves 11.46, falls 0.2053, return -31.78, worst return -33.31
```
:::

替换概率为 0.10 时，SARSA 的平均回报较高。降到 0.01 后，Q 学习的平均回报较高。有一张 SARSA 表在贪心执行时会陷入循环。随机动作很少时，智能体可能要等很久才能脱困。对于这组表，降低噪声减少了跌落次数，却增加了平均时长。跌落次数的期望会计入同一回合内的多次跌落，不能直接当作至少跌落一次的概率。

选择具体的表之前，要检查该表在预期噪声水平下的评估结果。上面的均值回答的是另一个问题，即对每种方法，在其二十张训练好的表中均匀随机选一张，平均表现如何。换一张网格或换训练种子都可能改变排名。

## 最大化偏差 {#bias}

对每个动作 $b$，最大估计值都不小于 $\hat Q(b)$。先取期望，再对 $b$ 取最大值，就得到 $\mathbb E[\max_a\hat Q(a)]\ge\max_a\mathbb E[\hat Q(a)]$。若各动作的估计都是无偏的，右边就是真实的最优动作价值。噪声改变胜出动作时，两边可能出现正的差距。若同一动作总能胜出，即使有噪声也取等号。自举可能把高估传回先前的状态。

**双 Q 学习**（double Q-learning）把最大值所做的两件事分开。它保留两张表 $Q_A$ 和 $Q_B$，每张表大约在一半的步骤上更新；用一张表选出最好的下一个动作，用另一张表评估它的价值，
$$
Q_A(s,a)\leftarrow Q_A(s,a)+\alpha\Big[r+\gamma\,Q_B\big(s',\arg\max_{a'}Q_A(s',a')\big)-Q_A(s,a)\Big],
$$
并在每一步随机交换两张表的角色。若评估用的表独立于选择过程，且对各动作的估计都无偏，平均而言它会给出所选动作的真实价值。若选中次优动作，就可能低估最优价值。训练中两张表的误差也可能相关。[双 Q 学习](https://proceedings.neurips.cc/paper_files/paper/2010/hash/091d584fced301b442654dd8c23b3fc9-Abstract.html) 可以减轻高估，但不能保证偏差为零。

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

[模块 4](module_04_ZH.html#off-policy) 对蒙特卡洛回报重新加权，以评估另一个策略。[AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 在 PPO 中用到类似的策略概率比。本系列模块 8 在双 DQN 中把选择和评估分离的思路用于神经网络。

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
由于 $\max(X,Y)=\tfrac12(X+Y)+\tfrac12|X-Y|$，且 $\mathbb E[X+Y]=0$，我们需要求 $\tfrac12\mathbb E|X-Y|$。差 $X-Y$ 服从均值为 0、方差为 2 的正态分布，而对一个均值为零、标准差为 $\sigma$ 的正态变量，$\mathbb E|Z|=\sigma\sqrt{2/\pi}$。所以 $\mathbb E[\max(X,Y)]=\tfrac12\sqrt2\sqrt{2/\pi}=1/\sqrt\pi$。
```check
same(Max(3, -1), (3 + (-1))/2 + Abs(3 - (-1))/2)
sigma = sqrt(2)
same(sigma*sqrt(2/pi)/2, 1/sqrt(pi))
```
:::
::::

## 自测 {#quiz}

```quiz
? 若下一状态不是终止状态，哪种更新从智能体接下来实际采取的动作自举？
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
- [x] 为了在计算目标时用一张表选择下一动作，用另一张表估计其价值
- [ ] 为了同时学习两个不同的策略
> 用同一组带噪声的估计既做选择又做评估，可能导致高估。
```
