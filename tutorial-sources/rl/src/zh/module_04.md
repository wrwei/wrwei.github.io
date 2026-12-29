---
title: 蒙特卡洛方法
part: 2
minutes: 80
needs: 模块 3；蒙特卡洛标准误；重要性比率
lead: 不知道动态特性，也能从完整的回合估计价值，并用一个策略的数据了解另一个策略。
goals:
  - 通过对采样得到的回报求平均，估计一个策略的价值
  - 用 ε-贪心蒙特卡洛控制改进一个策略
  - 用普通重要性采样和加权重要性采样对行为策略做校正，并比较它们的方差
---

## 对回报求平均 {#prediction}

动态规划需要动态特性 $p(s',r\mid s,a)$。即使不知道这些概率，我们往往也能通过试玩游戏或运行模拟器来采样。**蒙特卡洛方法**（Monte Carlo methods）就从这样的经验中学习。要估计 $v_\pi(s)$，就遵循 $\pi$ 进行许多个回合，并对访问 $s$ 之后得到的回报求平均。**首次访问**（first-visit）蒙特卡洛方法在访问过 $s$ 的回合中，每个回合只取第一次访问 $s$ 后的回报，再对各回合求平均。**每次访问**（every-visit）蒙特卡洛方法则使用每一次访问。用 $G\leftarrow r+\gamma G$ 从回合的末尾往回计算回报很容易。

固定策略和初始状态分布，各回合独立采样。由马尔可夫性质，各回合首次访问该状态所得回报的均值都是 $v_\pi(s)$。若有 $n$ 个这样的独立回报，且单次回报的标准差 $\sigma$ 有限，那么平均值无偏，标准误（standard error）为 $\sigma/\sqrt n$。与模块 1 一样，收到第 $n$ 个样本时，可按 $V(s)\leftarrow V(s)+\big(G-V(s)\big)/n$ 更新平均值。这个目标包含直到回合结束的所有随机影响，方差可能很大。

同一回合中多次访问所得的回报会有重叠。每次访问法在小样本中可能有偏。各回合独立同分布时，如果每回合访问次数的期望为正且有限，且各次访问所得回报的绝对值之和的期望也有限，每次访问法仍然收敛。

::: example 一个回合，两种平均
从一个状态出发，每走一步得到奖励 1，然后以各 $1/2$ 的概率回到原状态或结束回合。这里不折扣未来奖励。回合长度 $L$ 满足 $\mathbb E[L]=1+\tfrac12\mathbb E[L]$，所以期望为 2。首次访问法的估计值为 $L$。每次访问法对 $L,L-1,\ldots,1$ 取平均，得到 $(L+1)/2$。只观察一个回合时，这个估计值的期望仅为 $3/2$。
```check
k = symbols('k', positive=True, integer=True)
same(summation(k/2**k, (k, 1, oo)), 2)
same(summation((k+1)/2**(k+1), (k, 1, oo)), Rational(3, 2))
```
:::

下面用一个小游戏来学习。总分从 0 开始。每轮可以停下，以当前总分作为最终得分，也可以掷一个均匀的六面骰子，把掷出的点数加到总分上。若总分超过 10，游戏立即结束，最终得 0 分。只有最后一步才给出得分作为奖励。取 $\gamma=1$，一个总分的价值就是从它出发、按给定策略行动时的期望得分。每次掷骰子总分都会增加，状态不会重复，因此可以用动态规划从 10 开始往回计算。

::: example 游戏的精确价值
从高分往低分算，假设后续都采取最优行动，每个总分取停下与掷骰子中价值较大的一个。从 10 到 7，都是停下更好。在 6，掷骰子的价值是 $(7+8+9+10+0+0)/6\approx5.67$，所以应停下。在 5，掷骰子的价值是 $(6+7+8+9+10+0)/6\approx6.67$，所以应掷骰子。低于 5 时，即使只掷一次就停下，也比立即停下好。最优策略是总分低于 6 时掷骰子，达到或超过 6 就停下。从 0 出发的价值为 $40817/5832\approx6.999$。
```check
LIMIT = 10
v = {}
for s in range(LIMIT, -1, -1):
    roll = sum((v[s + d] if s + d <= LIMIT else 0) for d in range(1, 7))/Integer(6)
    v[s] = Max(s, roll)
rounds(Rational(34, 6), "5.67")
rounds(Rational(40, 6), "6.67")
same(sum((s6 if s6 <= LIMIT else 0) for s6 in range(7, 13))/Integer(6), Rational(34, 6))
holds(Rational(34, 6) < 6)
same(sum((v[5 + d] if 5 + d <= LIMIT else 0) for d in range(1, 7))/Integer(6), Rational(40, 6))
same(v[0], Rational(40817, 5832))
holds(all((v[s_] > s_) == (s_ < 6) for s_ in range(11)))
rounds(v[0], "6.999")
```
:::

## 控制 {#control}

要在没有模型的情况下改进策略，只有状态价值是不够的：根据 $v$ 选出最好的动作，需要用 $p$ 向前看一步。因此，蒙特卡洛控制估计的是**动作价值** $Q(s,a)$，即对在 $s$ 中采取 $a$ 之后得到的回报求平均。然后它像策略迭代那样改进策略，使策略关于 $Q$ 贪心，如此反复。

纯贪心可能一直不尝试某个被低估的动作。**ε-贪心**策略以概率 $\varepsilon$ 在所有动作中均匀随机选择，否则选择贪心动作。若有两个动作且 $\varepsilon=0.1$，并列时按固定规则选出一个，那么首选动作的概率为 0.95，另一个为 0.05。在已知精确动作价值时，这种分配能在每个动作的概率至少为 0.05 的约束下使平均价值最大。

在游戏中重新往回计算，每个总分处都取 $0.95\max(q_{\rm roll},q_{\rm stop})+0.05\min(q_{\rm roll},q_{\rm stop})$。首选动作仍在总分 6 时改变，但保留探索时，起始价值只有约 6.283。下面的控制程序用样本估计动作价值，每个回合结束后更新。有限次运行未必能找准每个状态的首选动作。如果逐渐减小 $\varepsilon$，仍须确保关心的状态与动作组合持续得到采样。单靠减小探索率无法保证这一点。

```check
explore = {}
for s in range(10, -1, -1):
    roll = sum(explore.get(s + d, 0) for d in range(1, 7))/Integer(6)
    holds(roll > s if s < 6 else roll < s)
    explore[s] = (19*max(roll, s) + min(roll, s))/20
rounds(explore[0], "6.283")
```

## 从另一个策略的数据中学习 {#off-policy}

有时数据来自一个策略，即**行为策略**（behaviour policy）$b$，而我们想要的是另一个策略的价值，即**目标策略**（target policy）$\pi$：比如旧系统记录下来的数据，或者用来评估一个谨慎策略的探索性试玩。这就是**异策略**（off-policy）学习。它需要**覆盖**（coverage）：凡是 $\pi(a\mid s)>0$ 的地方都有 $b(a\mid s)>0$，这样 $\pi$ 可能采取的每个动作有时都会被采取。

估计状态价值时，从各个独立回合中选取访问过 $s$ 的回合，每回合只取首次访问。假设两个策略都以概率 1 终止。以从 $s$ 出发为条件，将后续轨迹在 $\pi$ 下的概率除以在 $b$ 下的概率，用所得比率给回报 $G_t$ 加权。环境的动态特性相同，对应因子相消。若在时刻 $t$ 访问、时刻 $T$ 结束，就把从访问到最后一个动作的各个[单步比率](../ai-maths/module_13_ZH.html#ratio)相乘，
$$
\rho=\prod_{k=t}^{T-1}\frac{\pi(a_k\mid s_k)}{b(a_k\mid s_k)} .
$$
**普通重要性采样**（ordinary importance sampling）对这样的 $n$ 个回报计算 $\frac1n\sum_i\rho_iG_i$。有覆盖且在 $\pi$ 下回报的绝对值期望有限时，它是无偏的（练习 4.3），但少数几个大权重可能主导结果。

**加权重要性采样**（weighted importance sampling）在总权重为正时计算 $\sum_i\rho_iG_i/\sum_i\rho_i$。估计值在样本回报的范围内，但单个大权重仍可能主导结果。若所有权重均为零，比值无定义，下面的程序会单独报告这种情况。若两个策略的各个动作概率都为正，且只有一个回合，权重就会约掉。此时估计值的期望等于行为策略的价值，可能与目标价值不同。在有覆盖且独立采样的条件下，权重的平均值趋于 1，加权回报的平均值趋于目标价值，因此两者之比是一致估计量。若回报有界，在总权重为零时约定任一有界的替代值，偏差也会趋于零。参见 [Sutton 与 Barto 第 5.5 节](https://www.andrew.cmu.edu/course/10-703/textbook/BartoSutton.pdf#page=127)。

::: example 确定性的目标策略
目标策略是确定性的，行为策略在两个动作中各以概率 1/2 选择一个。假设每个回合都恰好有三次决策。如果行为策略选择了目标策略的动作，$\rho$ 的相应因子就是 $1/(1/2)=2$，否则为 0。所以，一个自始至终与目标策略一致的回合有 $\rho=2^3=8$，其他任何回合则为 0。因此，只抽取一个回合时，它的权重为零的概率是 $7/8$。
```check
same((1/Rational(1, 2))**3, 8)
same((1/Rational(1, 2))**2*(0/Rational(1, 2)), 0)
same(1 - Rational(1, 2)**3, Rational(7, 8))
```
:::

::: compute 骰子游戏的三种估计
用蒙特卡洛方法评估策略“总分低于 6 时掷骰子”，取 $\varepsilon=0.1$ 运行蒙特卡洛控制，再根据一个随机掷骰子或停下的行为策略的试玩，异策略地估计同一个策略的价值。两种重要性采样估计各在 200 批、每批 1,000 个回合上重复，以观察它们的波动有多大。
```python
import random
from statistics import mean, stdev

LIMIT, TARGET = 10, 6          # bust above 10; the target policy stops at 6 or more


def play(policy, rng):
    """Play one episode; return the (total, action) pairs and the score."""
    total, steps = 0, []
    while True:
        action = policy(total, rng)
        steps.append((total, action))
        if action == "stop":
            return steps, total
        total += rng.randint(1, 6)
        if total > LIMIT:
            return steps, 0


def target(total, rng):
    return "roll" if total < TARGET else "stop"


def behaviour(total, rng):
    return rng.choice(("roll", "stop"))


rng = random.Random(4)
returns = [play(target, rng)[1] for _ in range(10_000)]
print(f"Monte Carlo: {mean(returns):.3f} +/- {stdev(returns) / len(returns) ** 0.5:.3f}  (exact 40817/5832)")

# Monte Carlo control with epsilon-greedy exploration
Q = {(s, a): 0.0 for s in range(LIMIT + 1) for a in ("roll", "stop")}
N = dict.fromkeys(Q, 0)


def epsilon_greedy(total, rng, epsilon=0.1):
    if rng.random() < epsilon:
        return rng.choice(("roll", "stop"))
    return max(("roll", "stop"), key=lambda a: Q[(total, a)])


rng = random.Random(5)
for _ in range(50_000):
    steps, score = play(epsilon_greedy, rng)
    for s, a in steps:          # totals only grow, so each pair occurs at most once
        N[(s, a)] += 1
        Q[(s, a)] += (score - Q[(s, a)]) / N[(s, a)]
print("learned:", " ".join(f"{s}:{max(('roll', 'stop'), key=lambda a: Q[(s, a)])}" for s in range(LIMIT + 1)))


def off_policy(n, rng):
    weights, weighted_scores = [], []
    for _ in range(n):
        steps, score = play(behaviour, rng)
        rho = 1.0
        for s, a in steps:
            rho *= (1.0 if a == target(s, rng) else 0.0) / 0.5
        weights.append(rho)
        weighted_scores.append(rho * score)
    mass = sum(weights)
    total = sum(weighted_scores)
    return total / n, total / mass if mass else None


rng = random.Random(6)
batches = [off_policy(1000, rng) for _ in range(200)]
for name, i in (("ordinary", 0), ("weighted", 1)):
    estimates = [b[i] for b in batches if b[i] is not None]
    if len(estimates) != len(batches):
        print(name, "batches with zero total weight:", len(batches) - len(estimates))
    if len(estimates) < 2:
        continue
    print(f"{name} importance sampling: mean {mean(estimates):.3f}, spread {stdev(estimates):.3f}")
```
```output
Monte Carlo: 7.025 +/- 0.021  (exact 40817/5832)
learned: 0:roll 1:roll 2:roll 3:roll 4:roll 5:roll 6:stop 7:stop 8:stop 9:stop 10:stop
ordinary importance sampling: mean 6.991, spread 0.783
weighted importance sampling: mean 7.014, spread 0.194
```
:::

第一行给出估计值及其标准误的估计。本次运行中，控制程序打印的贪心选择与最优策略一致。这一行没有体现训练时的随机探索。200 批数据的总权重都为正。两种异策略估计的平均值都接近 7，但普通估计在各批次间的样本标准差约为加权估计的四倍。普通估计对一批数据中恰好有多少个回合与目标策略一致很敏感。这个比较针对本游戏和这两个策略。

## 本站相关内容 {#elsewhere}

[数学基础，模块 24](../math/module_24_ZH.html#s6) 报告蒙特卡洛估计时，同时给出它们的标准误和随机种子。[AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 为了重复使用较旧策略的样本而引入重要性比率，PPO 正是在这种场合使用它们。

## 练习 {#exercises}

:::: exercise 往回计算回报 {#ex-4-1} ★
一个回合的奖励依次为 −1、−1、−1 和 10。取 $\gamma=0.9$，计算 $G_3$、$G_2$、$G_1$ 和 $G_0$。
::: solution
$G_3=10$，$G_2=-1+0.9\times10=8$，$G_1=-1+0.9\times8=6.2$，$G_0=-1+0.9\times6.2=4.58$。
```check
g = Rational(9, 10)
G3 = 10
G2 = -1 + g*G3
G1 = -1 + g*G2
G0 = -1 + g*G1
same([G0, G1, G2, G3], [Rational(458, 100), Rational(62, 10), 8, 10])
```
:::
::::

:::: exercise 三个回合，两种估计 {#ex-4-2} ★★
在骰子游戏中，行为策略以各 1/2 的概率掷骰子或停下，目标策略在总分低于 6 时掷骰子。行为策略在第一个回合掷出 3、4 后停下，第二个回合掷出 4 后就停下，第三个回合掷出 2、3、4 后停下。计算每个回合的权重，再计算两种重要性采样估计。
::: solution
第一个回合在三次决策上与目标策略一致：$\rho=2^3=8$，得分为 7。第二个回合在 4 停下，而目标策略在那里会掷骰子：$\rho=0$。第三个回合在四次决策上一致：$\rho=16$，得分为 9。普通重要性采样给出 $(8\times7+0+16\times9)/3=200/3\approx66.7$，对一个最高得分为 10 的游戏来说，这个值很荒谬。加权重要性采样给出 $200/24\approx8.33$。回合很少时，普通估计完全受制于它最大的那些权重。
```check
weights, scores = [], []
for dice in [[3, 4], [4], [2, 3, 4]]:
    totals = [sum(dice[:k]) for k in range(len(dice) + 1)]
    match = all(t < 6 for t in totals[:-1]) and totals[-1] >= 6
    weights.append(2**len(totals) if match else 0)
    scores.append(totals[-1])
same(weights, [8, 0, 16])
same(scores, [7, 4, 9])
ordinary = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(3)
weighted = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(sum(weights))
same(ordinary, Rational(200, 3))
rounds(ordinary, "66.7")
rounds(weighted, "8.33")
```
:::
::::

:::: exercise 普通重要性采样是无偏的 {#ex-4-3} ★★★
证明：对从同一状态出发的完整回合，若 $b$ 覆盖 $\pi$，且在 $\pi$ 下回报的绝对值期望有限，则 $\mathbb E_b[\rho G]=\mathbb E_\pi[G]$。
::: solution
对完整的轨迹 $\tau=(s_0,a_0,r_1,s_1,\dots)$ 求和。$\tau$ 在一个策略下的概率是策略因子与转移因子的乘积，而转移因子对 $\pi$ 和 $b$ 是相同的，所以只要 $P_b(\tau)>0$，就有 $P_\pi(\tau)=\rho(\tau)\,P_b(\tau)$。覆盖意味着只有在 $P_b(\tau)>0$ 的地方才会有 $P_\pi(\tau)>0$。因此 $\mathbb E_b[\rho G]=\sum_\tau P_b(\tau)\rho(\tau)G(\tau)=\sum_\tau P_\pi(\tau)G(\tau)=\mathbb E_\pi[G]$。
```check
pb = [Rational(1, 4), Rational(1, 4), Rational(1, 2)]
ppi = [Rational(1, 2), 0, Rational(1, 2)]
G = [3, 5, -1]
rho = [p/q for p, q in zip(ppi, pb)]
same(sum(q*r for q, r in zip(pb, rho)), 1)
same(sum(q*r*g_ for q, r, g_ in zip(pb, rho, G)), sum(p*g_ for p, g_ in zip(ppi, G)))
```
:::
::::

## 自测 {#quiz}

```quiz
? 用蒙特卡洛方法估计 $v_\pi$ 时，用什么代替动态特性 $p(s',r\mid s,a)$？
- [x] 由经验得到的完整回合
- [ ] 小于 1 的折扣
- [ ] 奖励的精确模型
> 它对实际的回报求平均，所以需要会结束的回合。

? 为什么蒙特卡洛控制估计 $Q(s,a)$，而不是 $V(s)$？
- [ ] 因为 $q$ 的方差更小
- [x] 因为没有模型时，仅凭状态价值无法知道哪个动作最好
- [ ] 因为回报只对动作有定义
> 根据 $V$ 选择动作，需要用 $p$ 向前看一步。

? 为什么人们常常更喜欢加权重要性采样，而不是普通重要性采样？
- [ ] 它是无偏的
- [x] 它可能减小方差，且在给定假设下具有一致性
- [ ] 它不需要覆盖
> 除以正的总权重能将估计限制在样本回报的范围内。单个大权重仍有可能主导结果。
```
