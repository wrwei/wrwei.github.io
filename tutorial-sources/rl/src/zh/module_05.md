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

在回合制任务中，蒙特卡洛方法要等到回合结束，才能得到完整回报 $G_t$。对固定策略 $\pi$，[模块 2](module_02_ZH.html#values) 的贝尔曼方程表明，$v_\pi(s_t)$ 是给定 $s_t$ 时 $r_{t+1}+\gamma v_\pi(s_{t+1})$ 的条件期望。按 $\pi$ 走一步，就知道了奖励和下一个状态。**时序差分学习**（temporal-difference learning，TD，见 [Sutton，1988](https://mlanthology.org/mlj/1988/sutton1988mlj-learning/)）用当前估计代替未知的下一状态价值，据此更新当前状态的价值。
$$
V(s_t)\leftarrow V(s_t)+\alpha\big[r_{t+1}+\gamma V(s_{t+1})-V(s_t)\big].
$$
这就是 **TD(0)**。方括号中的部分是 **TD 误差**，
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),
$$
即一步目标与原先预测的差。终止状态的价值为 0。用一个估计更新另一个估计，称为**自举**（bootstrapping）。有了自举，TD 可以在回合中途学习，也能处理持续进行的任务。

考虑奖励有界的有限马尔可夫决策过程。假设始终按固定策略采样，无穷多次地访问每个非终止状态，并且每个状态的步长序列都满足[模块 6 的条件](module_06_ZH.html#updates)。当 $0\le\gamma<1$ 时，表格型 TD(0) 以概率 1 收敛到 $v_\pi$。在反复运行的回合中，若按该策略从任一状态出发都以概率 1 到达终止状态，也可以取 $\gamma=1$。参见 [Jaakkola、Jordan 和 Singh 关于收敛性的论文](https://papers.neurips.cc/paper_files/paper/1993/file/5807a685d1a9ab3b599035bc566ce2b9-Paper.pdf)。

::: example 两次更新
每个非终止状态都从 $V=0.5$ 开始，$\alpha=0.1$，$\gamma=1$。在两个价值都为 0.5 的状态之间走一步并得到 0，有 $\delta=0+0.5-0.5=0$，什么也不改变。最后一步得到 1 并结束回合，有 $\delta=1+0-0.5=0.5$，所以它离开的那个状态变为 $0.5+0.1\times0.5=0.55$。
```check
alpha = Rational(1, 10)
same(0 + Rational(1, 2) - Rational(1, 2), 0)
delta = 1 + 0 - Rational(1, 2)
same(Rational(1, 2) + alpha*delta, Rational(55, 100))
```
:::

## TD 与蒙特卡洛方法的比较 {#comparison}

固定当前状态 $s$ 和估计值 $V$，按 $\pi$ 行动直到回合终止。蒙特卡洛目标 $G_t$ 的均值为 $v_\pi(s)$。用 TD 目标的均值减去贝尔曼方程给出的真实价值，得到 TD 目标的偏差
$$
\gamma\,\mathbb E_\pi[V(s_{t+1})-v_\pi(s_{t+1})\mid s_t=s].
$$
不同后继状态的误差可能相互抵消。如果价值完全准确，TD 目标就是在已知 $s$、第一步奖励和后继状态时 $G_t$ 的条件期望。把之后的随机性平均掉，方差不会增大。使用近似价值时，TD 目标的方差往往仍然较小，但两者的方差大小没有固定的顺序。

一个标准的测试是**随机游走**。A 到 E 五个状态在两个出口之间排成一行。每个回合从中间的状态 C 出发，以相等的概率向左或向右移动，直到离开这一行。从右端离开得到 1，从左端离开得到 0，$\gamma=1$。这时，一个状态的价值就是从右端离开的概率；对公平的游走，它与到左出口的距离成正比：$1/6$、$2/6$、$3/6$、$4/6$ 和 $5/6$。

::: example 真实价值
在每个状态对两个一步目标取平均。从左端离开时目标为 0，从右端离开时目标为 $1+0=1$，其中 1 是最后一步的奖励，0 是后续价值。因此下面计算中两端填的是离开时的奖励。两个终止状态的价值都为 0。五个价值 $k/6$ 满足所有方程。

从 C 出发，完整回报等概率地取 0 或 1，方差为 $1/4$。使用真实价值时，TD 目标取 $1/3$ 或 $2/3$，方差为 $1/36$。故意试一对很差的估计 $V(B)=-0.5$ 和 $V(D)=1.5$，TD 目标的均值仍是 $1/2$，方差却变成了 1。
```check
v = [0] + [Rational(k, 6) for k in range(1, 6)] + [1]
for k in range(1, 6):
    same(v[k], (v[k - 1] + v[k + 1])/2)
for left, right, variance in [(v[0],v[6],Rational(1,4)), (v[2],v[4],Rational(1,36)), (-v[3],3*v[3],1)]:
    same((left + right)*Rational(1,2), v[3])
    same(((left - v[3])**2 + (right - v[3])**2)/2, variance)
```
:::

::: compute 随机游走上的 TD 与蒙特卡洛方法
把五个状态的估计值都初始化为 0.5。运行 100 个回合后，计算五个状态的均方根误差。独立运行 100 轮，再对误差取平均。每换一种配置就重设随机种子，让不同方法和步长使用相同的游走轨迹。蒙特卡洛方法采用每次访问法，每访问一次就更新一次，同一回合内的重复访问也算，每次都用该回合的最后一个奖励。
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

在试过的步长中，TD 的平均误差在 $\alpha=0.05$ 时最低，蒙特卡洛方法则在 $\alpha=0.02$ 时最低。这里 $0.034$ 不到 $0.085$ 的一半。较小的步长可以降低噪声，代价是初期学习较慢。这个比较只针对这里的训练回合数和这几种固定步长。

## n 步回报与 λ-回报 {#lambda}

TD(0) 向前看一步；蒙特卡洛方法一直看到回合结束。介于两者之间的 **n 步回报**（n-step return）先使用 $n$ 个实际奖励，然后自举：
$$
G_t^{(n)}=r_{t+1}+\gamma r_{t+2}+\cdots+\gamma^{n-1}r_{t+n}+\gamma^nV(s_{t+n}).
$$
取 $n=1$ 就得到 TD 目标。若回合在 $T$ 时刻结束，对所有 $n\ge T-t$ 都令 $G_t^{(n)}=G_t$。比较各个目标时保持 $V$ 不变。当 $0\le\lambda<1$ 时，**λ-回报**（λ-return）按几何权重对它们取平均。
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{\infty}\lambda^{n-1}G_t^{(n)},\qquad 0\le\lambda<1 .
$$
这些权重之和为 1。把尾部相同的完整回报合并为一项，所得的有限表达式也能定义端点 $\lambda=1$。
$$
G_t^\lambda=(1-\lambda)\sum_{n=1}^{T-t-1}\lambda^{n-1}G_t^{(n)}+\lambda^{T-t-1}G_t .
$$
取 $\lambda=0$ 时只剩一步回报。取 $\lambda=1$ 时，有限公式给出蒙特卡洛回报。若只余最后一步，求和项为空，无论 $\lambda$ 取何值，最后一项的权重都为 1。

从每个 n 步目标中减去 $V(s_t)$，按[练习 5.3](#ex-5-3) 的方法展开。对所有长度超过 $k$ 步的目标，TD 误差 $\delta_{t+k}$ 的折扣都是 $\gamma^k$，这些目标的总权重为 $\lambda^k$。因此
$$
G_t^\lambda-V(s_t)=\sum_{k=0}^{T-t-1}(\gamma\lambda)^k\delta_{t+k}.
$$
这个等式既能解释模块 9 的优势估计，也能解释 TD(λ) 的**资格迹**（eligibility trace）。每个回合开始时把所有状态的迹清零。每走一步，把各状态的迹都乘以 $\gamma\lambda$，再给当前状态的迹加 1。用 TD 误差乘以这些迹，就能把更新量分给先前访问过的状态。若步长相同，且保持 $V$ 不变，等回合结束才应用累积的更新量，结果就与按 λ-回报更新完全一致。在线更新 $V$ 会改变后续误差，两者可能不再相等。参见 [van Seijen 和 Sutton 的论文](https://proceedings.mlr.press/v32/seijen14.html)。

## 本站相关内容 {#elsewhere}

AI 系列在[模块 9](../ai/module_09_ZH.html#s6) 中把 TD 误差用于语言模型 PPO 的优势估计，那里只陈述了这些式子，没有推导。[数学基础，模块 24](../math/module_24_ZH.html#s6) 讨论蒙特卡洛估计的方差。

## 练习 {#exercises}

:::: exercise 沿一条轨迹的 TD 误差 {#ex-5-1} ★
一个回合依次访问 $s_1$、$s_2$ 和 $s_3$，然后结束，奖励依次为 0、0 和 1，$\gamma=1$。估计值为 $V(s_1)=0.4$、$V(s_2)=0.5$ 和 $V(s_3)=0.6$。计算这三个 TD 误差及其和。保持估计值不变，取 $\lambda=0.5$，再求从 $s_1$ 出发的 λ-回报。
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
l = symbols('l')
mix = (1-l)*(r1 + g*V1 + l*(r1 + g*r2 + g**2*V2)) + l**2*G0
same(expand(mix - V0), expand(d0 + g*l*d1 + (g*l)**2*d2))
same(mix.subs(l,0), r1 + g*V1)
same(mix.subs(l,1), G0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 一般而言，$V(s_t)$ 的 TD(0) 目标是什么？
- [ ] 回报 $G_t$
- [x] $r_{t+1}+\gamma V(s_{t+1})$
- [ ] 只有 $r_{t+1}$
> 给实际奖励加上折扣后的下一状态价值估计。到达终止状态时只剩奖励。

? 在 C 处使用真实价值时，哪个目标的方差为 $1/4$？
- [x] 蒙特卡洛回报
- [ ] TD 目标
- [ ] 一步的奖励
> 完整回报等概率地取 0 或 1。TD 目标的方差为 $1/36$，即时奖励始终为 0。

? 在 λ-回报中，$\lambda=0$ 和 $\lambda=1$ 分别给出什么？
- [ ] 折扣不同的两个蒙特卡洛目标
- [x] TD(0) 目标和蒙特卡洛回报
- [ ] 贪心策略和随机策略
> $\lambda=0$ 时，$G^\lambda$ 把全部权重放在一步回报上；$\lambda=1$ 时，它变成完整的回报。
```
