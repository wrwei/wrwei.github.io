---
title: 多臂老虎机中的探索与利用
part: 1
minutes: 85
needs: 期望与贝叶斯定理；了解 Hoeffding 界和 Beta–伯努利更新会有帮助
lead: 在收益需要靠学习才能知道的几个选项之间反复做选择，并衡量探索的代价。
goals:
  - 增量地估计动作价值，并解释为什么固定步长能跟踪变化的问题
  - 用遗憾比较 ε-贪心、UCB 和汤普森采样
  - 更新 Beta 后验，并用从中抽取的样本选择一个臂
---

## 学习一个动作的价值 {#values}

**多臂老虎机**（multi-armed bandit）是强化学习中最简单的问题。在每一步 $t$，你从 $k$ 个动作中选择一个，并得到一个奖励。这些动作习惯上称为臂（arm），奖励服从的分布只取决于所选的臂。臂 $a$ 有一个未知的平均奖励 $q(a)$，称为它的**动作价值**（action value）。目标是在许多步中收集尽可能多的奖励。除此之外，一步与下一步之间没有别的变化：你的选择会影响奖励，但不会影响你接下来面对的情形。难点在于，你只能了解你尝试过的臂。

把一个臂拉动 $n$ 次之后，它的价值的一个自然估计是这些奖励的平均值。平均值不必从头重新计算。如果 $Q_{n-1}$ 是前 $n-1$ 个奖励的平均值，那么
$$
Q_n=Q_{n-1}+\frac1n\big(r_n-Q_{n-1}\big).
$$
这个形式会在本系列中反复出现：新估计 = 旧估计 + 步长 ×（目标 − 旧估计）。括号中是旧估计相对于最新奖励的误差，更新只朝这个奖励移动一部分距离。

用固定步长 $\alpha$ 代替 $1/n$，把更新展开得到
$$
Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i .
$$
越早的奖励，权重按几何级数越小。如果一个臂的均值随时间漂移（这与上面的老虎机不同），估计会跟着它变；代价是估计永远不会稳定下来。$1/n$ 平均给每个奖励相同的权重 $1/n$，在没有漂移时这是对的。

::: example 四个奖励
一个臂的奖励依次为 1、0、1 和 1。增量更新给出 $Q_1=1$、$Q_2=1+\tfrac12(0-1)=0.5$、$Q_3=0.5+\tfrac13(1-0.5)\approx0.667$ 和 $Q_4=\tfrac23+\tfrac14(1-\tfrac23)=0.75$，正是这四个奖励的平均值。
```check
r = [1, 0, 1, 1]
Q = [r[0]]
for n in range(2, 5):
    Q.append(Q[-1] + Rational(1, n)*(r[n - 1] - Q[-1]))
same(Q, [1, Rational(1, 2), Rational(2, 3), Rational(3, 4)])
rounds(Q[2], "0.667")
same(Q[3], Rational(sum(r), 4))
```
:::

## 探索与遗憾 {#regret}

总是拉动估计值最高的臂，称为**贪心**（greedy）。贪心的失败可能是永久性的：如果一个较差的臂碰巧早早给出了奖励，而较好的臂没有，贪心可能再也不会尝试较好的臂（练习 1.3）。学习需要**探索**（exploration），即拉动看起来较差的臂来估计它们，代价是牺牲**利用**（exploitation），即从看起来最好的臂收集奖励。

学习的代价用**遗憾**（regret）衡量：与总是拉动最好的臂相比所损失的奖励，最好的臂的价值为 $q^*=\max_a q(a)$。记 $\Delta_a=q^*-q(a)$ 为臂 $a$ 的差距，$N_T(a)$ 为它在 $T$ 步中被拉动的次数。由于每拉动一次臂 $a$ 平均损失 $\Delta_a$，
$$
T\text{ 步后的遗憾}=Tq^*-\mathbb E\Big[\sum_{t=1}^Tr_t\Big]=\sum_a\Delta_a\,\mathbb E[N_T(a)].
$$
好的方法很少拉动差的臂，拉动很差的臂的次数还要更少。

**ε-贪心**（ε-greedy）随机地探索：它以概率 $\varepsilon$ 拉动一个均匀随机选取的臂，否则就贪心地选择。即使估计已经正确，它仍以固定的比率拉动差的臂，所以它的遗憾与 $T$ 成正比地增长。

