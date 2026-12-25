---
title: 缩放定律
part: 4
minutes: 90
needs: 模块 1 和 4；最小二乘法（线性代数，模块 8）
lead: 读懂缩放定律，在参数和词元之间分配训练预算，并了解这类定律是怎样拟合出来的。
goals:
  - 在双对数坐标上读懂幂律，以及定律 $L(N,D)=E+A/N^\alpha+B/D^\beta$
  - 推导 $C\approx6ND$ 下的计算最优分配：在 $10^{21}$ 次浮点运算、每参数 20 个词元时，约为 29 亿个参数和 580 亿个词元
  - 解释为降低推理成本而做的过度训练，以及关于涌现能力的争论
---

## 幂律 {#power}

以许多种规模训练同一类模型，它的损失会平稳而可预测地下降。Kaplan 等（2020）训练了参数量（不计嵌入）从 768 到 15 亿的 Transformer，发现：在数据充足时，损失随模型规模按幂函数下降，即 $L(N)=(N_c/N)^{0.076}$；在模型足够大时，损失随训练词元（token）数按幂函数下降，指数为 0.095。其中一些趋势在超过六个数量级的范围内都成立。参数量一旦固定，模型的形状是宽还是深就关系不大了。

**幂律**（power law）$y=cx^{-\alpha}$ 在双对数坐标上是一条直线，因为 $\log y=\log c-\alpha\log x$：它的斜率是 $-\alpha$，$x$ 每乘以 10，$y$ 都乘以同一个因子 $10^{-\alpha}$。不过损失不可能永远下降，因为没有模型能胜过其文本的熵（模块 1）。所以**缩放定律**（scaling law）的现代形式只对损失中高出一个不可约下限的部分保留幂律：
$$
L(N,D)=E+\frac{A}{N^\alpha}+\frac{B}{D^\beta}.
$$
其中 $E$ 代表理想模型的损失，即文本的熵，不过拟合出的 $E$ 只是对它的估计，而且对同一组训练所做的不同拟合可能彼此不一致（见下文）；$A/N^\alpha$ 是有 $N$ 个参数的模型无论训练多久都会欠缺的部分；$B/D^\beta$ 是只用 $D$ 个词元训练所付出的代价。这些常数是根据训练结果拟合出来的，只属于一个语料、一个分词器和一套训练方案。如果不减去 $E$ 就作图，损失在双对数坐标上是弯曲的，并逐渐变平，趋向下限。

::: example 读一条幂律
某个模型系列高出下限的损失，在 $10^8$ 个参数时为每词元 0.80 奈特，在 $10^9$ 个参数时为 0.36。规模扩大十倍，它就乘以 $0.36/0.80=0.45$，所以 $\alpha=-\log_{10}0.45\approx0.347$，双对数坐标上那条直线的斜率是 $-\alpha$。在 $10^{10}$ 个参数时，这条定律预测 $0.36\times0.45=0.162$：每扩大十倍都换来同样的倍数，因此按绝对值计，每一步换来的都比前一步少。
```check
ratio_ = Rational(36, 100)/Rational(80, 100)
same(ratio_, Rational(45, 100))
rounds(-log(ratio_, 10), "0.347")
same(Rational(36, 100)*ratio_, Rational(162, 1000))
```
:::

## Kaplan 与 Chinchilla {#chinchilla}

有了预算，就有一个实际问题：怎样分配它。用 $D$ 个词元训练一个有 $N$ 个参数的模型，大约要花 $C=6ND$ 次浮点运算（模块 4），所以在预算固定时，模型越大，看到的词元越少。Kaplan 等的结论是，模型应当比数据增长得快得多，$N_{\text{opt}}\propto C^{0.73}$，而且大模型应当远在收敛之前就停止训练。GPT-3（1,750 亿个参数，3,000 亿个词元）和 DeepMind 的 Gopher（2,800 亿个参数，3,000 亿个词元）都是以每参数一到两个词元训练的。

Hoffmann 等（2022）训练了 400 多个模型，参数从 7,000 万到 160 多亿，词元从 50 亿到 5,000 亿，并用三种方法来回答这个问题：

