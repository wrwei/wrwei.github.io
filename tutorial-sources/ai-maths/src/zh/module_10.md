---
title: 噪声、分数与扩散
part: 5
minutes: 85
needs: 模块9，以及独立变量之和的方差
lead: 一步一步加入高斯噪声，再学会把它去掉。
goals:
  - 由单步加噪规则推导给定 $x_0$ 时 $x_t$ 的分布
  - 由 $x_t$ 及其中的噪声恢复 $x_0$，并说明为什么预测噪声就够了
  - 把噪声预测与高斯分布的分数联系起来
---

## 一步一步加噪声 {#forward}

扩散模型从一个数据值 $x_0$ 出发，分 $T$ 个小步加入高斯噪声。给定一列介于 0 和 1 之间的调度值 $\beta_1,\dots,\beta_T$，第 $t$ 步为
$$
x_t=\sqrt{1-\beta_t}\,x_{t-1}+\sqrt{\beta_t}\,\varepsilon_t,\qquad \varepsilon_t\sim\mathcal N(0,1)\ \text{相互独立}.
$$
每一步只依赖前一个值，所以这些步骤构成一条**马尔可夫链**。两个系数使方差为 1 的值保持方差为 1，因为 $(1-\beta_t)+\beta_t=1$。信号逐步缩小而噪声逐步增大，走足够多步之后，无论数据是什么，链的终点都接近 $\mathcal N(0,1)$。

走两步得到 $x_2=\sqrt{(1-\beta_2)(1-\beta_1)}\,x_0+\sqrt{1-\beta_2}\sqrt{\beta_1}\,\varepsilon_1+\sqrt{\beta_2}\,\varepsilon_2$。两个噪声项相互独立，方差相加：$(1-\beta_2)\beta_1+\beta_2=1-(1-\beta_1)(1-\beta_2)$。一般地，记 $\alpha_t=1-\beta_t$，$\bar\alpha_t=\alpha_1\alpha_2\cdots\alpha_t$，
$$
x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1),
$$
因此可以直接从 $x_0$ 采样任意一步，不必逐步运行这条链。对向量，每个坐标都满足同样的关系。

::: example 两步
取 $\beta_1=0.1$，$\beta_2=0.2$，则 $\bar\alpha_2=0.9\times0.8=0.72$。从 $x_0=2$ 出发，$x_2$ 的均值为 $2\sqrt{0.72}\approx1.697$，方差为 $0.28$。
```check
ab = Rational(9,10)*Rational(4,5)
same(ab, Rational(18,25))
rounds(2*sqrt(ab), "1.697")
same((1 - Rational(1,5))*Rational(1,10) + Rational(1,5), 1 - ab)
```
:::

## 退回一步 {#reverse}