**UCB** 即置信上界（upper confidence bound），它在不确定的地方探索。它先把每个臂各拉动一次，然后拉动使下式取最大值的臂
$$
Q(a)+c\sqrt{\frac{\ln t}{N(a)}} .
$$
对尝试次数少的臂，加成项很大，并随着尝试次数增加而缩小。它来自奖励在 0 和 1 之间时的 Hoeffding 界：真实价值比 $N$ 个奖励的平均值高出 $u$ 以上的概率至多为 $e^{-2Nu^2}$。令这个概率等于 $t^{-4}$，得到 $u=\sqrt{2\ln t/N}$，也就是 $c=\sqrt2$ 时的加成项（这种方法称为 UCB1）。只有当一个臂的乐观得分低于另一个臂时，它才会被搁置。UCB 的遗憾只像 $\ln T$ 那样增长，而一般来说，没有任何方法能比对数增长做得更好。

::: example 两个臂，两种方法
两个臂分别以概率 0.4 和 0.6 给出奖励 1。一旦 ε-贪心的估计正确，取 $\varepsilon=0.1$ 时，它以概率 $\varepsilon/2=0.05$ 选中较差的臂，每次拉动损失 $0.05\times0.2=0.01$，每 1,000 次拉动约损失 10，永远如此。在 $t=100$ 时，取 $c=\sqrt2$，假设 UCB 已经拉动较差的臂 10 次、较好的臂 89 次，并且两个估计都完全准确。较差的臂得分为 $0.4+\sqrt{2\ln100/10}\approx0.4+0.960=1.360$，较好的臂为 $0.6+\sqrt{2\ln100/89}\approx0.922$，所以 UCB 会再次尝试较差的臂。
```check
rounds(Rational(1, 10)/2*(Rational(3, 5) - Rational(2, 5)), "0.01")
rounds(sqrt(2*log(100)/10), "0.960")
rounds(Rational(2, 5) + sqrt(2*log(100)/10), "1.360")
rounds(Rational(3, 5) + sqrt(2*log(100)/89), "0.922")
holds(Rational(2, 5) + sqrt(2*log(100)/10) > Rational(3, 5) + sqrt(2*log(100)/89))
```
:::

## 汤普森采样 {#thompson}

第三种方法为每个臂的价值保留一个完整的后验分布。$\mathrm{Beta}(\alpha,\beta)$ 分布在 $[0,1]$ 上的密度与 $\theta^{\alpha-1}(1-\theta)^{\beta-1}$ 成正比，均值为 $\alpha/(\alpha+\beta)$，方差为 $\alpha\beta/\big((\alpha+\beta)^2(\alpha+\beta+1)\big)$。对一个以未知概率 $\theta$ 给出奖励 1 的臂，从均匀先验 $\mathrm{Beta}(1,1)$ 出发。贝叶斯定理把先验乘以 $s$ 次成功和 $f$ 次失败的似然 $\theta^s(1-\theta)^f$，所以后验为 $\mathrm{Beta}(1+s,1+f)$，均值为 $(1+s)/(2+s+f)$。**汤普森采样**（Thompson sampling）从每个臂的后验中抽取一个值，然后拉动抽到的值最大的臂。这样，每个臂被拉动的概率，就是根据目前的证据它是最好的臂的概率。拉动次数少的臂后验较宽，所以有时会抽到较高的值而被尝试；明显差的臂几乎从不会这样。