1. 把每种规模的模型各训练几种不同的长度，在每个计算量下，取所有训练所达到的最低损失。
2. 在从 $6\times10^{18}$ 到 $3\times10^{21}$ 次浮点运算的九个预算下，各训练几种规模的模型，每个模型都用预算留给它的那么多词元训练。它们的最终损失形成一个山谷，即**等计算量曲线**（isoFLOP profile），对它拟合一条关于 $\log N$ 的抛物线，就能找到最低点。
3. 用上面的定律拟合所有最终损失，再在 $C=6ND$ 的约束下求它的最小值。

三种方法都给出 $N_{\text{opt}}\propto C^a$，其中 $a$ 接近二分之一（0.50、0.49 和 0.46）：参数和词元应当一起增长。在他们研究的预算范围内，这意味着每参数约 20 个词元，而 Gopher 相对于它的数据来说大得太多了。Chinchilla 用 Gopher 的预算，以 1.4 万亿个词元训练了 700 亿个参数，在几乎所有评估上都胜过 Gopher，而运行成本只有它的四分之一。

第三种方法能给出最优点的闭式解。代入 $D=C/(6N)$ 后，定律只依赖于 $N$，令它的导数为零（练习 10.3），得到
$$
N_{\text{opt}}=G\Bigl(\frac C6\Bigr)^{a},\qquad D_{\text{opt}}=\frac1G\Bigl(\frac C6\Bigr)^{b},
$$
$$
a=\frac{\beta}{\alpha+\beta},\quad b=\frac{\alpha}{\alpha+\beta},\quad G=\Bigl(\frac{\alpha A}{\beta B}\Bigr)^{\frac{1}{\alpha+\beta}}.
$$
两个指数之和为 1，因为 $ND=C/6$。一个模型如果正好处在其预算的这个点上，就是**计算最优**（compute-optimal）的；在这一点，模型项 $A/N^\alpha$ 是数据项 $B/D^\beta$ 的 $\beta/\alpha$ 倍。

::: example 10^21 次浮点运算下的最优点
每参数 20 个词元时，$C=6N\times20N=120N^2$，所以 $N=\sqrt{10^{21}/120}\approx2.89\times10^9$，$D=20N\approx5.77\times10^{10}$：一个 29 亿参数的模型，用 580 亿个词元训练。下文重新拟合的定律把最优点定在 27.8 亿个参数、每参数 21.6 个词元（见动手计算输出中的“optimum N”一列）。
```check
N21 = sqrt(Rational(10**21, 120))
same(6*N21*(20*N21), 10**21)
rounds(N21/10**9, "2.89")
rounds(20*N21/10**9, "57.7")
G21_ = (Float("0.3478")*Float("482.01")/(Float("0.3658")*Float("2085.43")))**(1/(Float("0.3478") + Float("0.3658")))
N21opt = G21_*(Float(10)**21/6)**(Float("0.3658")/(Float("0.3478") + Float("0.3658")))
rounds(N21opt/10**9, "2.78")
rounds(Float(10)**21/(6*N21opt**2), "21.6")
```
:::

两项研究为什么结论不同？Hoffmann 等把原因指向学习率调度。Kaplan 等让每次训练的学习率都在同样的 1,300 亿个词元上衰减，并从训练中途读取损失。一次较短的训练，如果从为更长训练设计的调度中途读取损失，这个损失会高于它采用与自身长度相符的调度时所能达到的损失。Hoffmann 等认为，这低估了用少于调度长度的词元进行训练的效果，从而促使 Kaplan 得出模型应比数据增长得更快的结论。Kaplan 的模型也更小，许多不到 1 亿个参数。后来的研究发现了更多原因。Pearce 和 Song（2024）把差距的大部分归因于 Kaplan 在小规模下只统计非嵌入参数，而在这样的规模下，嵌入占模型的很大一部分；动手计算展示了这种影响。Porian 等（2024）修正了最后一层的计算量、预热的长度以及每种规模下优化器的调参，重现了 Chinchilla 的定律，并发现调度的影响比 Hoffmann 所认为的要小。

