---
title: 公式表
lead: 这里所有域都是复数的子域。使用公式时留意基域、扩张次数和每条对称性结论的假设。
---

## 根与扩张次数 {#degrees}

| 结果 | 条件与结论 |
|---|---|
| [最小多项式](module_01_ZH.html#minimal) | 对 $F$ 上的代数元 $\alpha$，在 $F[t]$ 中有 $p(\alpha)=0\iff m_\alpha\mid p$。 |
| [幂基](module_01_ZH.html#basis) | 若 $\deg m_\alpha=d$，则 $F(\alpha)=F[\alpha]$ 的一组基为 $1,\alpha,\ldots,\alpha^{d-1}$。 |
| [塔式公式](module_02_ZH.html#tower) | 对各步次数有限的 $F\subseteq K\subseteq L$，有 $[L:F]=[L:K][K:F]$。 |
| [重根](module_03_ZH.html#separable) | 非零多项式 $p$ 的根 $b$ 是重根，当且仅当 $p'(b)=0$。 |

## 嵌入与群 {#groups}

给定[嵌入](module_04_ZH.html#embeddings) $\sigma:K\to\mathbb C$，设 $\alpha$ 在 $K$ 上的最小多项式为 $m$。任选 $\sigma m$ 的一个根 $\beta$，则把 $\alpha$ 送到 $\beta$ 的唯一延拓为

$$
\tau(p(\alpha))=(\sigma p)(\beta).
$$

有限次扩张 $L/F$ 有[恰好 $[L:F]$ 个嵌入](module_04_ZH.html#count)固定 $F$。这些嵌入的像都等于 $L$ 当且仅当 $L/F$ [正规](module_04_ZH.html#normality)。在本文设定下，此时 $L/F$ 是伽罗瓦扩张。

给定有限伽罗瓦扩张 $L/F$ 与 $G=\operatorname{Gal}(L/F)$，[伽罗瓦对应](module_06_ZH.html#correspondence)将每个中间域 $K$ 与逐点固定它的子群 $H$ 配对，并反转包含关系。

$$
\begin{aligned}
K&=L^H,\qquad H=G_K,\\
[L:K]&=|H|,\qquad [K:F]=[G:H].
\end{aligned}
$$

对任意 $\sigma\in G$ 有 $G_{\sigma(K)}=\sigma H\sigma^{-1}$。$K/F$ 为伽罗瓦扩张当且仅当 $H$ 是 [$G$ 的正规子群](module_06_ZH.html#normal)。此时 $\operatorname{Gal}(K/F)\cong G/H$。

## 两个参考例子 {#examples}

- [双二次域](module_05_ZH.html#signs)。$\sqrt2,\sqrt3$ 的符号变换组成 $C_2\times C_2$。三个二阶子群对应于由 $\sqrt2,\sqrt3,\sqrt6$ 分别生成的三个二次域。
- [三次多项式的分裂域](module_07_ZH.html#subgroups)。取 $\alpha=\sqrt[3]2$、$\omega=(-1+i\sqrt3)/2$，则 $t^3-2$ 的分裂域为 $\mathbb Q(\alpha,\omega)$。其群为 $S_3$，有一个三阶子群和三个二阶子群。

## 作图判据 {#construct}

实数 $x$ 能由零和一[作出](module_08_ZH.html#sufficient)，当且仅当它属于从 $\mathbb Q$ 出发逐次添加实平方根得到的有限层域塔的顶层域。其最小多项式次数必须整除二的某个幂。若 $d>0$，以实轴上从 $-1$ 到 $d$ 的线段为直径的圆在高度 $\sqrt d$ 处与纵轴正半轴相交。
