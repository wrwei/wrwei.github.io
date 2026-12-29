---
title: 公式与归一化约定
lead: 先确定定义域、测度与指数的符号。
---

## 周长为二倍圆周率的圆 {#circle}

在一个完整周期上用 $\dd m(x)=\dd x/(2\pi)$。[系数](module_01_ZH.html#coefficients)与[部分和](module_02_ZH.html#kernel)为
$$
c_k(f)=\int_{\mathbb T}f(x)e^{-ikx}\,\dd m(x),\quad
S_Nf=\sum_{\abs k\le N}c_k(f)e^{ikx}.
$$
对 $f\in L^2$，[帕塞瓦尔恒等式](module_04_ZH.html#parseval)给出 $\norm{f-S_Nf}_2^2=\sum_{\abs k>N}\abs{c_k(f)}^2$。若 $f$ 为实值且 $k>0$，正弦和余弦系数分别为 $-2\operatorname{Im}c_k$ 和 $2\operatorname{Re}c_k$。

## 乘子与核 {#weights}

每行把原函数的第 $k$ 个系数乘以所列权重。对应的核以该权重作为自己的傅里叶系数。

| 操作 | 权重 | 条件 |
| --- | --- | --- |
| [部分和](module_02_ZH.html#projection) | $\mathbf1_{\{\abs k\le N\}}$ | $N\ge0$ |
| [费耶尔平均](module_03_ZH.html#fejer) | $\max(1-\abs k/N,0)$ | $N\ge1$ |
| [热传导](module_08_ZH.html#kernel) | $e^{-\kappa k^2t}$ | $\kappa,t>0$ |

## 实直线 {#line}

若 $f,\widehat f\in L^1(\R)$，采用[角频率变换](module_05_ZH.html#convention)并在连续点 $t$ 处使用[反演公式](module_06_ZH.html#inversion)。
$$
\widehat f(\xi)=\int_\R f(t)e^{-i\xi t}\,\dd t,\qquad
f(t)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{i\xi t}\,\dd\xi.
$$
对可积输入，$\widehat{f*g}=\widehat f\,\widehat g$。在 $L^2$ 上，[延拓后的变换](module_06_ZH.html#plancherel)满足 $\norm{\widehat f}_2^2=2\pi\norm f_2^2$。对 $a,s>0$，
$$
\mathbf1_{[-a,a]}\ \longmapsto\ 2a\operatorname{sinc}(a\xi),\qquad
\frac{e^{-t^2/(2s^2)}}{s\sqrt{2\pi}}\ \longmapsto\ e^{-s^2\xi^2/2}.
$$

## 网格 {#discrete}

对频谱平方可积且支撑于 $[-B,B]$ 的[反演积分](module_07_ZH.html#sampling)，令 $\Delta=\pi/B$，取 $\operatorname{sinc}(v)=\sin(v)/v$，零处取一。则
$$
u(t)=\sum_{k\in\Z}u(k\Delta)\operatorname{sinc}(B(t-k\Delta)).
$$
对[有限记录](module_07_ZH.html#dft)，采用
$$
X_r=\sum_{j=0}^{N-1}x_j e^{-2\pi irj/N},\quad
x_j=\frac1N\sum_{r=0}^{N-1}X_r e^{2\pi irj/N},\quad
\sum_j\abs{x_j}^2=\frac1N\sum_r\abs{X_r}^2 .
$$