第三种方法有它自己的问题。Besiroglu 等（2024）从论文的图中重建了数据，并重新拟合了这条定律。Hoffmann 等的常数在论文中以舍入后的形式印出，即 $E=1.69$、$A=406.4$、$B=410.7$、$\alpha=0.34$ 和 $\beta=0.28$，它们与数据拟合得很差。不吻合的大部分来自舍入，但即使是未舍入的值，拟合效果也不如最佳拟合，因为他们的优化器在收敛之前就停了下来。随着预算增大，他们的最优点还会向更多的每参数词元数漂移，在 Gopher 的预算下约为 59（练习 10.3），而 Chinchilla 是 20。重新拟合的结果是
$$
L(N,D)=1.8172+\frac{482.01}{N^{0.3478}}+\frac{2085.43}{D^{0.3658}}
$$
单位为每词元奈特，它与方法 1 和 2 一致：每参数约 20 个词元。本课使用这个重新拟合的定律。不过它描述的是 Chinchilla 的数据和分词器，换一个语料，常数就不同：Llama 3 自己的等计算量拟合要求每参数约 40 个词元。

::: example Chinchilla 对 Gopher
按 $6ND$，Chinchilla 为 $6\times70\times10^9\times1.4\times10^{12}=5.88\times10^{23}$ 次浮点运算，Gopher 为 $6\times280\times10^9\times3\times10^{11}=5.04\times10^{23}$ 次；论文更细致的计数把两者都定为 $5.76\times10^{23}$。重新拟合的定律预测 Chinchilla 为每词元 $1.8172+0.0815+0.0752=1.974$ 奈特，Gopher 为 $1.8172+0.0503+0.1321=2.000$ 奈特。Gopher 的模型项较小，但数据项大得多：它的词元严重不足。Chinchilla 的两项几乎相等，正如最优点处那样：在最优点，两者之比为 $\beta/\alpha\approx1.05$。
```check
E_, A_, B_ = Float("1.8172"), Float("482.01"), Float("2085.43")
al_, be_ = Float("0.3478"), Float("0.3658")
same(6*70*10**9*14*10**11, Rational(588, 100)*10**23)
same(6*280*10**9*3*10**11, Rational(504, 100)*10**23)
rounds(A_/Float(7e10)**al_, "0.0815")
rounds(B_/Float(1.4e12)**be_, "0.0752")
rounds(A_/Float(2.8e11)**al_, "0.0503")
rounds(B_/Float(3e11)**be_, "0.1321")
rounds(E_ + A_/Float(7e10)**al_ + B_/Float(1.4e12)**be_, "1.974")
rounds(E_ + A_/Float(2.8e11)**al_ + B_/Float(3e11)**be_, "2.000")
rounds(be_/al_, "1.05")
```
:::

## 超越计算最优 {#beyond}

计算最优的模型，是在训练中达到某个损失最便宜的办法。但模型训练一次，却要使用许多次，它每生成一个词元大约要花 $2N$ 次浮点运算（模块 4）。一个要处理大量请求的模型，如果比最优点更小、用更多的词元训练，在整个生命周期里反而更便宜：这就是**过度训练**（over-training）。Sardana 等（2024）把预期的推理成本纳入定律，发现模型在远远超过最优点之后仍在改进：一个 1.5 亿参数的模型直到每参数 10,000 个词元仍是如此，更大的模型则一直到他们测试的最远处，即每参数 1,000 个词元。Meta 用超过 15 万亿个词元训练了 80 亿参数的 Llama 3。Llama 3 的论文说，其较小的模型训练得“比计算最优长得多”，在相同的推理预算下表现优于计算最优的模型。同一篇论文还展示了方法 2 的实际应用：从 $6\times10^{18}$ 到 $10^{22}$ 次浮点运算的等计算量抛物线，外推到 $3.8\times10^{25}$ 这一预算，要求用 16.55 万亿个词元训练 4,020 亿个参数。Meta 实际用 15.6 万亿个词元训练了 4,050 亿个参数。

