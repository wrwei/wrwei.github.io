---
title: 噪声、得分函数与扩散
part: 5
minutes: 85
needs: 模块 9 和独立变量之和的方差
lead: 一步一步加入高斯噪声，再学会把它去掉。
goals:
  - 由单步加噪规则推导给定 $x_0$ 时 $x_t$ 的分布
  - 给定 $x_t$，用实际噪声恢复 $x_0$，再用预测噪声估计 $x_0$
  - 把噪声预测与高斯分布的得分函数联系起来
---

## 一步一步加噪声 {#forward}

扩散模型从数据值 $x_0$ 出发，分 $T$ 个小步加入高斯噪声。选取满足 $0<\beta_t<1$ 的调度值，让各步噪声相互独立，也与 $x_0$ 独立。第 $t$ 步取
$$
x_t=\sqrt{1-\beta_t}\,x_{t-1}+\sqrt{\beta_t}\,\varepsilon_t,\qquad \varepsilon_t\sim\mathcal N(0,1)\ \text{相互独立}.
$$
每一步只依赖前一个值，所以这些步骤构成一条**马尔可夫链**。如果 $x_{t-1}$ 的方差为 1，那么 $x_t$ 的方差也为 1，因为 $(1-\beta_t)+\beta_t=1$。每多走一步，原信号的系数就会减小，累积噪声的方差就会增大。

走两步得到 $x_2=\sqrt{(1-\beta_2)(1-\beta_1)}\,x_0+\sqrt{1-\beta_2}\sqrt{\beta_1}\,\varepsilon_1+\sqrt{\beta_2}\,\varepsilon_2$。相互独立的高斯变量之和仍是高斯的，并且方差相加：$(1-\beta_2)\beta_1+\beta_2=1-(1-\beta_1)(1-\beta_2)$。一般地，记 $\alpha_t=1-\beta_t$，$\bar\alpha_t=\alpha_1\alpha_2\cdots\alpha_t$。如果 $x_{t-1}$ 的信号系数为 $\sqrt{\bar\alpha_{t-1}}$，噪声方差为 $1-\bar\alpha_{t-1}$，那么再走一步就得到系数 $\sqrt{\bar\alpha_t}$ 和方差 $\alpha_t(1-\bar\alpha_{t-1})+\beta_t=1-\bar\alpha_t$。由归纳法，
$$
x_t=\sqrt{\bar\alpha_t}\,x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1),
$$
因此可以从 $x_0$ 直接采样任一时刻的值。要让整条轨迹保留时刻之间的依赖关系，就按原链逐步采样。固定 $x_0$ 时，随着 $\bar\alpha_t\to0$，分布趋于 $\mathcal N(0,1)$。在有限步时，还要检查残余信号 $\sqrt{\bar\alpha_t}\,x_0$ 是否足够小。对于各坐标分别加入独立高斯噪声的向量，可以逐坐标做同样的计算。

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
给定 $x_t$ 和 $t$，$x_0$ 与 $\varepsilon$ 仍有多种可能的组合。训练时，带噪样本由我们生成，因此两者都已知。我们用损失 $\lVert\varepsilon-\varepsilon_\theta(x_t,t)\rVert^2$ 训练网络 $\varepsilon_\theta(x_t,t)$。代入预测值得到估计 $\hat x_0=\big(x_t-\sqrt{1-\bar\alpha_t}\,\varepsilon_\theta\big)/\sqrt{\bar\alpha_t}$。

