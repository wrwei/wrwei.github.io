---
title: 力学公式
lead: 使用平衡定律前，先选择物体、参考系和原点。
---

## 力、功与冲量 {#balances}

在惯性系中，质量恒定，设 $\mathbf F$ 为合力，$K=m\norm{\mathbf v}^2/2$，则
$$
m\dot{\mathbf v}=\mathbf F,\qquad
\dot K=\mathbf F\cdot\mathbf v,\qquad
\dot{\mathbf L}=\mathbf r\times\mathbf F .
$$
这里 $\mathbf L=\mathbf r\times m\mathbf v$ 是关于固定惯性原点的角动量。若 $\mathbf F=-\nabla U+\mathbf F_{\rm other}$，[能量关系](module_02_ZH.html#potential)为
$$
\frac{\dd}{\dd t}(K+U)=\frac{\partial U}{\partial t}+\mathbf F_{\rm other}\cdot\mathbf v .
$$
对于内力等大反向的一对物体，记 $M=m_1+m_2$、$\mu=m_1m_2/M$，质心速度为 $\mathbf V$，则
$$
\mathbf P=M\mathbf V,\qquad
\Delta\mathbf P=\int\mathbf F_{\rm ext}\,\dd t,\qquad
K=\frac{M}{2}\norm{\mathbf V}^2+\frac{\mu}{2}\norm{\mathbf v_1-\mathbf v_2}^2 .
$$
对质心各自位于圆心、且各自的外力冲量均可忽略的两圆盘，在[光滑碰撞](module_03_ZH.html#normal)中，若法向接近速率为 $d>0$，恢复系数为 $e$，则接触冲量大小为 $\mu(1+e)d$，平动动能损失为 $\mu(1-e^2)d^2/2$。

## 引力下的相对运动 {#gravity}

取 $\gamma=G(m_1+m_2)$、$h=r^2\dot\theta>0$ 与比能量 $\varepsilon=v^2/2-\gamma/r$。在[开普勒轨道](module_04_ZH.html#conic)中，符号 $e$ 改为表示偏心率。
$$
r=\frac{h^2/\gamma}{1+e\cos(\theta-\theta_0)},\qquad
e^2=1+\frac{2\varepsilon h^2}{\gamma^2},\qquad
\dot A=\frac h2.
$$
对于 $e<1$ 的椭圆，半长轴和周期满足
$$
a=-\frac{\gamma}{2\varepsilon},\qquad
r_{\min}=a(1-e),\qquad r_{\max}=a(1+e),\qquad
T=2\pi\sqrt{\frac{a^3}{\gamma}}.
$$

## 约束与转动 {#constraints}

对[理想完整约束](module_05_ZH.html#lagrange)，若主动力来自势能函数，则取 $L=K-U$。若拉格朗日量关于速度的海森矩阵非奇异，则[哈密顿量](module_07_ZH.html#legendre)由 $H=p\cdot\dot q-L$ 局部定义，其中要消去速度。
$$
p=\nabla_{\dot q}L,\qquad
\dot p=\nabla_q L,\qquad
\dot q=\nabla_p H,\qquad
\dot p=-\nabla_q H,\qquad
\frac{\dd H}{\dd t}=\frac{\partial H}{\partial t}.
$$
对[平面刚体](module_06_ZH.html#rigid)，转轴为过质心的平面法线。平移后的轴与原轴平行，相距 $d$。
$$
I_C=\int r_\perp^2\,\dd m,\qquad
I_{\rm shifted}=I_C+Md^2,\qquad
K=\tfrac12M V_C^2+\tfrac12 I_C\omega^2,\qquad
I_C\dot\omega=\tau_{C,z}^{\rm ext}.
$$

## 速度 Verlet 法 {#algorithm}

对 $\ddot q=f(q)$，步长固定为 $s$ 的[二阶步进](module_08_ZH.html#verlet)为
$$
v_{1/2}=v+\tfrac s2 f(q),\qquad q'=q+sv_{1/2},\qquad v'=v_{1/2}+\tfrac s2 f(q').
$$
每次速度更新都使用该阶段的当前位置。对径向力，在精确算术下每个速度和位置更新都保持角动量。
