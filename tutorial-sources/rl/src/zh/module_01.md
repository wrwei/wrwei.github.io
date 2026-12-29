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

**多臂老虎机**（multi-armed bandit）是一种简单的重复决策模型。在每一步 $t$，你从 $k$ 个动作中选择一个，并得到一个奖励。这些动作习惯上称为臂（arm），每次奖励都从所选臂的固定分布中独立抽取。这称为平稳老虎机。臂 $a$ 有一个未知的平均奖励 $q(a)$，称为它的**动作价值**（action value）。目标是在许多步中收集尽可能多的奖励。除此之外，一步与下一步之间没有别的变化：你的选择会影响奖励，但不会影响你接下来面对的情形。难点在于，你只能了解你尝试过的臂。

将同一个臂拉动 $n$ 次后，可以用所得奖励的平均值来估计它的价值。平均值不必从头重新计算。如果 $Q_{n-1}$ 是前 $n-1$ 个奖励的平均值，那么
$$
Q_n=Q_{n-1}+\frac1n\big(r_n-Q_{n-1}\big).
$$
前 $n-1$ 个奖励之和是 $(n-1)Q_{n-1}$，加上 $r_n$ 再除以 $n$ 就得到上式。无论初始估计 $Q_0$ 是多少，第一次更新都得到 $Q_1=r_1$。这种形式会在本系列中反复出现。先用目标值减去旧估计，将差乘以步长，再加回旧估计。

用固定步长 $0<\alpha\le1$ 代替 $1/n$，把更新展开得到
$$
Q_n=(1-\alpha)^nQ_0+\sum_{i=1}^n\alpha(1-\alpha)^{n-i}r_i .
$$
每从这个臂得到一个新奖励，过去各个奖励的权重就再乘以 $1-\alpha$。若 $\alpha=1$，就只看最新的奖励。如果臂的均值在漂移，而且我们持续尝试这个臂，给近期奖励更大的权重有助于跟踪变化。代价是即便均值不变，固定步长也会让奖励的随机波动持续影响估计。用 $1/n$ 做步长时，每个观测的权重相同，随着独立拉动次数增加，平均值会收敛到均值。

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

学习的代价用**期望遗憾**（expected regret）衡量，即与总是拉动最好的臂相比，平均损失了多少奖励。最好的臂的价值为 $q^*=\max_a q(a)$。记 $\Delta_a=q^*-q(a)$ 为臂 $a$ 的差距，$N_T(a)$ 为它在 $T$ 步中被拉动的次数。由于每拉动一次臂 $a$ 平均损失 $\Delta_a$，
$$
T\text{ 步后的遗憾}=Tq^*-\mathbb E\Big[\sum_{t=1}^Tr_t\Big]=\sum_a\Delta_a\,\mathbb E[N_T(a)].
$$
这里的 $r_t$ 是第 $t$ 步得到的奖励，编号按所有臂的总拉动次数计算。期望同时考虑奖励和学习者选择中的随机性。一次运行得到的差距之和 $\sum_a\Delta_a N_T(a)$ 称为**样本伪遗憾**。对它求期望才得到上式中的遗憾。

**ε-贪心**（ε-greedy）随机地探索：它以概率 $\varepsilon$ 拉动一个均匀随机选取的臂，否则就贪心地选择。仅随机选择这一部分，每步就带来 $(\varepsilon/k)\sum_a\Delta_a$ 的期望损失。当 $\varepsilon>0$ 固定且至少有一个臂不是最优臂时，即使贪心选择总是正确，遗憾也会随 $T$ 线性增长。

**UCB** 即置信上界（upper confidence bound），它在不确定的地方探索。它先把每个臂各拉动一次，然后拉动使下式取最大值的臂
$$
Q(a)+c\sqrt{\frac{\ln t}{N(a)}} .
$$
这里 $t$ 是即将进行的那次拉动的编号，$N(a)$ 是此前拉动臂 $a$ 的次数，$Q(a)$ 是这些拉动所得奖励的平均值。固定 $t$ 时，$N(a)$ 越大，加成项越小。若一个臂暂时没有被选中，它的加成项就随 $t$ 增长。

