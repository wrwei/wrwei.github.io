---
title: 马尔可夫决策过程与价值函数
part: 1
minutes: 85
needs: 模块 1；几何级数；解线性方程组
lead: 精确地表述一个序贯决策问题，并通过解线性方程组求出一个策略的价值。
goals:
  - 定义马尔可夫决策过程、策略和折扣回报
  - 写出贝尔曼期望方程，并把它作为线性方程组求解
  - 解释折扣对决策视野的影响
---

## 状态、动作与回报 {#mdp}

在老虎机中，一次选择只影响它自己的奖励。在大多数问题中，一次选择还会改变接下来的情形：游戏中走的一步，迷宫中的一次转弯，机器人迈出的一步。**马尔可夫决策过程**（MDP）描述这类问题。在第 $t$ 步，智能体观察到一个**状态** $s_t$，并选择一个**动作** $a_t$；环境以一个奖励 $r_{t+1}$ 和下一个状态 $s_{t+1}$ 作为回应。**动态特性**（dynamics）给出每种结果的概率，
$$
p(s',r\mid s,a)=P(s_{t+1}=s',\ r_{t+1}=r\mid s_t=s,\ a_t=a),
$$
而**马尔可夫性质**是说，更早的一切都无关紧要：当前的状态和动作包含了关于接下来会发生什么的全部信息。**策略**（policy）$\pi(a\mid s)$ 是在状态 $s$ 中选择动作 $a$ 的概率。

有些任务会在一个**终止状态**结束，并被划分为一个个**回合**（episode）；另一些任务永远持续下去。智能体追求大的期望**回报**（return），即未来奖励的折扣和，
$$
G_t=r_{t+1}+\gamma r_{t+2}+\gamma^2r_{t+3}+\cdots=\sum_{k=0}^{\infty}\gamma^kr_{t+k+1},
$$
其中**折扣**（discount）$0\le\gamma\le1$，对永不结束的任务要求 $\gamma<1$。由此立即得到两个事实。回报满足 $G_t=r_{t+1}+\gamma G_{t+1}$，因此可以从一个回合的末尾往回计算回报。另外，每一步都得到奖励 1，其价值为 $1+\gamma+\gamma^2+\cdots=1/(1-\gamma)$，所以 $1/(1-\gamma)$ 相当于智能体的视野：比这远得多的奖励几乎不起作用。取 $\gamma=0.5$ 时，10 步之后的奖励权重为 $0.5^{10}\approx0.001$，而取 $\gamma=0.9$ 时为 $0.9^{10}\approx0.35$。在回合式任务中，终止状态之后的奖励都记为 0，所以终止状态的价值为 0。

::: example 两个回报
取 $\gamma=0.9$，永远每一步都得到奖励 1，价值为 $1/(1-0.9)=10$。一个奖励依次为 0、0 和 1 的回合，往回计算得到 $G_2=1$、$G_1=0+0.9\times1=0.9$ 和 $G_0=0+0.9\times0.9=0.81$。
```check
g = Rational(9, 10)
k = symbols('k', integer=True, nonnegative=True)
same(summation(g**k, (k, 0, oo)), 10)
G2 = 1
G1 = 0 + g*G2
G0 = 0 + g*G1
same([G0, G1, G2], [Rational(81, 100), Rational(9, 10), 1])
rounds(Rational(1, 2)**10, "0.001")
rounds(Rational(9, 10)**10, "0.35")
```
:::

## 价值函数 {#values}

