---
title: 公式表
lead: 每个判据均列出适用条件。环为含幺交换环，环同态保持幺元。
---

## 素理想与模 {#prime}

对真理想 $I$，素性等价于 $R/I$ 为整环，极大性等价于 $R/I$ 为域。对任意理想，

$$
V(I)=\{\mathfrak p\in\operatorname{Spec}R:I\subseteq\mathfrak p\},\qquad
\sqrt I=\bigcap_{\mathfrak p\in V(I)}\mathfrak p.
$$

对 $R$-线性映射 $f:M\to N$，有 $M/\ker f\simeq\operatorname{im} f$。短正合列 $0\to L\xrightarrow{i}M\xrightarrow{p}N\to0$ 给出 $M/i(L)\simeq N$。若 $R$-线性截面 $s$ 满足 $ps=\operatorname{id}$，则 $(l,n)\mapsto i(l)+s(n)$ 给出同构 $L\oplus N\to M$。

## 局部判据 {#local}

对含 1 的乘法集 $S$ 及 $s,t\in S$，有

$$
m/s=n/t\ \Longleftrightarrow\ \exists u\in S,\quad u(tm-sn)=0.
$$

局部化保持正合性。对子模 $N\subseteq M$ 有 $S^{-1}(M/N)\simeq S^{-1}M/S^{-1}N$。$S^{-1}R$ 的素理想与原环中不与 $S$ 相交的素理想一一对应。取 $S=R\setminus\mathfrak p$ 时，

$$
R_{\mathfrak p}/\mathfrak pR_{\mathfrak p}\simeq\operatorname{Frac}(R/\mathfrak p),\qquad
m/1\in M_{\mathfrak p}\setminus\{0\}\iff\operatorname{Ann}(m)\subseteq\mathfrak p.
$$

若一个元素在每个极大理想处局部化后均为零，它就为零。见[局部检测的证明](module_04_ZH.html#detection)。

## 生成元的两种条件 {#finite}

在诺特环上，有限生成模的每个子模都有限生成。诺特环上的有限个变量的多项式环以及诺特环的商环和局部化都是诺特环。

对剩余域为 $k$ 的局部环 $(R,\mathfrak m)$ 及有限生成模 $M$，[中山引理](module_06_ZH.html#lift) 给出

$$
\mathfrak mM=M\ \Longrightarrow\ M=0,\qquad
\mu_R(M)=\dim_k(M/\mathfrak mM).
$$

其中 $\mu_R(M)$ 是最少生成元个数。若 $M=\mathfrak m$，相关向量空间就是余切空间 $\mathfrak m/\mathfrak m^2$。

## 整扩张 {#integral}

对环 $A\subseteq B$ 及 $b\in B$，若 $b$ 满足 $A$ 上的 $d$ 次首一方程，则

$$
A[b]=A+Ab+\cdots+Ab^{d-1}.
$$

反之，属于某个作为 $A$-模有限生成的子代数即蕴含整性。对[尖点曲线的正规化](module_08_ZH.html#normal)，$A=k[t^2,t^3]$，$B=k[t]$，且

$$
\operatorname{Ann}_A(B/A)=t^2k[t]=\mathfrak m,\qquad B/\mathfrak m B=k[t]/(t^2).
$$
