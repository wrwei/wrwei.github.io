---
title: 方程与估计
lead: 使用每个公式前，先核对定义域、初值与边界条件。
---

## 特征线与跳跃 {#transport}

对实轴上初值为 $u(x,0)=f(x)$ 的[常速输运](module_01_ZH.html#characteristics)，
$$
u_t+cu_x=s,\qquad
u(x,t)=f(x-ct)+\int_0^t s(x-c(t-\tau),\tau)\,\dd\tau.
$$
若管道有限，沿特征线向后追踪，首次遇到初始线或流入边界时就停下。只需从该时刻起对源项积分。

对 $u_t+\partial_xF(u)=0$，速度为 $s$ 的[跳跃](module_02_ZH.html#weak)必须满足 $s(u_R-u_L)=F(u_R)-F(u_L)$。伯格斯通量 $F(u)=u^2/2$ 对不同状态给出速度 $(u_L+u_R)/2$。初值为单个阶跃时，在凸熵条件下，下降阶跃产生激波，上升阶跃产生稀疏波。

## 波与扩散 {#modes}

在实轴上，对光滑初始位移 $f$ 与初始速度 $g$，当 $c>0$ 时，[波动方程的解](module_03_ZH.html#dalembert)为
$$
u(x,t)=\tfrac12[f(x-ct)+f(x+ct)]+\frac1{2c}\int_{x-ct}^{x+ct}g(y)\,\dd y.
$$

在 $[0,L]$ 上取齐次狄利克雷数据，记 $k_n=n\pi/L$，并取 $n\ge1$ 时 $h_n=(2/L)\int_0^L h(x)\sin(k_nx)\,\dd x$。下列系数分别乘以 $\sin(k_nx)$。

| 方程 | 模态振幅 |
| --- | --- |
| [波动](module_04_ZH.html#synthesis) $u_{tt}=c^2u_{xx}$ | $f_n\cos(ck_nt)+g_n\sin(ck_nt)/(ck_n)$ |
| [热传导](module_05_ZH.html#series) $u_t=\kappa u_{xx}$ | $f_n e^{-\kappa k_n^2t}$ |

## 平衡问题 {#equilibrium}

对单位圆盘上的连续边缘数据 $b$，在 $r<1$ 时，[调和延拓](module_06_ZH.html#poisson)为
$$
u(r,\theta)=\frac1{2\pi}\int_0^{2\pi}
\frac{(1-r^2)b(\phi)}{1-2r\cos(\theta-\phi)+r^2}\,\dd\phi .
$$
对单位正方形上零边界值、$f\in L^2$ 的 $-\Delta u=f$，[弱方程](module_07_ZH.html#existence)为 $\int\nabla u\cdot\nabla v=\int f v$，其中 $u\in H_0^1$，对每个 $v\in H_0^1$ 都成立。能量范数是 $\norm u_E=\norm{\nabla u}_2$。

## 时间推进 {#numerics}

[热方程显式格式](module_08_ZH.html#grid)使用权重 $(r,1-2r,r)$，其中 $r=\kappa\tau/h^2$。当 $0<r\le1/2$ 时满足最大值原理。在此步长限制下，若边界值精确且解满足所述光滑条件，时刻 $t_m\le T$ 的[网格误差](module_08_ZH.html#convergence)满足
$$
\norm{e^m}_\infty\le\norm{e^0}_\infty+T\left(\frac\tau2\norm{u_{tt}}_\infty+
\frac{\kappa h^2}{12}\norm{u_{xxxx}}_\infty\right).
$$
