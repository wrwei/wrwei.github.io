---
title: 公式表
lead: 写清楚对象变元。下列复合都从右向左读。
---

## 态射与转换 {#arrows}

对 $f:A\to B$，[消去律](module_02_ZH.html#cancel)涉及下列类型的态射。并排书写表示复合。

| 检验 | 等式 |
| --- | --- |
| 单态射，$u,v:X\to A$ | $fu=fv\Rightarrow u=v$ |
| 满态射，$u,v:B\to X$ | $uf=vf\Rightarrow u=v$ |
| 逆态射 $g:B\to A$ | $gf=1_A$，$fg=1_B$ |

对函子 $F,G:\mathcal C\to\mathcal D$ 和 $\eta:F\Rightarrow G$，在 $f:A\to B$ 处的[自然性](module_03_ZH.html#natural)给出

$$
G(f)\eta_A=\eta_BF(f):F(A)\to G(B).
$$

## 分解检验 {#factor}

* [积](module_04_ZH.html#product)。给定 $u:X\to A,v:X\to B$，求唯一的 $h:X\to P$ 使 $ph=u,qh=v$。
* [拉回](module_05_ZH.html#pullback)。对 $A\xrightarrow f C\xleftarrow g B$，要求 $fp=gq$，且只对满足 $fu=gv$ 的配对使用上述检验。
* [余积](module_04_ZH.html#coproduct)。给定 $u:A\to X,v:B\to X$，求唯一的 $h:Q\to X$ 使 $hi=u,hj=v$。
* [推出](module_05_ZH.html#pushout)。对 $A\xleftarrow s D\xrightarrow t B$，要求 $is=jt$，且只检验满足 $us=vt$ 的配对。

## 自然双射 {#natural}

对 $H_A=\mathcal C(A,-)$，[米田双射](module_06_ZH.html#yoneda)把 $\eta:H_A\Rightarrow F$ 送到 $\eta_A(1_A)$。其逆把 $a\in F(A)$ 送到

$$
\eta^a_X(u)=F(u)(a),\qquad u:A\to X.
$$

对具有单位 $\eta$ 和余单位 $\epsilon$ 的[伴随](module_07_ZH.html#adjunction) $L\dashv U$，双射的两个方向为

$$
\begin{aligned}
k:LX\to M&\longmapsto Uk\circ\eta_X,\\
a:X\to UM&\longmapsto\epsilon_M\circ La.
\end{aligned}
$$
