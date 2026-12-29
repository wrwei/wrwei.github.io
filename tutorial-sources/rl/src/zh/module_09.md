---
title: 策略梯度与演员–评论家
part: 3
minutes: 90
needs: 模块 5；对数导数技巧与基线
lead: 用整条轨迹优化策略，考察学习得到的评论家怎样影响偏差和方差。
goals:
  - 陈述回合式任务的策略梯度定理，其中使用后续回报和状态价值基线
  - 以 TD 误差作为优势，运行一次演员–评论家更新
  - 计算广义优势估计（GAE），并解释 λ 的作用
---

## 从一个答案到一条轨迹 {#theorem}

基于价值的方法根据学到的价值选择动作，通常也会进行一定的探索。**策略梯度方法**（policy-gradient method）则把策略本身参数化为 $\pi_\theta(a\mid s)$，并沿它的期望回报 $J(\theta)=\mathbb E_{\pi_\theta}[G_0]$ 的梯度上升。它们能自然地处理很大的或连续的动作集合，能学习随机策略，也用于某些语言模型微调方法。

[AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#log-derivative) 推导了单次选择的梯度：$\nabla J=\mathbb E\big[R\,\nabla\ln\pi_\theta(a)\big]$。推导中假设时域有限，奖励有界，每个状态的可选动作集合有限且固定，策略对这些动作给出的概率均为正且可微。一条轨迹 $\tau=(s_0,a_0,r_1,s_1,\dots)$ 是一连串的选择。它的概率为
$$
P_\theta(\tau)=p(s_0)\prod_t\pi_\theta(a_t\mid s_t)\,p(s_{t+1},r_{t+1}\mid s_t,a_t),
$$
初始分布和环境动态固定，只有策略因子依赖于 $\theta$，所以 $\nabla\ln P_\theta(\tau)=\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)$：环境动态仍然决定哪些轨迹更常出现，但计算这个对数概率的梯度（也称为**得分函数**，score）无须环境模型。于是，同样的对数导数技巧给出 $\nabla J=\mathbb E\big[G_0\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\big]$。

以下两项改进保持期望不变，还有可能降低方差。以抽取 $a_t$ 前截至 $s_t$ 的完整历史 $H_t$ 为条件。即使到达 $s_t$ 的不同路径累计奖励各异，给定这段历史后，过去的奖励已经确定。和 [AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#baseline) 中一样，$\mathbb E[\nabla\ln\pi_\theta(a_t\mid s_t)\mid H_t]=\sum_a\nabla\pi_\theta(a\mid s_t)=0$。因此，过去的奖励乘以这个对数梯度，期望为零。我们可以只保留**后续回报**（reward-to-go）$G_t$，再减去抽取动作前就已确定的**基线**（baseline）$b(s_t)$。更新演员时，把基线当作常数处理。取 $\gamma=1$，回合式任务的**策略梯度定理**可以写成
$$
\nabla J(\theta)=\mathbb E_{\pi_\theta}\Big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,\big(G_t-b(s_t)\big)\Big].
$$
常用的基线是 $v_\pi(s_t)$ 的一个估计 $V(s_t)$。这时 $G_t-V(s_t)$ 估计的是**优势**（advantage）$A(s_t,a_t)=q_\pi(s_t,a_t)-v_\pi(s_t)$，即这个动作比策略在该状态下的平均表现好多少；当 $V=v_\pi$ 时，这个估计没有偏差。带基线的 **REINFORCE** 采样一个回合，往回计算各步的回报，然后沿这个估计走一步。当折扣 $\gamma<1$ 时，精确的梯度还要用 $\gamma^t$ 给第 $t$ 步加权；把 $G_0$ 拆成过去的折扣奖励与 $\gamma^t G_t$ 两部分，就能看出这个因子的来历。按步求和时略去它，通常会改变更新的期望。

