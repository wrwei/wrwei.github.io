---
title: 公式表
lead: 先检查正则性、速率以及法向量的选取。下列公式用点表示时间导数，下标 $s$ 表示对弧长求导。
---

## 曲线 {#curves}

对[正则曲线](module_01_ZH.html#speed)，有 $v=\|\dot\gamma\|>0$、$T=\dot\gamma/v$。使用 $d/ds=(1/v)d/dt$。对定向平面中的 $C^2$ 正则曲线，令$J(x,y)=(-y,x)$，并且

$$
T_s=kJT,\qquad
k=\frac{\dot x\ddot y-\dot y\ddot x}{v^3}.
$$

连续朝向角满足 $\theta_s=k$。在空间中，令 $C=\dot\gamma\times\ddot\gamma$。对 $C\ne0$ 的 $C^3$ 曲线使用[弗雷内公式](module_02_ZH.html#equations)。

$$
\begin{aligned}
\kappa&=\|C\|/v^3,\quad \tau=\frac{C\cdot\dddot\gamma}{\|C\|^2},\\
T_s&=\kappa N,\quad B=T\times N,\\
N_s&=-\kappa T+\tau B,\quad B_s=-\tau N.
\end{aligned}
$$

## 曲面上的测量 {#surface}

对[正则参数片](module_03_ZH.html#patch)，记 $A=(X_u,X_v)$，从 $\pm(X_u\times X_v)/\|X_u\times X_v\|$ 中选一个法向量，记为 $n$。两个基本形式的矩阵为

$$
g=A^\top A,\qquad b_{ij}=n\cdot X_{ij}.
$$

对非零坐标列 $c$，相应切向量的长度为 $\sqrt{c^\top g c}$，[法曲率](module_05_ZH.html#shape)为 $c^\top b c/(c^\top g c)$。[面积元](module_04_ZH.html#coordinates)为 $\sqrt{\det g}\,du\,dv$。

取 $S=-Dn$，形算子矩阵为 $M=g^{-1}b$。其特征值为主曲率。高斯曲率和平均曲率为

$$
K=\det M,\qquad H=\tfrac12\operatorname{tr}M.
$$

## 沿曲面移动 {#motion}

切向投影为 $P(w)=w-(w\cdot n)n$。以仿射参数表示的[测地线](module_06_ZH.html#condition)满足 $P(\ddot\gamma)=0$。[平行场](module_07_ZH.html#parallel)满足 $P(\dot V)=0$，从初始切向量按 $\dot V=-(V\cdot\dot n)n$ 移动时始终与曲面相切。

## 半径为 $R$ 的球面 {#sphere}

取原点为球心、$u$ 为余纬，纬线长为 $2\pi R\sin u$，北球冠面积为 $2\pi R^2(1-\cos u)$，且 $K=1/R^2$。从 $p$ 到 $q$ 的最短长度为 $R\arccos(p\cdot q/R^2)$。

对以较短大圆弧为边的凸[球面三角形](module_08_ZH.html#triangle)，超额 $A+B+C-\pi$ 等于面积除以 $R^2$。它也是沿正向边界平行移动的转角，按 $2\pi$ 取模。
