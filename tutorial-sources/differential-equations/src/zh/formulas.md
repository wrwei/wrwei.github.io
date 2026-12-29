---
title: 公式表
lead: 根据方程、给定条件与研究区间选择方法。
---

## 一个未知函数与一个自变量 {#scalar}

**[可分离变量方程](module_01_ZH.html#separation)。** 对 $y'=g(t)h(y)$，设 $g,h$ 连续。先保留满足 $h(y)=0$ 的全部常值解。在 $h$ 非零的解分支上，

$$
\int_{y_0}^{y(t)}\frac{du}{h(u)}=\int_{t_0}^t g(s)\,ds.
$$

**[一阶线性方程](module_02_ZH.html#factor)。** 对系数连续的 $y'+a(t)y=b(t)$，取 $M(t)=\exp(\int_{t_0}^t a(s)\,ds)$，则

$$
y(t)=M(t)^{-1}\left(y_0+\int_{t_0}^t M(s)b(s)\,ds\right).
$$

**[阻尼振子](module_03_ZH.html#damping)。** 对 $x''+2\gamma x'+\omega_0^2x=0$，其中 $\omega_0>0,\gamma\ge0$，使用特征根 $r_\pm=-\gamma\pm\sqrt{\gamma^2-\omega_0^2}$。

| 条件 | 通解 |
|---|---|
| $\gamma>\omega_0$ | $Ae^{r_+t}+Be^{r_-t}$ |
| $\gamma=\omega_0$ | $(A+Bt)e^{-\gamma t}$ |
| $\gamma<\omega_0$, $\omega_d=\sqrt{\omega_0^2-\gamma^2}$ | $e^{-\gamma t}(A\cos\omega_d t+B\sin\omega_d t)$ |

对加速度输入 $f_0\cos\omega t$，若 $f_0,\gamma>0$，用 $f_0$ 除以 $\sqrt{(\omega_0^2-\omega^2)^2+4\gamma^2\omega^2}$ 得稳态位移振幅。

## 方程组与稳定性 {#systems}

**[矩阵指数](module_04_ZH.html#exponential)。** 对常矩阵 $A$ 和连续外部输入下的 $\mathbf y'=A\mathbf y+\mathbf b(t)$，

$$
\mathbf y(t)=e^{At}\mathbf y(0)+\int_0^t e^{A(t-s)}\mathbf b(s)\,ds.
$$

**[线性化](module_05_ZH.html#linearisation)。** 在连续可微自治系统的平衡点处计算雅可比矩阵 $J_{ij}=\partial f_i/\partial x_j$。所有特征值实部严格为负意味着局部渐近稳定。任意一个特征值实部为正意味着不稳定。其余情形需要研究非线性项。

## 空间与时间 {#fields}

**[固定端点](module_06_ZH.html#eigenvalues)。** 对 $[0,L]$ 上的 $-X''=\lambda X$，若 $X(0)=X(L)=0$，令 $k_n=n\pi/L$，$n=1,2,\ldots$。特征函数为 $\sin(k_n x)$，特征值为 $k_n^2$。函数 $f$ 的正弦系数为

$$
a_n=\frac2L\int_0^L f(x)\sin(k_n x)\,dx.
$$

**[热传导](module_07_ZH.html#fourier)。** 对 $u_t=\kappa u_{xx}$，$\kappa>0$，将每个初始系数乘以 $e^{-\kappa k_n^2t}$。

**[波动](module_08_ZH.html#standing)。** 对 $u_{tt}=c^2u_{xx}$，$c>0$，时间系数为 $a_n\cos(ck_nt)+b_n\sin(ck_nt)/(ck_n)$，其中 $a_n,b_n$ 分别是初位移与初速度的正弦系数。对无穷级数求导前，先检查收敛条件。

**[输运](module_08_ZH.html#characteristics)。** 在整条实轴上，若速度 $c$ 为常数，则 $u_t+cu_x=0$ 的解为 $u(x,t)=f(x-ct)$，其中 $f$ 为可微的初始分布。
