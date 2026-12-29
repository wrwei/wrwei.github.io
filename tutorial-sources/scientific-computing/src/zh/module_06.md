---
title: 蒙特卡洛方法与方差缩减
part: 3
minutes: 90
needs: 期望、方差、协方差和初等积分
lead: 在固定的函数求值预算下用三种方法估计一个积分。先算出不确定度，再观察一次随机运行。
goals:
  - 推导独立样本均值的方差
  - 在相同成本下比较对偶变量法与控制变量法
  - 确定哪些观测彼此独立，再据此估计标准误
---

## 把积分写成期望 {#mean}

设细杆实验中的加热强度存在不确定性。若向量 $U$ 描述随机输入，确定性程序计算温度 $g(U)$，一个自然的目标就是期望温度 $\mu=\mathbb E[g(U)]$。即使只关心一个输出，$U$ 的维数也可能很高。

对来自同一分布的独立输入，设 $X_i=g(U_i)$ 具有有限方差 $\sigma^2$。蒙特卡洛均值为
$$
\widehat\mu_N=\frac1N\sum_{i=1}^N X_i,\qquad
\mathbb E[\widehat\mu_N]=\mu,\qquad
\operatorname{Var}(\widehat\mu_N)=\frac{\sigma^2}{N}.
$$
期望来自线性性，独立性使和的方差中各交叉协方差为零。均方根误差是 $\sigma/\sqrt N$。要使其减半，样本量需要增加到四倍。在这些假设下，指数与维数无关，但方差和每次样本求值成本仍可能强烈依赖维数。

为便于核查，取一个在 $[0,1]$ 上均匀分布的 $U$ 和 $X=U^2$。所以 $\mu=\int_0^1 u^2\,\dd u=1/3$ 且 $\sigma^2=1/5-1/9=4/45$。虽然初等积分就能解这个例子，却也能借它检验面向更昂贵函数的策略。

## 让高值与低值配对 {#antithetic}

因为 $1-U$ 也服从均匀分布，$Y=g(1-U)$ 与 $X=g(U)$ 均值和方差相同。组成一个对偶观测 $W=(X+Y)/2$。它的期望为 $\mu$，且
$$
\operatorname{Var}(W)=\frac{\sigma^2+\operatorname{Cov}(X,Y)}2 .
$$
两次独立求值所得平均值的方差为 $\sigma^2/2$。在相同求值次数下，配对恰好在协方差为负时有利。若 $g$ 单调递增，取 $U$ 的独立同分布副本 $V$。乘积 $[g(U)-g(V)][g(1-U)-g(1-V)]$ 非正，其期望是协方差的两倍，从而证明所需的符号。若该乘积有正概率为负，则严格改进。

::: example 二次被积函数
对 $g(u)=u^2$，有 $W=U^2-U+1/2$。它的方差为 $\int_0^1(u^2-u+1/6)^2\,\dd u=1/180$。在 $2m$ 次函数求值下，比较 $2m$ 个独立输出的均值与 $m$ 个独立对偶平均值的均值，
$$
\frac{\operatorname{Var}(\widehat\mu_{\rm plain})}
{\operatorname{Var}(\widehat\mu_{\rm pair})}
=\frac{(4/45)/(2m)}{(1/180)/m}=8 .
$$
方差变为原来的八分之一。标准误则变为原来的 $1/\sqrt8$。
```check
pair = (x**2+(1-x)**2)/2
same(integrate(pair,(x,0,1)),Rational(1,3))
same(integrate((pair-Rational(1,3))**2,(x,0,1)),Rational(1,180))
same((Rational(4,45)/2)/Rational(1,180),8)
```
:::

## 减去已知均值的波动项 {#control}

设 $C$ 是与 $X$ 同时观测且获取成本较低的量，均值 $c$ 已知，方差有限且为正，并与 $X$ 有可利用的相关性。对固定系数 $\beta$，控制变量观测 $Z=X-\beta(C-c)$ 的均值仍是 $\mu$。其方差为
$$
\operatorname{Var}(Z)=\sigma^2-2\beta\operatorname{Cov}(X,C)
+\beta^2\operatorname{Var}(C).
$$
配方得到最优 $\beta_*=\operatorname{Cov}(X,C)/\operatorname{Var}(C)$。当 $\sigma>0$ 时，最小方差为 $\sigma^2(1-\rho^2)$，其中 $\rho$ 是相关系数。实践中可用独立的预实验样本估计 $\beta_*$，再固定下来进行正式估计，给定预实验结果时仍无偏。若在同一批样本上拟合并估计，则需要单独分析偏差。

