---
title: 证据下界与重参数化技巧
part: 5
minutes: 80
needs: 模块 2 和 3，以及高斯分布
lead: 把难以精确计算的对数似然换成一个可以最大化的下界，并对随机样本求导。
goals:
  - 用詹森不等式和一个精确恒等式推导证据下界
  - 计算两个高斯分布之间的 KL 散度，以及一个两状态隐变量模型的下界
  - 说明为什么把样本写成 $z=\mu+\sigma\varepsilon$ 就能对它求梯度
---

## 和的对数的下界 {#elbo}

隐变量模型通过未观测的 $z$ 解释观测值 $x$。离散情形下，$p(x)=\sum_z p(z)\,p(x\mid z)$。若 $z$ 连续，就把求和改为对密度积分。大型模型中精确计算边缘量可能很困难。固定满足 $0<p(x)<\infty$ 的观测 $x$。以下推导假设除零测集外，$q(z)$ 与 $p(z)p(x\mid z)$ 同时为正或同时为零，且下面各个对数的期望都有限。这样就可以将边缘量写成 $q$ 下的平均。
$$
\ln p(x)=\ln\mathbb E_q\!\left[\frac{p(z)\,p(x\mid z)}{q(z)}\right]\ \ge\ \mathbb E_q\!\left[\ln\frac{p(z)\,p(x\mid z)}{q(z)}\right]=\mathrm{ELBO}(q).
$$
这个不等式就是詹森不等式：对数是凹函数，所以平均值的对数不小于对数的平均值。这就是**证据下界**（ELBO）。把其中的对数拆成 $\ln p(x\mid z)-\ln\frac{q(z)}{p(z)}$，就得到实际使用的形式：
$$
\mathrm{ELBO}(q)=\mathbb E_q[\ln p(x\mid z)]-D_{\rm KL}\big(q\,\|\,p(z)\big),
$$
即重构项减去偏离先验的代价。贝叶斯法则 $p(z)\,p(x\mid z)=p(x)\,p(z\mid x)$ 把这个下界变成一个恒等式。代入后，$\mathrm{ELBO}(q)=\ln p(x)-\mathbb E_q\big[\ln\frac{q(z)}{p(z\mid x)}\big]$，所以
$$
\ln p(x)=\mathrm{ELBO}(q)+D_{\rm KL}\big(q\,\|\,p(z\mid x)\big).
$$
差距就是从 $q$ 到后验的 KL 散度。它非负，并且恰好在 $q$ 几乎处处等于后验时为零。若 $q$ 给后验为零的区域分配了正概率，则 KL 散度为无穷大，此时不能直接用上述等式，因为其中会出现无穷大相减。

::: example 两个隐状态
设 $p(z=0)=p(z=1)=1/2$，$p(x\mid z=0)=0.2$，$p(x\mid z=1)=0.6$。于是 $p(x)=0.4$，$\ln p(x)\approx-0.916$。取 $q=(1/2,1/2)$，即先验本身，KL 项为零，下界就是重构项：$\tfrac12\ln0.2+\tfrac12\ln0.6\approx-1.060$。后验为 $p(z\mid x)=(0.25,0.75)$，从 $q$ 到它的 KL 散度约为 $0.144$，正好等于差距。
```check
px = Rational(1,2)*Rational(1,5) + Rational(1,2)*Rational(3,5)
same(px, Rational(2,5))
rounds(log(px), "-0.916")
elbo = Rational(1,2)*log(Rational(1,5)) + Rational(1,2)*log(Rational(3,5))
rounds(elbo, "-1.060")
post = (Rational(1,2)*Rational(1,5)/px, Rational(1,2)*Rational(3,5)/px)
same(post, (Rational(1,4), Rational(3,4)))
gap = Rational(1,2)*log(Rational(1,2)/post[0]) + Rational(1,2)*log(Rational(1,2)/post[1])
rounds(gap, "0.144")
same(log(px), elbo + gap)
```
:::

## 高斯分布 {#gaussians}

