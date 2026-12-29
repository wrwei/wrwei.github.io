---
title: 公式与假设
lead: 求导前核对定义域、检验空间与符号约定。
---

## 局部测量 {#local}

对 $\phi\in C_c^\infty(\Omega)$、$f\in L^1_{\rm loc}(\Omega)$ 和 $c\in\Omega$，[正则广义函数与点质量](module_01_ZH.html#distribution)满足
$$
\langle T_f,\phi\rangle=\int_\Omega f\phi,\quad
\langle\delta_c,\phi\rangle=\phi(c),\quad
\langle D^\alpha T,\phi\rangle=(-1)^{\abs\alpha}\langle T,D^\alpha\phi\rangle.
$$
对区间上只有有限个分点、在各分点处可从两侧分别作 $C^1$ 延拓的分段 $C^1$ 函数，[每处跳跃](module_02_ZH.html#jump)贡献一个带符号点质量。
$$
Df=f'_{\rm pw}+\sum_c(f(c+)-f(c-))\delta_c .
$$
在半径为 $\varepsilon$ 的[磨光核](module_03_ZH.html#mollifier)完全落在定义域内部的地方，$\partial_i T_\varepsilon=(\partial_i T)_\varepsilon$。对局部 $L^p$ 密度，若 $1\le p<\infty$，当 $\varepsilon\downarrow0$ 时有局部 $L^p$ 收敛。

## 区间估计 {#interval}

取 $u\in H^1(0,1)$ 的[连续代表元](module_04_ZH.html#representative)，则
$$
u(y)-u(x)=\int_x^y u',\qquad
\abs{u(y)-u(x)}\le\sqrt{\abs{y-x}}\norm{u'}_2 .
$$
若两个[迹](module_05_ZH.html#zero)都为零，则 $u\in H_0^1(0,1)$，且
$$
\norm u_2^2\le\tfrac14\norm{u'}_2^2,\quad
\abs{u(c)}\le\sqrt{c(1-c)}\norm{u'}_2 \quad(0<c<1).
$$
由[格林函数](module_06_ZH.html#green)可知第二个常数最优。

## 弱形式与能量 {#energy}

若 $k$ 可测，几乎处处有 $0<\lambda\le k\le\Lambda<\infty$，且 $L\in V^*$，其中 $V=H_0^1(0,1)$ 使用斜率范数，则由[拉克斯–米尔格拉姆定理](module_06_ZH.html#lax)可得唯一的 $u\in V$ 满足
$$
a(u,v)=\int_0^1ku'v'=L(v)\quad(v\in V),\qquad
\norm{u'}_2\le\norm L_{V^*}/\lambda .
$$
对强度为 $P$ 的[单个点热源](module_07_ZH.html#model)，$q=-ku'$ 跳跃 $P$。[伽辽金误差](module_08_ZH.html#exact) $e=u-u_h$ 满足 $a(e,e)=L(e)=P e(c)$。若 $k$ 分段常值、所有接缝均有节点且采用仿射单元，热源在长度为 $h$、导热系数为 $k_i$ 的单元内相对位置 $\theta$ 处，则 $a(e,e)=P^2h\theta(1-\theta)/k_i$。
