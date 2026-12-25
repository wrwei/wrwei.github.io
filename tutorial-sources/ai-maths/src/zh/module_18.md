---
title: 在同一个测试集上比较两个模型
part: 8
minutes: 75
needs: 模块2、二项分布，以及置信区间
lead: 当两个模型回答了同样的问题时，判断一个是否真的胜过另一个。
goals:
  - 计算准确率的标准误，以及达到给定精度所需的测试样例数
  - 用 McNemar 精确检验比较在同样样例上评分的两个模型，只看它们意见不一致的样例
  - 对其他指标使用配对差或配对自助法，并对多重比较做校正
---

## 一个分数有多大噪声？ {#standard-error}

一个真实准确率为 $p$ 的模型，在 $n$ 个独立的测试样例上答对的个数服从二项分布。因此观测到的准确率 $\hat p$ 方差为 $p(1-p)/n$，**标准误**为
$$
\operatorname{SE}(\hat p)=\sqrt{\frac{p(1-p)}{n}}.
$$
由于 $p$ 未知，近似的 95% 区间用 $\hat p$ 代替它：$\hat p\pm1.96\sqrt{\hat p(1-\hat p)/n}$。把公式反过来就能确定测试集的大小：要达到半宽 $h$，大约需要 $n=1.96^2\,p(1-p)/h^2$ 个样例。这个近似要求错误和正确至少各有大约十个。少于这个数时，使用精确二项区间或 Wilson 区间。这时自助法也不会更好：没有错误时，每次重抽样都全对，它的区间是 $[1,1]$。

::: example 一个推理基准
在 1,319 道题的测试集上准确率为 80% 时，$\operatorname{SE}=\sqrt{0.8\times0.2/1319}\approx0.0110$，所以 95% 区间约为 $\pm2.2$ 个百分点。要把准确率确定到 $\pm1$ 个百分点，大约需要 $6{,}147$ 道题。
```check
se = sqrt(Rational(4,5)*Rational(1,5)/1319)
rounds(se, "0.0110")
rounds(1.96*se*100, "2.2")
n_needed = Rational(196,100)**2*Rational(4,5)*Rational(1,5)/Rational(1,100)**2
rounds(n_needed, "6147")
```
:::

## 配对证据 {#paired}

当两个模型回答同样的样例时，两者都答对或都答错的样例无法说明哪个更好。只有**不一致**的样例才有信息：只有模型 A 答对的 $n_{10}$ 个，以及只有模型 B 答对的 $n_{01}$ 个。如果两个模型一样好，每个不一致的样例就像一枚公平硬币，所以 $n_{10}\sim\operatorname{Binomial}(n_{10}+n_{01},\tfrac12)$，精确的双侧 p 值为
$$
p=\min\big(1,\ 2\,P(X\le\min(n_{10},n_{01}))\big),\qquad X\sim\operatorname{Binomial}\big(n_{10}+n_{01},\tfrac12\big).
$$
这就是 **McNemar 精确检验**。统计量 $(n_{10}-n_{01})^2/(n_{10}+n_{01})$ 与自由度为 1 的 $\chi^2$ 分布比较，在计数大时可以近似这个检验，但在计数小时过于容易拒绝；AI 系列的模块 7 用 $b$ 和 $c$ 写出它。配对还能让区间更窄。对每个样例取 $d_i=a_i-b_i$，其中答对记 1、答错记 0，准确率之差就是 $d$ 的均值。由于恰好在不一致的样例上 $d_i^2=1$，$d_i$ 的均值为 $\hat p_A-\hat p_B$，方差为 $(n_{10}+n_{01})/n-(\hat p_A-\hat p_B)^2$；除以 $n$ 再开平方，就得到标准误。一般地，差值的方差为 $\operatorname{Var}\hat p_A+\operatorname{Var}\hat p_B-2\operatorname{Cov}(\hat p_A,\hat p_B)$。两个分开的区间忽略了协方差，而当两个模型觉得同样的样例难时，协方差为正，因而它们高估了差值的不确定性。对于不是准确率的指标，**配对自助法**按整个样例重抽样，使每个样例上两个模型的结果始终在一起。不一致的样例很少时，它的区间太窄；应以精确检验为准。

对许多模型或许多基准在水平 $\alpha$ 上做 $m$ 次检验，会使至少出现一次误报的机会升高到最多约 $m\alpha$。**Bonferroni** 校正把这 $m$ 个 p 值分别与 $\alpha/m$ 比较。**Holm** 校正把它们排序，把第 $j$ 小的与 $\alpha/(m-j+1)$ 比较；它拒绝第一个不通过的假设之前的每个假设，从这个假设起一个也不拒绝。两者都使出现任何误报的机会至多为 $\alpha$，并且凡 Bonferroni 拒绝的 Holm 都拒绝，有时还拒绝更多。