把闭式解移项，就能由带噪值和其中的噪声得到数据值：
$$
x_0=\frac{x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon}{\sqrt{\bar\alpha_t}}.
$$
所以训练一个网络 $\varepsilon_\theta(x_t,t)$ 来预测噪声，在前向规则生成的样本对上使用损失 $\lVert\varepsilon-\varepsilon_\theta(x_t,t)\rVert^2$。这个回归是[模块 9](module_09_ZH.html#elbo) 的证据下界对整条链重新加权后的形式。要退回一步，采样器需要在已知两端时 $x_{t-1}$ 的分布：
$$
q(x_{t-1}\mid x_t,x_0)=\mathcal N\big(\tilde\mu_t,\tilde\beta_t\big),\qquad
\tilde\mu_t=\frac{\sqrt{\bar\alpha_{t-1}}\,\beta_t}{1-\bar\alpha_t}\,x_0+\frac{\sqrt{\alpha_t}\,(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}\,x_t,\qquad
\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\,\beta_t,
$$
其中 $\bar\alpha_0=1$。这里结合了关于 $x_{t-1}$ 的两条高斯信息。从 $x_0$ 看，它的均值为 $\sqrt{\bar\alpha_{t-1}}\,x_0$，方差为 $1-\bar\alpha_{t-1}$。从 $x_t=\sqrt{\alpha_t}\,x_{t-1}+\sqrt{\beta_t}\,\varepsilon_t$ 看，它相当于以方差 $\beta_t/\alpha_t$ 测得的 $x_t/\sqrt{\alpha_t}$。两个密度相乘时，精度（方差的倒数）相加，均值是按精度加权的平均。采样时，用网络对 $x_0$ 的估计代替未知的 $x_0$。

::: example 退回一步的数值
沿用上面的调度，取 $x_0=2$，$x_2=1.5$：两个精度分别为 $1/0.1=10$ 和 $0.8/0.2=4$，所以 $\tilde\beta_2=1/14\approx0.0714$；无论用公式还是用加权平均，都得到 $\tilde\mu_2\approx1.834$。
```check
bt = (1 - Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))
same(bt, Rational(1,14))
mt = sqrt(Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))*2 + sqrt(Rational(4,5))*(1 - Rational(9,10))/(1 - Rational(18,25))*Rational(3,2)
rounds(mt, "1.834")
precision = 1/(1 - Rational(9,10)) + Rational(4,5)/Rational(1,5)
same(precision, 14)
same(mt, (10*sqrt(Rational(9,10))*2 + 4*Rational(3,2)/sqrt(Rational(4,5)))/precision)
```
:::

## 同一个损失，从分数估计的角度看 {#score}

一个密度的**分数**（score）是其对数的梯度 $\nabla_x\ln p(x)$，它指向密度更高的方向。对 $\mathcal N(\mu,\sigma^2)$，分数为 $-(x-\mu)/\sigma^2$。对前向分布 $q(x_t\mid x_0)=\mathcal N\big(\sqrt{\bar\alpha_t}\,x_0,\,1-\bar\alpha_t\big)$，代入 $x_t-\sqrt{\bar\alpha_t}\,x_0=\sqrt{1-\bar\alpha_t}\,\varepsilon$：
$$
\nabla_{x_t}\ln q(x_t\mid x_0)=-\frac{\varepsilon}{\sqrt{1-\bar\alpha_t}}.
$$
因此，一个预测噪声的网络，相差因子 $-1/\sqrt{1-\bar\alpha_t}$，就是一个预测分数的网络。在所有可能产生 $x_t$ 的数据值上训练后，这样的最优预测器就是带噪数据分布本身的分数，也就是采样器从噪声走回数据时所沿的方向。

::: example 分数的数值
取 $\bar\alpha_2=0.72$，$x_0=2$，$x_2=1.5$，噪声为 $\varepsilon=(1.5-2\sqrt{0.72})/\sqrt{0.28}\approx-0.372$。分数 $-(1.5-2\sqrt{0.72})/0.28\approx0.704$ 等于 $-\varepsilon/\sqrt{0.28}$。它为正：密度更高的地方在更大的值那一侧。
```check
ab = Rational(18,25)
noise = (Rational(3,2) - 2*sqrt(ab))/sqrt(1 - ab)
rounds(noise, "-0.372")
score = -(Rational(3,2) - 2*sqrt(ab))/(1 - ab)
rounds(score, "0.704")
same(score, -noise/sqrt(1 - ab))
```
:::

::: compute 运行这条链
从 $x_0=2$ 出发，把两步的链模拟一万次，然后打印闭式解给出的均值和方差。
```python
import random
from math import sqrt

random.seed(1)
betas = (0.1, 0.2)
samples = []
for _ in range(10_000):
    x = 2.0
    for beta in betas:
        x = sqrt(1 - beta) * x + sqrt(beta) * random.gauss(0, 1)
    samples.append(x)
mean = sum(samples) / len(samples)
var = sum((v - mean) ** 2 for v in samples) / (len(samples) - 1)
print(f"{mean:.3f} {var:.3f}")
print(f"{2 * sqrt(0.72):.3f} {1 - 0.72:.3f}")
```
```output
1.695 0.278
1.697 0.280
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 5](../ai/module_05_ZH.html#s5) 构建前向过程及其闭式解，在“从证据下界到预测噪声”中推导噪声预测损失，并在“同一个损失，从分数估计的角度看”中把它理解为分数估计。[紧接着的一节](../ai/module_05_ZH.html#s6)把训练好的网络变成采样器。

## 练习 {#exercises}

:::: exercise 三步调度 {#ex-10-1} ★
对 $\beta=(0.1,0.2,0.3)$，计算 $\bar\alpha_3$，以及 $x_3$ 中 $x_0$ 和噪声的系数。
::: solution
$\bar\alpha_3=0.9\times0.8\times0.7=0.504$。信号系数为 $\sqrt{0.504}\approx0.710$，噪声系数为 $\sqrt{0.496}\approx0.704$。
```check
ab3 = Rational(9,10)*Rational(4,5)*Rational(7,10)
same(ab3, Rational(63,125))
rounds(sqrt(ab3), "0.710")
rounds(sqrt(1 - ab3), "0.704")
```
:::
::::

:::: exercise 恢复数据 {#ex-10-2} ★★
已知 $\bar\alpha_t=0.64$，带噪值 $x_t=1$ 是用噪声 $\varepsilon=0.5$ 生成的。求 $x_0$。
::: solution
$x_0=(1-\sqrt{0.36}\times0.5)/\sqrt{0.64}=(1-0.3)/0.8=0.875$。
```check
same((1 - sqrt(1 - Rational(16,25))*Rational(1,2))/sqrt(Rational(16,25)), Rational(7,8))
```
:::
::::

:::: exercise 退回的第一步 {#ex-10-3} ★★★
证明当 $t=1$ 时后验退化为一个点：$\tilde\beta_1=0$，$\tilde\mu_1=x_0$。
::: solution
由 $\bar\alpha_0=1$ 和 $\bar\alpha_1=\alpha_1$，方差为 $\tilde\beta_1=(1-1)\beta_1/(1-\alpha_1)=0$。在均值中，$x_0$ 的权重为 $\sqrt{1}\,\beta_1/(1-\alpha_1)=1$，$x_1$ 的权重为 $\sqrt{\alpha_1}\,(1-1)/(1-\alpha_1)=0$。已知 $x_0$ 时，第一步之前的值就是 $x_0$ 本身。
```check
a1 = symbols('a1', positive=True)
same((1 - 1)*(1 - a1)/(1 - a1), 0)
same(sqrt(1)*(1 - a1)/(1 - a1), 1)
same(sqrt(a1)*(1 - 1)/(1 - a1), 0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么可以从 $x_0$ 一步采样出 $x_t$？
- [x] 相互独立的高斯项之和仍是高斯的，并且方差相加
- [ ] 调度值是常数
- [ ] 网络预测的是 $x_t$
> 各个噪声项合并成一个方差为 $1-\bar\alpha_t$ 的噪声项。

? 预测噪声的网络在相差一个比例因子的意义下学到了什么？
- [ ] 先验
- [x] 带噪数据的分数
- [ ] 到先验的 KL 散度
> $\nabla_{x_t}\ln q(x_t\mid x_0)=-\varepsilon/\sqrt{1-\bar\alpha_t}$。

? 当 $\bar\alpha_t$ 接近零时，$x_t$ 接近什么？
- [ ] $x_0$
- [x] 服从 $\mathcal N(0,1)$ 的纯噪声
- [ ] 恰好为零
> 信号系数 $\sqrt{\bar\alpha_t}$ 趋于零，噪声方差趋于一。
```
