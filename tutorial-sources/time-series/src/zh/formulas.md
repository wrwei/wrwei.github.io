---
title: 公式表
lead: 本表以观测间隔为滞后单位。冲击均值为零、方差恒定，移动平均多项式采用加号。
---

## 依赖与平均 {#dependence}

对实值[弱平稳观测](module_01_ZH.html#stationary)，有 $\gamma(h)=\operatorname{Cov}(X_{t+h},X_t)=\gamma(-h)$。若 $\gamma(0)>0$，则 $\rho(h)=\gamma(h)/\gamma(0)$。使用 $n$ 个观测时，

$$
\operatorname{Var}(\bar X_n)=\frac{n\gamma(0)+2\sum_{h=1}^{n-1}(n-h)\gamma(h)}{n^2}.
$$

对样本值及 $0\le h<n$，取 $\widehat\gamma(h)=n^{-1}\sum_{t=h+1}^n (x_t-\bar x)(x_{t-h}-\bar x)$。若分母改用配对数，就是另一个估计量。

## 线性滤波与自回归 {#filters}

对[有限移动平均](module_02_ZH.html#filter) $X_t=\sum_{j=0}^q b_j\varepsilon_{t-j}$，设白噪声输入方差为 $\sigma^2$，则

$$
\gamma(h)=\sigma^2\sum_{j=0}^{q-h} b_j b_{j+h}\quad(0\le h\le q),\qquad \sum_{h=-q}^q\gamma(h)=\sigma^2\left(\sum_{j=0}^q b_j\right)^2.
$$

当 $\lvert h\rvert>q$ 时自协方差为零。在满足 $\lvert\phi\rvert<1$ 的因果 [AR(1)](module_03_ZH.html#first) $X_t=c+\phi X_{t-1}+\varepsilon_t$ 中，均值为 $c/(1-\phi)$，且 $\gamma(h)=\sigma^2\phi^{\lvert h\rvert}/(1-\phi^2)$。

在两多项式互素的 $\Phi(B)X_t=\Theta(B)\varepsilon_t$ 中，使用 $BX_t=X_{t-1}$。为得到稳定因果滤波器，要求 $\Phi$ 的根在闭单位圆盘外。为有稳定因果逆，要求 $\Theta$ 的根也在闭单位圆盘外。脉冲响应系数由零点附近的展开 $\Theta(z)/\Phi(z)=\sum_{j\ge0}\psi_j z^j$ 给出。

## 预测与拟合 {#fit}

对中心化目标 $Y$ 及中心化历史向量 $Z$，取 $\Gamma=E[ZZ^\top]$ 与 $c=E[ZY]$。若 $\Gamma$ 非奇异，[最佳线性预测](module_04_ZH.html#projection)为 $c^\top\Gamma^{-1}Z$，均方误差为 $\operatorname{Var}(Y)-c^\top\Gamma^{-1}c$。

对均值 $\mu$ 已知、当前观测为 $X_t$ 的因果 AR(1)，最佳线性预测及误差方差为

$$
\widehat X_{t+h\mid t}=\mu+\phi^h(X_t-\mu),\qquad V(h)=\sigma^2\frac{1-\phi^{2h}}{1-\phi^2}.
$$

对因果可逆 ARMA 模型，若过去的观测记录完整，则 $V(h)=\sigma^2\sum_{j=0}^{h-1}\psi_j^2$。参数已知且冲击为独立高斯变量时，可以得到精确逐点正态区间。涉及估计参数和有限历史时需要谨慎。

[条件 AR(1) 拟合](module_05_ZH.html#fit)使用配对 $(u_i,v_i)=(x_i,x_{i+1})$。预测变量不全相同时，$\widehat\phi=\sum_i(u_i-\bar u)(v_i-\bar v)/\sum_i(u_i-\bar u)^2$ 且 $\widehat c=\bar v-\widehat\phi\bar u$。

## 频率与变化 {#frequency}

若[自协方差绝对可求和](module_06_ZH.html#spectrum)，且系数绝对可求和的滤波器频率响应为 $H(\omega)=\sum_j b_je^{-ij\omega}$，则

$$
f_X(\omega)=\frac1{2\pi}\sum_h\gamma_X(h)e^{-ih\omega},\quad f_Y(\omega)=\lvert H(\omega)\rvert^2 f_X(\omega),\quad \int_{-\pi}^\pi f_X(\omega)\,d\omega=\gamma_X(0).
$$

[季节差分](module_07_ZH.html#seasonal)取 $\Delta_s=1-B^s$。季节随机游走由独立中心化、方差为 $\sigma^2$ 的冲击驱动，预测为 $Y_{t+h-s\lceil h/s\rceil}$，误差方差为 $\lceil h/s\rceil\sigma^2$。相加预测误差时，应计入全部协方差项。

## 按时间顺序评估 {#scores}

若从零开始编号，在[预测起点](module_08_ZH.html#origins)拥有 $n$ 个历史观测时，可用下标为 $0,\ldots,n-1$，步长 $h$ 的目标下标为 $n+h-1$。若用实际值减去预测值，得到 $m$ 个误差 $e_i$，

$$
\mathrm{RMSE}=\sqrt{\frac1m\sum_i e_i^2},\qquad \mathrm{MAE}=\frac1m\sum_i\lvert e_i\rvert,\qquad \mathrm{ME}=\frac1m\sum_i e_i.
$$