对于每个状态和动作各有一个 logit 的 softmax 策略，对状态 $s$ 的各个 logit 求导时，$\nabla\ln\pi_\theta(a\mid s)$ 等于 $e_a-\pi_\theta(\cdot\mid s)$，和 AI 与大语言模型的数学基础模块 12 中一样。单看 $\gamma=1$ 时的一项，若优势估计为正，所选动作的 logit 增加，增加量是 $1-\pi_\theta(a\mid s)$ 与步长和优势的乘积，其他 logit 则减小；优势为负时情况相反。

## 演员–评论家 {#actor-critic}

REINFORCE 要等到回合结束，而 $G_t$ 带着回合剩余部分的全部噪声。一步**演员–评论家**（actor–critic）方法像 TD 那样自举。**评论家**（critic）用 TD(0) 学习 $V\approx v_\pi$，**演员**（actor）把 TD 误差用作它的优势估计：
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),\qquad\theta\leftarrow\theta+\alpha\,\delta_t\,\nabla\ln\pi_\theta(a_t\mid s_t).
$$
在终止状态取 $V=0$。若 $V=v_\pi$，给定 $s_t,a_t$ 时，TD 误差的期望恰好等于优势（练习 9.3）。在这种情况下，用条件均值替代后续的随机回报不会增大条件方差。评论家估计不准时可能引入偏差，方差也未必减小。这里演员和评论家每步都更新，共用更新前算出的 TD 误差。上式中演员的更新略去了外层因子 $\gamma^t$，它在本实验中恒为一。

