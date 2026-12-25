---
title: 信赖域与 PPO 实践
part: 4
minutes: 85
needs: 模块 9；PPO 的裁剪目标与 KL 估计量
lead: 在策略空间中迈出最大的安全一步，并组装出语言模型训练所依赖的 PPO 算法。
goals:
  - 解释为什么要用信赖域限制策略更新，以及自然梯度起什么作用
  - 用采样轨迹、GAE、多轮带裁剪的更新、价值损失和熵奖励组装出 PPO
  - 读懂用来诊断一次 PPO 运行的裁剪比例、近似 KL 和解释方差
---

## 步子太大 {#trust}

策略梯度的一步只在局部是对的。更糟的是，参数上同样大小的一步，对行为的意义可能大不相同：在均匀策略附近，它会大幅改变动作的概率；在饱和的 softmax 附近，同样的一步却几乎不改变它们；而一步太大，还可能让某个动作几乎不可能被选中。一个不再尝试某个动作的策略，永远无法得知自己错了，[模块 9](module_09_ZH.html#actor-critic) 中的 REINFORCE 就是这样卡住的。每一步应当按它改变策略的程度来限制，而不是按它改变参数的程度。

和 [AI 与大语言模型的数学基础，模块 13](../ai-maths/module_13_ZH.html#ratio) 中一样，把收集数据的策略记作 $\pi_{\rm old}$，把重要性比率记作 $\rho_t=\pi_\theta(a_t\mid s_t)/\pi_{\rm old}(a_t\mid s_t)$。**替代目标**（surrogate objective）$L(\theta)=\mathbb E_{\pi_{\rm old}}\big[\rho_t\hat A_t\big]$ 在 $\theta=\theta_{\rm old}$ 处的梯度就是策略梯度，所以它在旧策略附近能很好地预测改进，离旧策略远时则预测得很差。**TRPO**（信赖域策略优化）在**信赖域**（trust region）的约束下最大化替代目标：$D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$ 在所访问状态上的平均值必须保持在一个小的 $\delta$ 以下（这里 $\delta$ 是信赖域的大小，不是 TD 误差）。

在 $\theta_{\rm old}$ 附近，这个散度约为 $\tfrac12\Delta\theta^{\mathsf T}F\,\Delta\theta$，其中 $F=\mathbb E\big[\nabla\ln\pi_\theta\,\nabla\ln\pi_\theta^{\mathsf T}\big]$ 是**费希尔信息矩阵**（Fisher information matrix）。按这种度量，最陡的上升方向是**自然梯度**（natural gradient）$F^{-1}g$，其中 $g$ 是策略梯度；在信赖域之内，沿这个方向能走的最大一步是 $\Delta\theta=\sqrt{2\delta/(g^{\mathsf T}F^{-1}g)}\,F^{-1}g$。在策略敏感的方向上步子小，在策略几乎不变的方向上步子大。

::: example 用行为来衡量的一步
一个策略只有一个 logit $\theta$，它以概率 $p=\sigma(\theta)$ 选择向右。于是，向右时 $\nabla\ln\pi$ 为 $1-p$，向左时为 $-p$，所以 $F=p(1-p)$。KL 预算为 $\delta=0.01$ 时，logit 可以移动 $\sqrt{2\delta/F}$：$p=0.5$ 时约为 $0.283$，而 $p=0.99$ 时约为 $1.42$，这时策略几乎已经确定，变化很小。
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

TRPO 用共轭梯度（conjugate gradients）计算这一步，再用线搜索（line search）把它缩短，直到替代目标有所改进、真实的 KL 也在预算之内：二次近似只在步子小时才准确；在 $p=0.99$ 处，如果 1.42 的这一步降低了 $p$，它实际的 KL 代价是 0.017。**PPO**（近端策略优化）用简单得多的办法获得了大部分好处：它用裁剪过的比率优化替代目标，从而去掉了把比率移出 $[1-\epsilon,1+\epsilon]$ 的激励。AI 与大语言模型的数学基础模块 13 逐一分析了裁剪目标的四种情形。这里的 $\epsilon$ 是裁剪范围（clip range），不是 ε-贪心的探索率。

::: widget name=ppo-clip
设 $A=1$，把 ρ 移到 $1+\epsilon$ 以外；再设 $A=-1$，把 ρ 移到 $1-\epsilon$ 以下。在两种情形下，目标都变平了：这对同一批数据上后面几轮的梯度有什么影响？
:::

## 作为算法的 PPO {#ppo}

PPO 重复以下四步：

1. 用当前策略收集一批经验，这个策略就成为 $\pi_{\rm old}$；并为每一步记录 $\pi_{\rm old}(a_t\mid s_t)$。
2. 用 GAE（[模块 9](module_09_ZH.html#gae)）计算优势，再由优势得到价值目标 $\hat A_t+V(s_t)$，也就是 λ-回报。然后才在这批数据上对优势做归一化，使均值为 0、标准差为 1，这样步长就不依赖于奖励的尺度。
3. 进行若干轮（常为 3 到 10 轮），在小批量上走梯度步，最大化以下目标：裁剪目标，减去加权的价值损失（评论家相对于其目标的平方误差），再加上一个针对策略的熵 $-\sum_a\pi_\theta(a\mid s)\ln\pi_\theta(a\mid s)$ 的小奖励，它让策略不会过早变得确定。
4. 用更新后的策略重复以上步骤。

把每批数据重复使用若干轮，让 PPO 能高效地利用数据；裁剪则让这种重复使用变得安全。下面的比较展示了这两点。

::: compute 走廊上的 PPO
还是模块 9 的走廊：六个格子，每次移动的代价为 1，目标在最右端。每次迭代收集 10 个回合，取 $\gamma=1$ 和 $\lambda=0.95$ 计算 GAE，对优势做归一化，然后更新一张 softmax 表；评论家是一张价值表。为简洁起见，这里不加熵奖励。四种设置各运行 50 次，每次 40 次迭代：每批数据只走一步普通的梯度步；每批数据做四轮带裁剪的更新；以及在步长大十倍、做十轮的条件下，分别带裁剪和不带裁剪。对前 10 次迭代，还报告下一节的两个诊断量。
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
        for _ in range(MAX_STEPS):
            p = probs(theta, s)
            a = 0 if rng.random() < p[0] else 1
            nxt, r, done = step(s, a)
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
                outside += abs(rho - 1) > CLIP               # counted for the clip fraction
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
one step per batch, step 1       return per 10 iterations [-20.0, -9.5, -6.7, -5.8]  runs not solved: 0, worst -6.2
                                 first 10 iterations: clip fraction 0.00, approximate KL after each update 0.001
4 clipped epochs, step 1         return per 10 iterations [-12.3, -5.6, -5.2, -5.1]  runs not solved: 0, worst -5.3
                                 first 10 iterations: clip fraction 0.02, approximate KL after each update 0.007
10 epochs, no clipping, step 10  return per 10 iterations [-12.4, -8.6, -8.0, -9.0]  runs not solved: 3, worst -100.0
                                 first 10 iterations: clip fraction 0.16, approximate KL after each update 0.591
10 clipped epochs, step 10       return per 10 iterations [-10.0, -5.3, -5.1, -5.1]  runs not solved: 0, worst -5.5
                                 first 10 iterations: clip fraction 0.24, approximate KL after each update 0.052
```
:::

步长相同时，四轮带裁剪的更新比每批只走一步学得更快，因为每批数据被使用了四次。用十轮、步长大十倍时，不裁剪的版本会走过头：在一些运行中，一个坏动作在一批数据之内就变得几乎确定，从此不再被尝试，这次运行再也无法恢复。带裁剪的版本用同样激进的设置，却解决了每一次运行，因为一旦一个比率朝着其优势所偏好的方向离开这个区间，这个样本就不再推动更新。

诊断量说明的是同样的情况。在健康的设置中，各轮中有 2% 的比率离开区间，每次更新使策略移动的近似 KL 为 0.007。步长大时，离开区间的比率分别为 16% 和 24%，无论是否裁剪，这都是步子太大的迹象；但不裁剪时，每次更新使策略移动的 KL 为 0.59，而裁剪时为 0.05。裁剪并不能让比率保持在区间之内；它阻止的是比率远远跑出区间。

## 诊断量 {#diagnostics}

三个数可以告诉你 PPO 是否健康。**裁剪比例**（clip fraction）是比率落在 $[1-\epsilon,1+\epsilon]$ 以外的样本所占的比例，不论其优势的符号如何；和各个库的记录方式一样，它在各轮中的每个梯度步上测量，然后取平均。百分之几是正常的，达到百分之几十则说明步子太大。**近似 KL**（approximate KL）是模块 13 的估计量 $k_3=u-\ln u-1$ 在这批数据上的平均值，只是两个策略的角色互换了：样本来自 $\pi_{\rm old}$，所以 $u=\pi_\theta/\pi_{\rm old}=\rho$，这个平均值估计的是 $D_{\rm KL}(\pi_{\rm old}\|\pi_\theta)$；当它超过某个阈值（例如 0.01 到 0.02）时，实现中常常提前停止这些轮。评论家的**解释方差**（explained variance）$1-\operatorname{Var}(G-V)/\operatorname{Var}(G)$，在评论家能很好地预测回报时接近 1，在评论家毫无帮助时接近 0 甚至更低。它不考虑常数偏移：练习 10.2 中的评论家平均高出 0.5，得分仍是 0.75。

::: example 读懂一批数据
在一次更新的最后一轮中，八个样本的比率为 0.7、0.95、1.0、1.1、1.25、1.3、0.85 和 1.15。取 $\epsilon=0.2$，其中三个落在区间以外，裁剪比例为 $3/8=0.375$，远远过高。近似 KL 是 $\rho-1-\ln\rho$ 的平均值，约为 0.019：高于阈值 0.015，所以这些轮本应更早停止。
```check
rho = [Rational(7, 10), Rational(95, 100), 1, Rational(11, 10), Rational(5, 4), Rational(13, 10), Rational(85, 100), Rational(115, 100)]
same(Rational(sum(1 for r_ in rho if abs(r_ - 1) > Rational(1, 5)), len(rho)), Rational(3, 8))
kl = sum(r_ - 1 - log(r_) for r_ in rho)/len(rho)
rounds(kl, "0.019")
holds(kl > Rational(15, 1000))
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
把一个任务的每个奖励都乘以 100。证明：不做归一化时，策略梯度的一步会增大到原来的一百倍；做归一化时，它不变。为什么减去这批数据的均值几乎不会使梯度产生偏差？
::: solution
评论家也同样缩放时，每个优势都乘以 100，而这一步对优势是线性的，所以它增大到原来的一百倍。归一化要除以这批数据的标准差，它同样增大到一百倍，还要减去均值，均值也同样增大，所以归一化后的优势不变。实际上，步长变成了 $\alpha/\sigma$，其中 $\sigma$ 是这批数据中优势的标准差：步长不再依赖于奖励的尺度，但它随批次而变；当一批数据的优势相差无几时，归一化会把它们的差异连同噪声一起放大到单位大小。这批数据的均值几乎是一个常数基线：每个样本自身在均值中所占的份额，使梯度大约乘以 $(N-1)/N$，对几百个样本来说可以忽略；而常数 $c$ 不带来偏差，因为 $\mathbb E[c\,\nabla\ln\pi_\theta(a\mid s)]=c\sum_a\nabla\pi_\theta(a\mid s)=0$。
```check
A = [Rational(3), Rational(-1), Rational(4), Rational(-2)]
def normalise(x):
    m = sum(x)/Integer(len(x))
    sd = sqrt(sum((xi - m)**2 for xi in x)/len(x))
    return [(xi - m)/sd for xi in x]
same(normalise([100*a_ for a_ in A]), normalise(A))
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
> 两者都让每次更新保持接近收集数据的那个策略。

? 在一次更新中，裁剪比例为 0.4。这说明什么？
- [ ] 评论家很准确
- [x] 步子太大：应减小步长或轮数
- [ ] 策略已经收敛
> 百分之几是正常的；百分之几十说明策略移动得太远了。

? 解释方差接近 0 意味着什么？
- [ ] 回报没有方差
- [x] 评论家对回报的预测并不比回报的平均值更好
- [ ] 优势已经归一化
> 当误差的波动和回报一样大时，$1-\operatorname{Var}(G-V)/\operatorname{Var}(G)\approx0$。
```
