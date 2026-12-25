---
title: 策略梯度与演员–评论家
part: 3
minutes: 90
needs: 模块 5；对数导数技巧与基线
lead: 直接在整条轨迹上优化策略，并用一个学习得到的评论家降低方差。
goals:
  - 陈述回合式任务的策略梯度定理，其中使用后续回报和状态价值基线
  - 以 TD 误差作为优势，运行一次演员–评论家更新
  - 计算广义优势估计（GAE），并解释 λ 的作用
---

## 从一个答案到一条轨迹 {#theorem}

基于价值的方法学习价值，并根据这些价值贪心地行动。**策略梯度方法**（policy-gradient method）则把策略本身参数化为 $\pi_\theta(a\mid s)$，并沿它的期望回报 $J(\theta)=\mathbb E_{\pi_\theta}[G_0]$ 的梯度上升。它们能自然地处理很大的或连续的动作集合，能学习随机策略，也是用来微调语言模型的方法。

[AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#log-derivative) 推导了单次选择的梯度：$\nabla J=\mathbb E\big[R\,\nabla\ln\pi_\theta(a)\big]$。一条轨迹 $\tau=(s_0,a_0,r_1,s_1,\dots)$ 是一连串的选择。它的概率为
$$
P_\theta(\tau)=p(s_0)\prod_t\pi_\theta(a_t\mid s_t)\,p(s_{t+1},r_{t+1}\mid s_t,a_t),
$$
其中只有策略因子依赖于 $\theta$，所以 $\nabla\ln P_\theta(\tau)=\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)$：动态特性消去了，不需要模型就能估计梯度。于是，同样的对数导数技巧给出 $\nabla J=\mathbb E\big[G_0\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\big]$。

