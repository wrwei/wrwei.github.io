---
title: 公式表
lead: 使用围道公式前先核对定义域、方向与奇点。本页正向简单闭围道均按逆时针方向行走。
---

## 点、分支与导数 {#functions}

| 法则 | 公式与条件 |
|---|---|
| [模](module_01_ZH.html#arithmetic) | 对 $z=x+iy$，有 $\bar z=x-iy$ 和 $\lvert z\rvert^2=z\bar z$。 |
| [极坐标乘法](module_01_ZH.html#polar) | 对非零因子，将模相乘，辐角相加后按 $2\pi$ 取模。 |
| [指数函数](module_02_ZH.html#exponential) | $e^{x+iy}=e^x(\cos y+i\sin y)$。周期为 $2\pi i k$，$k$ 为非零整数。 |
| [主对数](module_02_ZH.html#branches) | 在沿 $(-\infty,0]$ 割开的平面上，$\operatorname{Log}z=\ln\lvert z\rvert+i\operatorname{Arg}z$，辐角在 $(-\pi,\pi)$ 内。 |
| [导数](module_03_ZH.html#rules) | $(e^z)'=e^z$。在任意对数分支 $L$ 的定义域上有 $L'(z)=1/z$。 |

若 $f=u+iv$ 的一阶偏导数在某点附近连续，则该点的复可微性等价于该点的[柯西–黎曼方程](module_03_ZH.html#cr)。

$$
u_x=v_y,\quad u_y=-v_x,\quad f'=u_x+iv_x.
$$

## 围道 {#contours}

在[分段光滑路径](module_04_ZH.html#definition)上，对沿路径连续的 $f$，

$$
\int_\gamma f\,dz=\int_a^b f(\gamma(t))\gamma'(t)\,dt.
$$

若有原函数，则积分等于原函数在终点和起点的值之差。若 $|f|\le M$ 且路径长度为 $L$，则积分的模至多为 $ML$。

设 $C$ 为正向分段光滑简单闭围道。若 $f$ 在 $C$ 的内部及边界的一个邻域全纯，[柯西积分定理](module_05_ZH.html#theorem)给出 $\int_C f\,dz=0$。对内部点 $a$ 和非负整数 $n$，

$$
\int_C\frac{f(z)}{(z-a)^{n+1}}\,dz
=\frac{2\pi i}{n!}f^{(n)}(a).
$$

若 $C$ 为以 $a$ 为中心、半径为 $R$ 的圆周，$M=\max_C|f|$，则得到 $|f^{(n)}(a)|\le n!M/R^n$。

## 级数与留数 {#series}

$n\ge0$ 次的[泰勒系数](module_06_ZH.html#taylor)为 $f^{(n)}(a)/n!$。对圆环域上的[洛朗级数](module_06_ZH.html#laurent)，取环域内以 $a$ 为中心的正向圆周 $C$。对 $n\in\mathbb Z$，

$$
c_n=\frac{1}{2\pi i}\int_C\frac{f(z)}{(z-a)^{n+1}}\,dz.
$$

在孤立奇点处，[留数](module_07_ZH.html#residue)就是局部的 $c_{-1}$。若 $f=g(z)/(z-a)^m$，$g$ 在 $a$ 处全纯且 $m$ 为正整数，留数为 $g^{(m-1)}(a)/(m-1)!$。若 $p,q$ 全纯，$q(a)=0$ 且 $q'(a)\ne0$，则 $p/q$ 的留数为 $p(a)/q'(a)$。

对正向分段光滑简单闭围道，若函数在围道及其内部除严格位于内部的有限个孤立奇点外均全纯，[留数定理](module_07_ZH.html#theorem)给出积分等于内部留数之和乘以 $2\pi i$。处理[实积分](module_08_ZH.html#semicircle)时，需分别检验两端并估计附加圆弧的贡献。
