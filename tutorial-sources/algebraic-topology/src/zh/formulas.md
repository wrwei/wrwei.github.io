---
title: 公式表
lead: 对环路，标明基点与拼接次序。对同调，记下系数域与实际存在的单形。
---

## 映射与形变 {#maps}

$f,g:X\to Y$ 之间的[同伦](module_01_ZH.html#homotopy)在 $X\times I$ 上连续，且 $H(x,0)=f(x)$、$H(x,1)=g(x)$。对凸目标可取 $(1-u)f(x)+ug(x)$。

若 $A$ 为 $X$ 的形变收缩核，记 $i:A\to X$ 为包含映射，$r:X\to A$ 为该形变给出的收缩映射，则

$$
r\circ i=\mathrm{id}_A,\quad i\circ r\simeq\mathrm{id}_X
\quad\text{rel }A.
$$

在 $A$ 的任一基点处，两者在基本群上诱导的映射互为逆同构。

## 基本群 {#loops}

[行走次序](module_02_ZH.html#product)为先 $\alpha$ 后 $\beta$。在基本群中，

$$
\begin{aligned}
[\alpha][\beta]&=[\alpha*\beta],\\
[\alpha]^{-1}&=[t\mapsto\alpha(1-t)],\\
f_*[\alpha]&=[f\circ\alpha].
\end{aligned}
$$

对 $P(t)=e^{2\pi i t}$，以 $1$ 为基点的环路的[绕数](module_03_ZH.html#classification)等于满足 $P\circ a=\alpha$ 且 $a(0)=0$ 的提升的终值 $a(1)$。在 $m$ 为正整数的[幂覆叠](module_04_ZH.html#cover) $z\mapsto z^m$ 下，其提升闭合当且仅当 $m$ 整除该绕数。

$$
\begin{aligned}
\pi_1(S^1,1)&\cong\mathbb Z,\\
\pi_1(T^2,(1,1))&\cong\mathbb Z^2.
\end{aligned}
$$

由整数矩阵 $A$ 给出的[环面映射](module_05_ZH.html#matrices)把绕数列向量 $w$ 映到 $Aw$。这种映射为同胚当且仅当 $\det A=\pm1$。

## 二元域上的有限复形 {#chains}

取 $\mathbb F_2$ 上的[非约化链](module_06_ZH.html#chains)，令 $\partial_0=0$。正维时每个基单形映到删去一个顶点所得各面之和。

$$
\begin{aligned}
\partial_k\partial_{k+1}&=0,\\
Z_k&=\ker\partial_k,\\
B_k&=\operatorname{im}\partial_{k+1},\\
H_k(K;\mathbb F_2)&=Z_k/B_k.
\end{aligned}
$$

以 $c_k$ 为 $k$ 维单形数，$r_k$ 为该维边界算子的秩，则[维数](module_07_ZH.html#rank)和[欧拉示性数](module_08_ZH.html#euler)为

$$
\begin{aligned}
\beta_k&=c_k-r_k-r_{k+1},\\
\chi(K)&=\sum_k(-1)^k\beta_k.
\end{aligned}
$$

图有 $c$ 个连通分支时，$\beta_0=c$、$\beta_1=E-V+c$。在模块 8 的三角剖分中，$(\beta_0,\beta_1,\beta_2)$ 对球面为 $(1,0,1)$，对环面为 $(1,2,1)$。
