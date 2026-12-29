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

如果一个策略在每个状态中的价值都至少和另一个策略一样大，就说它至少和那个策略一样好。本模块讨论 $0\le\gamma<1$ 的有限 MDP。只更新非终止状态。对终止状态，状态价值和下一动作价值的最大值都按零计算。总存在一个在这个意义上最好的确定性策略，它的价值就是**最优价值**：
$$
v^*(s)=\max_\pi v_\pi(s),\qquad q^*(s,a)=\max_\pi q_\pi(s,a).
$$
最优地行动，就是在每个状态中采取一个能带来最好期望结果的动作，并在此后继续最优地行动。这给出**贝尔曼最优方程**：
$$
v^*(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v^*(s')\big],\qquad
q^*(s,a)=\sum_{s',r}p(s',r\mid s,a)\Big[r+\gamma\max_{a'}q^*(s',a')\Big].
$$
它们与[模块 2](module_02_ZH.html#values) 的期望方程只有一处不同：对动作取最大值，代替了在策略下取平均。一旦知道了 $v^*$ 或 $q^*$，一个最好的策略就是关于它的**贪心**策略：在每个状态中，选择一个达到最大值的动作。

找到最好策略的关键一步是**策略改进定理**。设 $\pi'$ 是一个关于 $q_\pi$ 贪心的**确定性**策略，即在每个状态中只选择一个动作 $\pi'(s)$ 的策略。那么在每个状态中都有 $q_\pi(s,\pi'(s))\ge v_\pi(s)$，因为 $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$ 是动作价值的平均，而平均值不会超过最大值：先按 $\pi'$ 走一步、之后按 $\pi$ 行动，不会比始终按 $\pi$ 行动更差。重复这个论证，每次把开头按 $\pi'$ 行动的部分延长一步，期望回报都不会减少。若奖励的绝对值至多为 $R$，则从第 $n$ 步以后获得的奖励对初始回报的贡献，其绝对值至多为 $\gamma^nR/(1-\gamma)$，趋于零。因此 $v_{\pi'}(s)\ge q_\pi(s,\pi'(s))\ge v_\pi(s)$。若两个策略在所有状态中的价值相等，$v_\pi$ 就已经满足最优方程。

## 策略迭代与价值迭代 {#iteration}

**策略迭代**从一个确定性策略开始。第一步是评估它，可以解模块 2 的线性方程组，也可以取下列贝尔曼期望更新的极限：
$$
v_{k+1}(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
第二步是按该策略的动作价值进行贪心选择。若当前动作与得分最高的动作并列，就保留当前动作。精确评估时，每次改变策略都会让至少一个状态的价值严格提高，其他状态的价值也不会降低。因此策略不会重复，而确定性策略只有有限多个，迭代必会停在最优策略上。若提前结束评估，近似值可能改变动作的排序，此时不能直接套用这个有限步终止的论证。

**价值迭代**不等评估完成。它用旧的价值同时更新每个状态，这称为一次**扫描**（sweep）：
$$
v_{k+1}(s)=\max_a\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_k(s')\big].
$$
每次扫描把一步评估和一步改进合在一起。价值收敛到 $v^*$。若各状态的价值误差都不超过 $e$，向前看一步算出的各动作得分误差就不超过 $\gamma e$。一旦 $2\gamma e$ 小于所有正差距 $v^*(s)-q^*(s,a)$ 中最小的一个，次优动作就不可能胜出。差距只有有限多个。若没有正差距，则每个动作都最优。

::: example 价值从目标往回传播
一条走廊有四个格子，在前三个格子中智能体向左或向右移动；从第一个格子向左移动会留在原地。第四个格子是目标，到达时回合结束并得到 1，其他每次移动都得到 0，移动是确定的，$\gamma=0.9$。前三个格子从 $v_0=(0,0,0)$ 开始，第一次扫描给出 $(0,0,1)$：只有紧挨目标的格子看到了奖励。第二次给出 $(0,0.9,1)$，第三次给出 $(0.81,0.9,1)$。第四次没有任何变化。前三次扫描中，到达目标所得奖励的影响每次都往回多传一个格子。从策略“总是向左”出发，策略迭代走的是同样的路线。这个策略的价值是 $(0,0,0)$；改进把第三个格子改为向右，因为 1 大于 $0.9\times0$，而其他格子两个动作并列，保持向左。新策略的价值是 $(0,0,1)$，下一个是 $(0,0.9,1)$，再下一个是 $(0.81,0.9,1)$，此后没有任何动作能带来改进。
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
    for _ in range(4):
        updated = [(1 if i == 2 else g*w[i + 1]) if pol[i] == 'R' else g*w[max(i - 1, 0)] for i in range(3)]
        if updated == w:
            return w
        w = updated
    raise AssertionError("corridor policy has not settled")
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
当 $\gamma<1$ 时，$\mathcal T$ 是一个**压缩映射**（contraction）：更新后的距离至多是原距离的 $\gamma$ 倍。这来自两个事实。两个最大值之差，不超过被取最大值的量之间的最大差，$|\max_af(a)-\max_ag(a)|\le\max_a|f(a)-g(a)|$。而将差值按转移概率加权平均后取绝对值，结果不会超过各差值绝对值的最大值（练习 3.3 把这些步骤组合起来）。

由此还能证明最优策略存在。根据[压缩映射定理](https://web.stanford.edu/class/msande235a/files/lectures/lecture05.pdf#page=4)，对有限维价值向量反复扫描会收敛到唯一不动点 $w$。取关于 $w$ 贪心的策略。它的期望方程以 $w$ 为解，因此由模块 2 可知，它的价值正是 $w$。对任何其他策略，从 $w$ 做一次期望更新，结果都不超过 $w$，因为平均值不超过最大值。由于权重非负，继续更新仍保持这个不等式。根据同样的加权平均论证，期望更新也是压缩映射，所以它收敛到该策略的价值，而这个价值至多为 $w$。因此 $w=v^*$。

由于 $v^*=\mathcal Tv^*$，价值迭代每次扫描后的误差至多是上一次的 $\gamma$ 倍：
$$
\lVert v_k-v^*\rVert_\infty\le\gamma^k\,\lVert v_0-v^*\rVert_\infty .
$$
实际计算时，我们并不知道当前价值与 $v^*$ 相差多少。可以测量最后一次变化量 $d=\lVert v_{k+1}-v_k\rVert_\infty$。由压缩性质，接下来的变化量依次不超过 $\gamma d,\gamma^2d,\ldots$。把它们相加就得到剩余误差的上界，
$$
\lVert v_{k+1}-v^*\rVert_\infty\le\frac{\gamma}{1-\gamma}d .
$$
取 $\gamma=0.9$ 时这个因子是 9，所以最后一次变化只有 0.001，误差却可能有 0.009。例如只有一个状态，每步得到 0.001 并回到原状态。从零开始扫描一次后，误差就恰好达到这个上界。

::: example 需要多少次扫描
取 $\gamma=0.9$，一旦 $0.9^k\le10^{-3}$，即 $k\ge\ln1000/\ln(1/0.9)\approx65.6$，就能保证误差缩小到千分之一，所以需要 66 次扫描。
```check
k_min = log(1000)/log(Rational(10, 9))
rounds(k_min, "65.6")
holds(Rational(9, 10)**66 <= Rational(1, 1000))
holds(Rational(9, 10)**65 > Rational(1, 1000))
g, d = Rational(9, 10), Rational(1, 1000)
same(g/(1 - g), 9)
same(d/(1 - g) - d, Rational(9, 1000))
```
:::

::: widget name=gridworld
滑动概率表示向两侧各自滑动的概率。右上角的目标奖励为 1，斜下方的陷阱奖励为 −1，灰格是墙。按几次“扫描一次”，再按“运行到收敛”。只把 γ 提高到 0.99，重新运行。重置后，只把滑动概率改为 0.2，再运行。改变参数会重置价值。为什么紧邻目标的两个箭头现在都指向网格边缘？最后重置，试试 γ = 0.5。最远的角落价值是多少？
:::

::: compute 会打滑的网格上的价值迭代
一个 4 × 4 的网格在右上角有一个目标（奖励 1），在它的斜对角相邻处有一个陷阱（奖励 −1），还有一堵墙。目标和陷阱都会结束回合。每次移动以概率 0.8 朝预定方向前进，向两侧各以概率 0.1 滑开；撞到边缘或墙会留在原地。取 $\gamma=0.9$ 运行价值迭代，打印每个格子的价值和贪心动作，并逐次检查最大变化量是否满足压缩不等式。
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

changes = [max(abs(x[s] - y[s]) for s in STATES)
           for x, y in zip(history, history[1:])]
bound_holds = all(b <= GAMMA*a + 1e-15 for a, b in zip(changes, changes[1:]))
print("sweeps:", len(changes), " change bound held:", bound_holds)
print(f"last change: {changes[-1]:.2e}  error bound: {GAMMA/(1-GAMMA)*changes[-1]:.2e}")
print("below the goal:", {a: round(q_value((1, 3), a, v), 3) for a in MOVES})
```
```output
0.57 E  0.65 E  0.77 E   goal
0.49 N  0.45 W   pit    0.77 N
0.43 N   wall   0.45 S  0.65 N
0.39 N  0.43 E  0.49 E  0.57 N
sweeps: 56  change bound held: True
last change: 7.83e-13  error bound: 7.05e-12
below the goal: {'N': 0.769, 'E': 0.713, 'S': 0.44, 'W': -0.641}
```
:::

在陷阱正左方，贪心动作是向西，在陷阱正下方则是向南。若在前者向北走或在后者向东走，就可能滑进陷阱。价值关于经过目标、陷阱和墙的对角线对称。在左下角，精确计算时向北和向东并列最优。

在目标下方，向北的价值是 0.769，向东是 0.713。向东通常会留在原地，侧滑可能到达目标，也可能进入南边的格子，但这一步不会跌入陷阱。按上面的两种设置分别调高参数后，都是这条较慢的路线胜出。交互演示在最大变化量小于 $10^{-6}$ 时停止，Python 示例使用的阈值则是 $10^{-12}$。即使不知道 $v^*$，代码也能检查相邻扫描之间的变化量。忽略浮点舍入误差，最后一次变化给出的剩余误差上界约为 $7.05\times10^{-12}$。

用左下角的价值核对实验结果。默认设置下约为 0.385。只把 $\gamma$ 调高到 0.99，远处奖励折损更少，该值升至 0.844。重置后只把向每侧打滑的概率调高到 0.2，该值降至 0.241。保持原来的打滑概率，取 $\gamma=0.5$，左下角的价值就只有 0.012。到达目标的最短路线需要六步，即使保证沿这条路线取得奖励，贡献也只有 $0.5^5=0.03125$。

## 本站相关内容 {#elsewhere}

[数学基础，模块 15](../math/module_15_ZH.html#s6) 在一维情形下证明了压缩映射定理，并说明为什么最后一次变化很小可能误导停止规则。[计算机科学基础，模块 8](../cs/module_08_ZH.html#s4) 把动态规划作为一种算法设计方法来介绍；价值迭代运用的是同一个思想，即重复利用较小问题的答案。[控制理论，模块 9](../control/module_09_ZH.html#riccati) 在代价为二次型的线性系统上运行价值迭代，此时每个价值函数都是一个二次型 $x^\top Px$，一个矩阵就能精确表示：每次扫描都是里卡蒂递推的一步，只是用代价代替奖励、用最小值代替最大值，并且没有折扣。该模块说明了可镇定性与可检测性如何保证收敛。对 $x_{k+1}=x_k+u_k$、权重都为 1 的情形，从 $p=1$ 开始做 $p\leftarrow(1+2p)/(1+p)$ 更新，依次给出 $3/2$、$8/5$、$21/13$ 和 $55/34$，这些都是斐波那契数之比，极限为黄金比例，约为 1.618。

```check
p = Integer(1)
for m, n in [(3, 2), (8, 5), (21, 13), (55, 34)]:
    p = (1 + 2*p)/(1 + p)
    same(p, Rational(m, n))
rounds((1 + sqrt(5))/2, "1.618")
```

## 练习 {#exercises}

:::: exercise 接近 1 的折扣 {#ex-3-1} ★
当 $\gamma=0.99$ 时，价值迭代需要多少次扫描才能保证误差缩小到千分之一？
::: solution
需要 $0.99^k\le10^{-3}$，所以 $k\ge\ln1000/\ln(1/0.99)\approx687.3$：688 次扫描，是 $\gamma=0.9$ 时的十倍以上。折扣因子越接近 1，对最坏情形的收敛速度保证就越弱。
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

? 采用精确评估并按上述规则处理并列时，为什么策略迭代在有限轮后就会停止？
- [ ] 因为价值按几何速度收敛
- [x] 因为在达到最优之前，每一轮都给出严格更好的策略，而确定性策略只有有限多个
- [ ] 因为折扣小于 1
> 并列时保留当前动作，所以没有策略会重复出现，各轮必定在最优策略处结束。
```
