---
title: 公式表
lead: 使用每条结论时留意量词。枚举清单需要覆盖目标，等价类上的映射不能依赖代表元，推理规则也只有在给定条件下才适用。
---

## 集合与函数 {#sets}

| 构造 | 判据 |
|---|---|
| [相等](module_01_ZH.html#membership) | $A=B$ 当且仅当 $A\subseteq B$ 且 $B\subseteq A$。 |
| [幂集](module_01_ZH.html#construction) | $S\in\mathcal P(A)\iff S\subseteq A$。 |
| [集合族](module_01_ZH.html#families) | 并集用 $\exists i$，交集用 $\forall i$。在 $U$ 中空族的结果分别为 $\varnothing$ 和 $U$。 |
| [纤维](module_02_ZH.html#maps) | $F_b=\{a:f(a)=b\}$。单射要求每个纤维至多有一个元素，满射要求每个纤维至少有一个元素。 |
| [商集](module_02_ZH.html#quotient) | 设 $\pi(a)=[a]$，存在映射 $\bar h$ 使 $h=\bar h\circ\pi$，当且仅当对任意满足 $a\sim b$ 的一对元素都有 $h(a)=h(b)$。 |

## 基数与序 {#size}

[网格编号](module_03_ZH.html#countable)取 $i,j\ge0$ 以及 $s=i+j$，则 $p(i,j)=s(s+1)/2+i$。若 $f:A\to\mathcal P(A)$，[康托尔对角集](module_03_ZH.html#cantor)为 $D=\{a\in A:a\notin f(a)\}$。像 $f[A]$ 遗漏了这个子集。

使用[康托尔–伯恩斯坦定理](module_04_ZH.html#theorem)时给定单射 $f:A\to B$ 与 $g:B\to A$。令 $A_0=A\setminus g[B]$、$A_{n+1}=g[f[A_n]]$、$C=\bigcup_{n\ge0}A_n$。所求双射为

$$
h(a)=\begin{cases}
f(a)&a\in C,\\
g^{-1}(a)&a\notin C.
\end{cases}
$$

[选择公理](module_05_ZH.html#choice)为每个满射 $p:X\to I$ 给出满足 $p\circ s=\operatorname{id}_I$ 的右逆。[佐恩引理](module_05_ZH.html#zorn)保证，若非空偏序集中的每条链都在其中有上界，则存在极大元。

## 逻辑 {#logic}

对[无捕获代入](module_06_ZH.html#substitution)，先求项 $t$ 的值，令 $d=t^{\mathcal M,v}$。则

$$
\mathcal M,v\models\phi[t/x]
\iff\mathcal M,v[x:=d]\models\phi.
$$

- [全称引入](module_07_ZH.html#rules)由 $\Gamma\vdash\phi$ 推出 $\Gamma\vdash\forall x\,\phi$，要求 $x$ 在 $\Gamma$ 的假设中均无自由出现。
- [可靠性](module_07_ZH.html#soundness)对指定规则保证 $\Gamma\vdash\phi\Rightarrow\Gamma\models\phi$。
- 对可数多个命题变元，[紧致性](module_08_ZH.html#compactness)指每个有限子集可满足就能推出整个公式集同时可满足。
- 对可数图与固定正整数 $k$，[图着色](module_08_ZH.html#colouring)可以用 $k$ 种颜色完成，当且仅当每个有限导出子图都可以用同样的 $k$ 种颜色着色。
