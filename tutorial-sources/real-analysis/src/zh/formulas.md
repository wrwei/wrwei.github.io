---
title: 公式与证明工具
lead: 使用估计之前，先检查各个变量的取值范围。
---

## 界与极限 {#limits}

设 $A\subseteq\R$ 非空，$s$ 是其上界。[上确界判据](module_01_ZH.html#bounds)为
$$
s=\sup A\quad\Longleftrightarrow\quad\forall\varepsilon>0\ \exists a\in A:\ a>s-\varepsilon.
$$

对于实数列，[柯西准则](module_02_ZH.html#cauchy)无需预先知道极限。对每个 $\varepsilon>0$，要求存在 $N(\varepsilon)$ 使所有 $m,n\ge N(\varepsilon)$ 都满足 $\abs{a_m-a_n}<\varepsilon$。单调不减且有上界的数列的极限为 $\sup_n a_n$。

## 级数余项 {#series}

求和到下标 $n$ 后，可用[比较法](module_03_ZH.html#comparison)或[交错级数估计](module_03_ZH.html#alternating)得到以下结论。

| 通项与条件 | 余项 |
| --- | --- |
| $r^k,\ k\ge0,\ \abs r<1$ | $R_n=r^{n+1}/(1-r)$ |
| $1/k^2,\ n\ge1$ | $1/(n+1)\le R_n\le1/n$ |
| $(-1)^{k-1}b_k,\ b_k\downarrow0$ | $\abs{R_n}\le b_{n+1}$ |

## 连续性与微分 {#calculus}

证明[在 $a$ 处连续](module_04_ZH.html#limits)时，先给出 $a$ 和 $\varepsilon$ 再选 $\delta$。证明[一致连续](module_05_ZH.html#uniform)时，对给定的 $\varepsilon$，同一个 $\delta$ 必须适用于整个定义域。紧集上的连续性足以推出一致连续性。

若 $f$ 在 $[a,b]$ 上连续，在 $(a,b)$ 内可导，且内部处处有 $0<m\le\abs{f'}\le M$，则由[微分中值定理](module_06_ZH.html#mvt)，对 $x,y\in[a,b]$ 有
$$
m\abs{x-y}\le\abs{f(x)-f(y)}\le M\abs{x-y}.
$$

## 积分与逼近 {#integrals}

设 $a<b$，$f$ 在 $[a,b]$ 上有界，则 $f$ [黎曼可积](module_07_ZH.html#criterion)等价于 $\inf_P(U(f,P)-L(f,P))=0$。若 $f,G$ 都在 $[a,b]$ 上连续，且在区间内部 $G'=f$，则 $\int_a^b f(x)\,\dd x=G(b)-G(a)$。

若 $f_n$ 在 $[a,b]$ 上连续且[一致收敛](module_08_ZH.html#preservation)于 $f$，则 $f$ 连续且
$$
\abs{\int_a^b f_n-\int_a^b f}\le(b-a)\sup_{x\in[a,b]}\abs{f_n(x)-f(x)}.
$$
