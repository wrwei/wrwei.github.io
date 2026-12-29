---
title: 变分与边界公式
lead: 端点条件与容许类决定了哪些项需要保留。
---

## 一阶与二阶变分 {#variations}

对 $J[u]=\int_a^b F(x,u,u')\,\dd x$，用 $y,p$ 表示 $F$ 的第二、第三个自变量。设 $F$ 在图像附近二次连续可微，曲线和方向为 $C^1$，则[一阶](module_01_ZH.html#direction)和[二阶](module_05_ZH.html#second)变分为
$$
\begin{aligned}
\delta J[u;\eta]&=\int_a^b(F_y\eta+F_p\eta')\,\dd x,\\
Q_u[\eta]&=\int_a^b(F_{yy}\eta^2+2F_{yp}\eta\eta'+F_{pp}\eta'^2)\,\dd x.
\end{aligned}
$$
对内部变分自由的 $C^2$ 驻值曲线，[欧拉–拉格朗日方程](module_02_ZH.html#equation)与一个第一积分为
$$
\frac{\dd}{\dd x}F_p=F_y,\qquad
F_x=0\ \Longrightarrow\ F-u'F_p=C .
$$
在端点值固定且无其他约束时，$Q_u\ge0$ 是极小的必要条件。若 $F$ 关于 $(y,p)$ 联合凸，驻值条件就足以保证整体极小性。

## 边界与积分约束 {#boundary}

横坐标上下限固定时，端点项为 $[F_p\eta]_a^b$。左端固定时，[末端条件](module_03_ZH.html#boundary)取决于右端允许的运动。

| 右端点 | 在 $b$ 处的条件 |
| --- | --- |
| 固定 $b$ 处函数值已给定 | $\eta(b)=0$ |
| 固定 $b$ 处函数值自由，无末端代价 | $F_p=0$ |
| 固定 $b$ 处函数值自由，末端代价 $\Psi(u(b))$ | $F_p+\Psi'(u(b))=0$ |
| 沿 $y=g(x)$ 滑动，无末端代价 | $F+(g'-u')F_p=0$ |

若有一个正则等式约束 $G[u]=A$，使用[乘子法则](module_04_ZH.html#multiplier)
$$
\delta J[u;\eta]=\lambda\,\delta G[u;\eta],\qquad G[u]=A .
$$
在可行路径上，二阶必要性检验使用 $J-\lambda G$ 沿切方向的二阶变分。

## 紧性与振动 {#vibration}

在 $[0,1]$ 上，每个导数平方可积的[两端取零的绝对连续函数](module_06_ZH.html#space)都满足
$$
\abs{u(x)-u(y)}\le \norm{u'}_2\sqrt{\abs{x-y}},\qquad
\int_0^1u'^2\,\dd x\ge\pi^2\int_0^1u^2\,\dd x .
$$
张力 $T>0$ 恒定且密度连续为正时，[第一模态](module_07_ZH.html#minimum)满足
$$
\omega_1^2=\lambda_1
=\min_{0\ne u\in H_0^1(0,1)}
\frac{T\int_0^1u'^2\,\dd x}{\int_0^1\rho u^2\,\dd x},
\qquad -Tu''=\lambda_1\rho u .
$$
在[嵌套分段线性空间](module_08_ZH.html#convergence)上精确积分时，离散最小值满足 $\lambda_1\le\lambda_{h/2}\le\lambda_h$。报告角频率时取 $\omega_h=\sqrt{\lambda_h}$。
