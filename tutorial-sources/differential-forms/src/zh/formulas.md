---
title: 公式与约定
lead: 选定参数次序，标出每条边的参考方向，在所有求和中保持一致。
---

## 欧氏测量 {#measure}

在 $n$ 维定向欧氏空间中，对 $k$ 形式 $\eta,\omega$，[霍奇星算子](module_01_ZH.html#star)满足
$$
\eta\wedge\star\omega=\langle\eta,\omega\rangle\,\mathrm{vol},\qquad
\star^2\omega=(-1)^{k(n-k)}\omega.
$$
在标准平面坐标中，$(P,Q)$ 的环流形式是 $\alpha=P\,dx+Q\,dy$。向右通量为 $\star\alpha=P\,dy-Q\,dx$。在采用标准定向的三维空间中，场 $(P,Q,R)$ 的通量形式为 $P\,dy\wedge dz+Q\,dz\wedge dx+R\,dx\wedge dy$。

## 积分与求导 {#calculus}

[拉回](module_02_ZH.html#pullback)对系数作代换，将 $dx^i$ 变为 $dF^i$，且保持楔积。若 $\deg\eta=p$，则
$$
d\omega=\sum_I da_I\wedge dx^I\quad(\omega=\sum_I a_I\,dx^I),\qquad d^2=0,
$$
$$
d(\eta\wedge\omega)=d\eta\wedge\omega+(-1)^p\eta\wedge d\omega,
\qquad dF^*\omega=F^*d\omega .
$$
对 $k$ 维[光滑参数化立方体](module_03_ZH.html#stokes)，若 $k-1$ 次形式 $\omega$ 在整个像集的邻域内光滑，则
$$
\partial\sigma=\sum_{i=1}^k(-1)^{i-1}(\sigma_{i,1}-\sigma_{i,0}),\qquad
\int_\sigma d\omega=\int_{\partial\sigma}\omega .
$$

## 势与周期 {#period}

对满足 $H^*\omega=dt\wedge\alpha_t+\beta_t$ 的[光滑形变](module_04_ZH.html#homotopy)，令 $K\omega=\int_0^1\alpha_t\,\dd t$，则
$$
H_1^*\omega-H_0^*\omega=dK\omega+Kd\omega.
$$
直线收缩为星形区域上的正次数闭形式给出原形式。在[去心平面](module_05_ZH.html#classification)上，每个闭一形式 $\omega$ 都可写为 $df+\Gamma\tau$，其中
$$
\tau=\frac{x\,dy-y\,dx}{2\pi(x^2+y^2)},\qquad
\Gamma=\int_{\gamma}\omega,\quad
\gamma(t)=(\cos t,\sin t),\quad 0\le t\le2\pi .
$$
此圆沿逆时针方向遍历。

## 三角形 {#mesh}

记 $I_k$ 为积分映射，$W_k$ 为[惠特尼重建](module_07_ZH.html#commute)。对给定顶点数据 $f$ 和边数据 $A$ 的有向三角形，
$$
(\delta_0 f)_{ij}=f_j-f_i,\qquad
(\delta_1 A)_{012}=A_{01}+A_{12}+A_{20},\qquad
\delta_1\delta_0=0 .
$$
在每个面上，$W_1A$ 是按循环方向各边的 $A_{ij}(\lambda_i\,d\lambda_j-\lambda_j\,d\lambda_i)$ 之和。若积分精确，则
$$
I_kW_k=\mathrm{id},\qquad
\delta_k I_k=I_{k+1}d,\qquad dW_k=W_{k+1}\delta_k
$$
各式在次数允许的范围内成立，导数在各三角形内部计算。
