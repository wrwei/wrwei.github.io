---
title: 时序差分学习
part: 2
minutes: 85
needs: 模块 4
lead: 每走一步就更新一次估计，而不是等到回合结束。
goals:
  - 应用 TD(0) 更新，并计算 TD 误差
  - 比较时序差分目标与蒙特卡洛目标的偏差和方差
  - 构造 n 步回报和 λ-回报，它们是模块 9 中优势估计的基础
---

## 从下一步中学习 {#td0}

蒙特卡洛方法要等待回报 $G_t$，而回报只有在回合结束时才知道。但[模块 2](module_02_ZH.html#values) 的贝尔曼方程说明，$v_\pi(s_t)$ 是 $r_{t+1}+\gamma v_\pi(s_{t+1})$ 的期望值。只走一步，你就已经有了它的一个样本，只需用当前估计代替 $v_\pi(s_{t+1})$。**时序差分学习**（temporal-difference learning，TD）把估计朝这个样本移动：
$$
V(s_t)\leftarrow V(s_t)+\alpha\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big].
$$
这就是 **TD(0)**。方括号中的部分是 **TD 误差**，
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),
$$
它是一步的意外程度：结果比估计预测的好多少，或差多少。终止状态的价值为 0。用一个估计去更新另一个估计，称为**自举**（bootstrapping）。自举让 TD 能够在回合进行中学习，也能在永不结束的任务中学习。对一个固定的策略，如果步长像[模块 6](module_06_ZH.html#updates) 中那样逐渐缩小，表格型 TD(0) 就收敛到 $v_\pi$（Sutton，1988；Jaakkola、Jordan 和 Singh，1994）。

::: example 两次更新
每个状态都从 $V=0.5$ 开始，$\alpha=0.1$，$\gamma=1$。在两个价值都为 0.5 的状态之间走一步并得到 0，有 $\delta=0+0.5-0.5=0$，什么也不改变。最后一步得到 1 并结束回合，有 $\delta=1+0-0.5=0.5$，所以它离开的那个状态变为 $0.5+0.1\times0.5=0.55$。
```check
alpha = Rational(1, 10)
same(0 + Rational(1, 2) - Rational(1, 2), 0)
delta = 1 + 0 - Rational(1, 2)
same(Rational(1, 2) + alpha*delta, Rational(55, 100))
```
:::

## TD 与蒙特卡洛方法的比较 {#comparison}

两种方法使用不同的目标。蒙特卡洛目标 $G_t$ 是 $v_\pi(s_t)$ 的无偏样本，但它取决于回合结束之前的每一个随机事件，所以波动很大。TD 目标 $r_{t+1}+\gamma V(s_{t+1})$ 只取决于一个随机步骤，所以波动较小，但只要 $V(s_{t+1})$ 不对，它就是有偏的。随着估计改进，偏差会缩小。在许多问题中，较小的方差占上风，TD 学得更快。

一个标准的测试是**随机游走**。A 到 E 五个状态在两个出口之间排成一行。每个回合从中间的状态 C 出发，以相等的概率向左或向右移动，直到离开这一行。从右端离开得到 1，从左端离开得到 0，$\gamma=1$。这时，一个状态的价值就是从右端离开的概率；对公平的游走，它与到左出口的距离成正比：$1/6$、$2/6$、$3/6$、$4/6$ 和 $5/6$。

::: example 真实价值
每个内部状态的价值是其相邻状态价值的平均，左出口的价值为 0，右出口的价值为 1。对 $k=1,\dots,5$，价值 $k/6$ 满足其中的每一个方程。
```check
v = [0] + [Rational(k, 6) for k in range(1, 6)] + [1]
for k in range(1, 6):
    same(v[k], (v[k - 1] + v[k + 1])/2)
```
:::

::: compute 随机游走上的 TD 与蒙特卡洛方法
让每个估计都从 0.5 开始，运行 100 个回合，并测量相对于真实价值的均方根误差。对每种方法和每个步长重复 100 次，再求平均。蒙特卡洛更新以固定的步长，把每个访问过的状态朝该回合的回报移动。
```python
import random

TRUE = [k / 6 for k in range(1, 6)]           # states A to E


def episode(rng):
    """Steps (state, reward, next state) from C until the walk leaves; -1 and 5 are the exits."""
    s, steps = 2, []
    while True:
        nxt = s + rng.choice((-1, 1))
        steps.append((s, 1.0 if nxt == 5 else 0.0, nxt))
        if nxt in (-1, 5):
            return steps
        s = nxt


def rms_error(V):
    return (sum((V[k] - TRUE[k]) ** 2 for k in range(5)) / 5) ** 0.5


def learn(method, alpha, episodes, rng):
    V = [0.5] * 5
    for _ in range(episodes):
        steps = episode(rng)
        G = steps[-1][1]                      # with gamma = 1 the return is the final reward
        for s, r, nxt in steps:
            if method == "TD":
                target = r + (V[nxt] if 0 <= nxt < 5 else 0.0)
            else:
                target = G
            V[s] += alpha * (target - V[s])
    return rms_error(V)


for method, alphas in (("TD", (0.02, 0.05, 0.1)), ("Monte Carlo", (0.01, 0.02, 0.03))):
    for alpha in alphas:
        rng = random.Random(7)
        error = sum(learn(method, alpha, 100, rng) for _ in range(100)) / 100
        print(f"{method:12s} alpha = {alpha:.2f}: error after 100 episodes {error:.3f}")
```
```output
TD           alpha = 0.02: error after 100 episodes 0.069
TD           alpha = 0.05: error after 100 episodes 0.034
TD           alpha = 0.10: error after 100 episodes 0.052
Monte Carlo  alpha = 0.01: error after 100 episodes 0.098
Monte Carlo  alpha = 0.02: error after 100 episodes 0.085
Monte Carlo  alpha = 0.03: error after 100 episodes 0.098
```
:::

每种方法都在它自己的最佳步长附近尝试；100 个回合之后，TD 的最佳误差不到蒙特卡洛方法的一半。较小的步长给出噪声较小的估计，但学得更慢，所以对给定的回合数，每种方法都有一个最佳步长。

## n 步回报与 λ-回报 {#lambda}

TD(0) 向前看一步；蒙特卡洛方法一直看到回合结束。介于两者之间的 **n 步回报**（n-step return）先使用 $n$ 个实际奖励，然后自举：
$$
G_t^{(n)}=r_{t+1}+\gamma r_{t+2}+\cdots+\gamma^{n-1}r_{t+n}+\gamma^nV(s_{t+n}).
$$
$n=1$ 时，它就是 TD 目标；一旦 $t+n$ 到达回合的末尾，它就是蒙特卡洛回报。**λ-回报**（λ-return）不只选一个 $n$，而是对它们全部求平均，权重按几何级数递减：
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{\infty}\lambda^{n-1}G_t^{(n)},\qquad 0\le\lambda\le1 .
$$
这些权重之和为 1。在于时刻 $T$ 结束的回合中，一旦 $t+n\ge T$，就有 $G_t^{(n)}=G_t$，所以尾部合并成一项：
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t .
$$
取 $\lambda=0$ 时只剩下一步回报，取 $\lambda=1$ 则得到蒙特卡洛回报。一种称为 TD(λ) 的算法可以一步一步地得到几乎相同的更新；如果 $V$ 只在每个回合结束时改变，两者就完全相同。它借助对最近访问过的状态的一种衰减记录来做到这一点，这种记录称为资格迹（eligibility trace）。TD(0) 是它在 $\lambda=0$ 时的情形。模块 9 把同样的平均用于优势，这就是广义优势估计（GAE）。

## 本站相关内容 {#elsewhere}

AI 系列在[模块 9](../ai/module_09_ZH.html#s6) 中把 TD 误差用于语言模型 PPO 的优势估计，那里只陈述了这些式子，没有推导。[数学基础，模块 24](../math/module_24_ZH.html#s6) 讨论蒙特卡洛估计的方差。

## 练习 {#exercises}

:::: exercise 沿一条轨迹的 TD 误差 {#ex-5-1} ★
一个回合依次访问 $s_1$、$s_2$ 和 $s_3$，然后结束，奖励依次为 0、0 和 1，$\gamma=1$。估计值为 $V(s_1)=0.4$、$V(s_2)=0.5$ 和 $V(s_3)=0.6$。计算这三个 TD 误差及其和。
::: solution
$\delta_1=0+0.5-0.4=0.1$，$\delta_2=0+0.6-0.5=0.1$，$\delta_3=1+0-0.6=0.4$。它们的和为 0.6，等于蒙特卡洛误差 $G_1-V(s_1)=1-0.4$。取 $\lambda=0.5$，从 $s_1$ 出发的 λ-回报为 $0.5\times0.5+0.25\times0.6+0.25\times1=0.65$，等于 $V(s_1)+\delta_1+\lambda\delta_2+\lambda^2\delta_3$：同样的 TD 误差加权和，会在模块 9 中以 GAE 的形式再次出现。
```check
V = [Rational(2, 5), Rational(1, 2), Rational(3, 5), 0]
r = [0, 0, 1]
deltas = [r[i] + V[i + 1] - V[i] for i in range(3)]
same(deltas, [Rational(1, 10), Rational(1, 10), Rational(2, 5)])
same(sum(deltas), 1 - V[0])
lam = Rational(1, 2)
G1, G2, G3 = 0 + V[1], 0 + 0 + V[2], 1
same((1 - lam)*(G1 + lam*G2) + lam**2*G3, Rational(65, 100))
same(V[0] + deltas[0] + lam*deltas[1] + lam**2*deltas[2], Rational(65, 100))
```
:::
::::

:::: exercise 两步回报 {#ex-5-2} ★★
取 $\gamma=0.9$，奖励 $r_{t+1}=1$、$r_{t+2}=2$，且 $V(s_{t+2})=5$，计算 $G_t^{(2)}$。
::: solution
$G_t^{(2)}=1+0.9\times2+0.81\times5=6.85$。
```check
g = Rational(9, 10)
same(1 + g*2 + g**2*5, Rational(685, 100))
```
:::
::::

:::: exercise 蒙特卡洛误差是 TD 误差之和 {#ex-5-3} ★★★
在一个回合中保持 $V$ 不变。证明 $G_t-V(s_t)=\sum_{k\ge0}\gamma^k\delta_{t+k}$，求和一直进行到回合结束。
::: solution
写出 $G_t=r_{t+1}+\gamma G_{t+1}$，再加上并减去 $\gamma V(s_{t+1})$：
$$
G_t-V(s_t)=\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big]+\gamma\big(G_{t+1}-V(s_{t+1})\big)=\delta_t+\gamma\big(G_{t+1}-V(s_{t+1})\big).
$$
重复这一步，直到终止状态，那里的回报和价值都为 0。中间的价值两两相消，这是一个裂项求和。
```check
g, V0, V1, V2, r1, r2, r3 = symbols('g V0 V1 V2 r1 r2 r3')
G0 = r1 + g*r2 + g**2*r3
d0, d1, d2 = r1 + g*V1 - V0, r2 + g*V2 - V1, r3 + g*0 - V2
same(expand(G0 - V0), expand(d0 + g*d1 + g**2*d2))
```
:::
::::

## 自测 {#quiz}

```quiz
? $V(s_t)$ 的 TD(0) 目标是什么？
- [ ] 回报 $G_t$
- [x] $r_{t+1}+\gamma V(s_{t+1})$
- [ ] 只有 $r_{t+1}$
> 一个真实的奖励，再加上对到达之处的当前估计。

? 哪个目标是无偏的，但方差更大？
- [x] 蒙特卡洛回报
- [ ] TD 目标
- [ ] 一步的奖励
> 回报取决于直到回合结束的每一个随机事件。

? 在 λ-回报中，$\lambda=0$ 和 $\lambda=1$ 分别给出什么？
- [ ] 折扣不同的两个蒙特卡洛目标
- [x] TD(0) 目标和蒙特卡洛回报
- [ ] 贪心策略和随机策略
> $\lambda=0$ 时，$G^\lambda$ 把全部权重放在一步回报上；$\lambda=1$ 时，它变成完整的回报。
```
