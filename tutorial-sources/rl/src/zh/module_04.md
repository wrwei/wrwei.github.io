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

动态规划需要动态特性 $p(s',r\mid s,a)$。这些概率常常没有人能写出来，但谁都可以去试：游戏可以玩，机器人可以尝试，模拟器可以运行。**蒙特卡洛方法**（Monte Carlo methods）就从这样的经验中学习。要估计 $v_\pi(s)$，就遵循 $\pi$ 进行许多个回合，并对访问 $s$ 之后得到的回报求平均。**首次访问**（first-visit）蒙特卡洛方法在每个回合中只对第一次访问 $s$ 之后的回报求平均；**每次访问**（every-visit）蒙特卡洛方法则使用每一次访问。用 $G\leftarrow r+\gamma G$ 从回合的末尾往回计算回报很容易。

首次访问得到的回报是 $v_\pi(s)$ 的独立样本，从不由其他估计构造而来，所以它们的平均值是无偏的。有了 $n$ 个回报之后，这个平均值的标准误（standard error）约为 $\sigma/\sqrt n$，其中 $\sigma$ 是单个回报的标准差。每次访问的平均值略有偏差，但同样会收敛。与模块 1 一样，平均值可以增量地维护：$V(s)\leftarrow V(s)+\big(G-V(s)\big)/n$。代价是方差，因为一个回报取决于回合结束之前的每一个随机事件。而且在回合结束之前，什么也学不到。

本模块的例子使用一个小游戏。总分从 0 开始。每一轮你要么停下，得分就是你的总分；要么掷一个均匀的骰子，把掷出的点数加到总分上；如果总分超过 10，你得 0 分。取 $\gamma=1$ 时，一个总分的价值就是从它出发的期望得分；由于总分只会增加，动态规划（模块 3）可以从 10 开始往回计算。在 6 停下的价值是 6，从 6 掷骰子的价值是 $(7+8+9+10+0+0)/6\approx5.67$，所以你会停下。从 5 出发，掷骰子的价值是 $(6+7+8+9+10+0)/6\approx6.67$，比停下更大，所以你会掷骰子。从 7 往上，同样是停下最好。最好的策略是总分低于 6 时就掷骰子；从总分 0 出发，它的价值为 $40817/5832\approx6.999$。

::: example 游戏的精确价值
从 10 往回计算，每个总分的最佳价值是停下和掷骰子两者中较大的那个。在 6，停下（6）胜过掷骰子（34/6）；在 5，掷骰子（40/6）胜过停下（5）。从总分 0 出发的价值是 $40817/5832\approx6.999$。
```check
LIMIT = 10
v = {}
for s in range(LIMIT, -1, -1):
    roll = sum((v[s + d] if s + d <= LIMIT else 0) for d in range(1, 7))/Integer(6)
    v[s] = Max(s, roll)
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

贪心策略从不尝试它当前评价低的动作，所以这些动作的估计永远不会改进。通常的解决办法是像模块 1 那样，用 **ε-贪心**策略持续探索：在每个状态中，以概率 $\varepsilon$ 选择一个随机动作，否则选择贪心的动作。这样，蒙特卡洛控制会在以比率 $\varepsilon$ 探索的策略中找到最好的那个；让 $\varepsilon$ 随时间慢慢减小、趋于 0，就得到最优策略。

## 从另一个策略的数据中学习 {#off-policy}

有时数据来自一个策略，即**行为策略**（behaviour policy）$b$，而我们想要的是另一个策略的价值，即**目标策略**（target policy）$\pi$：比如旧系统记录下来的数据，或者用来评估一个谨慎策略的探索性试玩。这就是**异策略**（off-policy）学习。它需要**覆盖**（coverage）：凡是 $\pi(a\mid s)>0$ 的地方都有 $b(a\mid s)>0$，这样 $\pi$ 可能采取的每个动作有时都会被采取。

与 [AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 一样，对时刻 $t$ 的一次访问之后的回报 $G_t$ 重新加权，权重是回合的其余部分在 $\pi$ 下比在 $b$ 下的可能性大多少倍。两个策略下的转移概率相同，会相互抵消；对于在时刻 $T$ 结束的回合，剩下的是
$$
\rho=\prod_{k=t}^{T-1}\frac{\pi(a_k\mid s_k)}{b(a_k\mid s_k)} .
$$
**普通重要性采样**（ordinary importance sampling）对所有 $n$ 个回合的 $\rho G$ 求平均，即 $\frac1n\sum_i\rho_iG_i$：它是无偏的（练习 4.3），但少数几个权重很大的回合可能主导它。**加权重要性采样**（weighted importance sampling）改为除以总权重，即 $\sum_i\rho_iG_i/\sum_i\rho_i$。它是回报的加权平均，所以永远不会超出回报的取值范围，而且它的方差通常小得多。但只有一个回合时，无论权重是多少，它都返回这个回合的 $G$，所以它是有偏的；随着数据积累，偏差会消失。

::: example 确定性的目标策略
目标策略是确定性的，行为策略在两个动作中各以概率 1/2 选择一个。在一个包含三次决策的回合中，如果行为策略选择了目标策略的动作，$\rho$ 的相应因子就是 $1/(1/2)=2$，否则为 0。所以，一个自始至终与目标策略一致的回合有 $\rho=2^3=8$，其他任何回合则为 0。
```check
same((1/Rational(1, 2))**3, 8)
same((1/Rational(1, 2))**2*(0/Rational(1, 2)), 0)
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
print(f"Monte Carlo: {mean(returns):.3f} +/- {stdev(returns) / len(returns) ** 0.5:.3f}  (exact 6.999)")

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
    return sum(weighted_scores) / n, sum(weighted_scores) / sum(weights)


rng = random.Random(6)
batches = [off_policy(1000, rng) for _ in range(200)]
for name, i in (("ordinary", 0), ("weighted", 1)):
    estimates = [b[i] for b in batches]
    print(f"{name} importance sampling: mean {mean(estimates):.3f}, spread {stdev(estimates):.3f}")
```
```output
Monte Carlo: 7.025 +/- 0.021  (exact 6.999)
learned: 0:roll 1:roll 2:roll 3:roll 4:roll 5:roll 6:stop 7:stop 8:stop 9:stop 10:stop
ordinary importance sampling: mean 6.991, spread 0.783
weighted importance sampling: mean 7.014, spread 0.194
```
:::

蒙特卡洛估计与精确值相差约一个标准误。控制学到的贪心选择与最好的策略一致：低于 6 时掷骰子，从 6 起停下。两种异策略估计都集中在 7 附近，但普通估计的分散程度是加权估计的四倍：一批数据的普通估计在很大程度上取决于这批数据碰巧包含多少个罕见的、与目标策略一致的回合。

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
在骰子游戏中，行为策略以各 1/2 的概率掷骰子或停下，目标策略在总分低于 6 时掷骰子。行为策略的三个回合是：掷、掷、在 7 停下；掷、在 4 停下；掷、掷、掷、在 9 停下，其中停下之前的每次掷骰子都发生在总分低于 6 时。计算每个回合的权重，再计算两种重要性采样估计。
::: solution
第一个回合在三次决策上与目标策略一致：$\rho=2^3=8$，得分为 7。第二个回合在 4 停下，而目标策略在那里会掷骰子：$\rho=0$。第三个回合在四次决策上一致：$\rho=16$，得分为 9。普通重要性采样给出 $(8\times7+0+16\times9)/3=200/3\approx66.7$，对一个最高得分为 10 的游戏来说，这个值很荒谬。加权重要性采样给出 $200/24\approx8.33$。回合很少时，普通估计完全受制于它最大的那些权重。
```check
weights, scores = [8, 0, 16], [7, 4, 9]
ordinary = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(3)
weighted = sum(w*s_ for w, s_ in zip(weights, scores))/Integer(sum(weights))
same(ordinary, Rational(200, 3))
rounds(ordinary, "66.7")
rounds(weighted, "8.33")
```
:::
::::

:::: exercise 普通重要性采样是无偏的 {#ex-4-3} ★★★
证明：当 $b$ 覆盖 $\pi$ 时，$\mathbb E_b[\rho G]=\mathbb E_\pi[G]$。
::: solution
对完整的轨迹 $\tau=(s_0,a_0,r_1,s_1,\dots)$ 求和。$\tau$ 在一个策略下的概率是策略因子与转移因子的乘积，而转移因子对 $\pi$ 和 $b$ 是相同的，所以只要 $P_b(\tau)>0$，就有 $P_\pi(\tau)=\rho(\tau)\,P_b(\tau)$。覆盖意味着只有在 $P_b(\tau)>0$ 的地方才会有 $P_\pi(\tau)>0$。因此 $\mathbb E_b[\rho G]=\sum_\tau P_b(\tau)\rho(\tau)G(\tau)=\sum_\tau P_\pi(\tau)G(\tau)=\mathbb E_\pi[G]$。
```check
pb = [Rational(1, 4), Rational(1, 4), Rational(1, 2)]
ppi = [Rational(1, 2), 0, Rational(1, 2)]
G = [3, 5, -1]
rho = [p/q for p, q in zip(ppi, pb)]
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
- [x] 它的估计波动小得多，而且偏差会随着数据积累而消失
- [ ] 它不需要覆盖
> 除以总权重，可以防止少数几个大权重占据主导。
```
