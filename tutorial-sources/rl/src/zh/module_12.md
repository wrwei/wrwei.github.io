---
title: 从控制到语言模型与智能体
part: 4
minutes: 90
needs: 模块 9 和 10；[AI 系列模块 9](../ai/module_09_ZH.html)
lead: 从 AI 系列模块 9 的后训练方法出发，探讨模仿学习、离线学习以及多轮交互中智能体的信用分配。
goals:
  - 把使用 PPO 的 RLHF、best-of-n、GRPO 和 DPO 对应到本系列的思想上
  - 解释行为克隆、它的误差为什么会在长任务中累积，以及 DAgger 如何缓解这个问题
  - 解释为什么从固定数据集中学习可能高估没见过的动作，并把多轮交互的智能体看作奖励延迟的 MDP
---

## 对照表 {#map}

[AI 系列模块 9](../ai/module_09_ZH.html) 用强化学习对语言模型做后训练。其中几种方法都可以借助同一个 MDP 来理解。生成答案的语言模型是一个策略：**状态**是提示和到目前为止的词元，**动作**是下一个词元，转移只是把这个词元接在后面，生成结束词元或达到规定的长度上限时，回合结束。奖励模型或检查器给出的分数通常只在最后才到来，这里不使用折扣。下表把每种方法与解释它的模块联系起来。