::: example 过度训练
Llama 3 8B 每个参数见过 $15\times10^{12}/8\times10^9=1{,}875$ 个词元，计算量为 $6ND=7.2\times10^{23}$ 次浮点运算，比 Chinchilla 的预算略多。在这个预算下，重新拟合给出的最优点约为 810 亿个参数、1.48 万亿个词元。重新拟合描述的是 Chinchilla 的数据，而不是 Llama 3 的，所以只有它给出的比较才有意义，而且即便是这些比较，在这里也偏乐观：Chinchilla 的训练最多只到每参数约 100 个词元，用这样的训练拟合出的定律，会高估额外词元在极端比例下带来的收益（Sardana 等，2024）。它预测 8B 模型为每词元 2.022 奈特，最优模型为 1.968，前者差 0.054。但 8B 模型每生成一个词元的成本只有最优模型的约十分之一。如果按计算最优来训练，它会在约 1,640 亿个词元处停下，预测损失为 2.155。
```check
same(Rational(15*10**12, 8*10**9), 1875)
same(6*8*10**9*15*10**12, Rational(72, 100)*10**24)
G_ = (al_*A_/(be_*B_))**(1/(al_ + be_))
N72 = G_*(Float(7.2e23)/6)**(be_/(al_ + be_))
D72 = Float(7.2e23)/(6*N72)
rounds(N72/10**9, "81")
rounds(D72/10**12, "1.48")
rounds(E_ + A_/Float(8e9)**al_ + B_/Float(1.5e13)**be_, "2.022")
rounds(E_ + A_/N72**al_ + B_/D72**be_, "1.968")
rounds(A_/Float(8e9)**al_ + B_/Float(1.5e13)**be_ - A_/N72**al_ - B_/D72**be_, "0.054")
rounds(N72/(8*10**9), "10.1")
D8 = (Float(8e9)/G_)**((al_ + be_)/be_)/Float(8e9)
rounds(D8/10**9, "164")
rounds(E_ + A_/Float(8e9)**al_ + B_/D8**be_, "2.155")
```
:::

缩放定律预测的是损失，而不是模型能做什么。Wei 等（2022）把这样一种能力称为**涌现**（emergent）的：它在较小的模型中不存在，在较大的模型中存在，因而无法通过从小模型外推来预测。在若干基准（benchmark）上，准确率在许多种模型规模下都接近随机猜测的水平，然后急剧上升。Schaeffer 等（2023）认为，这在很大程度上源于度量方式。像精确匹配（exact match）这样全有或全无的指标，会把每词元准确率的平稳提升变成突然的跃升，而连续的指标，例如赋予正确答案的概率，则平稳而可预测地改进。有些能力也许在任何指标下都会急剧变化，但在把一次跃升称为涌现之前，应当先用连续的度量来核对它。Llama 3 团队分两步预测基准得分：先从计算量预测正确答案的对数似然，它随规模平稳变化，再从对数似然预测准确率。

::: example 答案越长，越像涌现
三个规模依次增大的模型分别答对 80%、90% 和 95% 的答案词元。对单个词元的答案，精确匹配平稳上升：0.80、0.90、0.95。对二十个词元的答案，它是 $p^{20}$：0.0115、0.122 和 0.358，从接近零升到原来的三十倍。它的对数 $20\ln p$ 从 $-4.46$ 稳步升到 $-1.03$：在对数尺度上，没有发生任何突变。
```check
rounds(Rational(8, 10)**20, "0.0115")
rounds(Rational(9, 10)**20, "0.122")
rounds(Rational(95, 100)**20, "0.358")
rounds(Rational(95, 100)**20/Rational(8, 10)**20, "31.1")
rounds(20*log(Rational(8, 10)), "-4.46")
rounds(20*log(Rational(95, 100)), "-1.03")
```
:::

