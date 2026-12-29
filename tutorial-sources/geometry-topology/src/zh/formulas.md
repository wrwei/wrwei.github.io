---
title: 公式表
lead: 选用定理之前，先确认所在空间以及映射保持的结构。
---

## 运动与曲线 {#curves}

对[平面等距变换](module_01_ZH.html#axes)，

$$
f(p)=Ap+b,\qquad A^\mathsf T A=I.
$$

逆映射把 $q$ 送到 $A^\mathsf T(q-b)$。保持定向时线性部分的行列式为 $1$，反转定向时为 $-1$。

对一阶连续可微的[平面曲线](module_02_ZH.html#length) $\gamma(t)=(x(t),y(t))$，速率为 $v=\|\gamma'\|$，在 $[a,b]$ 上的长度为

$$
L=\int_a^b\sqrt{x'^2+y'^2}\,dt.
$$

对满足 $v>0$ 的二阶连续可微正则曲线，$T=\gamma'/v$ 是单位切向量，无符号[曲率](module_02_ZH.html#curvature)为

$$
\kappa=\frac{\|T'\|}{v}
=\frac{|x'y''-y'x''|}{v^3}.
$$

## 局部判据 {#local}

| 对象 | 条件 |
|---|---|
| [开球](module_03_ZH.html#metric) | $B(x,r)=\{y:d(x,y)<r\}$，其中 $r>0$。 |
| [极限](module_03_ZH.html#limit) | 若以 $p$ 为中心的每个球都包含从某项起的全部项，则 $x_n\to p$。 |
| [开性](module_04_ZH.html#open) | 在度量空间中，集合的每个点都有一个以之为中心且完全包含在集合内的开球。 |
| [边界](module_04_ZH.html#relative) | 在选定的空间中，$\partial A=\overline A\setminus\operatorname{int}A$。 |
| [连续性](module_05_ZH.html#preimage) | 目标空间中每个开集的原像都是开集。 |

## 整体定理 {#global}

- [紧致性](module_06_ZH.html#covers)传递给闭子集和连续像。在欧氏空间中，它等价于闭且有界。
- 非空紧致空间上的连续实值函数有[最值](module_06_ZH.html#extrema)。从紧致度量空间到度量空间的连续映射一致连续。
- 从紧致空间到度量空间的连续双射是[同胚](module_06_ZH.html#ex-6-3)。
- [道路连通](module_07_ZH.html#paths)蕴含连通。两种性质都传递给连续像。实数轴的连通子集包含其任意两点间的所有实数。
- 闭曲面的有限多边形分解给出[欧拉示性数](module_08_ZH.html#euler) $\chi=V-E+F$。球面有 $\chi=2$，环面有 $\chi=0$。