::: example 一步演员–评论家更新
在某个状态中，向左和向右的 logit 为 $(0,0)$，智能体向右移动，得到 $r=-1$。评论家的价值为 $V(s)=-4$ 和 $V(s')=-2$，$\gamma=1$。TD 误差为 $\delta=-1+(-2)-(-4)=1$：这次移动的结果比评论家预期的好。评论家的步长为 0.1，它把 $V(s)$ 移到 $-4+0.1\times1=-3.9$。演员取 $\alpha=0.1$，给 logit 加上 $0.1\times1\times\big((0,1)-(0.5,0.5)\big)$，logit 变为 $(-0.05,0.05)$，所以向右移动的概率从 0.5 升到约 0.525。
```check
delta = -1 + (-2) - (-4)
same(delta, 1)
same(-4 + Rational(1, 10)*delta, -Rational(39, 10))
logits = Matrix([0, 0]) + Rational(1, 10)*delta*(Matrix([0, 1]) - Matrix([Rational(1, 2), Rational(1, 2)]))
same(logits, Matrix([-Rational(1, 20), Rational(1, 20)]))
rounds(exp(logits[1])/(exp(logits[0]) + exp(logits[1])), "0.525")
```
:::

::: example 两次经过同一格子
考虑一个只有两步的任务。第一步向左撞墙，智能体留在原地。第二步向右。每步代价为 1，$\gamma=1$，基线为零。两次访问时，两个动作的概率都为 0.5。对向右的 logit，两次的对数梯度分别为 $-0.5$ 和 $0.5$。REINFORCE 的梯度贡献合计为 $(-2)(-0.5)+(-1)(0.5)=0.5$。取步长 0.1，该 logit 增加 0.05。即使倒序计算，两次对数梯度也都要用生成这个回合的策略。
```check
p_right = Rational(1, 2)
scores = [a_ - p_right for a_ in (0, 1)]
change = sum(z_*g_ for z_, g_ in zip(scores, (-2, -1)))
same(change, Rational(1, 2))
same(Rational(1, 10)*change, Rational(1, 20))
```
:::

::: compute REINFORCE 与演员–评论家的比较
走廊有六个格子。智能体从最左端出发，每次移动的代价为 1，在起点向左移动会留在原地。到达最右端或用完 100 次移动机会，任务就结束。取 $\gamma=1$，最好的回报为 $-5$。这个[时限](https://arxiv.org/abs/1712.00378)属于任务本身，到时后续价值取零。完整状态包括剩余时间，但这里的 softmax 策略表和价值表让同一格子在不同时刻共用表项，这限制了评论家的精度。
REINFORCE 保留采样时的动作概率，为演员固定一份基线。即使多次经过同一格子，计算梯度也用原来的策略和基线。价值表另行更新，供下一回合使用。每种设置用一个固定种子的随机数流做 20 次运行。每 50 个回合报告一次分段平均回报，并统计最后一段中从未到达目标的运行次数。
```python
import math
import random

LENGTH, MAX_STEPS = 6, 100


def policy(theta, s):
    m = max(theta[s])
    e = [math.exp(z - m) for z in theta[s]]
    return [v / sum(e) for v in e]                  # probabilities of left and right


def step(s, a):
    s = max(0, s - 1) if a == 0 else s + 1
    return s, -1.0, s == LENGTH - 1


def train(method, episodes, rng, step_size):
    theta = [[0.0, 0.0] for _ in range(LENGTH)]
    V = [0.0] * LENGTH
    returns, timed_out = [], []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for t in range(MAX_STEPS):
            p = policy(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, goal = step(s, a)
            done = goal or t + 1 == MAX_STEPS      # a true deadline in this task
            trajectory.append((s, a, r, p))
            total += r
            if method == "actor-critic":
                delta = r + (0.0 if done else V[nxt]) - V[s]          # gamma = 1
                V[s] += 0.1 * delta
                for b in (0, 1):
                    theta[s][b] += step_size * delta * ((b == a) - p[b])
            s = nxt
            if done:
                break
        if method == "REINFORCE":
            G = 0.0
            baseline = V[:]                        # fixed before using this episode
            for s_, a_, r_, p in reversed(trajectory):
                G += r_
                advantage = G - baseline[s_]
                V[s_] += 0.1 * (G - V[s_])
                for b in (0, 1):
                    theta[s_][b] += step_size * advantage * ((b == a_) - p[b])
        returns.append(total)
        timed_out.append(not goal)
    return returns, timed_out


for method, step_size in (("REINFORCE", 0.1), ("REINFORCE", 0.01), ("actor-critic", 0.1)):
    rng = random.Random(11)
    runs = [train(method, 300, rng, step_size) for _ in range(20)]
    means = [sum(sum(r[i:i + 50]) for r, _ in runs) / (50 * len(runs)) for i in range(0, 300, 50)]
    failed = sum(all(flags[-50:]) for _, flags in runs)
    print(f"{method:12s} step {step_size:<4}: means", [round(m, 1) for m in means],
          "runs with no goal in last 50:", failed)
```
```output
REINFORCE    step 0.1 : means [-40.5, -38.3, -38.3, -38.3, -38.3, -38.3] runs with no goal in last 50: 7
REINFORCE    step 0.01: means [-10.9, -6.6, -6.2, -5.9, -5.7, -5.6] runs with no goal in last 50: 0
actor-critic step 0.1 : means [-8.5, -5.4, -5.2, -5.1, -5.1, -5.1] runs with no goal in last 50: 0
```
:::

步长取 0.1 时，REINFORCE 的 20 次运行中，有 7 次在最后 50 个回合中一次也没到达目标。这是逐次统计的结果。仅凭平均值 $-38.3$ 无法反推出失败次数。长回合中梯度之和可能很大，动作概率一旦被推到接近零，探索就可能停滞。步长取 0.01 时，REINFORCE 进步较为平稳。本实验中，演员–评论家更早取得接近 $-5$ 的平均回报。它利用一步误差在线更新。这些回报本身无法衡量梯度的方差，也不能说明哪种方法在其他任务上更好。

## 广义优势估计 {#gae}

对完整回合使用与当前动作无关的基线，配上正确的时间权重，蒙特卡洛项 $G_t-V(s_t)$ 能给出无偏的策略梯度估计。不过，若 $V$ 不准确，把这一项当作优势估计时，其条件均值仍可能有偏差。用近似的未来价值自举，连梯度估计也可能出现偏差。和[模块 5](module_05_ZH.html#lambda) 的 λ-回报一样，可以对后续 TD 误差加权求和，在两者间过渡。计算过程中固定评论家。
$$
\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\,\delta_{t+l}.
$$
这就是[**广义优势估计**](https://arxiv.org/abs/1506.02438)（generalised advantage estimation，GAE）。求和到回合结束为止。$\lambda=0$ 时得到 $\delta_t$。$\lambda=1$ 时各项相消，得到 $G_t-V(s_t)$，见[练习 5.3](module_05_ZH.html#ex-5-3)。一般地，$n$ 步优势 $G_t^{(n)}-V(s_t)$ 等于 $\sum_{l=0}^{n-1}\gamma^l\delta_{t+l}$。若还剩 $m=T-t$ 步，给每个 $n<m$ 的回报分配权重 $(1-\lambda)\lambda^{n-1}$，把剩余权重 $\lambda^{m-1}$ 全部分配给最后的 $m$ 步回报。含有 $\delta_{t+l}$ 的各项权重合计为 $\lambda^l$，所以 $\hat A_t=G_t^\lambda-V(s_t)$。

令 $\hat A_T=0$，再用 $\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$ 倒推。若只是提前停止采样，任务还在继续，就在截断处结束递推，但最后一个 TD 误差仍要用末次观测到的状态价值自举。此时即使 $\lambda=1$ 也保留自举项。下个模块的 PPO 实验取 $\lambda=0.95$。

::: example 三步上的 GAE
奖励为 $(0,0,1)$，访问的三个状态的价值为 $V=(0.5,0.6,0.8)$，$\gamma=1$，$\lambda=0.5$。TD 误差为 $0+0.6-0.5=0.1$、$0+0.8-0.6=0.2$ 和 $1+0-0.8=0.2$。往回计算，$\hat A_2=0.2$，$\hat A_1=0.2+0.5\times0.2=0.3$，$\hat A_0=0.1+0.5\times0.3=0.25$。从第一个状态出发的 λ-回报为 $0.5\times(0.6+0.5\times0.8)+0.25\times1=0.75$，而 $0.75-0.5=0.25$，结果相同。取 $\lambda=1$ 时，$\hat A_0=0.1+0.2+0.2=0.5=G_0-V(s_0)$。
```check
r, V = [0, 0, 1], [Rational(1, 2), Rational(3, 5), Rational(4, 5), 0]
d = [r[t] + V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(1, 10), Rational(1, 5), Rational(1, 5)])
lam = Rational(1, 2)
A2 = d[2]
A1 = d[1] + lam*A2
A0 = d[0] + lam*A1
same([A0, A1, A2], [Rational(1, 4), Rational(3, 10), Rational(1, 5)])
same((1 - lam)*(V[1] + lam*V[2]) + lam**2*1 - V[0], A0)
same(sum(d), sum(r) - V[0])
```
:::

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#baseline) 证明了基线不会使梯度产生偏差，并衡量了它能把方差降低多少。AI 系列模块 9 在[“使用 PPO 的 RLHF”](../ai/module_09_ZH.html#s6)中，用价值模型和 GAE 通过 PPO 微调语言模型。它把第 $t$ 步的奖励记作 $r_t$，所以它的 TD 误差是 $r_t+\gamma V(s_{t+1})-V(s_t)$；本系列记作 $r_{t+1}$。

## 练习 {#exercises}

:::: exercise 后续回报 {#ex-9-1} ★
一个回合的奖励依次为 1、0 和 2，$\gamma=1$。计算每一步的后续回报。若改取 $\gamma=0.5$ 且不用基线，$\mathbb E[G_0]$ 的精确梯度公式中每步的对数梯度应乘以多少？
::: solution
$G_2=2$，$G_1=0+2=2$，$G_0=1+2=3$。加上折扣后，各步回报为 $(1.5,1,2)$。再分别乘以 $(1,0.5,0.25)$，得到系数 $(1.5,0.5,0.5)$。
```check
r = [1, 0, 2]
same([sum(r[t:]) for t in range(3)], [3, 2, 2])
g = Rational(1, 2)
returns = [sum(g**j * v_ for j, v_ in enumerate(r[t:])) for t in range(3)]
same(returns, [Rational(3, 2), 1, 2])
same([g**t * v_ for t, v_ in enumerate(returns)], [Rational(3, 2), g, g])
```
:::
::::

:::: exercise 手算 GAE {#ex-9-2} ★★
奖励为 $(1,0,1)$，访问的三个状态的价值为 $V=(2,1.5,1)$，之后回合结束，$\gamma=0.9$，$\lambda=0.8$。计算三个 TD 误差和三个优势估计。
::: solution
$\delta_0=1+0.9\times1.5-2=0.35$，$\delta_1=0+0.9\times1-1.5=-0.6$，$\delta_2=1+0-1=0$。$\gamma\lambda=0.72$，往回计算：$\hat A_2=0$，$\hat A_1=-0.6$，$\hat A_0=0.35+0.72\times(-0.6)=-0.082$。第一个动作在一步之后看起来不错，但再下一步结果很差，GAE 把这一点也考虑了进去。
```check
g, lam = Rational(9, 10), Rational(4, 5)
r, V = [1, 0, 1], [2, Rational(3, 2), 1, 0]
d = [r[t] + g*V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(35, 100), -Rational(6, 10), 0])
A2 = d[2]
A1 = d[1] + g*lam*A2
A0 = d[0] + g*lam*A1
same([A0, A1, A2], [-Rational(82, 1000), -Rational(6, 10), 0])
w = [1-lam, lam*(1-lam), lam**2]
targets = [sum(g**j*r[j] for j in range(n)) + g**n*V[n] for n in (1, 2, 3)]
same(sum(w), 1)
same(sum(wi*gi for wi, gi in zip(w, targets)) - V[0], A0)
```
:::
::::

:::: exercise TD 误差估计的是优势 {#ex-9-3} ★★★
证明：如果 $V=v_\pi$，那么 $\mathbb E\big[\delta_t\mid s_t=s,\ a_t=a\big]=q_\pi(s,a)-v_\pi(s)$。
::: solution
$\mathbb E[\delta_t\mid s,a]=\mathbb E\big[r_{t+1}+\gamma v_\pi(s_{t+1})\mid s,a\big]-v_\pi(s)$。第一项是 $\sum_{s',r}p(s',r\mid s,a)\big[r+\gamma v_\pi(s')\big]$，根据[模块 2](module_02_ZH.html#values) 中动作价值与状态价值之间的关系，它就是 $q_\pi(s,a)$。
```check
p = [Rational(1, 4), Rational(3, 4)]
rew, vnext, g, vs = [2, -1], [3, 5], Rational(1, 2), 1
q = sum(pi_*(ri + g*vi) for pi_, ri, vi in zip(p, rew, vnext))
expected_delta = sum(pi_*(ri + g*vi - vs) for pi_, ri, vi in zip(p, rew, vnext))
same(expected_delta, q - vs)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么轨迹的对数梯度 $\nabla\ln P_\theta(\tau)$ 中不含环境的动态特性？
- [x] 它们不依赖于 $\theta$，所以在 $\nabla\ln P_\theta(\tau)$ 中消去了
- [ ] 因为环境是确定性的
- [ ] 因为评论家估计了它们
> 轨迹的概率中，只有策略因子依赖于 $\theta$。

? 在演员–评论家中，评论家提供什么？
- [ ] 要采取的动作
- [x] 一个价值估计，由它构成 TD 误差，并用作优势
- [ ] 一个奖励模型
> 演员沿 $\delta_t\nabla\ln\pi_\theta(a_t\mid s_t)$ 走一步。

? 当 $\lambda=0$ 时，GAE 估计是什么？
- [x] 一步 TD 误差 $\delta_t$
- [ ] 蒙特卡洛优势 $G_t-V(s_t)$
- [ ] 零
> 全部权重都落在 $\sum_l(\gamma\lambda)^l\delta_{t+l}$ 的第一项上。
```