::: example 十五对五
在 200 个样例上，只有 A 答对的有 15 个，只有 B 答对的有 5 个。于是 $p=2\,P(X\le5)$，$X\sim\operatorname{Binomial}(20,\tfrac12)$，即 $2\times21{,}700/2^{20}\approx0.041$。A 的优势为 $10/200=0.05$，配对标准误为 $\sqrt{(20/200-0.05^2)/200}\approx0.022$。如果两个模型的准确率都在 80% 左右，两个分开的标准误合起来为 $\sqrt{2\times0.8\times0.2/200}=0.040$，几乎大一倍。$\chi^2$ 近似取统计量 $10^2/20=5$，给出 $p\approx0.025$，比精确的 $0.041$ 小。
```check
tail = sum(binomial(20, j) for j in range(6))
same(tail, 21700)
rounds(2*Rational(tail, 2**20), "0.041")
d = Rational(10, 200)
rounds(sqrt((Rational(20, 200) - d**2)/200), "0.022")
same(sqrt(2*Rational(4,5)*Rational(1,5)/200), Rational(1,25))
same(Rational((15 - 5)**2, 15 + 5), 5)
rounds(erfc(sqrt(Rational(5,2))), "0.025")
```
:::

::: compute 精确检验与自助法
计算 McNemar 精确 p 值，然后对例 18.2 的计数做 2,000 次重抽样的配对自助法，估计准确率之差。
```python
import random
from math import comb

def mcnemar_exact(n10, n01):
    n, k = n10 + n01, min(n10, n01)
    return min(1.0, 2 * sum(comb(n, j) for j in range(k + 1)) / 2 ** n)

print(f"p = {mcnemar_exact(15, 5):.4f}")

# One entry per case: +1 if only A is right, -1 if only B is, 0 if they agree.
cases = [1] * 15 + [-1] * 5 + [0] * 180
random.seed(4)
diffs = sorted(sum(random.choices(cases, k=len(cases))) / len(cases) for _ in range(2000))
print(f"difference {sum(cases) / len(cases):.3f}, 95% interval [{diffs[49]:.3f}, {diffs[1949]:.3f}]")
```
```output
p = 0.0414
difference 0.050, 95% interval [0.010, 0.095]
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 1](../ai/module_01_ZH.html#s10) 介绍了标准误、自助法区间和 McNemar 检验，[实验 4](../ai/module_01_ZH.html#lab4) 展示了自助法与检验在什么时候不一致。[模块 7](../ai/module_07_ZH.html#s12) 在“基线和不确定性”中要求报告基线和不确定性，[模块 9](../ai/module_09_ZH.html#s12) 在“小套件的配对证据”中比较不同检查点在小测试集上的表现。

[基础模型与预训练系列的模块 13](../llm/module_13_ZH.html#sure) 把这些置信区间和配对比较用于多项选择基准。

## 练习 {#exercises}

:::: exercise 更大的基准 {#ex-18-1} ★
计算 14,042 道题上 70% 准确率的标准误，以及 95% 区间以百分点计的半宽。
::: solution
$\sqrt{0.7\times0.3/14042}\approx0.0039$，所以区间约为 $\pm0.76$ 个百分点。
```check
se = sqrt(Rational(7,10)*Rational(3,10)/14042)
rounds(se, "0.0039")
rounds(1.96*se*100, "0.76")
```
:::
::::

:::: exercise 八对二 {#ex-18-2} ★★
只有 A 答对的样例有 8 个，只有 B 答对的有 2 个。计算 McNemar 精确 p 值。在 5% 水平上差异显著吗？
::: solution
$p=2\,P(X\le2)$，$X\sim\operatorname{Binomial}(10,\tfrac12)$：$2\times(1+10+45)/1024=112/1024\approx0.109$。不显著：八对二还不是有力的证据。
```check
same(sum(binomial(10, j) for j in range(3)), 56)
rounds(2*Rational(56, 1024), "0.109")
holds(2*Rational(56, 1024) > Rational(5, 100))
```
:::
::::

:::: exercise 三个基准 {#ex-18-3} ★★★
三次比较给出 p 值 $0.012$、$0.020$ 和 $0.040$。在 $\alpha=0.05$ 下，经 Bonferroni 校正后哪些显著？经 Holm 校正后呢？
::: solution
Bonferroni 把每个与 $0.05/3\approx0.0167$ 比较：只有 $0.012$ 通过。Holm 把最小的与 $0.05/3$ 比较（通过），次小的与 $0.05/2=0.025$ 比较（通过），最大的与 $0.05$ 比较（通过）：三个都显著。
```check
alpha = Rational(5, 100)
ps = [Rational(12, 1000), Rational(20, 1000), Rational(40, 1000)]
same([p <= alpha/3 for p in ps], [True, False, False])
same([ps[j] <= alpha/(3 - j) for j in range(3)], [True, True, True])
```
:::
::::

## 自测 {#quiz}

```quiz
? McNemar 检验使用哪些样例？
- [ ] 所有样例，权重相同
- [x] 只用恰好有一个模型答对的样例
- [ ] 只用两个模型都答错的样例
> 一致的结果无法说明哪个模型更好。

? 为什么配对比较通常比两个分开的区间更精确？
- [x] 两个模型往往觉得同样的样例难，配对去掉了这部分共同的变化
- [ ] 它使用更多的测试样例
- [ ] 它假设两个模型一样好
> 差值的方差减去了两个结果共有的部分。

? 准确率在 50% 附近时，95% 的 $\pm1$ 个百分点区间需要多少测试样例？
- [ ] 约 1,000 个
- [x] 约 9,600 个
- [ ] 约 100,000 个
> $1.96^2\times0.25/0.01^2\approx9{,}604$。
```