::: widget name=scaling
选择一个计算预算，看看它的等计算量曲线形成的山谷：该预算所能训练的每个模型的损失，其中计算最优的模型已经标出。把你自己的模型从最优点移开，看看过度训练的代价；还可以在重新拟合与 Hoffmann 等的原始拟合（常数未舍入）之间切换。
:::

::: compute 像 Chinchilla 那样拟合定律
用模块 5 那个模型自己的训练结果来拟合定律，并不成功。在玩具规模下，最终损失的噪声很大，而且模型是分阶段学会文法的，而不是沿着一条平滑的曲线，所以拟合出的下限低于这种语言的熵。因此，这个例子改为模拟训练。把重新拟合的定律当作真实情况。在从 $10^{18}$ 到 $10^{21}$ 次浮点运算的四个预算下，每个预算训练九种规模的模型，相邻规模相差 2 倍，并给每个最终损失加上 0.005 奈特的噪声。用 Hoffmann 等用过的两种方法求最优点：每个预算拟合一条抛物线（方法 2），以及拟合定律（方法 3），再分别用它们规划一次 Gopher 预算的训练。指数固定时，定律对 $E$、$A$ 和 $B$ 是线性的，所以方法 3 可以在指数的网格上搜索，其余参数用最小二乘法求出。最后，像 Kaplan 等那样，在不计嵌入的情况下统计各最优模型的参数量及其计算量。
```python
import math

import numpy as np

E, A, B, ALPHA, BETA = 1.8172, 482.01, 2085.43, 0.3478, 0.3658   # the refitted law, nats per token
GOPHER = 5.76e23                                      # Gopher's budget in FLOPs, also Chinchilla's


def law(N, D, e=E, a=A, b=B, alpha=ALPHA, beta=BETA):
    """The loss of a model of N parameters trained on D tokens."""
    return e + a / N ** alpha + b / D ** beta


def optimum(C, a=A, b=B, alpha=ALPHA, beta=BETA):
    """The model size and token count that minimise the law at C = 6ND FLOPs."""
    G = (alpha * a / (beta * b)) ** (1 / (alpha + beta))
    N = G * (C / 6) ** (beta / (alpha + beta))
    return N, C / (6 * N)


# Simulated runs: at each budget, nine model sizes a factor of 2 apart around a guess of
# 20 tokens per parameter. Each final loss comes from the law, plus noise.
rng = np.random.default_rng(0)
budgets = np.array([1e18, 1e19, 1e20, 1e21])
runs = [(C, N) for C in budgets for N in math.sqrt(C / 120) * 2.0 ** np.arange(-4, 5)]
C_, N_ = map(np.array, zip(*runs))
D_ = C_ / (6 * N_)
loss = law(N_, D_) + rng.normal(0, 0.005, len(runs))
print(f"{len(runs)} runs, {N_.min():.2g} to {N_.max():.2g} parameters")

# Method 2: a parabola in log N through each budget's runs; its lowest point is the optimum
valley = []
for C in budgets:
    at = C_ == C
    c2, c1, c0 = np.polyfit(np.log(N_[at]), loss[at], 2)
    valley.append(math.exp(-c1 / (2 * c2)))
slope, intercept = np.polyfit(np.log(budgets), np.log(valley), 1)

# Method 3: fit the law to every run; for fixed exponents it is linear in E, A and B
best = None
for alpha in np.arange(0.2, 0.6, 0.005):
    for beta in np.arange(0.2, 0.6, 0.005):
        X = np.column_stack([np.ones(len(runs)), N_ ** -alpha, D_ ** -beta])
        coef = np.linalg.lstsq(X, loss, rcond=None)[0]
        sse = ((X @ coef - loss) ** 2).sum()
        if best is None or sse < best[0]:
            best = (sse, alpha, beta, coef)
_, alpha, beta, (e, a, b) = best
print(f"fitted law: E {e:.3f}, A {a:.0f}, alpha {alpha:.3f}, B {b:.0f}, beta {beta:.3f}")

print("  budget  optimum N   parabola  fitted law  tokens per parameter")
for C, v in zip(budgets, valley):
    N0, D0 = optimum(C)
    print(f"{C:8.0e} {N0:10.3g} {v:10.3g} {optimum(C, a, b, alpha, beta)[0]:11.3g} {D0 / N0:12.1f}")
print(f"N_opt grows as C^a with a = {slope:.3f} by the parabolas, {beta / (alpha + beta):.3f} by the fitted law"
      f" and {BETA / (ALPHA + BETA):.3f} in the law itself")
N_par = math.exp(intercept + slope * math.log(GOPHER))
N_fit = optimum(GOPHER, a, b, alpha, beta)[0]
N_law, D_law = optimum(GOPHER)
print(f"at {GOPHER:.3g} FLOPs: {N_par / 1e9:.0f}B parameters by the parabolas, {N_fit / 1e9:.0f}B by the fitted law;"
      f" the law's optimum is {N_law / 1e9:.0f}B on {D_law / 1e12:.2f}T tokens")


def non_embedding(N):
    """Kaplan and others counted only the blocks' 12 L d^2 parameters (Module 4). With GPT-2 small's shape,
    d = 64 L, and its vocabulary of 50,257 tokens, a model of N parameters in all has width d with
    12 L d^2 + 50,257 d = N."""
    d = max(r.real for r in np.roots([12 / 64, 0, 50257, -N]) if abs(r.imag) < 1e-6)
    return 12 / 64 * d ** 3


def kaplan_count(budgets):
    """The embedding's share of each optimal model, and the exponent of the optimal size against compute
    when both leave the embedding out, as Kaplan and others counted: C = 6 x (non-embedding N) x D."""
    sizes = np.array([optimum(C)[0] for C in budgets])
    blocks = np.array([non_embedding(N) for N in sizes])
    return 1 - blocks / sizes, np.polyfit(np.log(budgets * blocks / sizes), np.log(blocks), 1)[0]


share, slope_ne = kaplan_count(budgets)
print("embedding's share of the optimal model: " + ", ".join(f"{x:.0%}" for x in share))
share_small, slope_small = kaplan_count(budgets / 1000)
print(f"without the embedding in N and C, the optimal size grows as C^{slope_ne:.3f};"
      f" at 1e15 to 1e18 FLOPs, where the embedding is {share_small[-1]:.0%} to {share_small[0]:.0%}, as C^{slope_small:.3f}")
```
```output
36 runs, 5.7e+06 to 4.6e+10 parameters
fitted law: E 1.819, A 499, alpha 0.350, B 2055, beta 0.365
  budget  optimum N   parabola  fitted law  tokens per parameter
   1e+18   8.05e+07   7.88e+07    8.05e+07         25.7
   1e+19   2.62e+08   2.56e+08    2.61e+08         24.2
   1e+20   8.53e+08   8.43e+08    8.45e+08         22.9
   1e+21   2.78e+09   2.69e+09    2.74e+09         21.6
N_opt grows as C^a with a = 0.512 by the parabolas, 0.510 by the fitted law and 0.513 in the law itself
at 5.76e+23 FLOPs: 70B parameters by the parabolas, 70B by the fitted law; the law's optimum is 72B on 1.33T tokens
embedding's share of the optimal model: 40%, 20%, 9%, 4%
without the embedding in N and C, the optimal size grows as C^0.543; at 1e15 to 1e18 FLOPs, where the embedding is 40% to 99%, as C^0.703
```
:::