对于 $[0,1]$ 内的奖励，先固定某个臂的独立采样次数 $N$。根据 Hoeffding 界，前 $N$ 次奖励的平均值低估真实均值至少 $u>0$ 的概率至多为 $e^{-2Nu^2}$。令这个上界等于 $t^{-4}$，得到 $u=\sqrt{2\ln t/N}$，即 $c=\sqrt2$ 时的加成项。实际拉动次数却取决于过去的奖励。对给定的臂，在第 $t$ 步把所有可能次数 $1\le N<t$ 的概率上界相加，得到其中任一次数下出现上述低估的概率至多为 $(t-1)t^{-4}$。[UCB1 的分析](https://doi.org/10.1023/A:1013689704352) 还控制了高估的概率。对每个固定的这类平稳老虎机，UCB1 的期望遗憾至多随 $T$ 对数增长，上界依赖于各臂的差距。

::: example 两个臂，两种方法
两个臂分别以概率 0.4 和 0.6 给出奖励 1，否则给出 0。只要贪心选择的排序正确，取 $\varepsilon=0.1$ 时，ε-贪心就以概率 $\varepsilon/2=0.05$ 选中较差的臂，平均每次拉动损失 $0.05\times0.2=0.01$。现在根据前 99 次拉动的记录，在 $t=100$ 时用 UCB 规则选择，取 $c=\sqrt2$。较差的臂拉动了 10 次，成功 4 次，较好的臂拉动了 89 次，成功 53 次。较差的臂得分为 $0.4+\sqrt{2\ln100/10}\approx0.4+0.960=1.360$，较好的臂为 $53/89+\sqrt{2\ln100/89}\approx0.917$，所以 UCB 会再次尝试较差的臂。
```check
rounds(Rational(1, 10)/2*(Rational(3, 5) - Rational(2, 5)), "0.01")
rounds(sqrt(2*log(100)/10), "0.960")
rounds(Rational(2, 5) + sqrt(2*log(100)/10), "1.360")
same(10 + 89, 100 - 1)
rounds(Rational(53, 89) + sqrt(2*log(100)/89), "0.917")
holds(Rational(4, 10) + sqrt(2*log(100)/10) > Rational(53, 89) + sqrt(2*log(100)/89))
same(3000*Rational(1, 30)*(Rational(4, 10) + Rational(1, 10)), 50)
```
:::

## 汤普森采样 {#thompson}

第三种方法为每个臂的价值保留一个完整的后验分布。取正的形状参数 $\alpha,\beta$，$\mathrm{Beta}(\alpha,\beta)$ 分布在 $[0,1]$ 上的密度与 $\theta^{\alpha-1}(1-\theta)^{\beta-1}$ 成正比，均值为 $\alpha/(\alpha+\beta)$，方差为 $\alpha\beta/\big((\alpha+\beta)^2(\alpha+\beta+1)\big)$。这里的 $\alpha$ 表示形状参数，与上文的步长含义不同。为各臂设定相互独立的均匀先验 $\mathrm{Beta}(1,1)$。每个臂以各自的未知概率 $\theta$ 给出奖励 1，否则给出 0。根据贝叶斯定理，后验密度与先验密度和似然的乘积成正比。观察到 $s$ 次成功和 $f$ 次失败后，似然为 $\theta^s(1-\theta)^f$，所以后验为 $\mathrm{Beta}(1+s,1+f)$，均值为 $(1+s)/(2+s+f)$。在[这个伯努利模型](https://arxiv.org/abs/1707.02038)中，**汤普森采样**（Thompson sampling）从各臂的后验中独立地抽取一个值，然后拉动抽到的值最大的臂。这样，每个臂被拉动的概率，就是根据目前的证据它是最好的臂的概率。数据较少时，较宽的后验分布仍可能抽出较大的值。因此即使估计的均值偏低，这个臂也有机会被尝试。

::: example 均值相同，确定程度不同
臂 A 在 4 次拉动中有 3 次给出 1：它的后验是 $\mathrm{Beta}(4,2)$，均值为 $2/3$。臂 B 只拉动过 1 次，给出了 1：后验是 $\mathrm{Beta}(2,1)$，均值同样是 $2/3$，但更宽，方差为 $1/18$，而 A 的方差为 $2/63$。从 B 抽到的值超过从 A 抽到的值的概率为 $1-\mathbb E[\theta_A^2]=1-10/21=11/21\approx0.524$，因为 $\mathrm{Beta}(2,1)$ 的抽样值低于 $x$ 的概率是 $x^2$。对于这两个后验，汤普森采样选择不确定性较大的臂的概率略高。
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
same(integrate(theta**2*pA, (theta, 0, 1)), Rational(10, 21))
same(integrate((1 - theta**2)*pA, (theta, 0, 1)), Rational(11, 21))
rounds(Rational(11, 21), "0.524")
```
:::

::: widget name=bandit
在同样的三个臂上比较 ε = 0.1 的 ε-贪心、UCB 和汤普森采样。每条曲线表示一次运行中累积的差距之和。柱状图显示所选方法拉动每个臂的次数。更换种子会重新运行全部三种方法。试试不同的种子，每次都是同一种方法的累积差距最小吗？选择 ε-贪心，再把 ε 设为 0，多试几个随机种子，看看纯贪心有几次会一直选择较差的臂。
:::

::: compute 三种方法，三个臂
在分别以概率 0.2、0.5 和 0.6 给出奖励 1 的三个臂上运行每种方法。对每个步数设定，模拟 100 次，取累积差距的平均值来估计期望遗憾。上面的演示先把每个臂各拉动一次，再用 ε-贪心。这里的 ε-贪心从全零估计开始，并列时取排在前面的臂。对于这种只有 0 和 1 的奖励，每次只需更新成功次数，再除以拉动次数。精确计算时，这与增量公式得到的样本平均值相同，还能避免累积的舍入误差打破并列。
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
        values[a] = wins[a] / counts[a]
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
epsilon-greedy         44.9         106.3
UCB                    44.1          87.0
Thompson               18.9          22.8
```
:::

ε-贪心的两个估计相差约 61。多拉动 3,000 次，仅随机选择这一项的期望损失就是 $3000(0.1/3)(0.4+0.1)=50$。UCB 的两个估计相差约 43，汤普森采样相差约 4。这里比较的是分批模拟所得的平均值。一次短期比较无法确定普遍的优劣顺序。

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
两次拉动之后 $Q_A=1$，$Q_B=0$，所以学习者拉动 A。之后无论 A 失败多少次，它的平均值都保持为正，因为其中至少有一个奖励为 1；而 $Q_B$ 一直是 0，因为 B 再也不会被拉动，它的平均值无从改变。所以 A 永远被选中，学习者此后每次拉动的期望损失都是 0.2。这样的开局概率为 $0.4\times0.4=0.16$，所以锁定在较差臂上的概率至少为 16%。其他开局也可能有同样的结局，这取决于并列时如何选择。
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
- [x] 与总是拉动最好的臂相比所损失的期望奖励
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