取 $C=U$，则 $\operatorname{Var}(C)=1/12$ 且 $\operatorname{Cov}(U^2,U)=1/4-1/6=1/12$，所以 $\beta_*=1$。所得 $Z=U^2-U+1/2$ 在这里恰等于对偶平均值，但只需要一次 $g$ 求值。使用 $2m$ 次求值就能得到 $2m$ 个这种形式的独立观测。

## 同时报告估计值与不确定度 {#uncertainty}

对 $k\ge2$ 个独立同分布观测 $Z_i$，样本方差与均值的估计标准误为
$$
s_Z^2=\frac{1}{k-1}\sum_{i=1}^k(Z_i-\overline Z)^2,\qquad
\widehat{\operatorname{SE}}=\frac{s_Z}{\sqrt k}.
$$
配对采样中，各对的平均值彼此独立。把同一对中的两个成员当作独立会漏掉协方差项，在二次函数例子中该项非零。方差为正且有限、$k$ 很大时，由中心极限定理和 $s_Z$ 的相合性，可以构造近似 $95\%$ 区间 $\overline Z\pm1.96\,\widehat{\operatorname{SE}}$。覆盖率是重复实验的性质。样本较小或输出高度偏斜时，实际覆盖率可能较差。

::: compute 相同的函数求值预算
每种方法都用 $4096$ 次 $g$ 求值。输出独立单位数、估计值、估计标准误与理论标准误。
```python
from math import sqrt
from random import Random
from statistics import mean, stdev

rng = Random(314159)
n = 4096
def g(u):
    return u*u

plain = [g(rng.random()) for _ in range(n)]
paired = []
for _ in range(n//2):
    u = rng.random()
    paired.append((g(u)+g(1-u))/2)
control = []
for _ in range(n):
    u = rng.random()
    control.append(g(u)-(u-0.5))
for values, variance in ((plain,4/45), (paired,1/180), (control,1/180)):
    k = len(values)
    print(k, f"{mean(values):.6f}", f"{stdev(values)/sqrt(k):.6f}",
          f"{sqrt(variance/k):.6f}")
```
```output
4096 0.337196 0.004688 0.004658
2048 0.334667 0.001620 0.001647
4096 0.333184 0.001154 0.001165
```
在相同生成器与采样次序下，固定种子使例子可以重复。理论比较针对许多可能的重复运行。方差较大的估计量也可能在某次运行中更接近真值。在模拟中，采样误差与模块 1 确定性求解器可能存在的偏差还要分别考虑。
:::

## 练习 {#exercises}

:::: exercise 样本预算 {#ex-6-1} ★
对 $U^2$ 的普通均值估计，求使理论标准误至多为 $0.001$ 所需的最少独立观测数。
::: solution
解 $(4/45)/N\le10^{-6}$。向上取整得 $N=88889$。这里控制的是标准差，不能保证确定性误差界。
```check
same(ceiling(Rational(4,45)*10**6),88889)
```
:::
::::

:::: exercise 不利的配对 {#ex-6-2} ★★
取 $g(u)=(u-1/2)^2$。在相同的偶数次求值预算下比较对偶配对与独立采样的方差。
::: solution
此时 $g(1-u)=g(u)$。每一对都重复同一个值，方差相当于单次观测。在 $2m$ 次求值下，配对估计量的方差为 $\sigma^2/m$，是独立采样方差的两倍。
```check
g = (x-S.Half)**2
same(g.subs(x,1-x),g)
same((1/m)/(1/(2*m)),2)
```
:::
::::

:::: exercise 控制均值不准确 {#ex-6-3} ★★★
假设将控制变量均值错写为 $c+\delta$，真实值为 $c$，且 $\beta$ 固定。求 $N$ 个独立调整样本均值的偏差与均方误差。
::: solution nocheck
新观测为 $Z+\beta\delta$，偏差为 $\beta\delta$，方差不变。均方误差为 $\operatorname{Var}(Z)/N+\beta^2\delta^2$。增加 $N$ 不能消除固定的非零偏差。
:::
::::

## 自测 {#quiz}

```quiz
? 若各次抽样独立且方差相同、有限并且为正，样本量增至九倍时，均值的标准误如何变化？
- [ ] 变为九分之一。
- [ ] 保持不变。
- [x] 变为三分之一。
> 误差尺度与 $N^{-1/2}$ 成正比。

? 用彼此独立的均匀随机数分别生成各组对偶样本时，构造方法保证哪些量彼此独立？
- [x] 不同样本对的平均值
- [ ] 同一对中的两个成员
- [ ] 同一个非常量随机变量的多个副本
> 一对之内的两个成员共享一次抽样。

? 为什么当 $\beta$ 固定且 $c=\mathbb E[C]$ 时可以减去 $\beta(C-c)$？
- [ ] 它的值总是零。
- [x] 它的期望为零。
- [ ] 它总能使方差为零。
> 中心化使目标均值保持不变。
```
