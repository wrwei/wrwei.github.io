---
title: 公式表
lead: 矩阵作用于列向量，右因子先作用。李括号采用左不变向量场的约定。角度以弧度计。
---

## 切空间与指数 {#exp}

对[矩阵李群](module_01_ZH.html#translations) $G$，记 $\mathfrak g=T_IG$，则 $T_gG=g\mathfrak g=\mathfrak g g$。对可逆 $A$，行列式的微分在 $H$ 上的值为 $\det(A)\operatorname{tr}(A^{-1}H)$。

| 群 | 实维数 | 单位元处的切向条件 |
|---|---|---|
| $GL(n,\mathbb R)$ | $n^2$ | $X$ 为任意实方阵 |
| $SL(n,\mathbb R)$ | $n^2-1$ | $\operatorname{tr}X=0$ |
| $O(n),SO(n)$ | $n(n-1)/2$ | $X^\top=-X$ |
| $SU(2)$ | $3$ | 纯四元数 |

[指数](module_02_ZH.html#series)及其基本恒等式为

$$
\begin{aligned}
e^X&=\sum_{k=0}^\infty X^k/k!,\\
\frac{d}{dt}e^{tX}&=Xe^{tX}=e^{tX}X,\\
\det(e^X)&=e^{\operatorname{tr}X},\\
(e^X)^{-1}&=e^{-X}.
\end{aligned}
$$

对可交换的 $X,Y$，有 $e^Xe^Y=e^{X+Y}$。若 $X\in\mathfrak g$，则向量场 $g\mapsto gX$ 从 $g$ 出发的流为 $ge^{tX}$。

## 括号与同态 {#adjoint}

[伴随作用](module_04_ZH.html#adjoint)是生成元上的共轭作用。对光滑同态 $F$，记 $L=dF_I$，则

$$
\begin{aligned}
\operatorname{Ad}_g X&=gXg^{-1},\\
\operatorname{ad}_X Y&=[X,Y]=XY-YX,\\
F(e^{tX})&=e^{tLX},\\
L[X,Y]&=[LX,LY].
\end{aligned}
$$

对光滑[左作用](module_07_ZH.html#rank)，$\Phi_p(g)=g\cdot p$ 具有常秩，且 $T_I G_p=\ker d(\Phi_p)_I$。

## 旋转与刚体运动 {#motion}

取 $\widehat u\,v=u\times v$，则 $[\widehat u,\widehat v]=\widehat{u\times v}$。对单位轴 $a$ 令 $K=\widehat a$。角度为 $\theta$ 的[旋转](module_05_ZH.html#rodrigues)为

$$
R=I+\sin\theta\,K+(1-\cos\theta)K^2.
$$

表示该旋转的两个[单位四元数](module_06_ZH.html#conjugate)为 $\pm(\cos(\theta/2),a\sin(\theta/2))$。对[刚体运动](module_08_ZH.html#group)有

$$
(R,p)(S,q)=(RS,Rq+p).
$$

对 $\omega\ne0$ 的恒定生成元，令 $R(t)=e^{t\widehat\omega}$。每弧度的螺距参数、轴线上离原点最近的点及运动点为

$$
\begin{aligned}
h&=(\omega\cdot v)/\|\omega\|^2,\\
c&=(\omega\times v)/\|\omega\|^2,\\
x(t)&=c+R(t)(x_0-c)+th\omega.
\end{aligned}
$$

若 $\omega=0$，使用 $x(t)=x_0+tv$。