两种方法都从最多 $10^{21}$ 次浮点运算的训练中还原出了定律的指数 $a\approx0.51$，并规划出一次大 576 倍的训练：700 亿个参数，比定律自身的最优点（720 亿个参数、1.33 万亿个词元）低约 3%。这正是 Chinchilla 的规模。抛物线在每个预算下都落在最优点下方 1–3% 处，因为山谷并不是抛物线：它朝大模型一侧（这些模型缺少数据）比朝小模型一侧上升得更陡，而且九种规模以每参数 20 个词元为中心，而不是以最优点为中心。方法 3 表现好，部分原因是模拟的训练完全遵循定律的形式。真实的训练并非如此，Hoffmann 等在拟合时对损失的对数采用了一种鲁棒损失（Huber 损失）。最后两行说明了 Pearce 和 Song 的观点。在 $10^{18}$ 次浮点运算时，嵌入占最优模型的 40%，在 $10^{21}$ 时占 4%，所以在规模和计算量中都略去嵌入，小模型缩小得比大模型多，趋势因而变陡，这里从 0.51 变为 0.54。在小一千倍的预算下，最优模型不到 1 亿个参数，和 Kaplan 等的许多训练一样，这时嵌入占模型的 40% 到 99%，同样的计数方式给出 0.70，接近 Kaplan 的 0.73。