有两项改进不改变期望，通常还能降低方差。一个动作不能影响在它之前得到的奖励：一旦到达 $s_t$，这些奖励就已经确定，而且和 [AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#baseline) 中一样，$\mathbb E\big[\nabla\ln\pi_\theta(a_t\mid s_t)\mid s_t\big]=0$，所以这些奖励所在的项平均为零。因此每一项只需要从 $t$ 开始的奖励，即 $G_t$，称为**后续回报**（reward-to-go）。根据同一个事实，可以减去一个依赖于状态、但不依赖于动作的**基线**（baseline）。取 $\gamma=1$，就得到回合式任务的**策略梯度定理**：
$$
\nabla J(\theta)=\mathbb E_{\pi_\theta}\Big[\sum_t\nabla\ln\pi_\theta(a_t\mid s_t)\,\big(G_t-b(s_t)\big)\Big].
$$
常用的基线是 $v_\pi(s_t)$ 的一个估计 $V(s_t)$。这时 $G_t-V(s_t)$ 估计的是**优势**（advantage）$A(s_t,a_t)=q_\pi(s_t,a_t)-v_\pi(s_t)$，即这个动作比策略在该状态下的平均表现好多少；当 $V=v_\pi$ 时，这个估计没有偏差。带基线的 **REINFORCE** 采样一个回合，往回计算各步的回报，然后沿这个估计走一步。当折扣 $\gamma<1$ 时，精确的梯度还要用 $\gamma^t$ 给第 $t$ 步加权；实现中通常略去这个因子，所以它们的更新不再恰好是 $J$ 的梯度。

对于每个状态和动作各有一个 logit 的 softmax 策略，对状态 $s$ 的各个 logit 求导时，$\nabla\ln\pi_\theta(a\mid s)$ 等于 $e_a-\pi_\theta(\cdot\mid s)$，和 AI 与大语言模型的数学基础模块 12 中一样。当优势估计为正时，所选动作的 logit 增加，增加量是 $1-\pi_\theta(a\mid s)$ 与步长和优势的乘积，其他 logit 则减小；优势为负时情况相反。

## 演员–评论家 {#actor-critic}

REINFORCE 要等到回合结束，而 $G_t$ 带着回合剩余部分的全部噪声。**演员–评论家**（actor–critic）方法则像 TD 那样自举。**评论家**（critic）用 TD(0) 学习 $V\approx v_\pi$，**演员**（actor）把 TD 误差用作它的优势估计：
$$
\delta_t=r_{t+1}+\gamma V(s_{t+1})-V(s_t),\qquad\theta\leftarrow\theta+\alpha\,\delta_t\,\nabla\ln\pi_\theta(a_t\mid s_t).
$$
如果 $V$ 是精确的，在 $s_t$ 中采取 $a_t$ 之后，TD 误差的期望就恰好等于优势（练习 9.3）。TD 误差只依赖于一步的随机性，而不是整个剩余回合，所以它的波动比 $G_t-V(s_t)$ 小得多，代价是在 $V$ 不准确时带有一些偏差。演员和评论家都在每一步之后更新。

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

::: compute REINFORCE 与演员–评论家的比较
一条走廊有六个格子，目标在最右端。每次向左或向右移动的代价为 1，从第一个格子向左移动会留在原地，回合在到达目标时或 100 次移动之后结束，所以最好的回报是 $-5$。每种方法都学习一个 softmax 策略，每个格子和动作各有一个 logit，并用一张价值表作为基线或评论家。对 20 次设定了随机种子的运行求回报的平均值。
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
    returns = []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for _ in range(MAX_STEPS):
            p = policy(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, done = step(s, a)
            trajectory.append((s, a, r))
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
            for s_, a_, r_ in reversed(trajectory):
                G += r_
                advantage = G - V[s_]
                V[s_] += 0.1 * advantage
                p = policy(theta, s_)
                for b in (0, 1):
                    theta[s_][b] += step_size * advantage * ((b == a_) - p[b])
        returns.append(total)
    return returns


for method, step_size in (("REINFORCE", 0.1), ("REINFORCE", 0.01), ("actor-critic", 0.1)):
    rng = random.Random(11)
    runs = [train(method, 300, rng, step_size) for _ in range(20)]
    means = [sum(sum(r[i:i + 50]) for r in runs) / (50 * len(runs)) for i in range(0, 300, 50)]
    print(f"{method:12s} step {step_size:<4}: return per 50 episodes", [round(m, 1) for m in means])
```
```output
REINFORCE    step 0.1 : return per 50 episodes [-80.7, -81.0, -81.0, -81.0, -81.0, -81.0]
REINFORCE    step 0.01: return per 50 episodes [-11.7, -6.7, -6.1, -5.8, -5.7, -5.6]
actor-critic step 0.1 : return per 50 episodes [-8.5, -5.4, -5.2, -5.1, -5.1, -5.1]
```
:::

步长为 0.1 时，REINFORCE 失败了：早期接近 $-100$ 的回报给出几十的优势，每次更新把一个 logit 移动好几个单位，大多数运行锁定在一个永远到不了目标的策略上：平均值 $-81$ 意味着 20 次运行中有 16 次在每个回合都得到 $-100$，另外四次约为 $-5$。步长为 0.01 时它能学会，但很慢。演员–评论家用较大的步长，学得比这两者都快，因为它的 TD 误差很小，噪声也比整个回合的回报小得多。

## 广义优势估计 {#gae}

TD 误差的方差小，但除非 $V=v_\pi$，否则有偏差；蒙特卡洛优势 $G_t-V(s_t)$ 对任何 $V$ 都给出无偏的梯度，但噪声大。和[模块 5](module_05_ZH.html#lambda) 的 λ-回报一样，未来 TD 误差的加权和可以在两者之间过渡：
$$
\hat A_t=\sum_{l\ge0}(\gamma\lambda)^l\,\delta_{t+l}.
$$
这就是**广义优势估计**（generalised advantage estimation，GAE）。$\lambda=0$ 时，它就是 TD 误差 $\delta_t$；$\lambda=1$ 时，这个和裂项相消，得到 $G_t-V(s_t)$，正如[练习 5.3](module_05_ZH.html#ex-5-3) 所示。一般地，$n$ 步优势 $G_t^{(n)}-V(s_t)$ 以同样的方式裂项相消，得到 $\sum_{l<n}\gamma^l\delta_{t+l}$；再用 λ-回报的权重 $(1-\lambda)\lambda^{n-1}$ 对它们求平均，就得到 $\sum_l(\gamma\lambda)^l\delta_{t+l}$。所以 GAE 就是 λ-回报减去价值：$\hat A_t=G_t^\lambda-V(s_t)$。介于两者之间的 λ，通常取 0.9 到 0.97，用一点偏差换来方差的大幅降低。它可以往回计算，$\hat A_t=\delta_t+\gamma\lambda\hat A_{t+1}$，下一个模块中的 PPO 使用的就是这个优势估计。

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
一个回合的奖励依次为 1、0 和 2，$\gamma=1$。计算每一步的后续回报。
::: solution
$G_2=2$，$G_1=0+2=2$，$G_0=1+2=3$。
```check
r = [1, 0, 2]
same([sum(r[t:]) for t in range(3)], [3, 2, 2])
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
? 为什么环境的动态特性不出现在策略梯度中？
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
