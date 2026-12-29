---
title: 公式与定理条件
lead: 套用估计前，先确定范数并检查哪些空间需要完备。
---

## 范数与迭代 {#norms}

对任意[范数](module_01_ZH.html#norms)，有 $\abs{\norm x-\norm y}\le\norm{x-y}$。若固定 $0<c\le C<\infty$ 后对所有 $x$ 都有 $c\,p(x)\le q(x)\le C\,p(x)$，则范数 $p,q$ 等价。

若压缩因子为 $0<q<1$ 的[压缩映射](module_02_ZH.html#contraction)把巴拿赫空间的非空闭子集映到自身，则迭代 $x_{n+1}=Tx_n$ 收敛于唯一不动点 $p$，且
$$
\norm{x_n-p}\le\frac{\norm{x_{n+1}-x_n}}{1-q}
\le\frac{q^n\norm{x_1-x_0}}{1-q}.
$$

## 算子与对偶 {#operators}

对[有界线性映射](module_03_ZH.html#bounded)，有 $\norm T=\sup_{\norm x\le1}\norm{Tx}$，可复合时 $\norm{ST}\le\norm S\norm T$。在巴拿赫空间上，若 $q=\norm A<1$，则
$$
(I-A)^{-1}=\sum_{k\ge0}A^k,\qquad
\norm{(I-A)^{-1}}\le(1-q)^{-1}.
$$

[哈恩–巴拿赫定理](module_04_ZH.html#extension)保证可以从子空间延拓有界实线性泛函并保持范数。由此得到 $\norm x=\sup_{\norm F\le1}\abs{F(x)}$，其中上确界取遍 $X^*$ 中范数不超过一的泛函 $F$。

## 希尔伯特空间几何 {#geometry}

对[标准正交列](module_05_ZH.html#bessel)，有 $\sum_j\abs{\langle x,e_j\rangle}^2\le\norm x^2$。若张成空间稠密，对每个 $x$ 都取等号。希尔伯特空间中[闭子空间](module_06_ZH.html#projection) $M$ 的最近点映射满足 $x-P_Mx\perp M$ 且 $\norm{P_M}\le1$。

对实希尔伯特空间，每个有界线性泛函都形如 $F(x)=\langle x,y\rangle$，其中 $\norm F=\norm y$。伴随算子满足 $\langle Ax,y\rangle=\langle x,A^*y\rangle$。最小二乘解满足 $A^*Ax=A^*b$。

## 完备性与逼近 {#theorems}

| 结果 | 假设与结论 |
| --- | --- |
| [一致有界原理](module_07_ZH.html#ubp) | 定义域为巴拿赫空间时，逐点有界的有界线性算子族在算子范数下有界。 |
| [开映射定理](module_07_ZH.html#open) | 巴拿赫空间之间的有界线性满射把开集映为开集。 |
| [闭图像定理](module_07_ZH.html#closedgraph) | 巴拿赫空间之间处处有定义且图像闭的线性映射有界。 |
| [有限秩逼近](module_08_ZH.html#approximation) | 目标为希尔伯特空间时，紧性等价于能在算子范数下用有界有限秩映射逼近。 |