## 本站相关内容 {#elsewhere}

[AI 系列模块 7](../ai/module_07_ZH.html#s4) 推导了同样的最优点，用公布的常数算出 Gopher 与 Chinchilla 的对比，并讨论了这些常数的舍入。[它的下一节](../ai/module_07_ZH.html#s5)计算过度训练在模型整个生命周期中的成本，[实验 3](../ai/module_07_ZH.html#lab3) 用 Huber 损失和自助法拟合这条定律。[AI 系列模块 8](../ai/module_08_ZH.html#s1) 规划了一次预训练的预算。[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares) 讲解方法 3 中用到的最小二乘法。

## 练习 {#exercises}

:::: exercise 分配预算 {#ex-10-1} ★
一个实验室有 $6\times10^{23}$ 次浮点运算的预算。按每参数 20 个词元和 $C=6ND$，它应当训练多大的模型，用多少个词元？如果预算增大到一百倍，两者各怎样变化？
::: solution
$120N^2=6\times10^{23}$，所以 $N=\sqrt{5\times10^{21}}\approx7.07\times10^{10}$，约 710 亿个参数，$D=20N\approx1.41\times10^{12}$ 个词元：正是 Chinchilla 本身的规模。预算增大到一百倍，两者都乘以 $\sqrt{100}=10$：7,070 亿个参数，14.1 万亿个词元。
```check
N23 = sqrt(Rational(6*10**23, 120))
rounds(N23/10**9, "70.7")
rounds(20*N23/10**12, "1.41")
same(sqrt(Rational(6*10**25, 120))/N23, 10)
```
:::
::::

:::: exercise 更多数据能换来什么 {#ex-10-2} ★★
用重新拟合的定律，预测一个 10 亿参数的模型用 200 亿个词元训练时的损失，以及用 2,000 亿个词元训练时的损失。这么大的模型在数据无限时能达到的最低损失是多少？十倍的数据把与这个损失的差距缩小了多少？
::: solution
模型项为 $482.01/(10^9)^{0.3478}\approx0.357$，所以这个规模的下限是 $1.8172+0.357\approx2.174$。数据项在 200 亿个词元时为 0.356，损失为 2.530；在 2,000 亿个词元时为 0.153，损失为 2.328。十倍的数据把数据项乘以 $10^{-0.3658}\approx0.431$，把与 2.174 的差距缩小了 57%。更多的数据还能继续缩小差距，只是越来越慢；但无论多少数据，都不能让这个模型低于 2.174：那需要更大的模型。
```check
m1 = A_/Float(1e9)**al_
d20 = B_/Float(2e10)**be_
d200 = B_/Float(2e11)**be_
rounds(m1, "0.357")
rounds(E_ + m1, "2.174")
rounds(d20, "0.356")
rounds(E_ + m1 + d20, "2.530")
rounds(d200, "0.153")
rounds(E_ + m1 + d200, "2.328")
rounds(Float(10)**(-be_), "0.431")
rounds(1 - Float(10)**(-be_), "0.569")
```
:::
::::

:::: exercise 计算最优的指数 {#ex-10-3} ★★★
把 $D=C/(6N)$ 代入 $L=E+A/N^\alpha+B/D^\beta$，证明损失在 $N_{\text{opt}}=G(C/6)^a$ 处最低，其中 $a=\beta/(\alpha+\beta)$，$G=(\alpha A/(\beta B))^{1/(\alpha+\beta)}$，并证明在这一点模型项是数据项的 $\beta/\alpha$ 倍。分别求重新拟合的定律和 Hoffmann 等未舍入的拟合（$\alpha=0.3392$、$\beta=0.2849$、$A=406.4$、$B=410.7$）的 $a$。按后者，在 Gopher 的预算 $5.76\times10^{23}$ 次浮点运算下，最优点每个参数用多少个词元？
::: solution
沿着预算约束，$L(N)=E+AN^{-\alpha}+B(C/6)^{-\beta}N^{\beta}$。它的导数是 $-\alpha AN^{-\alpha-1}+\beta B(C/6)^{-\beta}N^{\beta-1}$。令导数为零并乘以 $N$，得到 $\alpha AN^{-\alpha}=\beta B(C/6)^{-\beta}N^{\beta}=\beta BD^{-\beta}$：模型项是数据项的 $\beta/\alpha$ 倍。合并 $N$ 的幂次，得到 $N^{\alpha+\beta}=\frac{\alpha A}{\beta B}(C/6)^{\beta}$，这就是要证的公式。以 $u=\ln N$ 为变量，损失为 $E+Ae^{-\alpha u}+B(C/6)^{-\beta}e^{\beta u}$，是凸函数之和，所以这个唯一的驻点就是最小值点。对重新拟合的定律，$a=0.3658/0.7136\approx0.513$。对未舍入的原始拟合，$a=0.2849/0.6241\approx0.456$，$G\approx1.300$，所以在 Gopher 的预算下 $N_{\text{opt}}\approx4.03\times10^{10}$，$D_{\text{opt}}=(C/6)/N_{\text{opt}}\approx2.38\times10^{12}$：每参数 59 个词元，是 Chinchilla 比例的三倍。论文中印出的舍入常数给出 93，与 AI 系列模块 7 的结果一致。
```check
rounds(be_/(al_ + be_), "0.513")
alH, beH, AH, BH = Float("0.3392"), Float("0.2849"), Float("406.4"), Float("410.7")
rounds(beH/(alH + beH), "0.456")
GH = (alH*AH/(beH*BH))**(1/(alH + beH))
rounds(GH, "1.300")
NH = GH*(Float(5.76e23)/6)**(beH/(alH + beH))
rounds(NH/10**10, "4.03")
rounds(Float(5.76e23)/6/NH/10**12, "2.38")
rounds(Float(5.76e23)/6/NH**2, "59")
NR = (Float("0.34")*AH/(Float("0.28")*BH))**(1/Float("0.62"))*(Float(5.76e23)/6)**(Float("0.28")/Float("0.62"))
rounds(Float(5.76e23)/6/NR**2, "93")
```
:::
::::

## 自测 {#quiz}

```quiz
? 把幂律 $y=cx^{-\alpha}$ 画在双对数坐标上，图像是什么样子？
- [x] 一条斜率为 $-\alpha$ 的直线
- [ ] 一条最低点在 $x=c$ 处的抛物线
- [ ] 一条逐渐变平、趋向某个下限的曲线
> $\log y=\log c-\alpha\log x$。带下限的定律 $E+A/N^\alpha$ 才会逐渐变平。

? 在 $C=6ND$ 和 $N_{\text{opt}}\propto C^{0.5}$ 下，预算增大到一百倍。计算最优的模型会怎样变化？
- [ ] 参数增大到一百倍，词元数不变
- [x] 参数和词元数各增大到十倍
- [ ] 词元数增大到一百倍，参数不变
> 两者都是 $100^{0.5}=10$ 倍，而 $10\times10=100$ 使 $C=6ND$ 仍然成立。

? 为什么要用远多于计算最优数量的词元训练模型？
- [ ] 在相同预算下，它比任何更大的模型都更能降低损失
- [x] 较小的模型每次使用都更便宜，这可能抵得过额外的训练开销
- [ ] 超过每参数 20 个词元后，缩放定律就不再适用
> 过度训练在固定的训练预算下牺牲一点损失，换来一个部署服务时更便宜的模型。
```