在一种常见的变分自编码器中，每个隐坐标的先验是 $\mathcal N(0,1)$，编码器为该坐标指定高斯分布 $q=\mathcal N(\mu,\sigma^2)$，其中 $\sigma>0$。这时 KL 项有闭式解。对一个坐标，
$$
D_{\rm KL}\big(\mathcal N(\mu_1,\sigma_1^2)\,\|\,\mathcal N(\mu_2,\sigma_2^2)\big)=\ln\frac{\sigma_2}{\sigma_1}+\frac{\sigma_1^2+(\mu_1-\mu_2)^2}{2\sigma_2^2}-\frac12,
$$
其中 $\sigma_1,\sigma_2>0$。当两个分布都能按坐标分解时，各坐标的 KL 散度相加。推导这个公式时，在第一个高斯分布下对密度比的对数取期望。到 $\mu_1$ 和 $\mu_2$ 的距离平方的期望分别为 $\sigma_1^2$ 和 $\sigma_1^2+(\mu_1-\mu_2)^2$。两个密度的归一化常数之比给出了对数项。

::: example 平移且变窄的分布
对 $q=\mathcal N(1,0.5^2)$ 与 $\mathcal N(0,1)$，公式给出 $\ln2+(0.25+1)/2-1/2\approx0.818$ 纳特。直接积分 $q\ln(q/p)$ 得到同样的值。
```check
kl = log(2) + (Rational(1,4) + 1)/2 - Rational(1,2)
rounds(kl, "0.818")
q = exp(-(x - 1)**2/(2*Rational(1,4)))/(sqrt(2*pi)*Rational(1,2))
same(integrate(q*(log(2) - 2*(x - 1)**2 + x**2/2), (x, -oo, oo)), kl)
```
:::

## 如何对含有随机样本的表达式求导 {#reparameterisation}

使用神经网络解码器时，重构项 $\mathbb E_q[\ln p(x\mid z)]$ 常常没有便于计算的闭式表达式，因此训练时用采样估计它。记 $f(z)=\ln p(x\mid z)$。要求出期望对 $\mu$ 和 $\sigma$ 的导数，需要说明当这些参数变化时，样本 $z$ 如何随之变化。为此先抽取与参数无关的噪声，求导时固定这份噪声。
$$
z=\mu+\sigma\varepsilon,\qquad \varepsilon\sim\mathcal N(0,1).
$$
于是 $\mathbb E_q[f(z)]=\mathbb E_\varepsilon[f(\mu+\sigma\varepsilon)]$。设 $f$ 可微，并且在所考察参数附近，$f(\mu+\sigma\varepsilon)$ 对 $\mu$ 和 $\sigma$ 的两个偏导数的绝对值都由同一个关于 $\varepsilon$ 的可积函数控制。此时对差商用控制收敛定理，就可以将求导移入期望。关于 $\mu$ 和 $\sigma$ 的导数分别为 $\mathbb E[f'(z)]$ 和 $\mathbb E[f'(z)\varepsilon]$。**重参数化技巧**通过采样噪声来估计这两个期望。[模块 12](module_12_ZH.html) 介绍对概率求导的方法，它也适用于离散选择。

::: example 一个有精确答案的情形
对 $f(z)=z^2$，$\mathbb E[z^2]=\mu^2+\sigma^2$，所以梯度是 $2\mu$ 和 $2\sigma$。重参数化后的平均与之一致：$\mathbb E[2(\mu+\sigma\varepsilon)]=2\mu$，$\mathbb E[2(\mu+\sigma\varepsilon)\varepsilon]=2\sigma$，因为 $\mathbb E[\varepsilon]=0$，$\mathbb E[\varepsilon^2]=1$。
```check
eps = symbols('eps')
phi = exp(-eps**2/2)/sqrt(2*pi)
same(integrate((m + s*eps)**2*phi, (eps, -oo, oo)), m**2 + s**2)
same(integrate(2*(m + s*eps)*phi, (eps, -oo, oo)), 2*m)
same(integrate(2*(m + s*eps)*eps*phi, (eps, -oo, oo)), 2*s)
```
:::

::: compute 用采样估计梯度
抽样一万次，计算重参数化梯度的平均值，然后打印精确值 $2\mu$ 和 $2\sigma$。
```python
import random

random.seed(0)
mu, sigma = 1.0, 0.5
draws = [random.gauss(0, 1) for _ in range(10_000)]
grad_mu = sum(2 * (mu + sigma * e) for e in draws) / len(draws)
grad_sigma = sum(2 * (mu + sigma * e) * e for e in draws) / len(draws)
print(f"{grad_mu:.3f} {grad_sigma:.3f}")
print(f"{2 * mu:.3f} {2 * sigma:.3f}")
```
```output
1.999 0.993
2.000 1.000
```
:::

