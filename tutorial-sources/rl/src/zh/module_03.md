---
title: 策略迭代与价值迭代
part: 1
minutes: 90
needs: 模块 2；了解不动点迭代会有帮助
lead: 把贝尔曼方程变成找出最好策略的算法，并理解它们为什么收敛。
goals:
  - 陈述贝尔曼最优方程，并读出一个贪心策略
  - 运行策略评估、策略迭代和价值迭代
  - 用压缩性质给出 k 次扫描后误差的上界
---

## 最优策略 {#optimal}

如果一个策略在每个状态中的价值都至少和另一个策略一样大，就说它至少和那个策略一样好。在 $\gamma<1$ 的有限 MDP 中，总存在一个在这个意义上最好的策略，它的价值就是**最优价值**：
$$
v^*(s)=\max_\pi v_\pi(s),\qquad q^*(s,a)=\max_\pi q_\pi(s,a).
$$
最优地行动，就是在每个状态中采取一个能带来最好期望结果的动作，并在此后继续最优地行动。这给出**贝尔曼最优方程**：
$$
v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v^*(s')\big],\qquad
q^*(s,a)=\sum_{s',r}p(s',r\mid s,a)\Big[r+\gamma\max_{a'}q^*(s',a')\Big].
$$
它们与[模块 2](module_02_ZH.html#values) 的期望方程只有一处不同：对动作取最大值，代替了在策略下取平均。一旦知道了 $v^*$ 或 $q^*$，一个最好的策略就是关于它的**贪心**策略：在每个状态中，选择一个达到最大值的动作。

找到最好策略的关键一步是**策略改进定理**。设 $\pi'$ 是一个关于 $q_\pi$ 贪心的**确定性**策略，即在每个状态中只选择一个动作 $\pi'(s)$ 的策略。那么在每个状态中都有 $q_\pi(s,\pi'(s))\ge v_\pi(s)$，因为 $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$ 是动作价值的平均，而平均值不会超过最大值：先按 $\pi'$ 走一步、之后按 $\pi$ 行动，不会比始终按 $\pi$ 行动更差。在下一个状态、再下一个状态上应用同样的论证，可知永远按 $\pi'$ 行动也不会更差：对每个 $s$ 都有 $v_{\pi'}(s)\ge v_\pi(s)$。如果没有任何改进，$\pi$ 就已经满足最优方程，所以它是最优的，因为这个方程只有一个解（见下文）。

## 策略迭代与价值迭代 {#iteration}

**策略迭代**交替进行这两个步骤。先评估当前策略，方法是解模块 2 的线性方程组，或者反复进行贝尔曼期望更新，直到它稳定下来，
$$
v_{k+1}(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
然后把策略改为关于它自己的价值的贪心策略；当前动作与最好的动作并列时，保留当前动作。这样，在策略达到最优之前，每一轮都给出一个严格更好的策略，所以没有策略会重复出现；有限 MDP 只有有限多个确定性策略，所以这个过程会停在一个最优策略上，通常只需几轮。

**价值迭代**不等评估完成。它用旧的价值同时更新每个状态，这称为一次**扫描**（sweep）：
$$
v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
每次扫描把一步评估和一步改进合在一起。价值收敛到 $v^*$；一旦足够接近，它们的贪心策略就是最优的。

::: example 价值从目标往回传播
一条走廊有四个格子，在每个格子中智能体向左或向右移动；从第一个格子向左移动会留在原地。第四个格子是目标，到达时回合结束并得到 1，其他每次移动都得到 0，移动是确定的，$\gamma=0.9$。前三个格子从 $v_0=(0,0,0)$ 开始，第一次扫描给出 $(0,0,1)$：只有紧挨目标的格子看到了奖励。第二次给出 $(0,0.9,1)$，第三次给出 $(0.81,0.9,1)$。第四次没有任何变化。每次扫描把目标的价值往回多传一个格子。从策略“总是向左”出发，策略迭代走的是同样的路线。这个策略的价值是 $(0,0,0)$；改进把第三个格子改为向右，因为 1 大于 $0.9\times0$，而其他格子两个动作并列，保持向左。新策略的价值是 $(0,0,1)$，下一个是 $(0,0.9,1)$，再下一个是 $(0.81,0.9,1)$，此后没有任何动作能带来改进。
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
    for _ in range(10):
        w = [(1 if i == 2 else g*w[i + 1]) if pol[i] == 'R' else g*w[max(i - 1, 0)] for i in range(3)]
    return w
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

## 为什么它们会收敛 {#contraction}

用 $\mathcal T$ 表示作用于整个价值向量的一次价值迭代扫描，并用两个价值向量之间的最大差来衡量它们的距离，$\lVert v-u\rVert_\infty=\max_s|v(s)-u(s)|$。那么
$$
\lVert\mathcal Tv-\mathcal Tu\rVert_\infty\le\gamma\,\lVert v-u\rVert_\infty .
$$
当 $\gamma<1$ 时，$\mathcal T$ 是一个**压缩映射**（contraction）：它使任意两个价值向量之间的距离至少缩小为原来的 $\gamma$ 倍。这来自两个事实。两个最大值之差，不超过被取最大值的量之间的最大差，$|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$。而按转移概率加权的差的平均值，不超过最大的差（练习 3.3 把这些步骤组合起来）。

由于 $v^*=\mathcal Tv^*$，价值迭代的误差在每次扫描中至多乘以 $\gamma$：
$$
\lVert v_k-v^*\rVert_\infty\le\gamma^k\,\lVert v_0-v^*\rVert_\infty .
$$
同样的论证表明，$v^*$ 是最优方程的唯一解。实践中，当一次扫描的变化很小时就停止，而这个变化也给出了误差的上界：由压缩性质，$\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}\lVert v_{k+1}-v_k\rVert_\infty$。取 $\gamma=0.9$ 时这个因子是 9，所以最后一次变化只有 0.001，误差却可能有 0.009。

::: example 需要多少次扫描
取 $\gamma=0.9$，一旦 $0.9^k\le10^{-3}$，即 $k\ge\ln1000/\ln(1/0.9)\approx65.6$，就能保证误差缩小到千分之一，所以需要 66 次扫描。
```check
k_min = log(1000)/log(Rational(10, 9))
rounds(k_min, "65.6")
holds(Rational(9, 10)**66 <= Rational(1, 1000))
holds(Rational(9, 10)**65 > Rational(1, 1000))
same(Rational(9, 10)/(1 - Rational(9, 10)), 9)
```
:::

::: widget name=gridworld
按几次“扫描一次”，观察价值如何从目标往回传播。然后把 γ 提高到 0.99，或者把滑动概率提高到 0.2。目标旁边的箭头会转而指向网格的边缘：为什么在那里撞向边缘比走向目标更好？最后把 γ 降到 0.5：在离目标多远的地方，价值仍然重要？
:::

::: compute 会打滑的网格上的价值迭代
一个 4 × 4 的网格在右上角有一个目标（奖励 1），在它的斜对角相邻处有一个陷阱（奖励 −1），还有一堵墙。目标和陷阱都会结束回合。每次移动以概率 0.8 朝预定方向前进，向两侧各以概率 0.1 滑开；撞到边缘或墙会留在原地。取 $\gamma=0.9$ 运行价值迭代，打印每个格子的价值和贪心动作，并逐次扫描检查误差上界。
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

first = max(abs(history[0][s] - v[s]) for s in STATES)
bound_holds = all(max(abs(h[s] - v[s]) for s in STATES) <= GAMMA ** k * first + 1e-12
                  for k, h in enumerate(history))
print("sweeps:", len(history) - 1, " error bound held at every sweep:", bound_holds)
print("below the goal:", {a: round(q_value((1, 3), a, v), 3) for a in MOVES})
```
```output
0.57 E  0.65 E  0.77 E   goal
0.49 N  0.45 W   pit    0.77 N
0.43 N   wall   0.45 S  0.65 N
0.39 N  0.43 E  0.49 E  0.57 N
sweeps: 56  error bound held at every sweep: True
below the goal: {'N': 0.769, 'E': 0.713, 'S': 0.44, 'W': -0.641}
```
:::

在陷阱旁边，最好的移动是远离它：在陷阱左边的格子里，策略向西走；在陷阱下面的格子里，策略向南走，因为在那里朝目标移动可能会滑进陷阱。网格关于经过目标、陷阱和墙的对角线对称，价值也是如此。在目标下面的格子里，向北走的价值是 0.769，而撞向东边边缘的价值是 0.713；后者更慢，但永远不会滑进陷阱。γ 或滑动概率更大时，顺序会反过来，正如演示所示。压缩上界针对的是最坏情形：这里的回合会结束，误差每次扫描大约缩小为原来的 0.6 倍，所以 56 次扫描就让变化降到 $10^{-12}$ 以下。

## 本站相关内容 {#elsewhere}

[数学基础，模块 15](../math/module_15_ZH.html#s6) 在一维情形下证明了压缩映射定理，并说明为什么最后一次变化很小可能误导停止规则。[计算机科学基础，模块 8](../cs/module_08_ZH.html#s4) 把动态规划作为一种算法设计方法来介绍；价值迭代运用的是同一个思想，即重复利用较小问题的答案。[控制理论，模块 9](../control/module_09_ZH.html#riccati) 在代价为二次型的线性系统上运行价值迭代，此时每个价值函数都是一个二次型 $x^\top Px$，一个矩阵就能精确表示：每次扫描都是 Riccati 递推的一步，只是用代价代替奖励、用最小值代替最大值，并且没有折扣；它收敛是因为系统可以镇定，而不是因为压缩。对 $x_{k+1}=x_k+u_k$、权重都为 1 的情形，从 $p=1$ 开始的扫描依次给出 $3/2$、$8/5$、$21/13$ 和 $55/34$，即斐波那契数之比，收敛到黄金比例 1.618。

## 练习 {#exercises}

:::: exercise 接近 1 的折扣 {#ex-3-1} ★
当 $\gamma=0.99$ 时，价值迭代需要多少次扫描才能保证误差缩小到千分之一？
::: solution
需要 $0.99^k\le10^{-3}$，所以 $k\ge\ln1000/\ln(1/0.99)\approx687.3$：688 次扫描，是 $\gamma=0.9$ 时的十倍以上。视野越长，价值稳定得越慢。
```check
k_min = log(1000)/log(Rational(100, 99))
rounds(k_min, "687.3")
holds(Rational(99, 100)**688 <= Rational(1, 1000))
holds(Rational(99, 100)**687 > Rational(1, 1000))
```
:::
::::

:::: exercise 修理是最好的策略吗？ {#ex-3-2} ★★
让[模块 2](module_02_ZH.html#linear) 中的机器在两个状态下都可以选择：运行或修理。运行良好的机器得到 2，并以概率 0.5 使它磨损；运行磨损的机器得到 1，机器保持磨损；修理得到 0，并使机器恢复良好。取 $\gamma=0.9$，修理策略（良好时运行，磨损时修理）的价值为 $(400/29,\ 360/29)$。进行一步策略改进。这个策略是最优的吗？
::: solution
在磨损状态下，修理的价值为 $q(2,\text{修理})=0+0.9\times400/29=360/29\approx12.41$，运行的价值为 $q(2,\text{运行})=1+0.9\times360/29=353/29\approx12.17$。在良好状态下，运行的价值为 $400/29\approx13.79$，修理的价值为 $0.9\times400/29\approx12.41$。每个状态中的贪心动作正是策略已经采取的动作，所以改进步骤不改变任何东西，这个策略是最优的。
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

:::: exercise 压缩性质 {#ex-3-3} ★★★
利用 $|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$，证明 $\lVert\mathcal Tv-\mathcal Tu\rVert_\infty\le\gamma\lVert v-u\rVert_\infty$。
::: solution
固定一个状态 $s$，记 $Q_v(a)=\sum_{s',r}p(s',r\mid s,a)[r+\gamma v(s')]$，于是 $(\mathcal Tv)(s)=\max_aQ_v(a)$；再记 $p(s'\mid s,a)=\sum_rp(s',r\mid s,a)$。在差中奖励相互抵消：
$$
|Q_v(a)-Q_u(a)|=\gamma\Big|\sum_{s'}p(s'\mid s,a)\big(v(s')-u(s')\big)\Big|\le\gamma\sum_{s'}p(s'\mid s,a)\,\lVert v-u\rVert_\infty=\gamma\lVert v-u\rVert_\infty .
$$
于是 $|(\mathcal Tv)(s)-(\mathcal Tu)(s)|=|\max_aQ_v(a)-\max_aQ_u(a)|\le\max_a|Q_v(a)-Q_u(a)|\le\gamma\lVert v-u\rVert_\infty$。这对每个 $s$ 都成立，所以对最大的差也成立。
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

## 自测 {#quiz}

```quiz
? 价值迭代的一次扫描做什么？
- [ ] 精确地评估当前策略
- [x] 对每个状态应用贝尔曼最优更新
- [ ] 采样一个回合并对回报求平均
> 对每个 $s$，$v_{k+1}(s)=\max_a\sum p\,[r+\gamma v_k(s')]$。

? 一次扫描至多把最大误差乘以多少？
- [x] $\gamma$
- [ ] $1-\gamma$
- [ ] $1/2$
> 在最大范数下，这个更新是一个 $\gamma$-压缩映射。

? 为什么策略迭代在有限轮之后停止？
- [ ] 因为价值按几何速度收敛
- [x] 因为在达到最优之前，每一轮都给出严格更好的策略，而确定性策略只有有限多个
- [ ] 因为折扣小于 1
> 并列时保留当前动作，所以没有策略会重复出现，各轮必定在最优策略处结束。
```
