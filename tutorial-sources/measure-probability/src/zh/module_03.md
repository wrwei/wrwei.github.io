---
title: 收敛方式与一致可积性
part: 1
minutes: 105
needs: 模块 1–2、法图引理与支配收敛定理
lead: 一个序列在每条样本路径上都趋于零，期望却始终为一。找出阻止极限与积分交换的原因。
goals:
  - 利用量词区分四种收敛方式
  - 从依概率收敛序列中抽取几乎必然收敛的子列
  - 证明一致可积性与平均绝对误差趋于零之间的判别准则
---

## 误差很小是什么意思？ {#modes}

设估计量 $X_n$ 用于逼近 $X$。我们需要的是平均绝对误差小、某次观测出现明显误差的概率小，还是误差在几乎每条完整的样本路径上都趋于零？在重复实验中，这些要求有区别。要比较同一次运行的值，应把变量定义在同一个概率空间上。

| 方式 | 定义 | 控制的对象 |
|---|---|---|
| 几乎必然收敛 | $P(\{\omega:X_n(\omega)\to X(\omega)\})=1$ | 除同一个零测集外的整条路径 |
| 依概率收敛 | 对每个 $\varepsilon>0$ 有 $P(\lvert X_n-X\rvert>\varepsilon)\to0$ | 靠后各项的大误差概率 |
| $L^p$ 收敛，$p\ge1$ | 变量属于 $L^p$ 且 $E[\lvert X_n-X\rvert^p]\to0$ | 包括罕见大值在内的误差大小 |
| 依分布收敛 | 在 $F$ 的每个连续点有 $F_n(x)\to F(x)$ | 只涉及分布 |

用 $X_n\Rightarrow X$ 表示依分布收敛。它甚至允许各变量定义在不同概率空间。为什么只检验连续点？常数 $X_n=1/n$ 逐点趋于零，但在极限分布函数的跳跃点 $x=0$，所有 $n$ 都满足 $F_n(0)=0$，而 $F(0)=1$。

## 哪些蕴含关系成立？ {#implications}