## 在 AI 系列中 {#ai}

AI 系列的[模块 5](../ai/module_05_ZH.html#s3) 在“证据下界的两种推导”中用两种方法推导这个下界，用高斯 KL 项训练变分自编码器，并在“让梯度穿过采样”中比较重参数化技巧与得分函数估计量。本系列的[模块 10](module_10_ZH.html) 把同一个下界用于扩散模型。

## 练习 {#exercises}

:::: exercise 另一种 $q$ {#ex-9-1} ★
对例 9.1 的两状态模型，取 $q=(0.4,0.6)$，计算下界和差距。
::: solution
联合概率 $p(z)\,p(x\mid z)$ 分别为 $0.1$ 和 $0.3$，所以下界为 $0.4\ln(0.1/0.4)+0.6\ln(0.3/0.6)=0.4\ln0.25+0.6\ln0.5\approx-0.970$。用未舍入的下界计算，差距为 $0.4\ln(0.4/0.25)+0.6\ln(0.6/0.75)\approx0.054$，即从 $q$ 到后验的 KL 散度。
```check
q0, q1 = Rational(2,5), Rational(3,5)
elbo = q0*log(Rational(1,10)/q0) + q1*log(Rational(3,10)/q1)
rounds(elbo, "-0.970")
gap = q0*log(q0/Rational(1,4)) + q1*log(q1/Rational(3,4))
rounds(gap, "0.054")
same(log(Rational(2,5)), elbo + gap)
```
:::
::::

:::: exercise 更宽的分布 {#ex-9-2} ★★
计算 $D_{\rm KL}\big(\mathcal N(0,2^2)\,\|\,\mathcal N(0,1)\big)$。公式中哪一项使它为正？
::: solution
$\ln(1/2)+(4+0)/2-1/2\approx-0.693+1.5=0.807$ 纳特。这里对数项为负；方差项 $\sigma_1^2/(2\sigma_2^2)=2$ 惩罚了多出来的分散程度。
```check
rounds(log(Rational(1,2)) + Integer(4)/2 - Rational(1,2), "0.807")
holds(log(Rational(1,2)) < 0)
```
:::
::::

:::: exercise 最好的 $q$ {#ex-9-3} ★★★
假设 $q$ 可以取后验分布。证明当 $q$ 等于后验时下界最大，并且最大值为 $\ln p(x)$。在两状态模型上验证。
::: solution
由恒等式，$\mathrm{ELBO}(q)=\ln p(x)-D_{\rm KL}(q\,\|\,p(z\mid x))$。第一项与 $q$ 无关，KL 散度非负，并且只在后验处为零。对两状态模型，$q=(1/4,3/4)$ 给出 $\tfrac14\ln(0.1/0.25)+\tfrac34\ln(0.3/0.75)=\ln0.4$。
```check
elbo = Rational(1,4)*log(Rational(1,10)/Rational(1,4)) + Rational(3,4)*log(Rational(3,10)/Rational(3,4))
same(elbo, log(Rational(2,5)))
```
:::
::::

## 自测 {#quiz}

```quiz
? $\ln p(x)$ 与 ELBO 之间的差距是什么？
- [ ] 从 $q$ 到先验的 KL 散度
- [x] 从 $q$ 到后验的 KL 散度
- [ ] 重构项
> $\ln p(x)=\mathrm{ELBO}(q)+D_{\rm KL}(q\,\|\,p(z\mid x))$。

? 对数的哪个性质给出了这个下界？
- [x] 它是凹函数
- [ ] 它是增函数
- [ ] 它把乘积变成和
> 由詹森不等式，平均值的对数不小于对数的平均值。

? 为什么要写成 $z=\mu+\sigma\varepsilon$？
- [ ] 为了让样本彼此独立
- [x] 让参数通过一个可微函数进入，而噪声与参数无关
- [ ] 为了让 KL 项为零
> 在上述可积控制条件下，可以把求导放进对 $\varepsilon$ 的期望之内。
```
