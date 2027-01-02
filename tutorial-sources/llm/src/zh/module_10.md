---
title: 缩放定律
part: 4
minutes: 90
needs: 模块 1 和 4；最小二乘法（[线性代数，模块 8](../linear-algebra/module_08_ZH.html)）
lead: 读懂缩放定律，在参数和词元之间分配训练预算，并了解这类定律是怎样拟合出来的。
goals:
  - 在双对数坐标上读懂幂律，以及定律 $L(N,D)=E+A/N^\alpha+B/D^\beta$
  - 推导 $C\approx6ND$ 下的计算最优分配：在 $10^{21}$ 次浮点运算、每参数 20 个词元时，约为 29 亿个参数和 580 亿个词元
  - 解释为降低推理成本而做的过度训练，以及关于涌现能力的争论
---

## 幂律 {#power}

同一类模型的损失往往随规模增大而平稳下降。[Kaplan 等（2020）](https://arxiv.org/abs/2001.08361) 训练了参数量（不计嵌入）从 768 到 15 亿的 Transformer，发现：在数据充足时，损失随模型规模按幂函数下降，即 $L(N)=(N_c/N)^{0.076}$；在模型足够大时，损失随训练词元（token）数按幂函数下降，指数为 $-0.095$。其中一些趋势在超过六个数量级的范围内都成立。在他们测试的常规结构范围内，固定参数量后，宽度与深度的取舍对损失影响较小。

**幂律**（power law）$y=cx^{-\alpha}$ 在双对数坐标上是一条直线，因为 $\log y=\log c-\alpha\log x$：它的斜率是 $-\alpha$，$x$ 每乘以 10，$y$ 都乘以同一个因子 $10^{-\alpha}$。数据源的熵率是期望对数损失的下界（模块 1），有限样本上测得的损失却可能更低。一种常用的**缩放定律**（scaling law）将超出下限的损失表示为两个幂函数之和。
$$
L(N,D)=E+\frac{A}{N^\alpha}+\frac{B}{D^\beta}.
$$
拟合出的下限 $E$ 是对不可约损失的估计。同一组训练结果采用不同拟合方法，估计值也可能不同。$A/N^\alpha$ 表示模型参数量 $N$ 有限所付出的代价，$B/D^\beta$ 表示只用 $D$ 个词元训练的代价。这些常数都与语料、分词器和训练方案有关。固定 $D$，增大 $N$，曲线会逐渐变平，趋向 $E+B/D^\beta$。从损失中减去整个渐近值，剩余项在双对数坐标上就是一条直线。

::: example 读一条幂律
假设固定数据量时，某个模型系列的损失高出渐近值的部分，在 $10^8$ 个参数时为每词元 0.80 奈特，在 $10^9$ 个参数时为 0.36。规模扩大十倍，它就乘以 $0.36/0.80=0.45$，所以 $\alpha=-\log_{10}0.45\approx0.347$，双对数坐标上那条直线的斜率是 $-\alpha$。在 $10^{10}$ 个参数时，这条定律预测 $0.36\times0.45=0.162$：每扩大十倍都换来同样的倍数，因此按绝对值计，每一步换来的都比前一步少。
```check
ratio_ = Rational(36, 100)/Rational(80, 100)
same(ratio_, Rational(45, 100))
rounds(-log(ratio_, 10), "0.347")
same(Rational(36, 100)*ratio_, Rational(162, 1000))
```
:::

## Kaplan 与 Chinchilla {#chinchilla}

有了预算，就有一个实际问题：怎样分配它。用 $D$ 个词元训练一个有 $N$ 个参数的模型，大约要花 $C=6ND$ 次浮点运算（模块 4），所以在预算固定时，模型越大，看到的词元越少。Kaplan 等的结论是，模型应当比数据增长得快得多，$N_{\text{opt}}\propto C^{0.73}$，而且大模型应当远在收敛之前就停止训练。GPT-3（1,750 亿个参数，3,000 亿个词元）和 DeepMind 的 Gopher（2,800 亿个参数，3,000 亿个词元）都是以每参数一到两个词元训练的。

[Hoffmann 等（2022）](https://arxiv.org/abs/2203.15556) 训练了 400 多个模型，参数从 7,000 万到 160 多亿，词元从 50 亿到 5,000 亿，并用三种方法来回答这个问题：

1. 把每种规模的模型各训练几种不同的长度，在每个计算量下，取所有训练所达到的最低损失。
2. 在从 $6\times10^{18}$ 到 $3\times10^{21}$ 次浮点运算的九个预算下，各训练几种规模的模型，根据预算和各模型的规模确定训练词元数。它们的最终损失形成一个山谷，即**等计算量曲线**（isoFLOP profile），对它拟合一条关于 $\log N$ 的抛物线，就能估计最低点。
3. 用上面的定律拟合所有最终损失，再在 $C=6ND$ 的约束下求它的最小值。

三种方法都给出 $N_{\text{opt}}\propto C^a$，其中 $a$ 接近二分之一（0.50、0.49 和 0.46）。参数量和词元数应当以相近的速度增长。每个参数约配 20 个词元这条经验法则来自 Chinchilla 的实际训练。它用 Gopher 的预算，以 1.4 万亿个词元训练 700 亿个参数，在几乎所有评估上都胜过 Gopher。其参数量只有 Gopher 的四分之一，每个词元用于稠密权重乘法的计算量也约为四分之一。实际推理成本还取决于上下文长度和硬件。

第三种方法能给出最优点的闭式解。代入 $D=C/(6N)$ 后，定律只依赖于 $N$，令它的导数为零（练习 10.3），得到
$$
N_{\text{opt}}=G\Bigl(\frac C6\Bigr)^{a},\qquad D_{\text{opt}}=\frac1G\Bigl(\frac C6\Bigr)^{b},
$$
$$
a=\frac{\beta}{\alpha+\beta},\quad b=\frac{\alpha}{\alpha+\beta},\quad G=\Bigl(\frac{\alpha A}{\beta B}\Bigr)^{\frac{1}{\alpha+\beta}}.
$$
两个指数之和为 1，因为 $ND=C/6$。所以 $D_{\text{opt}}/N_{\text{opt}}\propto C^{1-2a}$。只有 $a=0.5$ 时比值才是常数，具体数值还取决于 $G$。一个模型如果正好处在其预算的这个点上，就是**计算最优**（compute-optimal）的；在这一点，模型项 $A/N^\alpha$ 是数据项 $B/D^\beta$ 的 $\beta/\alpha$ 倍。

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

两项研究为什么结论不同？Hoffmann 等指出，Kaplan 等在为 1,300 亿个词元设计的学习率调度中途读取了一些损失值。与专门为短训练调整调度相比，这种做法可能低估短训练的效果。[Pearce 和 Song（2024）](https://arxiv.org/abs/2406.12907) 把差距的大部分归因于小模型的参数统计方式。嵌入在小模型中占比很高，略去嵌入会影响估算，后面的实验将演示这一点。[Porian 等（2024）](https://arxiv.org/abs/2406.19146) 计入输出层的计算开销，调整预热长度，并按模型规模为优化器调参，重现了参数与数据大致同步增长的结果。他们发现衰减调度的影响相对较小。

第三种方法有它自己的问题。[Besiroglu 等（2024）](https://arxiv.org/abs/2404.10102) 从论文的图中重建了数据，并重新拟合了这条定律。Hoffmann 等的常数在论文中以舍入后的形式印出，即 $E=1.69$、$A=406.4$、$B=410.7$、$\alpha=0.34$ 和 $\beta=0.28$，它们与数据拟合得很差。大部分偏差来自舍入，即使用精度更高的值，效果仍不及重新拟合。复现研究的作者推测，原因之一可能是原来的优化过程在收敛之前就停止了。按原拟合的结果，预算越大，最优点处每个参数对应的词元数越多，在 Gopher 的预算下约为 59（练习 10.3），而 Chinchilla 是 20。重新拟合的结果是
$$
L(N,D)=1.8172+\frac{482.01}{N^{0.3478}}+\frac{2085.43}{D^{0.3658}}
$$
单位为奈特/词元。本课采用这个重新拟合的定律。在 Gopher 的预算附近，它给出的比值接近 20。[Llama 3 团队的等计算量拟合](https://arxiv.org/abs/2407.21783) 针对自己的数据和训练方案，在最大预算下得出的建议是每个参数约配 40 个词元。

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

计算最优的模型在给定训练预算下有最低的预测损失。但模型训练一次，却要使用许多次，它每生成一个词元大约要花 $2N$ 次浮点运算（模块 4）。一个要处理大量请求的模型，如果比最优点更小、用更多的词元训练，在整个生命周期里可能反而更便宜：这就是**过度训练**（over-training）。[Sardana 等（2024）](https://arxiv.org/abs/2401.00448) 把预期的推理成本纳入定律，发现模型在远远超过最优点之后仍在改进：一个 1.5 亿参数的模型直到每参数 10,000 个词元仍是如此，更大的模型则一直到他们测试的最远处，即每参数 1,000 个词元。Meta 用超过 15 万亿个词元训练了 80 亿参数的 Llama 3。Llama 3 的论文说，其较小的模型训练得“比计算最优长得多”，在相同的推理预算下表现优于计算最优的模型。同一篇论文还展示了方法 2 的实际应用：从 $6\times10^{18}$ 到 $10^{22}$ 次浮点运算的等计算量抛物线，外推到 $3.8\times10^{25}$ 这一预算，要求用 16.55 万亿个词元训练 4,020 亿个参数。Meta 实际用 15.6 万亿个词元训练了 4,050 亿个参数。

::: example 过度训练
以 Llama 3 8B 为参照，取便于计算的近似数。用 15 万亿个词元训练，每个参数对应 $15\times10^{12}/(8\times10^9)=1{,}875$ 个词元，计算量为 $6ND=7.2\times10^{23}$ 次浮点运算。套用重新拟合的 Chinchilla 定律会得到什么结果？在这一预算下，最优点约为 810 亿个参数、1.48 万亿个词元。8B 模型的预测损失为每词元 2.022 奈特，最优点为 1.968。小模型多付出 0.054 奈特，每生成一个词元用于稠密权重乘法的计算量约降至十分之一。若按这条定律为 8B 模型选择计算最优的训练预算，则只用约 1,640 亿个词元，预测损失为 2.155。这些数值仅用于演示外推。拟合所用的数据和分词器与 Llama 3 不同，而且 Sardana 等发现，用较短训练拟合出的定律在极端比例下可能高估额外词元带来的收益。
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

缩放定律预测的是损失，而不是模型能做什么。[Wei 等（2022）](https://arxiv.org/abs/2206.07682) 把这样一种能力称为**涌现**（emergent）的：它在较小的模型中不存在，在较大的模型中存在，因而无法通过从小模型外推来预测。在若干基准（benchmark）上，准确率在许多种模型规模下都接近随机猜测的水平，然后急剧上升。[Schaeffer 等（2023）](https://arxiv.org/abs/2304.15004) 认为，这在很大程度上源于度量方式。像精确匹配（exact match）这样全有或全无的指标，可能把每词元准确率的平稳提升变成突然的跃升，而连续的指标，例如赋予正确答案的概率，则可能更平稳地改进。有些能力也许在任何指标下都会急剧变化，但在把一次跃升称为涌现之前，应当先用连续的度量来核对它。Llama 3 团队分两步预测基准得分：先从计算量预测正确答案的对数似然，它随规模平稳变化，再从对数似然预测准确率。

::: example 答案越长，越像涌现
假设对同一个模型，答案中各词元独立地以相同概率 $p$ 答对。三个模型的 $p$ 依次为 0.80、0.90、0.95。答案只有一个词元时，精确匹配的概率就是 $p$。有二十个词元时，概率为 $p^{20}$，依次为 0.0115、0.122、0.358，约增至原来的三十倍。对数概率 $20\ln p$ 则从 $-4.46$ 升至 $-1.03$。这个函数很平滑，但在线性刻度上看起来可能像是突然跃升。真实答案中各词元的错误可能相关，单凭平均词元准确率无法确定精确匹配率。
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
用第一个滑块选择计算预算，第二个滑块设置模型规模与该预算下最优规模的比值。两个滑块都用对数刻度。从最优点向左移，更多预算用于训练词元，向右移则更多预算用于模型参数。切换重新拟合的结果和精度较高的原拟合结果。在相同预算下，哪一种预测的最优模型更大？
:::

::: compute 像 Chinchilla 那样拟合定律
把重新拟合的结果当作已知定律。从 $10^{18}$ 到 $10^{21}$ 次浮点运算取四个预算，每个预算模拟九种模型规模，相邻规模相差一倍。给每个损失独立加上均值为零、标准差为 0.005 奈特的高斯噪声。在每个预算下拟合一条抛物线（方法 2），再用所有数据拟合一条定律（方法 3），分别用它们规划一次 Gopher 预算的训练。指数固定时，定律对 $E$、$A$ 和 $B$ 是线性的，因此可以在网格上搜索指数，其余系数用最小二乘法求出。最后，在参数量和计算量中同时去掉嵌入，看看统计口径会怎样影响估计的缩放指数。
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
    assert c2 > 0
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
assert min(a, b) > 0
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
    """Continuous toy count, allowing fractional depth. With GPT-2 small's aspect ratio,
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

两种方法在不超过 $10^{21}$ 次浮点运算的模拟中都估计出 $a\approx0.51$。外推到这一上限的 576 倍时，两者都预测约 700 亿个参数，比本次模拟的真实最优值（720 亿个参数、1.33 万亿个词元）低约 3%。在四个较小的预算下，抛物线估计的最优参数量偏低 1.2–3.3%。除了噪声的影响，抛物线也只能近似这条不对称的曲线。方法 3 的优势在于我们事先知道生成数据的定律形式。Hoffmann 等拟合时对损失取对数，再使用鲁棒的 Huber 损失。

最后两行说明了统计口径的影响。嵌入的占比从 $10^{18}$ 次浮点运算时的 40% 降至 $10^{21}$ 时的 4%。参数量和计算量都排除嵌入时，小模型的统计值缩小得更多，估计的指数从 0.51 升至 0.54。把各项预算除以 1,000 后，外推得到的嵌入占比为 40–99%，指数为 0.70。按这里的连续近似，最小模型的层数甚至不到一层。这个极端例子只能用来说明统计偏差，不能直接用来设计模型。

## 本站相关内容 {#elsewhere}

[AI 系列模块 7](../ai/module_07_ZH.html#s4) 推导了同样的最优点，用公布的常数算出 Gopher 与 Chinchilla 的对比，并讨论了这些常数的舍入。[它的下一节](../ai/module_07_ZH.html#s5)计算过度训练在模型整个生命周期中的成本，[实验 3](../ai/module_07_ZH.html#lab3) 用 Huber 损失和自助法拟合这条定律。[AI 系列模块 8](../ai/module_08_ZH.html#s1) 规划了一次预训练的预算。[线性代数，模块 8](../linear-algebra/module_08_ZH.html#least-squares) 讲解方法 3 中用到的最小二乘法。

## 练习 {#exercises}

:::: exercise 分配预算 {#ex-10-1} ★
一个实验室有 $6\times10^{23}$ 次浮点运算的预算。按每参数 20 个词元和 $C=6ND$，它应当训练多大的模型，用多少个词元？如果预算增大到一百倍，两者各怎样变化？
::: solution
$120N^2=6\times10^{23}$，所以 $N=\sqrt{5\times10^{21}}\approx7.07\times10^{10}$，约 710 亿个参数，$D=20N\approx1.41\times10^{12}$ 个词元：与 Chinchilla 的规模接近。预算增大到一百倍，两者都乘以 $\sqrt{100}=10$：7,070 亿个参数，14.1 万亿个词元。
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
按这条重新拟合的定律，模型项为 $482.01/(10^9)^{0.3478}\approx0.357$，所以这个规模的下限是 $1.8172+0.357\approx2.174$。数据项在 200 亿个词元时为 0.356，损失为 2.530；在 2,000 亿个词元时为 0.153，损失为 2.328。十倍的数据把数据项乘以 $10^{-0.3658}\approx0.431$，把与 2.174 的差距缩小了 57%。更多的数据还能继续缩小差距，只是越来越慢；但无论多少数据，都不能让这个模型低于 2.174：那需要更大的模型。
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
