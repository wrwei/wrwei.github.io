---
title: 信赖域与 PPO 实践
part: 4
minutes: 85
needs: 模块 9；PPO 的裁剪目标与 KL 估计量
lead: 通过行为变化衡量策略更新的幅度，组装语言模型训练中使用的 PPO 算法。
goals:
  - 解释为什么要用信赖域限制策略更新，以及自然梯度起什么作用
  - 用采样轨迹、GAE、多轮带裁剪的更新、价值损失和熵奖励组装出 PPO
  - 读懂用来诊断一次 PPO 运行的裁剪比例、近似 KL 和解释方差
---

## 步子太大 {#trust}

策略梯度描述的是局部斜率。对一个 logit 做同样大小的改动，在均匀策略附近可能明显改变动作概率，在接近饱和的 softmax 中却几乎没有影响。一步太大，可能让某个动作变得极其罕见，此后智能体很难再收集到有关它的证据。回想[模块 9](module_09_ZH.html#actor-critic) 中 REINFORCE 停滞的几次运行。怎样衡量一次更新对策略的影响？

沿用 [AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 的记号，用 $\pi_{\rm old}$ 表示收集数据的策略，用 $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$ 表示重要性比率。**替代目标**（surrogate objective）$L(\theta)=\mathbb E_{\pi_{\rm old}}[\rho_t\hat A_t]$ 在旧策略访问过的状态上对动作重新加权。计算时固定优势。在 $\theta=\theta_{\rm old}$ 处，比率等于一，它的梯度就是策略的对数梯度。若用真实优势，并按模块 9 相同的时间权重和方式求和，就能恢复策略梯度。用估计优势对采样到的各步取平均，是实践中的近似。偏离旧策略较远时，状态分布本身也可能改变。

实际的 [**TRPO**](https://proceedings.mlr.press/v37/schulman15.html)（信赖域策略优化）在**信赖域**（trust region）内寻求替代目标的改进。它把 $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$ 在采样状态上的均值限制在较小的预算 $\delta$ 内。

在 $\theta_{\rm old}$ 附近，这个散度约为 $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$，其中 $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ 是**费希尔信息矩阵**（Fisher information matrix）。在旧策略处，对旧策略下的状态和动作求这个期望。假设 $F$ 正定，$g\ne 0$ 且 $\delta>0$。按这种度量，最陡的上升方向是**自然梯度**（natural gradient）$F^{-1}g$，其中 $g$ 是策略梯度；在二次近似的约束下，使线性化目标最大的步子为 $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\,F^{-1}g$。这个矩阵也可能奇异。例如，给同一状态的全部 logit 加上相同常数，策略不变。可以固定一个 logit，或改用带阻尼的矩阵 $F+\eta I$，其中 $\eta>0$。

::: example 用行为来衡量的一步
一个策略只有一个 logit $\theta$，它以概率 $p=\sigma(\theta)$ 选择向右。于是，向右时 $\nabla\ln\pi$ 为 $1-p$，向左时为 $-p$，所以 $F=p(1-p)$。KL 预算为 $\delta=0.01$ 时，按二次近似，logit 可以移动 $\sqrt{2\delta/F}$：$p=0.5$ 时约为 $0.283$，而 $p=0.99$ 时约为 $1.42$，这时策略几乎已经确定，变化很小。
```check
p = symbols('p', positive=True)
F = p*(1 - p)**2 + (1 - p)*p**2
same(simplify(F - p*(1 - p)), 0)
rounds(sqrt(2*Rational(1, 100)/(Rational(1, 2)*Rational(1, 2))), "0.283")
rounds(sqrt(2*Rational(1, 100)/(Rational(99, 100)*Rational(1, 100))), "1.42")
th, th0 = symbols('th th0', real=True)
sg = lambda x_: 1/(1 + exp(-x_))
KL = sg(th0)*log(sg(th0)/sg(th)) + (1 - sg(th0))*log((1 - sg(th0))/(1 - sg(th)))
same(simplify(diff(KL, th, 2).subs(th, th0) - sg(th0)*(1 - sg(th0))), 0)
p0 = Rational(99, 100)
p1 = sg(log(99) - sqrt(2*Rational(1, 100)/(p0*(1 - p0))))
rounds(p0*log(p0/p1) + (1 - p0)*log((1 - p0)/(1 - p1)), "0.017")
```
:::

TRPO 用共轭梯度法近似求出方向，再通过线搜索逐步缩短步长，检查替代目标和采样状态上的平均 KL。这在 $p=0.99$ 时很重要。按预测的幅度降低 logit，实际 KL 约为 0.017，已超出预算。

[**PPO**](https://arxiv.org/abs/1707.06347)（近端策略优化）的裁剪版本更简单。在所要最大化的目标中，每个样本的贡献为 $\min(\rho_t\hat A_t,\operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)$。优势为正时，超过 $1+\epsilon$ 后目标变平。优势为负时，低于 $1-\epsilon$ 后目标变平。反方向的惩罚仍然存在。在原始项起作用的区间内，由于比率的分母固定，梯度为 $\hat A_t\rho_t\nabla\ln\pi_\theta(a_t\mid s_t)$。在折点处，代码也采用这一侧的斜率。其他样本还能改变这个比率，所以比率和 KL 都没有硬性上限。这里的 $\epsilon$ 是裁剪范围。

::: widget name=ppo-clip
设 $A=1$，把 ρ 移到 $1+\epsilon$ 以外；再设 $A=-1$，把 ρ 移到 $1-\epsilon$ 以下。在两种情形下，目标都变平了：这对同一批数据上后面几轮的梯度有什么影响？
:::

## 作为算法的 PPO {#ppo}

PPO 重复以下四步：

1. 用当前策略收集一批经验，这个策略就成为 $\pi_{\rm old}$；并为每一步记录 $\pi_{\rm old}(a_t\mid s_t)$。
2. 用 GAE（[模块 9](module_09_ZH.html#gae)）计算优势，再用采样时的评论家构造价值目标 $\hat A_t+V(s_t)$，即 λ-回报。固定这些目标后，可以选择将演员使用的优势减去批均值，再除以批标准差，分母中加一个很小的数防止除零。这样能降低对奖励尺度的敏感性。
3. 进行若干轮（常为 3 到 10 轮），在小批量上走梯度步，最大化以下目标：裁剪目标，减去加权的价值损失（评论家相对于其目标的平方误差），再加上一个针对策略的熵 $-\sum_a\pi_\theta(a\mid s)\ln\pi_\theta(a\mid s)$ 的小奖励，鼓励探索。各轮都固定采样时记录的概率和算好的优势。
4. 用更新后的策略重复以上步骤。

在同一批数据上做多轮更新可以充分利用数据。裁剪有助于限制由此带来的策略偏移。

::: compute 走廊上的 PPO
沿用模块 9 的六格走廊和 100 步时限。每次迭代收集 10 个回合，取 $\gamma=1$ 和 $\lambda=0.95$ 计算 GAE。评论家按固定目标更新一遍，演员每轮用整批数据，省去熵奖励。先在相同步长下比较一步普通更新和四轮带裁剪的更新，再将步长增至十倍，比较十轮更新带裁剪和不带裁剪的结果。每种设置用一个固定种子的随机数流做 50 次运行，每次 40 次迭代。最后 10 次迭代的平均回报至少为 $-8$ 就算达标，最优回报是 $-5$。
```python
import math
import random

LENGTH, MAX_STEPS, CLIP = 6, 100, 0.2


def probs(theta, s):
    m = max(theta[s])
    e = [math.exp(z - m) for z in theta[s]]
    return [v / sum(e) for v in e]


def step(s, a):
    s = max(0, s - 1) if a == 0 else s + 1
    return s, -1.0, s == LENGTH - 1


def collect(theta, episodes, rng):
    batch, returns = [], []
    for _ in range(episodes):
        s, trajectory, total = 0, [], 0.0
        for t in range(MAX_STEPS):
            p = probs(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, goal = step(s, a)
            done = goal or t + 1 == MAX_STEPS      # the same deadline as in Module 9
            trajectory.append((s, a, r, p[a], done, nxt))
            total += r
            s = nxt
            if done:
                break
        batch.append(trajectory)
        returns.append(total)
    return batch, sum(returns) / len(returns)


def train(rng, step_size, epochs, clip, iterations=40, lam=0.95):
    theta = [[0.0, 0.0] for _ in range(LENGTH)]
    V = [0.0] * LENGTH
    history, diagnostics = [], []
    for _ in range(iterations):
        batch, mean_return = collect(theta, 10, rng)
        history.append(mean_return)
        samples = []
        for trajectory in batch:                         # GAE, computed backwards
            A = 0.0
            for s, a, r, p_old, done, nxt in reversed(trajectory):
                A = r + (0.0 if done else V[nxt]) - V[s] + lam * A
                samples.append([s, a, p_old, A, A + V[s]])
        mean = sum(x[3] for x in samples) / len(samples)
        std = (sum((x[3] - mean) ** 2 for x in samples) / len(samples)) ** 0.5 + 1e-8
        for x in samples:
            x[3] = (x[3] - mean) / std                   # normalised advantages
        for s, a, p_old, A, target in samples:
            V[s] += 0.1 * (target - V[s])                # the critic
        outside = 0
        for _ in range(epochs):
            grads = [[0.0, 0.0] for _ in range(LENGTH)]
            for s, a, p_old, A, target in samples:
                p = probs(theta, s)
                rho = p[a] / p_old
                outside += not (1 - CLIP <= rho <= 1 + CLIP)               # counted for the clip fraction
                if clip and ((A > 0 and rho > 1 + CLIP) or (A < 0 and rho < 1 - CLIP)):
                    continue                             # clipped: this sample has no gradient
                for b in (0, 1):
                    grads[s][b] += A * rho * ((b == a) - p[b])
            for s in range(LENGTH):
                for b in (0, 1):
                    theta[s][b] += step_size * grads[s][b] / len(samples)
        rhos = [probs(theta, s)[a] / p_old for s, a, p_old, A, target in samples]
        diagnostics.append((outside / (epochs * len(samples)),
                            sum(r - 1 - math.log(r) for r in rhos) / len(rhos)))
    return history, diagnostics


setups = (("one step per batch, step 1", 1.0, 1, False),
          ("4 clipped epochs, step 1", 1.0, 4, True),
          ("10 epochs, no clipping, step 10", 10.0, 10, False),
          ("10 clipped epochs, step 10", 10.0, 10, True))
for name, step_size, epochs, clip in setups:
    rng = random.Random(12)
    runs = [train(rng, step_size, epochs, clip) for _ in range(50)]
    curve = [sum(h[i] for h, d in runs) / len(runs) for i in range(40)]
    finals = [sum(h[-10:]) / 10 for h, d in runs]
    early = [x for h, d in runs for x in d[:10]]                  # the first 10 iterations
    print(f"{name:32s} return per 10 iterations {[round(sum(curve[i:i + 10]) / 10, 1) for i in range(0, 40, 10)]}"
          f"  runs not solved: {sum(f < -8 for f in finals)}, worst {min(finals):.1f}")
    print(f"{'':32s} first 10 iterations: clip fraction {sum(c for c, k in early) / len(early):.2f},"
          f" approximate KL after each update {sum(k for c, k in early) / len(early):.3f}")
```
```output
one step per batch, step 1       return per 10 iterations [-20.0, -9.6, -6.7, -5.8]  runs not solved: 0, worst -6.1
                                 first 10 iterations: clip fraction 0.00, approximate KL after each update 0.001
4 clipped epochs, step 1         return per 10 iterations [-12.4, -5.6, -5.2, -5.1]  runs not solved: 0, worst -5.3
                                 first 10 iterations: clip fraction 0.02, approximate KL after each update 0.007
10 epochs, no clipping, step 10  return per 10 iterations [-11.7, -8.2, -7.6, -7.4]  runs not solved: 3, worst -100.0
                                 first 10 iterations: clip fraction 0.17, approximate KL after each update 0.448
10 clipped epochs, step 10       return per 10 iterations [-10.1, -5.3, -5.2, -5.1]  runs not solved: 0, worst -5.5
                                 first 10 iterations: clip fraction 0.25, approximate KL after each update 0.052
```
:::

四轮带裁剪的更新比每批只走一步更早取得较高的平均回报。这组比较同时改变了更新次数和裁剪设置，无法单独判断裁剪的作用。当步长为 10、更新十轮时，不裁剪的 50 次运行中有 3 次未达标，最差的一次在最后一段平均回报为 $-100$。带裁剪的 50 次都达标。这些次数仅描述本实验。

诊断量取各次运行前十次迭代的平均。代码在演员每次更新**之前**记录区间外比率的占比。若只有一轮，该占比必为零，因为一开始所有比率都等于一。KL 则在每批最后一次更新**之后**估计。步长为 10 时，带裁剪的平均区间外占比更高（25% 对 17%），平均 KL 却小得多（0.052 对 0.448）。单看越界比例无法判断越界幅度。

## 诊断量 {#diagnostics}

**裁剪比例**（clip fraction）统计所有落在 $[1-\epsilon,1+\epsilon]$ 以外的样本比率，不论优势的符号如何。只有沿有利方向越界，该样本的目标才会变平。比较时要统一测量时点。占比高时值得检查 KL、回报和步长，没有普遍适用的安全比例。

**近似 KL**（approximate KL）采用 [AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#kl) 中的 $k_3=u-1-\ln u$，取 $u=\rho$。固定两个动作概率均为正的策略，在每个状态按 $\pi_{\rm old}$ 抽取动作，有 $\mathbb E_{\rm old}[\rho]=1$，因此取期望后只剩下 $\mathbb E_{\rm old}[-\ln\rho]=D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$。若用拟合新策略的同一批数据取平均，所得诊断量未必无偏。有些实现在估计的 KL 超过预定阈值时会[提前停止更新](https://spinningup.openai.com/en/latest/algorithms/ppo.html)。

当回报 $G$ 的方差非零时，评论家的**解释方差**（explained variance）为 $1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$。得分接近一，说明误差相对于回报波动很小。得分为负，说明误差的波动更大。它忽略常数偏移。练习 10.2 中评论家的预测平均高出 0.5，得分仍是 0.75。

::: example 读懂一批数据
准备进行一次梯度更新时，八个样本的比率为 0.7、0.95、1.0、1.1、1.25、1.3、0.85 和 1.15。取 $\epsilon=0.2$，其中三个落在区间以外，裁剪比例为 $3/8=0.375$。若八个优势均为正，只有两个超过上界的样本对应平坦部分。比率为 0.7 的样本仍有斜率。近似 KL 是 $\rho-1-\ln\rho$ 的平均值，约为 0.019。若事先把停止阈值定为 0.015，就跳过本次及这批数据上余下的更新。
```check
rho = [Rational(7, 10), Rational(95, 100), 1, Rational(11, 10), Rational(5, 4), Rational(13, 10), Rational(85, 100), Rational(115, 100)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(3, 8))
same([r_ for r_ in rho if r_ > Rational(6, 5)], [Rational(5, 4), Rational(13, 10)])
kl = sum(r_ - 1 - log(r_) for r_ in rho)/len(rho)
rounds(kl, "0.019")
holds(kl > Rational(15, 1000))
old, new = [Rational(1, 4), Rational(3, 4)], [Rational(1, 2)]*2
ratios = [n_/o_ for n_, o_ in zip(new, old)]
same(sum(o_*u_ for o_, u_ in zip(old, ratios)), 1)
same(sum(o_*(u_-1-log(u_)) for o_, u_ in zip(old, ratios)), sum(o_*log(o_/n_) for o_, n_ in zip(old, new)))
```
:::

## 本站相关内容 {#elsewhere}

[AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 逐步分析了裁剪目标，并推导了 $k_3$ 估计量。AI 系列模块 9 在[“使用 PPO 的 RLHF”](../ai/module_09_ZH.html#s6)中，在语言模型上运行 PPO，并配有奖励模型和到参考模型的 KL 惩罚。

## 练习 {#exercises}

:::: exercise 裁剪比例 {#ex-10-1} ★
取 $\epsilon=0.2$，八个比率为 1.05、0.9、1.3、0.95、1.0、1.21、0.95 和 1.1。裁剪比例是多少？
::: solution
有两个比率，即 1.3 和 1.21，落在 $[0.8,1.2]$ 以外，所以裁剪比例为 $2/8=0.25$。
```check
rho = [Rational(105, 100), Rational(9, 10), Rational(13, 10), Rational(95, 100), 1, Rational(121, 100), Rational(95, 100), Rational(11, 10)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(1, 4))
```
:::
::::

:::: exercise 解释方差 {#ex-10-2} ★★
四个回报为 $-5$、$-7$、$-6$ 和 $-10$，评论家的预测为 $-5.5$、$-6.5$、$-6$ 和 $-8$。计算解释方差。
::: solution
回报的均值为 $-7$，方差为 $(4+0+1+9)/4=3.5$。误差 $G-V$ 为 $0.5$、$-0.5$、$0$ 和 $-2$，均值为 $-0.5$，方差为 $(1+0+0.25+2.25)/4=0.875$。解释方差为 $1-0.875/3.5=0.75$：评论家解释了回报离散程度的四分之三。
```check
G, V = [-5, -7, -6, -10], [-Rational(11, 2), -Rational(13, 2), -6, -8]
def var(x):
    m = sum(x)/Integer(len(x))
    return sum((xi - m)**2 for xi in x)/len(x)
res = [g_ - v_ for g_, v_ in zip(G, V)]
same([var(G), var(res)], [Rational(7, 2), Rational(7, 8)])
same(1 - var(res)/var(G), Rational(3, 4))
```
:::
::::

:::: exercise 为什么要对优势做归一化 {#ex-10-3} ★★★
在固定的一批数据上，把全部奖励和评论家的价值都乘以 100。对优势做归一化和不做归一化时，一步普通的策略梯度更新分别怎样变化？假设优势方差为正，忽略防止除零的小量。对于 $N$ 个独立同分布的样本，单独减去批均值有什么影响？
::: solution
每个优势都乘以 100，未经归一化的更新也随之乘以 100。减去均值再除以标准差会抵消这个因子。若各优势相差甚小，这也可能放大噪声。单看减去均值这一步，记 $z_i$ 为对数梯度，$A_i$ 为相应的优势估计。由于 $\mathbb E[z_i]=0$，由独立性可知当 $i\ne j$ 时，$\mathbb E[z_i A_j]=0$。均值中只有样本自身那一份有贡献，因此 $\mathbb E[z_i(A_i-\bar A)]=(1-1/N)\mathbb E[z_i A_i]$。独立样本很多时，这个因子接近一。同一轨迹中的各步可能相关。若再除以随机的标准差，上面的推导也不能直接套用。
```check
A = [Rational(3), Rational(-1), Rational(4), Rational(-2)]
def normalise(x):
    m = sum(x)/Integer(len(x))
    sd = sqrt(sum((xi - m)**2 for xi in x)/len(x))
    return [(xi - m)/sd for xi in x]
same(normalise([100*a_ for a_ in A]), normalise(A))
# Two independent fair binary actions, reward = action, score = action - 1/2.
pairs = [(Rational(i), Rational(j)) for i in (0, 1) for j in (0, 1)]
raw = sum((i-Rational(1, 2))*i for i, j in pairs)/4
centred = sum((i-Rational(1, 2))*(i-(i+j)/2) for i, j in pairs)/4
same([raw, centred], [Rational(1, 4), raw/2])
t1, t2 = symbols('t1 t2')
pi1 = exp(t1)/(exp(t1) + exp(t2))
pi2 = exp(t2)/(exp(t1) + exp(t2))
same(simplify(pi1*diff(log(pi1), t1) + pi2*diff(log(pi2), t1)), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? PPO 的裁剪代替的是什么？
- [x] TRPO 对新旧策略之间 KL 散度的限制
- [ ] 折扣因子
- [ ] 熵奖励
> 两者都旨在限制策略偏移。仅靠裁剪不能强制满足 KL 预算。

? 在一次更新中，裁剪比例为 0.4。这说明什么？
- [ ] 评论家很准确
- [x] 很多比率落在区间外，应检查 KL，并考虑减小步长或减少轮数
- [ ] 策略已经收敛
> 这个比例统计两个方向的越界情况，无法衡量越界幅度。

? 解释方差接近 0 意味着什么？
- [ ] 回报没有方差
- [x] 预测误差和回报的方差近似相同
- [ ] 优势已经归一化
> 当误差的波动和回报一样大时，$1-\operatorname{Var}(G-V)/\operatorname{Var}(G)\approx0$。
```