| AI 系列模块 9 | 在本系列中 |
|---|---|
| [“使用 PPO 的 RLHF”](../ai/module_09_ZH.html#s6)中的词元级 MDP | 一个回合式 MDP（[模块 2](module_02_ZH.html#mdp)），它的转移已知且确定 |
| 带价值模型和 GAE 的 PPO | PPO（[模块 10](module_10_ZH.html#ppo)），带评论家和 GAE（[模块 9](module_09_ZH.html#gae)）；到参考模型的 KL 惩罚是奖励的一部分 |
| 用偏好训练的奖励模型（[s5](../ai/module_09_ZH.html#s5)） | 一个学习得到的奖励；它的 Bradley–Terry 模型见 [AI 与大语言模型的数学基础，模块 14](../ai-maths/module_14_ZH.html#bradley-terry) |
| best-of-n，然后是采样、验证、保留（[s8](../ai/module_09_ZH.html#s8)） | best-of-n 在推理阶段挑选答案。若再用通过验证的样本训练，就多了一步模仿，类似于 AlphaZero 从搜索结果中学习（[模块 11](module_11_ZH.html#alphazero)） |
| GRPO（[s9](../ai/module_09_ZH.html#s9)） | [采用结果监督的 GRPO](https://arxiv.org/abs/2402.03300) 从每个奖励中减去同一提示下 $k$ 个答案的平均奖励，这是一个蒙特卡洛估计（[模块 4](module_04_ZH.html#prediction)）。再除以组内标准差会给各个提示重新加权。若组内奖励全相同，就没有可供比较的差异，计算时要防止除零。 |
| DPO（[s7](../ai/module_09_ZH.html#s7)） | 从带 KL 正则项的最优策略 $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$（[AI 与大语言模型的数学基础，模块 14](../ai-maths/module_14_ZH.html#optimum)）可以推导出 [DPO 的偏好损失](https://arxiv.org/abs/2305.18290)。拟合有限的偏好样本对，未必能恢复这一理想策略。 |
| 奖励投机 | [优化代理奖励](https://arxiv.org/abs/2210.10760)可能鼓励违背真实目标的行为。挑中被高估的分数类似于[最大化偏差](module_06_ZH.html#bias)。即使检查器完全确定，也可能存在可钻的空子。 |

在 RLHF 中要区分两个策略。PPO 把新策略和生成当前这批数据的**旧策略**比较，诊断量使用从旧策略到新策略的 KL。另一个惩罚项用从当前策略到**参考模型**的 KL 来限制偏离程度。参考模型常取冻结的初始策略。旧策略随批次变化，参考模型则可以保持不变。

## 模仿 {#imitation}

在强化学习之前，语言模型常先在示范上微调，示范就是配上好答案的提示。对专家的动作做监督学习，就是**行为克隆**（behaviour cloning）；监督微调就是对示范答案的行为克隆。

克隆出的策略一旦犯错，就可能改变自己后续的输入。假设**给定此前没有犯错**，每一步在专家路线上犯错的概率都为 $\varepsilon$。那么走完 $T$ 步都不犯错的概率为 $(1-\varepsilon)^T$，取 $\varepsilon=0.01$、$T=100$ 时约为 37%。一次错误可能把学习者带到陌生状态，进而引发更多错误。[Ross 和 Bagnell（2010）](https://proceedings.mlr.press/v9/ross10a.html)分析了这种累积效应。仅知道专家状态上的平均错误率，不能推出每一步的条件错误概率都相同。

::: example 一旦出错就无法恢复的路线
假设第一次犯错后每一步都错。按上述固定条件错误率计算，犯错次数的期望为 $\sum_{t=1}^T[1-(1-\varepsilon)^t]$。取 $\varepsilon=0.01$、$T=100$ 时，期望约为 37.24 次。若始终独立犯错，平均只有一次。当 $\varepsilon T$ 很小时，每个求和项近似为 $t\varepsilon$，总和约为 $\varepsilon T(T+1)/2$，随步数呈二次增长。犯错次数始终不会超过 $T$。
```check
eps, T = Rational(1, 100), 100
mistakes = sum(1-(1-eps)**t for t in range(1, T+1))
rounds(mistakes, "37.24")
same(mistakes, sum((T-j+1)*(1-eps)**(j-1)*eps for j in range(1, T+1)))
same(eps*T, 1)
```
:::

若只知道在专家访问的状态上，克隆策略与专家动作的平均分歧率为 $\varepsilon$，能得出什么结论？设专家采用确定性策略，让专家和克隆策略在第一次分歧前经历相同的环境随机性。根据并集上界，在专家轨迹上出现至少一次分歧的概率至多为 $T\varepsilon$。即使之后步步都错，犯错次数也至多为 $T$。因此犯错次数的期望至多为 $\min(T,\varepsilon T^2)$。

**DAgger**（数据集聚合）就学习者实际到达的状态询问专家。运行学习者，给访问过的状态标注专家动作，加入数据集，重新训练，再重复上述步骤。这样学习者就有机会学到出错后如何恢复。[Ross、Gordon 和 Bagnell（2011）](https://proceedings.mlr.press/v15/ross11a.html)用无悔学习分析了这个过程。考虑固定时域 $T$，逐轮考察当轮学习者独立运行时访问的状态分布。用 $\varepsilon$ 表示在这些状态分布上，最佳固定策略与专家动作不一致的平均概率。若学习者的平均遗憾（比该固定策略多出的平均分歧率）至多为 $\eta$，至少有一轮得到的策略在自己的轨迹上犯错的期望次数至多为 $T(\varepsilon+\eta)$，因为表现最好的一轮不会比平均水平差。数据有限时还要考虑估计误差。这个界控制的是动作分歧次数，无法保证最后一轮策略一定成功。

::: compute 先克隆专家，再询问专家
在 9 × 9 的网格上，专家从左下角沿左边缘向上，再沿顶边走到右上角的目标，共走 16 步。先记录一次不打滑的示范。在评估和采集数据时，智能体有 24 次移动机会，每次以 0.1 的概率用均匀随机的方向替换原来的方向。随机选择可能恰好选回原方向，因此实际改变方向的概率为 $0.1\times3/4=0.075$。撞墙就留在原地。克隆策略使用示范中的动作表，在其他状态随机行动。这里的在线版 DAgger 每采集一条训练轨迹就更新动作表。每 20 条训练轨迹记为一轮，每次评估另做 2,000 次试验。
```python
import random

SIZE, MAX_STEPS, SLIP = 9, 24, 0.1
START, GOAL = (SIZE - 1, 0), (0, SIZE - 1)
MOVES = [(-1, 0), (0, 1), (1, 0), (0, -1)]                # north, east, south, west


def step(s, a):
    return (min(max(s[0] + MOVES[a][0], 0), SIZE - 1), min(max(s[1] + MOVES[a][1], 0), SIZE - 1))


def expert(s):
    return 0 if s[0] > 0 else 1                           # north until the top row, then east


def run(policy, rng, visited=None):
    s = START
    for _ in range(MAX_STEPS):
        if visited is not None:
            visited.append(s)
        a = policy(s, rng)
        if rng.random() < SLIP:
            a = rng.randrange(4)                          # the move goes astray
        s = step(s, a)
        if s == GOAL:
            return True
    return False


def cloned(table):
    return lambda s, rng: table[s] if s in table else rng.randrange(4)


def success(policy, rng, runs=2000):
    return sum(run(policy, rng) for _ in range(runs)) / runs


rng = random.Random(15)
demonstration, s = [], START
while s != GOAL:
    demonstration.append(s)
    s = step(s, expert(s))
data = {s: expert(s) for s in demonstration}
assert len(data) == 2 * (SIZE - 1) == 16 and GOAL not in data
print(f"expert: {success(lambda s, rng: expert(s), rng):.3f}")
print(f"behaviour cloning, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
for round_ in range(1, 4):
    for _ in range(20):
        visited = []
        run(cloned(data), rng, visited)
        data.update({v: expert(v) for v in visited})      # ask the expert about every state visited
    assert all(v != GOAL and action == expert(v) for v, action in data.items())
    print(f"DAgger round {round_}, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
```
```output
expert: 0.997
behaviour cloning, 16 states labelled: 0.844
DAgger round 1, 34 states labelled: 0.940
DAgger round 2, 39 states labelled: 0.981
DAgger round 3, 48 states labelled: 0.988
```
:::

在同样的噪声机制下，专家几乎总能到达目标。克隆策略最初约每六次失败一次。打滑可能使它偏离路线，进入动作表尚未覆盖的状态。到第三轮时，已有 48 个状态得到标注，测得的成功率与专家相差约一个百分点。示范中从未发生打滑。这个实验描述执行噪声下陌生状态的影响，无法直接检验理论上的犯错次数界。

## 离线数据与智能体 {#offline}

**离线强化学习**（offline reinforcement learning）用固定数据集学习，不再与环境交互。Q 学习取最大值时，可能选中在该状态很少或从未出现过、因而价值估计不准的动作。未见过的动作在表中可能仍保留初值，函数近似器则可能根据其他输入做[外推](https://proceedings.mlr.press/v97/fujimoto19a.html)。这两类误差都可能通过自举传入更早的目标。例如，一个已知动作价值为 $-1$，一个未尝试动作的真实价值为 $-4$，估计值却仍为 0。即使没有随机估计噪声，最大值也会比最优价值高 1。

离线学习者无法通过实际尝试来修正估计。一些方法会[惩罚缺乏数据支持的动作价值](https://arxiv.org/abs/2006.04779)，或让策略靠近采集数据的行为策略。RLHF 的参考模型惩罚也能限制策略偏移，但参考模型未必生成过这批数据。标准 DPO 使用固定偏好对训练，每次更新都无须生成新回答。

对[多轮使用工具](../ai/module_09_ZH.html#s11)的**智能体**（agent）而言，动作可以是消息或工具调用。底层状态可能包含智能体看不到的工具或工作区状态，所以单条消息未必满足马尔可夫性。可以用完整的动作和观测历史来描述决策，其中包括先前的工具返回结果。截短的对话记录可能丢失有用信息。

奖励往往到最后才出现。**信用分配**（credit assignment）要回答早先的动作分别起了什么作用。评论家和 GAE 估计各轮的优势。组基线把同一任务的多次完整尝试放在一起比较。两种方法都不能确定成功的唯一原因。给途中通过测试的行为发放中间奖励，可能改变智能体优化的目标，见[练习 2.3](module_02_ZH.html#ex-2-3) 中平移奖励的例子。

一种保证最优策略不变的充分条件是采用[基于势函数的奖励塑形](https://people.eecs.berkeley.edu/~pabbeel/cs287-fa09/readings/NgHaradaRussell-shaping-ICML1999.pdf)（Ng、Harada 和 Russell，1999）。在每一步的奖励上加 $\gamma\Phi(s_{t+1})-\Phi(s_t)$，并令所有终止状态的 $\Phi=0$。从 $s$ 出发的任意完整回合中，附加项折扣后求和，各项相消，得到 $\gamma^T\Phi(s_T)-\Phi(s)=-\Phi(s)$。即便回合长短不同，各策略从该起点出发的回报变化量也完全相同。

::: example 两条路线，相同的回报变化量
设 $\gamma=0.5$，起点的势为 2。直接走到终点，附加奖励为 $-2$。若经过一个势为 6 的中间状态，两次附加奖励依次是 $1$ 和 $-6$。折扣后的总变化仍为 $1+0.5(-6)=-2$。
```check
g = Rational(1, 2)
def shift(potential):
    return sum(g**j*(g*y_-x_) for j, (x_, y_) in enumerate(zip(potential, potential[1:])))
same([shift(route) for route in ([2,0],[2,6,0],[2,-1,3,0])], [-2]*3)
```
:::

## 本站相关内容 {#elsewhere}

AI 系列模块 9 是本系列的终点：监督微调见[“模板、掩码、打包与 SFT 的限制”](../ai/module_09_ZH.html#s3)，强化学习则从它讲奖励模型的那一节开始。[AI 与大语言模型的数学基础，模块 12–14](../ai-maths/module_12_ZH.html) 给出了其中梯度、比率和偏好的数学，[AI 智能体系列](../agent/index_ZH.html)则构建在多轮交互中使用工具的智能体。地图的另一端是连续控制：[控制理论，模块 9](../control/module_09_ZH.html#benchmark) 沿用 Recht 的综述，把强化学习看作动力学未知的最优控制，并以最优解精确已知的线性二次型调节器为标准，给学到的控制器打分。在双积分器的一次固定种子对比实验中，用最小二乘法从一个 10 步的回合拟合出模型，所得控制器的代价与最优值的相对差距只有 $1.7\times10^{-5}$；而对增益做随机搜索，用了 16,000 个样本后，差距仍约为它的 26 倍。两种差距都是在真实动力学上用无噪声评估得到的。

## 练习 {#exercises}

:::: exercise 不犯错地完成长任务 {#ex-12-1} ★
给定此前没有犯错，一个克隆出的策略在每一步犯错的概率都是 0.01。它不犯错地走完 100 步的概率有多大？
::: solution
$(1-0.01)^{100}=0.99^{100}\approx0.366$，略高于三分之一。
```check
rounds(Rational(99, 100)**100, "0.366")
```
:::
::::

:::: exercise 各轮之间的信用分配 {#ex-12-2} ★★
一个智能体的回合有三轮，奖励依次为 0、0 和 1，评论家在这三轮上的价值为 0.2、0.4 和 0.7，$\gamma=1$。分别取 $\lambda=1$ 和 $\lambda=0.9$，用 GAE 计算每一轮的优势。
::: solution
TD 误差为 $0.4-0.2=0.2$、$0.7-0.4=0.3$ 和 $1-0.7=0.3$。取 $\lambda=1$ 时，优势就是蒙特卡洛优势 $1-V$：0.8、0.6 和 0.3。取 $\lambda=0.9$ 时，往回计算：$\hat A_2=0.3$，$\hat A_1=0.3+0.9\times0.3=0.57$，$\hat A_0=0.2+0.9\times0.57=0.713$。本例中，两种设置下都是第一轮的优势最大，该轮的预测回报最低。换用其他 λ，这个顺序未必成立。
```check
V, r = [Rational(1, 5), Rational(2, 5), Rational(7, 10), 0], [0, 0, 1]
d = [r[t] + V[t + 1] - V[t] for t in range(3)]
same(d, [Rational(1, 5), Rational(3, 10), Rational(3, 10)])
same([1 - V[t] for t in range(3)], [Rational(4, 5), Rational(3, 5), Rational(3, 10)])
lam = Rational(9, 10)
A2 = d[2]
A1 = d[1] + lam*A2
A0 = d[0] + lam*A1
same([A0, A1, A2], [Rational(713, 1000), Rational(57, 100), Rational(3, 10)])
```
:::
::::

:::: exercise 第一次犯错 {#ex-12-3} ★★★
从第 1 步开始，没有步数上限，一个克隆出的策略每一步都独立地以概率 $0<\varepsilon<1$ 犯错。证明它平均在第 $1/\varepsilon$ 步第一次犯错。
::: solution
第一次犯错发生在第 $k$ 步的概率为 $(1-\varepsilon)^{k-1}\varepsilon$，这是一个几何分布，它的均值为 $\sum_{k\ge1}k(1-\varepsilon)^{k-1}\varepsilon=\varepsilon/\varepsilon^2=1/\varepsilon$。$\varepsilon=0.01$ 时，平均为第 100 步。若任务只有 100 步，也有可能全程不出错，见练习 12.1。
```check
eps, k = symbols('eps k', positive=True)
mean = summation(k*(1 - eps)**(k - 1)*eps, (k, 1, oo))
same(simplify(mean.subs(eps, Rational(1, 100))), 100)
same(simplify(mean.subs(eps, Rational(1, 4))), 4)
```
:::
::::

## 自测 {#quiz}

```quiz
? 在对照表中，GRPO 的组均值是什么？
- [ ] 一个学习得到的评论家
- [x] 一个蒙特卡洛基线：同一个提示的若干个答案的平均奖励
- [ ] KL 惩罚
> 为同一提示独立采样 $k>1$ 个答案时，仅减去组均值会让同策略情形下的期望梯度乘以 $(k-1)/k$。计算均值时排除当前答案可避免这个效应。再除以组内标准差或裁剪后，计算就不同了。

? 为什么行为克隆的错误可能累积？
- [ ] 因为它的训练损失有偏差
- [x] 一次错误可能把策略带到陌生状态，引发更多错误
- [ ] 因为专家也会犯错
> DAgger 为学习者实际访问的状态补充专家标注。

? 为什么在固定数据集上做 Q 学习可能高估？
- [ ] 因为数据集太大
- [x] 取最大值可能选中被高估的动作，学习者又无法试验它
- [ ] 因为离线数据没有奖励
> 离线方法靠近数据，以免依赖这种外推出来的价值。
```