几乎必然收敛推出依概率收敛。固定 $\varepsilon>0$，对 $\mathbf1\{\lvert X_n-X\rvert>\varepsilon\}$ 应用[支配收敛定理](../measure-theory/module_06_ZH.html#dct)。这些指示变量几乎必然趋于零，且不超过一。由马尔可夫不等式，$L^p$ 收敛也推出依概率收敛

$$
P(\lvert X_n-X\rvert>\varepsilon)\le\frac{E[\lvert X_n-X\rvert^p]}{\varepsilon^p}.
$$

依概率收敛推出依分布收敛。令 $e_n=P(\lvert X_n-X\rvert>\varepsilon)$。在误差事件之外，$X\le x-\varepsilon$ 保证 $X_n\le x$，而 $X_n\le x$ 保证 $X\le x+\varepsilon$。因此

$$
F(x-\varepsilon)-e_n\le F_n(x)\le F(x+\varepsilon)+e_n.
$$

先对 $n$ 取下极限与上极限，再在 $F$ 的连续点令 $\varepsilon$ 递减到零。上下界都趋于 $F(x)$。逆命题一般不成立。设 $U$ 在 $(0,1)$ 上均匀分布，对每个 $n$ 令 $X_n=1-U$，并取 $X=U$。它们同分布，但 $P(\lvert X_n-X\rvert>1/2)=1/2$。

## 走遍每个点的小事件 {#moving}

在配备长度测度的 $[0,1)$ 上，取第 $k$ 层的全部二进半开区间，从左到右逐层列出它们的指示变量。对 $0\le j<2^k$，令

$$
X_{2^k+j}=\mathbf1_{[j2^{-k},(j+1)2^{-k})}.
$$

第 $k$ 层对每个有限的 $p\ge1$ 都有 $E[\lvert X_n\rvert^p]=2^{-k}$。这个**打字机序列**在每个这样的 $L^p$ 中收敛到零，也依概率收敛到零。但每个点在每层都恰好被访问一次，同层其他指示变量则错过它。序列在每个点都永远振荡。

::: compute 在缩小的区间中跟踪固定点
对固定有理点，计算每层中指示变量等于一的唯一序号。再计算该指示变量的均值与将它放大成尖峰后的均值。
```python
from fractions import Fraction as F

u = F(3, 10)
for k in range(7):
    width = 2**k
    j = int(width*u)
    n = width + j
    assert F(j, width) <= u < F(j+1, width)
    mass = F(1, width)
    print(k, n, mass, width*mass)
```
```output
0 1 1 1
1 2 1/2 1
2 5 1/4 1
3 10 1/8 1
4 20 1/16 1
5 41 1/32 1
6 83 1/64 1
```
前两列是层数与序号。第三列是均匀取点落入这个特定区间的概率。在每一层，总有一个新的下标使该点处的示性变量取值为一。选定序号的方式不同，正是平均结论与路径结论不同的原因。
:::

## 沿子列恢复几乎必然收敛 {#subsequences}

::: theorem 子列判别法
序列依概率收敛到 $X$，当且仅当它的每个子列都含有进一步的子列几乎必然收敛到 $X$。
:::

假设依概率收敛。对任意给定的子列，在其中选取递增的下标 $n_k$，使 $P(\lvert X_{n_k}-X\rvert>2^{-k})\le2^{-k}$。每次对一个固定容差应用收敛性就能做到。概率之和有限。由[博雷尔–坎泰利引理](module_02_ZH.html#infinitely)，几乎必然只有有限多个这样的偏差发生，于是得到所需收敛。

反过来，若不依概率收敛，则存在 $\varepsilon,\eta>0$ 及一个子列，使该子列上误差超过 $\varepsilon$ 的概率始终至少为 $\eta$。任何进一步的子列都不可能几乎必然收敛，因为那将推出其依概率收敛。

## 何时能交换积分与极限？ {#tails}

::: example 支撑集越缩越小、峰值越来越高的尖峰
在 $(0,1)$ 上取 $Y_n=n\mathbf1_{(0,1/n)}$。对每个固定点 $u>0$，最终都有 $1/n\le u$，所以 $Y_n(u)=0$。但始终有 $E[Y_n]=1$。各项绝对值的期望有界，可是对任意截断值 $K$，选择 $n>K$ 便有 $E[Y_n\mathbf1\{Y_n>K\}]=1$。积分的全部质量都落在截断值之外。
```check
d_=symbols('d_',positive=True)
same(integrate(d_,(x,0,1/d_)),1)
same(integrate(d_**2,(x,0,1/d_)),d_)
```
:::

称可积随机变量族 $\mathcal H$ **一致可积**，若

$$
\lim_{K\to\infty}\sup_{Y\in\mathcal H}E[\lvert Y\rvert\mathbf1\{\lvert Y\rvert>K\}]=0.
$$

存在单个可积控制函数时，支配收敛定理推出此条件。若存在 $\delta>0$ 使 $E[\lvert Y\rvert^{1+\delta}]\le C$ 对全族都成立，也可得到该条件。在尾部 $\lvert Y\rvert>K$ 上，可以用 $\lvert Y\rvert^{1+\delta}/K^\delta$ 控制 $\lvert Y\rvert$，于是得到公共上界 $C/K^\delta$。

::: theorem 概率空间上的维塔利收敛定理
设可积变量 $X_n$ 依概率收敛到有限实值随机变量 $X$。则 $X$ 可积且 $E[\lvert X_n-X\rvert]\to0$，当且仅当变量族 $\{X_n:n\ge1\}$ 一致可积。
:::

**充分性。** 在足够大的截断点拆开积分，一致可积性给出 $\sup_n E[\lvert X_n\rvert]<\infty$。抽取几乎必然收敛的子列，用法图引理得到 $E[\lvert X\rvert]<\infty$。给定 $K>0$，用 $C_K(x)=\max(-K,\min(x,K))$ 截断每个变量。截断前后的平均绝对差不超过其尾积分。取充分大的 $K$，$X_n$ 的尾积分一致小，而 $X$ 的尾积分也因可积性而小。

固定截断值，对任意 $\varepsilon>0$，在事件 $\lvert X_n-X\rvert\le\varepsilon$ 上两个截断变量相差至多 $\varepsilon$，其余情形相差至多 $2K$。因此

$$
E[\lvert C_K(X_n)-C_K(X)\rvert]\le\varepsilon+2K P(\lvert X_n-X\rvert>\varepsilon).
$$

先选 $K$ 使两项尾误差都小。固定它以后，上式左边的上极限至多为 $\varepsilon$。令 $\varepsilon$ 任意小，再用三角不等式便得平均绝对误差趋于零。

**必要性。** 在 $\{\lvert X_n\rvert>K\}$ 上，要么 $\lvert X\rvert>K/2$，要么 $\lvert X_n-X\rvert\ge\lvert X_n\rvert/2$。无论哪种情形都有

$$
\lvert X_n\rvert\mathbf1\{\lvert X_n\rvert>K\}\le2\lvert X_n-X\rvert+\lvert X\rvert\mathbf1\{\lvert X\rvert>K/2\}.
$$

由 $L^1$ 收敛，第一项的期望对所有充分靠后的下标都很小。第二项的期望由可积性随 $K$ 增大而变小。前面有限多个变量的尾积分各自趋于零，因此再增大一次 $K$ 即可同时覆盖。

## 练习 {#exercises}

:::: exercise 收敛到常数 {#ex-3-1} ★
若 $X_n\Rightarrow c$ 且 $c$ 是常数，证明 $X_n\to c$ 依概率成立。
::: solution nocheck
对 $\varepsilon>0$，$c-\varepsilon$ 与 $c+\varepsilon$ 均为连续点。误差概率由 $F_n(c-\varepsilon)+1-F_n(c+\varepsilon)$ 控制，其极限为 $0+1-1=0$。
:::
::::

:::: exercise 高度较小的尖峰 {#ex-3-2} ★★
在 $(0,1)$ 上取 $Z_n=\sqrt n\,\mathbf1_{(0,1/n)}$。判断是否几乎必然、按 $L^1$ 及按 $L^2$ 收敛到零。这个变量族一致可积吗？
::: solution
每个点最终离开支集。又有 $E[\lvert Z_n\rvert]=1/\sqrt n$ 和 $E[Z_n^2]=1$。因此几乎必然收敛和 $L^1$ 收敛成立，$L^2$ 收敛不成立。二阶矩的一致上界给出一致可积性。
```check
same(integrate(sqrt(d_),(x,0,1/d_)),1/sqrt(d_))
same(integrate(sqrt(d_)**2,(x,0,1/d_)),1)
```
:::
::::

:::: exercise 变换后的变量族的一致可积性 {#ex-3-3} ★★★
设 $X_n\to X$ 依概率成立，且 $\sup_n E[\lvert X_n\rvert^3]<\infty$。证明 $L^2$ 收敛。
::: solution nocheck
用几乎必然收敛的子列与法图引理得到 $E[\lvert X\rvert^3]<\infty$。令 $Y_n=\lvert X_n-X\rvert^2$。则 $Y_n\to0$ 依概率成立，且由凸性有 $E[Y_n^{3/2}]\le4E[\lvert X_n\rvert^3+\lvert X\rvert^3]$。因此该族一致可积，由维塔利定理得 $E[Y_n]\to0$。
:::
::::

## 自测 {#quiz}

```quiz
? 哪种收敛只取决于各自的分布？
- [ ] 几乎必然收敛
- [ ] 均方收敛
- [x] 依分布收敛
> 其定义中只出现分布函数。

? 二进打字机序列满足哪项？
- [x] 依概率趋于零。
- [ ] 几乎必然趋于一。
- [ ] 没有几乎必然收敛的子列。
> 每个点都被访问无穷多次，但区间不断缩小。

? 哪个条件推出一致可积性？
- [ ] 只有一阶绝对矩一致有界
- [x] 二阶矩一致有界
- [ ] 只有几乎必然收敛
> 二阶矩上界给出 $1/K$ 量级的公共尾界。
```
