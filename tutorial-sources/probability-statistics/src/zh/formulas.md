---
title: 公式表
lead: 代入数值之前，先核对公式的适用条件。
---

## 概率与分布 {#laws}

**[条件概率](module_01_ZH.html#bayes)。** 当 $P(B)>0$ 时，$P(A\mid B)=P(A\cap B)/P(B)$。计算分母时，将样本空间划分为若干正概率事件，对 $P(B\mid H_j)P(H_j)$ 求和。独立时有 $P(A\cap B)=P(A)P(B)$。

**[计数与等待时间](module_02_ZH.html#poisson)。** 设 $k$ 为非负整数，$\lambda>0$。

| 分布与假设 | 概率质量或尾概率 | 期望 | 方差 |
|---|---|---|---|
| 二项分布，$n$ 次独立同分布伯努利试验，$0\le k\le n$ | $\binom nk p^k(1-p)^{n-k}$ | $np$ | $np(1-p)$ |
| 速率为 $\lambda$ 的泊松过程在 $t>0$ 时间内的计数 | $e^{-\lambda t}(\lambda t)^k/k!$ | $\lambda t$ | $\lambda t$ |
| 指数等待时间，$u\ge0$ | $P(T>u)=e^{-\lambda u}$ | $1/\lambda$ | $1/\lambda^2$ |

非负 $X$ 满足 $E[X]=\int_0^\infty P(X>t)\,dt$。对非负整数计数，将积分换为 $\sum_{k=0}^\infty P(X>k)$。

```check
rate_=symbols("rate_",positive=True)
same(integrate(t**2*rate_*exp(-rate_*t),(t,0,oo))-1/rate_**2,1/rate_**2)
```

## 依赖与抽样 {#sampling}

**[条件矩](module_03_ZH.html#variance)。** 设 $X$ 平方可积且 $m(Y)=E[X\mid Y]$，则

$$
\begin{aligned}
E[X]&=E[m(Y)],\\
\operatorname{Var}(X)&=E[\operatorname{Var}(X\mid Y)]+\operatorname{Var}(m(Y)).
\end{aligned}
$$

**[马尔可夫链](module_04_ZH.html#hitting)。** 对行随机矩阵 $P$，有 $\mu_n=\mu_0P^n$，满足 $\pi P=\pi$ 的概率行向量为平稳分布。集合 $A$ 的平均首达时间在 $A$ 内满足 $h_i=0$，在 $A$ 外满足 $h_i=1+\sum_jP_{ij}h_j$。求解前应检查可达性和期望的有限性。平稳观测之间仍可能相关。

**[样本均值](module_05_ZH.html#sampling)。** 对方差为有限正值的独立同分布变量，均值的标准误为 $\sigma/\sqrt n$，$\sqrt n(\bar X_n-\mu)/\sigma$ 依分布收敛到标准正态分布。若观测相关，计算方差时要计入协方差项。

## 估计与检验 {#inference}

**[伯努利参数估计](module_06_ZH.html#mle)。** 对 $n>0$ 次独立同分布试验，若成功 $k$ 次，极大似然估计值为 $k/n$。当 $0<p<1$ 时，费舍尔信息为 $n/[p(1-p)]$。若先验为 $\operatorname{Beta}(a,b)$，后验均值为 $(a+k)/(a+b+n)$。

**[上尾检验](module_07_ZH.html#tests)。** 对固定样本量和原假设 $H_0:p\le p_0$，p 值为 $P_{p_0}(K\ge k)$。若临界值为 $c$，在 $p$ 处的功效为 $P_p(K\ge c)$。

**[一元线性回归](module_08_ZH.html#prediction)。** 对固定且不全相同的设计值，若均值为线性函数，样本量 $n>2$，各误差相互独立、均值为零且具有相同的正方差，令 $s^2=\sum_i e_i^2/(n-2)$，$h_0=1/n+(x_0-\bar x)^2/S_{xx}$。斜率、拟合均值与新独立观测预测的估计标准误依次为 $s/\sqrt{S_{xx}}$、$s\sqrt{h_0}$ 与 $s\sqrt{1+h_0}$。课上的精确 t 区间假设误差服从正态分布。
