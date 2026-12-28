---
title: 从控制到语言模型与智能体
part: 4
minutes: 90
needs: 模块 9 和 10；AI 系列模块 9
lead: 用本系列的思想解读 AI 系列模块 9 的后训练方法，再学习它没有讲的内容：模仿、从固定数据中学习，以及智能体中的信用分配。
goals:
  - 把使用 PPO 的 RLHF、best-of-n、GRPO 和 DPO 对应到本系列的思想上
  - 解释行为克隆、它的误差为什么会在长任务中累积，以及 DAgger 如何解决这个问题
  - 解释为什么从固定数据集中学习会高估没见过的动作，并把多轮交互的智能体看作奖励延迟的 MDP
---

## 对照表 {#map}

[AI 系列模块 9](../ai/module_09_ZH.html) 用强化学习对语言模型做后训练。它的方法就是本系列的方法，只是应用于一个特定的 MDP。生成答案的语言模型是一个策略：**状态**是提示和到目前为止的词元，**动作**是下一个词元，转移只是把这个词元接在后面，回合以一个表示答案结束的词元结束。奖励模型或检查器给出的分数通常只在最后才到来，而且没有折扣。下表把每种方法与解释它的模块联系起来。

| AI 系列模块 9 | 在本系列中 |
|---|---|
| [“使用 PPO 的 RLHF”](../ai/module_09_ZH.html#s6)中的词元级 MDP | 一个回合式 MDP（[模块 2](module_02_ZH.html#mdp)），它的转移已知且确定 |
| 带价值模型和 GAE 的 PPO | PPO（[模块 10](module_10_ZH.html#ppo)），带评论家和 GAE（[模块 9](module_09_ZH.html#gae)）；到参考模型的 KL 惩罚是奖励的一部分 |
| 用偏好训练的奖励模型（[s5](../ai/module_09_ZH.html#s5)） | 一个学习得到的奖励；它的 Bradley–Terry 模型见 [AI 与大语言模型的数学基础，模块 14](../ai-maths/module_14_ZH.html#bradley-terry) |
| best-of-n，然后是采样、验证、保留（[s8](../ai/module_09_ZH.html#s8)） | 先用搜索改进策略，再模仿改进后的样本，就像 AlphaZero 那样（[模块 11](module_11_ZH.html#alphazero)） |
| GRPO（[s9](../ai/module_09_ZH.html#s9)） | 一种策略梯度，它的基线是一个蒙特卡洛估计（[模块 4](module_04_ZH.html#prediction)）：同一个提示的 $k$ 个答案的平均奖励（AI 与大语言模型的数学基础把答案的个数记作 $G$，本系列把这个字母留给回报）；GRPO 还要除以这些奖励的标准差，这会给各个提示重新加权 |
| DPO（[s7](../ai/module_09_ZH.html#s7)） | 靠近参考模型的最优策略 $\pi^*\propto\pi_{\rm ref}\,e^{r/\beta}$（[AI 与大语言模型的数学基础，模块 14](../ai-maths/module_14_ZH.html#optimum)），离线地拟合偏好数据，不需要采样 |
| 奖励投机 | 最大化一个学习得到的或检查器给出的奖励，也会最大化它的误差，这就是[模块 6](module_06_ZH.html#bias) 的最大化偏差 |

这张表说明，语言模型的任何特点都不会改变其中的数学。改变的是规模：动作集合是一个有几万到几十万个词元的词表，回合长达几百到几千个词元，策略有几十亿个权重。在这种规模下，采样和训练都很昂贵，所以后训练要么用 PPO 重复使用样本，要么用 GRPO 去掉评论家，要么用 DPO 完全避免采样。

## 模仿 {#imitation}

在任何强化学习之前，语言模型先在示范上微调，示范就是配上好答案的提示。对专家的动作做监督学习，就是**行为克隆**（behaviour cloning）；监督微调就是对示范答案的行为克隆。

行为克隆有一个弱点，这是在固定输入上做监督学习所没有的：它的错误会改变它自己的输入。如果克隆出的策略在专家路线的每一步上都以概率 $\varepsilon$ 犯错，那么它不犯错地走完 $T$ 步的概率只有 $(1-\varepsilon)^T$，$\varepsilon=0.01$、$T=100$ 时约为 37%（这里 $\varepsilon$ 是错误率，不是探索率，也不是裁剪范围）。犯错之后，它处在一个专家从未展示过的状态中，它在那里没有数据，难以做出好的动作，所以往往会继续犯错。Ross 和 Bagnell（2010）证明，如果 $\varepsilon$ 是在专家自己的状态上测量的，那么它在整个任务中犯错的期望次数可能像 $\varepsilon T^2$ 而不是 $\varepsilon T$ 那样增长：一个早期的错误之后，剩下的每一步都可能犯错。

**DAgger**（数据集聚合）解决这个问题的办法是：就学习者实际到达的状态询问专家。运行当前的学习者；对它访问的每个状态，记录专家的动作；把这些加入数据，重新训练，然后重复。这样，数据就覆盖了学习者真正会犯的错误，学习者也学会从这些错误中恢复。Ross、Gordon 和 Bagnell（2011）证明了这样做的好处：如果某个策略能以每步 $\varepsilon$ 的误差拟合聚合后的数据，即专家在各个学习者所到达的状态上给出的标注，那么经过足够多轮之后，DAgger 产生的策略中有一个在整个任务中约犯 $\varepsilon T$ 次错误。它的误差是在它实际所到之处测量的，所以不再累积。

::: compute 先克隆专家，再询问专家
在一个 9 × 9 的网格上，专家从左下角出发，沿左边缘向上，再沿顶边走到右上角的目标，共 16 次移动。学习者有 24 次移动的机会，它的每次移动都以概率 0.1 走向一个随机方向。行为克隆从一次示范中学到一张专家动作表，在没见过的状态中随机行动。然后，DAgger 每轮运行学习者 20 次，并就访问过的每个状态询问专家会怎么做。成功率在 2,000 次运行上测量。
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
print(f"expert: {success(lambda s, rng: expert(s), rng):.3f}")
print(f"behaviour cloning, {len(data)} states labelled: {success(cloned(data), rng):.3f}")
for round_ in range(1, 4):
    for _ in range(20):
        visited = []
        run(cloned(data), rng, visited)
        data.update({v: expert(v) for v in visited})      # ask the expert about every state visited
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

专家遇到同样的随机打滑，几乎总能到达，因为它在每个地方都知道该做什么。克隆出的策略大约每六次运行失败一次：一次打滑之后，它就离开了路线，那里没有数据。DAgger 给学习者实际到达的状态加上标注，到第三轮时已标注了 81 个状态中的 48 个，使学习者与专家的差距缩小到约一个百分点。

## 离线数据与智能体 {#offline}

**离线强化学习**（offline reinforcement learning）从一个固定的数据集中学习，不获取新的经验。只要尝试的代价高昂或不安全，它就很有吸引力，但它有一种特定的失败方式。Q 学习中的最大值会挑出看起来最好的动作，其中包括数据中很少或从未出现的动作，而这些动作的价值纯粹是外推。这就是模块 6 的最大化偏差，只是现在无法通过尝试这个动作、发现结果令人失望来纠正它。因此，离线方法会靠近数据：它们惩罚数据以外的动作的价值，或者让学到的策略靠近收集数据的那个策略，这正是后训练中到参考模型的 KL 惩罚所起的作用。DPO 在这个意义上是离线的：它拟合固定的偏好数据，从不采样。

像[“工具与智能体”](../ai/module_09_ZH.html#s11)中那样，在多轮交互中使用工具的**智能体**（agent）也是一个 MDP。状态是到目前为止的对话，包括之前各次工具调用的结果；动作是一条消息或一次工具调用；奖励往往只在最后、任务成功或失败时才到来。难点在于**信用分配**（credit assignment）：最终的奖励应当归功于许多轮中的哪一轮？评论家和 GAE 把最终的奖励往回分摊到各轮上，就像在模块 9 中把奖励分摊到各步上一样；像 GRPO 那样的组基线，则把整个回合与同一任务的其他尝试相比较来评判。中间奖励（例如途中通过一个测试时给出的奖励）有帮助，但它们可能改变所要解决的问题，正如[练习 2.3](module_02_ZH.html#ex-2-3) 对平移后的奖励所展示的那样。只有形如 $\gamma\Phi(s')-\Phi(s)$ 的附加奖励（其中 $\Phi$ 是状态的函数，在终止状态为 0）才能保证不改变最好的策略（Ng、Harada 和 Russell，1999）。这些附加奖励会裂项相消：沿着从状态 $s$ 出发的任何回合，当 $\Phi$ 在终止状态为 0 时，$\sum_t\gamma^t\big(\gamma\Phi(s_{t+1})-\Phi(s_t)\big)=\gamma^T\Phi(s_T)-\Phi(s)=-\Phi(s)$，所以无论策略如何，从 $s$ 出发的每个回报都改变相同的量。

## 本站相关内容 {#elsewhere}

AI 系列模块 9 是本系列的终点：监督微调见[“模板、掩码、打包与 SFT 的限制”](../ai/module_09_ZH.html#s3)，强化学习则从它讲奖励模型的那一节开始。[AI 与大语言模型的数学基础，模块 12–14](../ai-maths/module_12_ZH.html) 给出了其中梯度、比率和偏好的数学，[AI 智能体系列](../agent/index_ZH.html)则构建在多轮交互中使用工具的智能体。地图的另一端是连续控制：[控制理论，模块 9](../control/module_09_ZH.html#benchmark) 沿用 Recht 的综述，把强化学习看作动力学未知的最优控制，并以最优解精确已知的线性二次型调节器为标准，给学到的控制器打分。在采样后的双积分器上，用最小二乘从一个 10 步的回合拟合出模型，由它得到的控制器的代价与最优值的相对差距只有 $1.7\times10^{-5}$；而对增益做随机搜索，用了 16,000 个样本后，差距仍是它的 26 倍。

## 练习 {#exercises}

:::: exercise 不犯错地完成长任务 {#ex-12-1} ★
一个克隆出的策略在每一步都以概率 0.01 犯错。它不犯错地走完 100 步的概率有多大？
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
TD 误差为 $0.4-0.2=0.2$、$0.7-0.4=0.3$ 和 $1-0.7=0.3$。取 $\lambda=1$ 时，优势就是蒙特卡洛优势 $1-V$：0.8、0.6 和 0.3。取 $\lambda=0.9$ 时，往回计算：$\hat A_2=0.3$，$\hat A_1=0.3+0.9\times0.3=0.57$，$\hat A_0=0.2+0.9\times0.57=0.713$。每一轮都因最终的成功而得到功劳，最早的一轮得到的最多，因为评论家在那里对成功最没有把握。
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
一个克隆出的策略在每一步都独立地以概率 $\varepsilon$ 犯错。证明它平均在第 $1/\varepsilon$ 步第一次犯错。
::: solution
第一次犯错发生在第 $k$ 步的概率为 $(1-\varepsilon)^{k-1}\varepsilon$，这是一个几何分布，它的均值为 $\sum_{k\ge1}k(1-\varepsilon)^{k-1}\varepsilon=\varepsilon/\varepsilon^2=1/\varepsilon$。$\varepsilon=0.01$ 时就是第 100 步：在一个长任务中，策略通常会离开专家的状态，所以恢复很重要。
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
> 把这个答案排除在均值之外，会得到一个精确的基线；把它包括在内，只会使期望梯度乘以 $(k-1)/k$，正如 AI 与大语言模型的数学基础模块 12 所示。

? 为什么行为克隆的误差会累积？
- [ ] 因为它的训练损失有偏差
- [x] 犯错之后，它会到达专家从未展示过的状态，它在那里没有数据，难以做出好的动作
- [ ] 因为专家也会犯错
> DAgger 通过给学习者实际访问的状态加上标注来解决这个问题。

? 为什么在固定数据集上做 Q 学习会高估？
- [ ] 因为数据集太大
- [x] 它的最大值会挑出数据中很少或从未出现的动作，这些动作的价值无法通过尝试来检验
- [ ] 因为离线数据没有奖励
> 离线方法靠近数据，以免依赖这种外推出来的价值。
```
