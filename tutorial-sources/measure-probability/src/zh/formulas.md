---
title: 公式表
lead: 把每个极限和它的假设一起阅读。对某个时刻证明的界未必能一致成立。
---

## 分布与无限序列 {#laws}

**[推前与分位数](module_01_ZH.html#quantile)。** 对非负或可积的博雷尔函数 $g$，有 $E[g(X)]=\int g\,dP_X$，其中 $P_X(B)=P(X\in B)$。对 $0<u<1$，$Q_F(u)=\inf\{x:F(x)\ge u\}$ 满足 $Q_F(u)\le x$ 当且仅当 $u\le F(x)$。因此在 $(0,1)$ 上均匀的 $U$ 经变换 $Q_F(U)$ 后，分布函数为 $F$。

**[博雷尔–坎泰利](module_02_ZH.html#infinitely)。** $A_n$ 无穷多次发生的事件是 $\bigcap_m\bigcup_{n\ge m} A_n$。若 $\sum_n P(A_n)<\infty$，该集合概率为零。若事件相互独立且概率和发散，该集合概率为一。对独立变量，[尾 σ 代数](module_02_ZH.html#tail)中的事件概率只能为零或一。

## 收敛与积分 {#limits}

**[蕴含关系](module_03_ZH.html#implications)。** 几乎必然收敛与 $p\ge1$ 时的 $L^p$ 收敛分别推出依概率收敛。依概率收敛推出依分布收敛。若可积变量 $X_n$ 依概率收敛到有限的 $X$，则 $L^1$ 收敛等价于一致可积性，即

$$
\lim_{K\to\infty}\sup_n E[\lvert X_n\rvert\mathbf1\{\lvert X_n\rvert>K\}]=0.
$$

**[条件期望](module_04_ZH.html#tools)。** 若 $X\in L^1$，则 $Y=E[X\mid\mathcal G]$ 可积、$\mathcal G$ 可测，且对每个 $A\in\mathcal G$ 满足 $\int_A Y\,dP=\int_A X\,dP$。若 $\mathcal H\subseteq\mathcal G$，则 $E[Y\mid\mathcal H]=E[X\mid\mathcal H]$。若 $X\in L^2$，且 $Z$ 是平方可积的 $\mathcal G$ 可测预测，则

$$
E[(X-Z)^2]=E[(X-Y)^2]+E[(Y-Z)^2].
$$

## 鞅与独立随机变量之和 {#sums}

**[鞅收敛](module_05_ZH.html#maximal)。** 对鞅 $M_n$，$L^1$ 范数一致有界给出几乎必然有限的极限。一致可积性还给出 $L^1$ 收敛。若二阶矩一致有界，则还有 $L^2$ 收敛。对平方可积鞅，当 $m>n$ 且 $\varepsilon>0$ 时，

$$
P\!\left(\max_{n\le k\le m}\lvert M_k-M_n\rvert\ge\varepsilon\right)\le\frac{E[M_m^2]-E[M_n^2]}{\varepsilon^2}.
$$

**[强大数定律](module_06_ZH.html#truncate)。** 对独立同分布 $X_i$，均值几乎必然收敛到有限值等价于 $E[\lvert X_1\rvert]<\infty$。此时极限为 $E[X_1]$。对独立、平方可积而分布可能不同的观测，$\sum_i\operatorname{Var}(X_i)/i^2<\infty$ 足以使中心化均值几乎必然收敛到零。

**[特征函数](module_07_ZH.html#clt)。** 定义 $\varphi_X(t)=E[e^{itX}]$。若 $X,Y$ 独立，则 $\varphi_{X+Y}=\varphi_X\varphi_Y$。将均值为 $\mu$、方差 $\sigma^2$ 有限且为正的独立同分布观测之和标准化，得到

$$
\frac{\sum_{i=1}^n(X_i-\mu)}{\sigma\sqrt n}\Rightarrow N(0,1),\qquad\varphi_{N(0,1)}(t)=e^{-t^2/2}.
$$

## 重新加权 {#density}

**[更换分布](module_08_ZH.html#conditional)。** 若 $P\ll Q$，$L=dP/dQ$ 且 $X$ 关于 $P$ 可积，则 $E_P[X]=E_Q[LX]$。在分母为正处，

$$
E_P[X\mid\mathcal G]=\frac{E_Q[LX\mid\mathcal G]}{E_Q[L\mid\mathcal G]}\quad P\text{-a.s.}
$$

按 $Q$ 独立抽样 $N$ 次，用 $L\mathbf1_A$ 的均值估计 $P(A)$。若二阶矩有限，方差为 $(E_Q[L^2\mathbf1_A]-P(A)^2)/N$。