::: example 均值相同，确定程度不同
臂 A 在 4 次拉动中有 3 次给出 1：它的后验是 $\mathrm{Beta}(4,2)$，均值为 $2/3$。臂 B 只拉动过 1 次，给出了 1：后验是 $\mathrm{Beta}(2,1)$，均值同样是 $2/3$，但更宽，方差为 $1/18$，而 A 的方差为 $2/63$。从 B 抽到的值超过从 A 抽到的值的概率为 $1-\mathbb E[\theta_A^2]=1-10/21=11/21\approx0.524$，因为 $\mathrm{Beta}(2,1)$ 的抽样值低于 $x$ 的概率是 $x^2$。汤普森采样会略多地尝试较不确定的臂。
```check
alpha_A, beta_A = 4, 2
same(Rational(alpha_A, alpha_A + beta_A), Rational(2, 3))
same(Rational(2, 3), Rational(2, 2 + 1))
same(Rational(alpha_A*beta_A, (alpha_A + beta_A)**2*(alpha_A + beta_A + 1)), Rational(2, 63))
same(Rational(2*1, 3**2*4), Rational(1, 18))
theta = symbols('theta')
same(gamma(6)/(gamma(4)*gamma(2)), 20)
pA = 20*theta**3*(1 - theta)
same(integrate(pA, (theta, 0, 1)), 1)
same(integrate((1 - theta**2)*pA, (theta, 0, 1)), Rational(11, 21))
rounds(Rational(11, 21), "0.524")
```
:::

::: widget name=bandit
在同样的三个臂上，先运行 ε = 0.1 的 ε-贪心，再运行 UCB，然后运行汤普森采样。谁的遗憾一直沿直线上升？谁的曲线逐渐弯平？然后把 ε 设为 0：纯贪心卡在差的臂上的情形有多常见？
:::

::: compute 三种方法，三个臂
在分别以概率 0.2、0.5 和 0.6 给出奖励 1 的三个臂上运行每种方法，并对 100 次设定了随机种子的运行求遗憾的平均值。遗憾对每次拉动计入 $\Delta_a$，这正是上面的公式所求的和。
```python
import math
import random

ARMS = (0.2, 0.5, 0.6)          # the probability that each arm pays 1
BEST = max(ARMS)


def run(choose, steps, rng):
    counts = [0] * len(ARMS)
    wins = [0] * len(ARMS)
    values = [0.0] * len(ARMS)
    regret = 0.0
    for t in range(1, steps + 1):
        a = choose(t, counts, wins, values, rng)
        r = 1 if rng.random() < ARMS[a] else 0
        counts[a] += 1
        wins[a] += r
        values[a] += (r - values[a]) / counts[a]
        regret += BEST - ARMS[a]
    return regret


def epsilon_greedy(t, counts, wins, values, rng, epsilon=0.1):
    if rng.random() < epsilon:
        return rng.randrange(len(ARMS))
    return max(range(len(ARMS)), key=lambda a: values[a])


def ucb(t, counts, wins, values, rng, c=math.sqrt(2)):
    for a in range(len(ARMS)):
        if counts[a] == 0:
            return a
    return max(range(len(ARMS)), key=lambda a: values[a] + c * math.sqrt(math.log(t) / counts[a]))


def thompson(t, counts, wins, values, rng):
    draws = [rng.betavariate(1 + wins[a], 1 + counts[a] - wins[a]) for a in range(len(ARMS))]
    return max(range(len(ARMS)), key=lambda a: draws[a])


print("mean regret      after 1,000   after 4,000")
for name, choose in (("epsilon-greedy", epsilon_greedy), ("UCB", ucb), ("Thompson", thompson)):
    results = []
    for steps in (1000, 4000):
        rng = random.Random(1)
        results.append(sum(run(choose, steps, rng) for _ in range(100)) / 100)
    print(f"{name:14s} {results[0]:12.1f} {results[1]:13.1f}")
```
```output
mean regret      after 1,000   after 4,000
epsilon-greedy         45.5         106.5
UCB                    43.8          85.7
Thompson               18.9          22.8
```
:::

从 1,000 次到 4,000 次拉动，ε-贪心的遗憾增加了约 61。其中大部分是它随机拉动的代价：每次拉动 $(0.1/3)\times(0.4+0.1)\approx0.017$，3,000 次拉动约 50，而且它永远要付这个代价。UCB 的加成项不断缩小，所以它的遗憾增长得更慢；汤普森采样的后验很快就把最好的臂挑了出来，它的遗憾只增加了约 4。

## 本站相关内容 {#elsewhere}