若反向各步为方差固定的高斯分布，均值由下文的噪声估计得到，则[证据下界](module_09_ZH.html#elbo) 取负后的中间项（$t\ge2$）可化为加权的期望平方误差加上常数。整条链还包含 $t=1$ 时的重构项和末端的先验项。简单的不加权噪声损失可用来训练，一般不能保证它仍然给出一个界。

先考虑训练样本，此时两端都已知。对 $t\ge2$，前一时刻的值服从以下**后验分布**
$$
q(x_{t-1}\mid x_t,x_0)=\mathcal N\big(\tilde\mu_t,\tilde\beta_t\big),\qquad
\tilde\mu_t=\frac{\sqrt{\bar\alpha_{t-1}}\,\beta_t}{1-\bar\alpha_t}\,x_0+\frac{\sqrt{\alpha_t}\,(1-\bar\alpha_{t-1})}{1-\bar\alpha_t}\,x_t,\qquad
\tilde\beta_t=\frac{1-\bar\alpha_{t-1}}{1-\bar\alpha_t}\,\beta_t,
$$
其中 $\bar\alpha_0=1$。由贝叶斯法则，$q(x_{t-1}\mid x_t,x_0)\propto q(x_t\mid x_{t-1})\,q(x_{t-1}\mid x_0)$；第一个因子不涉及 $x_0$，因为这条链是马尔可夫链。第二个因子的均值为 $\sqrt{\bar\alpha_{t-1}}\,x_0$，方差为 $1-\bar\alpha_{t-1}$。作为 $x_{t-1}$ 的函数，第一个因子是 $q(x_t\mid x_{t-1})\propto\exp\big(-\alpha_t(x_{t-1}-x_t/\sqrt{\alpha_t})^2/(2\beta_t)\big)$，即均值为 $x_t/\sqrt{\alpha_t}$、方差为 $\beta_t/\alpha_t$ 的高斯形状。两个密度相乘时，精度（方差的倒数）相加，均值是按精度加权的平均。当 $t=1$ 时，后验的全部质量都集中在 $x_0$。

采样器只知道 $x_t$ 和 $t$。它在均值公式里用 $\hat x_0$ 代替 $x_0$，再配上选定的反向方差。这个高斯模型是对反向转移的近似。按给定 $x_t$ 时 $x_0$ 的分布对训练后验求平均，一般会得到混合分布。

::: example 退回一步的数值
沿用上面的调度，取 $x_0=2$，$x_2=1.5$。给定 $x_0$ 时，$x_1$ 的均值为 $2\sqrt{0.9}\approx1.897$，方差为 $0.1$。把 $x_2$ 的似然视为 $x_1$ 的函数，可得到中心为 $1.5/\sqrt{0.8}\approx1.677$，方差为 $0.2/0.8$ 的高斯曲线。两个精度分别为 $10$ 和 $4$，所以 $\tilde\beta_2=1/14\approx0.0714$；无论用公式还是用加权平均，都得到 $\tilde\mu_2\approx1.834$。
```check
bt = (1 - Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))
same(bt, Rational(1,14))
mt = sqrt(Rational(9,10))*Rational(1,5)/(1 - Rational(18,25))*2 + sqrt(Rational(4,5))*(1 - Rational(9,10))/(1 - Rational(18,25))*Rational(3,2)
rounds(mt, "1.834")
rounds(2*sqrt(Rational(9,10)), "1.897")
rounds(Rational(3,2)/sqrt(Rational(4,5)), "1.677")
precision = 1/(1 - Rational(9,10)) + Rational(4,5)/Rational(1,5)
same(precision, 14)
same(mt, (10*sqrt(Rational(9,10))*2 + 4*Rational(3,2)/sqrt(Rational(4,5)))/precision)
```
:::

## 从得分函数估计的角度理解同一个损失 {#score}

这里的**得分函数**（score）指对数密度关于输入变量的梯度 $\nabla_x\ln p(x)$，梯度非零时，它指向局部密度增大的方向。统计学也用 score 一词指对参数的梯度，[模块 12](module_12_ZH.html#log-derivative) 求的正是这种梯度；这里的梯度是对 $x$ 求的。对 $\mathcal N(\mu,\sigma^2)$，得分函数为 $-(x-\mu)/\sigma^2$。对前向分布 $q(x_t\mid x_0)=\mathcal N\big(\sqrt{\bar\alpha_t}\,x_0,\,1-\bar\alpha_t\big)$，代入 $x_t-\sqrt{\bar\alpha_t}\,x_0=\sqrt{1-\bar\alpha_t}\,\varepsilon$：
$$
\nabla_{x_t}\ln q(x_t\mid x_0)=-\frac{\varepsilon}{\sqrt{1-\bar\alpha_t}}.
$$
固定 $t$，记 $m=\mathbb E[\varepsilon\mid x_t]$。对任意基于 $x_t$ 的标量预测值 $a$，有
$\mathbb E[(\varepsilon-a)^2\mid x_t]=\operatorname{Var}(\varepsilon\mid x_t)+(m-a)^2$，
因为交叉项含有 $\mathbb E[\varepsilon-m\mid x_t]=0$。因此平方误差下的最优预测为 $m$。来看它与带噪数据密度 $p_t(x_t)=\int q(x_t\mid x_0)\,dP(x_0)$ 的关系。对高斯核求导，再除以 $p_t$。噪声方差固定为正时，高斯核的导数有界，因此可以在积分号下求导。
$$
\nabla\ln p_t(x_t)=\int \nabla_{x_t}\ln q(x_t\mid x_0)\,\frac{q(x_t\mid x_0)}{p_t(x_t)}\,dP(x_0)
=-\frac{\mathbb E[\varepsilon\mid x_t]}{\sqrt{1-\bar\alpha_t}}.
$$
积分中的权重对应给定 $x_t$ 时 $x_0$ 的后验分布。因此，把最优噪声预测乘以上式中的系数，就得到带噪数据分布的得分函数。

::: example 计算得分函数的值
取 $\bar\alpha_2=0.72$，$x_0=2$，$x_2=1.5$，噪声为 $\varepsilon=(1.5-2\sqrt{0.72})/\sqrt{0.28}\approx-0.372$。条件密度 $q(x_2\mid x_0=2)$ 在该点的得分 $-(1.5-2\sqrt{0.72})/0.28\approx0.704$ 等于 $-\varepsilon/\sqrt{0.28}$。该值为正，说明在此处稍微增大输入值，密度就会增大。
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

AI 系列的[模块 5](../ai/module_05_ZH.html#s5) 构建前向过程及其闭式解，在“从证据下界到预测噪声”中推导噪声预测损失，并在“同一个损失，从分数估计的角度看”中把它解释为对得分函数的估计。[紧接着的一节](../ai/module_05_ZH.html#s6)把训练好的网络变成采样器。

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

? 在给定时刻，平方误差下最优的噪声预测与哪个量成正比？
- [ ] 先验
- [x] 带噪数据分布的得分函数
- [ ] 到先验的 KL 散度
> 目标 $-\varepsilon/\sqrt{1-\bar\alpha_t}$ 是 $q(x_t\mid x_0)$ 关于 $x_t$ 的得分函数。按给定 $x_t$ 时 $x_0$ 的后验分布求平均后，它就是带噪数据分布的得分函数。

? 固定 $x_0$ 时，随着 $\bar\alpha_t\to0$，$x_t$ 的分布趋于什么？
- [ ] $x_0$
- [x] 服从 $\mathcal N(0,1)$ 的纯噪声
- [ ] 恰好为零
> 信号系数 $\sqrt{\bar\alpha_t}$ 趋于零，噪声方差趋于一。
```