一个状态在某个策略下的**价值**，是从它出发的期望回报：
$$
v_\pi(s)=\mathbb E_\pi\big[G_t\mid s_t=s\big],\qquad q_\pi(s,a)=\mathbb E_\pi\big[G_t\mid s_t=s,\ a_t=a\big].
$$
第二个量是**动作价值**，它固定第一个动作，之后遵循 $\pi$。把回报拆成第一个奖励和其余部分，$G_t=r_{t+1}+\gamma G_{t+1}$，再用全期望公式，以第一个动作、奖励和下一个状态为条件。第一步按 $\pi$ 和 $p$ 的概率发生；由马尔可夫性质，从下一个状态 $s'$ 起，回报其余部分的期望是 $v_\pi(s')$。所以
$$
v_\pi(s)=\sum_a\pi(a\mid s)\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma\,v_\pi(s')\big].
$$
这就是**贝尔曼期望方程**：一个状态的价值，等于期望的即时奖励加上到达之处的折扣价值。同样的一步推导给出 $q_\pi(s,a)=\sum_{s',r}p(s',r\mid s,a)[r+\gamma v_\pi(s')]$ 和 $v_\pi(s)=\sum_a\pi(a\mid s)\,q_\pi(s,a)$。

## 作为线性方程组求解 {#linear}

对一个有限 MDP（状态、动作和奖励都只有有限多个的 MDP）和一个固定的策略，把各状态的价值收集成一个向量 $v$。设 $r_\pi(s)$ 是从 $s$ 出发走一步的期望奖励，$P_\pi(s,s')$ 是从 $s$ 移动到 $s'$ 的概率，两者都在 $\pi$ 下计算。所有状态的贝尔曼方程合在一起写成
$$
v=r_\pi+\gamma P_\pi v,\qquad\text{因此}\qquad(I-\gamma P_\pi)\,v=r_\pi .
$$
当 $\gamma<1$ 时，这个方程组总是恰好有一个解。$P_\pi x$ 的每个分量都是 $x$ 各分量的概率加权平均，所以它的绝对值不超过 $x$ 中绝对值最大的分量。如果 $(I-\gamma P_\pi)x=0$，那么 $x=\gamma P_\pi x$，于是 $x$ 中绝对值最大的分量至多是它自身的 $\gamma$ 倍，这迫使 $x=0$。一个系数矩阵为方阵的方程组，如果右端为 0 时只有解 $x=0$，那么对任何右端都恰好有一个解。

::: example 一台机器及其维修
一台机器要么运转良好（状态 1），要么已经磨损（状态 2）。机器良好时，策略运行它，得到 2，之后机器以概率 0.5 保持良好，否则磨损；机器磨损时，策略修理它，什么也得不到，下一步机器又恢复良好。所以 $P_\pi=\begin{bmatrix}0.5&0.5\\1&0\end{bmatrix}$，$r_\pi=(2,0)$。取 $\gamma=0.9$，解 $(I-0.9P_\pi)v=r_\pi$ 得到 $v=(400/29,\ 360/29)\approx(13.79,\ 12.41)$。磨损状态的价值较低，但低得不多：只有一步没有奖励，然后就恢复工作。
```check
P = Matrix([[Rational(1, 2), Rational(1, 2)], [1, 0]])
rpi = Matrix([2, 0])
v = (eye(2) - Rational(9, 10)*P).solve(rpi)
same(v, Matrix([Rational(400, 29), Rational(360, 29)]))
rounds(v[0], "13.79")
rounds(v[1], "12.41")
same(rpi + Rational(9, 10)*P*v, v)
```
:::

::: compute 走向目标的随机游走
在一个 3 × 3 的网格上，一个游走者以相等的概率向北、东、南或西移动，撞到边缘时留在原地，直到到达右上角的目标。每次移动得到 −1，没有折扣（$\gamma=1$）。目标的价值为 0，所以进入目标的移动不计入 $P$。这个方程组仍然只有一个解，因为游走者从每个格子出发都以概率 1 到达目标；这时 $-v(s)$ 就是期望的移动次数。
```python
import numpy as np

SIZE, GOAL = 3, (0, 2)
cells = [(r, c) for r in range(SIZE) for c in range(SIZE) if (r, c) != GOAL]
index = {cell: i for i, cell in enumerate(cells)}

P = np.zeros((len(cells), len(cells)))      # moves between non-terminal cells
reward = np.full(len(cells), -1.0)          # every move costs 1
for (r, c) in cells:
    for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
        nr, nc = r + dr, c + dc
        if not (0 <= nr < SIZE and 0 <= nc < SIZE):
            nr, nc = r, c                   # bumped into an edge
        if (nr, nc) != GOAL:
            P[index[(r, c)], index[(nr, nc)]] += 0.25

v = np.linalg.solve(np.eye(len(cells)) - P, reward)
for r in range(SIZE):
    print("  ".join(f"{0.0 if (r, c) == GOAL else v[index[(r, c)]]:6.1f}" for c in range(SIZE)))
```
```output
 -22.5   -16.0     0.0
 -25.0   -21.5   -16.0
 -27.0   -25.0   -22.5
```
:::

从最远的角落出发，游走者平均需要 27 次移动才能到达目标。这些价值关于经过目标的对角线对称，网格本身也是如此。

## 本站相关内容 {#elsewhere}

[微积分，模块 14](../calculus/module_14_ZH.html#geometric) 求出 $1/(1-\gamma)$ 背后的几何级数之和，[线性代数，模块 2](../linear-algebra/module_02_ZH.html#solutions) 求解线性方程组。[数学基础，模块 13](../math/module_13_ZH.html#s5) 把矩阵的幂与特征值联系起来，[模块 23](../math/module_23_ZH.html#s5) 给出推导贝尔曼方程时用到的全期望公式。AI 系列在[模块 9](../ai/module_09_ZH.html#s6) 中把语言模型的生成写成一个 MDP，它的状态是提示和到目前为止的词元。

## 练习 {#exercises}

:::: exercise 一个折扣回报 {#ex-2-1} ★
一个回合的奖励依次为 1、0、0 和 5。取 $\gamma=0.5$，计算它的回报 $G_0$。
::: solution
$G_0=1+0.5\times0+0.25\times0+0.125\times5=1.625$。
```check
same(1 + Rational(1, 2)*0 + Rational(1, 4)*0 + Rational(1, 8)*5, Rational(13, 8))
rounds(Rational(13, 8), "1.625")
```
:::
::::

:::: exercise 从不修理 {#ex-2-2} ★★
改变机器的策略：机器磨损时继续运行它，每步得到 1，并永远保持磨损。取 $\gamma=0.9$，求出两个状态的价值，并与修理策略比较。
::: solution
现在磨损状态满足 $v(2)=1+0.9\,v(2)$，所以 $v(2)=10$。于是 $v(1)=2+0.9\,(0.5\,v(1)+0.5\times10)$，所以 $0.55\,v(1)=6.5$，$v(1)=130/11\approx11.82$。两个价值都低于修理策略下的价值（13.79 和 12.41），所以在两个状态下修理都更好。
```check
v1, v2 = symbols('v1 v2')
sol = solve([Eq(v2, 1 + Rational(9, 10)*v2), Eq(v1, 2 + Rational(9, 10)*(Rational(1, 2)*v1 + Rational(1, 2)*v2))], [v1, v2])
same(sol[v2], 10)
same(sol[v1], Rational(130, 11))
rounds(sol[v1], "11.82")
holds(sol[v1] < Rational(400, 29) and sol[v2] < Rational(360, 29))
```
:::
::::

:::: exercise 平移奖励会改变答案 {#ex-2-3} ★★★
在一个持续性任务中，证明给每个奖励加上常数 $c$，会给每个价值加上 $c/(1-\gamma)$，所以最好的策略不变。然后考虑一个回合式任务：三步之外的目标会结束回合，每次移动的代价为 1，$\gamma=0.9$。比较直接走向目标和永远游荡这两种做法，在给每个奖励加 2 之前和之后的结果。
::: solution
无论策略如何，每个回报都增加 $c+\gamma c+\gamma^2c+\cdots=c/(1-\gamma)$，所以所有价值平移相同的量。在回合式任务中，直接走向目标得到 $-1-0.9-0.81=-2.71$，永远游荡得到 $-1/(1-0.9)=-10$，所以智能体会走向目标。加 2 之后，每次移动得到 $+1$：直接走向目标得到 $2.71$，游荡得到 $10$，所以智能体会避开目标。长度不同的回合收集到的附加常数个数不同，这就是平移会改变最好的策略的原因。
```check
g = Rational(9, 10)
k = symbols('k', integer=True, nonnegative=True)
same(summation(2*g**k, (k, 0, oo)), 2/(1 - g))
go = -(1 + g + g**2)
stay = -1/(1 - g)
same([go, stay], [-Rational(271, 100), -10])
holds(go > stay)
same([1 + g + g**2, 1/(1 - g)], [Rational(271, 100), 10])
holds(1 + g + g**2 < 1/(1 - g))
```
:::
::::

## 自测 {#quiz}

```quiz
? 马尔可夫性质说的是什么？
- [x] 下一个状态和奖励只取决于当前的状态和动作
- [ ] 策略必须是确定性的
- [ ] 奖励与动作无关
> 更早的一切都已概括在当前状态中：你只需要 $p(s',r\mid s,a)$。

? 取 $\gamma=0.99$，永远每一步都得到奖励 1，价值是多少？
- [ ] 99
- [x] 100
- [ ] 它没有有限的价值
> $1/(1-\gamma)=1/0.01=100$。

? 为什么当 $\gamma<1$ 时，$(I-\gamma P_\pi)v=r_\pi$ 恰好有一个解？
- [ ] 因为 $P_\pi$ 是对称的
- [x] 因为 $x=\gamma P_\pi x$ 迫使 $x=0$：求平均不会使最大的分量变大，而 $\gamma<1$ 会使它缩小
- [ ] 因为奖励有界
> $P_\pi x$ 的每个分量都是 $x$ 各分量的平均，所以 $\max|x|\le\gamma\max|x|$，只有 $x=0$ 满足这个不等式。
```
