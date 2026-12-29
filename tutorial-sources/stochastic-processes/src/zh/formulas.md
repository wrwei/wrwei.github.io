---
title: 公式表
lead: 使用公式前，先确定时钟、初始分布、事件及条件信息。
---

## 离散时间马尔可夫链 {#discrete}

**[路径与桥](module_01_ZH.html#endpoints)。** 对初始行分布为 $\mu$、转移矩阵为 $P$ 的时间齐次马尔可夫链，路径 $i_0,\ldots,i_n$ 的概率为 $\mu_{i_0}\prod_{k=1}^n P_{i_{k-1}i_k}$。第 $n$ 步的分布为 $\mu P^n$。固定起点且终点概率为正时，

$$
P_i(X_r=k\mid X_n=j)=\frac{(P^r)_{ik}(P^{n-r})_{kj}}{(P^n)_{ij}}\quad(0<r<n).
$$

**[首达](module_02_ZH.html#equations)。** 记 $T_A=\inf\{n\ge0:X_n\in A\}$。首返改用 $n\ge1$。对有限链，若从 $A$ 外每个状态都能到达目标，以 $D$ 表示 $A$ 外的转移子矩阵。从目标外出发时，

$$
P_i(T_A>n)=(D^n\mathbf1)_i,\qquad E_i[T_A]=((I-D)^{-1}\mathbf1)_i.
$$

**[平衡](module_03_ZH.html#cycles)。** 平衡时概率行向量满足 $\pi P=\pi$。细致平衡 $\pi_iP_{ij}=\pi_jP_{ji}$ 是充分条件。有限不可约链有唯一的不变分布 $\pi$，在各状态停留的时间比例几乎必然收敛到 $\pi$ 的相应分量，且 $E_i[T_i^+]=1/\pi_i$。若还满足非周期性，则各时刻的分布从任意起点都收敛。

## 连续时间 {#clocks}

**[泊松计数](module_04_ZH.html#counts)。** 速率为 $\lambda>0$ 的齐次泊松过程中，不相交区间的计数独立。到达间隔是均值为 $1/\lambda$ 的独立指数变量。给定 $N(t)=k$，各到达时刻的联合分布与在 $(0,t)$ 上独立均匀抽取 $k$ 个数再排序所得的分布相同。对 $k\ge1$，

$$
P(S_k>t)=P(N(t)<k)=e^{-\lambda t}\sum_{j=0}^{k-1}\frac{(\lambda t)^j}{j!}.
$$

**[速率矩阵](module_05_ZH.html#uniformisation)。** 有限生成元 $Q$ 非对角元非负，每行之和为零。状态 $i$ 的离开速率为 $q_i=-q_{ii}$。若为正，离开时转向 $j\ne i$ 的概率为 $q_{ij}/q_i$。平稳条件为 $\pi Q=0$。若 $c>0$ 不小于最大离开速率，

$$
P(t)=e^{tQ}=e^{-ct}\sum_{k=0}^\infty\frac{(ct)^k}{k!}(I+Q/c)^k.
$$

## 停止与越界 {#stopping}

**[鞅](module_06_ZH.html#stopping)。** 对满足 $E[M_{n+1}\mid\mathcal F_n]=M_n$ 的可积适应过程，有界停时满足 $E[M_T]=E[M_0]$。若停时几乎必然有限，$\lvert M_{T\wedge n}\rvert$ 具有共同可积上界就够了。若 $M_n\ge0$ 且 $M_0=1$，曾达到或超过 $a>1$ 的概率至多为 $1/a$。

**[标准布朗运动](module_07_ZH.html#reflection)。** 协方差为 $\min(s,t)$。从零出发，对 $a,t>0$，

$$
P(\tau_a\le t)=2[1-\Phi(a/\sqrt t)].
$$

给定两个相距 $h>0$ 的观测 $x,y<a$，中间到达 $a$ 的条件概率为 $\exp[-2(a-x)(a-y)/h]$。

## 有限容量队列 {#queue}

**[M/M/1/K](module_08_ZH.html#delay)。** 设尝试到达速率与服务速率 $\lambda,\mu$ 为正，令 $\rho=\lambda/\mu$。容量包括正在服务的包。在先到先服务、独立指数模型下，

$$
\pi_i=\frac{\rho^i}{\sum_{j=0}^K\rho^j},\quad B=\pi_K,\quad \lambda_{\rm eff}=\lambda(1-B),\quad E[W]=\frac{\sum_i i\pi_i}{\lambda_{\rm eff}}.
$$

这里 $W$ 是获准进入的数据包在系统中的停留时间，包括服务时间。给定获准进入且已有 $i$ 个包，$W$ 是 $i+1$ 个独立指数服务时间之和。对 $i<K$，混合权重为 $\pi_i/(1-\pi_K)$。