[数学基础，模块 24](../math/module_24_ZH.html#s5) 陈述了 Hoeffding 界，[模块 25](../math/module_25_ZH.html#s5) 更新 Beta–伯努利后验。回答一个提示的语言模型就是一个老虎机，它的臂是它可能给出的答案：[AI 与大语言模型的数学基础，模块 12](../ai-maths/module_12_ZH.html#log-derivative) 正是在这个问题上训练一个 softmax 策略，用的是梯度，而不是价值估计。

## 练习 {#exercises}

:::: exercise 增量平均 {#ex-1-1} ★
一个臂的奖励依次为 2、4 和 3。用增量更新计算 $Q_1$、$Q_2$ 和 $Q_3$。
::: solution
$Q_1=2$，$Q_2=2+\tfrac12(4-2)=3$，$Q_3=3+\tfrac13(3-3)=3$，正是这三个奖励的平均值。
```check
Q1 = 2
Q2 = Q1 + Rational(1, 2)*(4 - Q1)
Q3 = Q2 + Rational(1, 3)*(3 - Q2)
same([Q1, Q2, Q3], [2, 3, 3])
same(Q3, Rational(2 + 4 + 3, 3))
```
:::
::::

:::: exercise 近期的奖励更重要 {#ex-1-2} ★★
取固定步长 $\alpha=0.5$，初始估计为 $Q_0$，用 $Q_0$ 和奖励 $r_1$、$r_2$、$r_3$ 写出 $Q_3$。这些权重之和是多少？
::: solution
$Q_3=0.125\,Q_0+0.125\,r_1+0.25\,r_2+0.5\,r_3$。最新的奖励权重最大，而且权重之和为 1，所以 $Q_3$ 是 $Q_0$ 和这些奖励的加权平均。
```check
Q0, r1, r2, r3 = symbols('Q0 r1 r2 r3')
alpha = Rational(1, 2)
Q = Q0
for rr in (r1, r2, r3):
    Q = Q + alpha*(rr - Q)
same(expand(Q), Rational(1, 8)*Q0 + Rational(1, 8)*r1 + Rational(1, 4)*r2 + Rational(1, 2)*r3)
same(Rational(1, 8) + Rational(1, 8) + Rational(1, 4) + Rational(1, 2), 1)
```
:::
::::

:::: exercise 贪心如何卡住 {#ex-1-3} ★★★
臂 A 和 B 分别以概率 0.4 和 0.6 给出奖励 1。一个贪心的学习者先把每个臂各拉动一次，然后总是拉动样本平均值较高的臂。证明：如果 A 的第一次拉动给出 1，而 B 的给出 0，学习者就再也不会拉动 B。这样的开局有多大可能？
::: solution
两次拉动之后 $Q_A=1$，$Q_B=0$，所以学习者拉动 A。之后无论 A 失败多少次，它的平均值都保持为正，因为其中至少有一个奖励为 1；而 $Q_B$ 一直是 0，因为 B 再也不会被拉动，它的平均值无从改变。所以 A 永远被选中，学习者每次拉动都损失 0.2。这样的开局概率为 $0.4\times0.4=0.16$，所以每六个学习者中至少有一个会锁定在较差的臂上；其他开局，例如两个臂的第一次拉动都失败，也可能有同样的结局。
```check
same(Rational(2, 5)*(1 - Rational(3, 5)), Rational(4, 25))
rounds(Rational(4, 25), "0.16")
n = symbols('n', positive=True, integer=True)
holds(Rational(1, 1)/n > 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 遗憾衡量的是什么？
- [x] 与总是拉动最好的臂相比所损失的奖励
- [ ] 探索性拉动的次数
- [ ] 奖励的方差
> 遗憾是 $Tq^*$ 减去期望总奖励，等于 $\sum_a\Delta_a\,\mathbb E[N_T(a)]$。

? 为什么 UCB 可能拉动一个估计值较低的臂？
- [ ] 因为它以概率 ε 随机选择
- [x] 因为这个臂尝试得太少，它的加成项很大
- [ ] 因为从它的后验抽到的值碰巧很高
> 当 $N(a)$ 很小时，加成项 $c\sqrt{\ln t/N(a)}$ 很大，所以没怎么试过的臂看起来仍然有希望。

? 汤普森采样如何选择臂？
- [ ] 它拉动后验均值最高的臂
- [x] 它从每个臂的后验中抽取一个值，拉动抽到的值最大的臂
- [ ] 它轮流拉动每个臂
> 这样，每个臂被拉动的概率，就是在后验下它是最好的臂的概率。
```
