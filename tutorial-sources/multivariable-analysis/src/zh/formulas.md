---
title: 公式与假设
lead: 用导数进行有限变化预测前，先核实定义域、正则性与秩。
---

## 线性与二次逼近 {#approximation}

在开集上，[可微](module_01_ZH.html#frechet)表示存在线性映射 $A$ 满足
$$
F(a+h)=F(a)+Ah+o(\norm h),\qquad A=DF(a).
$$
两个映射在相应点可微时，$D(G\circ F)(a)=DG(F(a))DF(a)$。若 $F$ 在包含[整条线段](module_02_ZH.html#segment)的开集上为 $C^1$，
$$
F(a+h)-F(a)=\int_0^1 DF(a+th)h\,\dd t .
$$
对 $C^2$ 标量函数，[泰勒定理](module_03_ZH.html#taylor)给出
$$
f(a+h)=f(a)+\nabla f(a)^\top h+\tfrac12 h^\top H_f(a)h+R(h).
$$
这里 $R=o(\norm h^2)$。若海森矩阵在线段上的利普希茨常数为 $L$，则 $\abs R\le L\norm h^3/6$。

## 局部求解与曲率 {#inverse}

等维 $C^1$ 映射的 $DF(a)$ 可逆时，存在[局部逆](module_04_ZH.html#inverse) $H$，满足 $DH(y)=DF(H(y))^{-1}$。对 $D_y F$ 可逆的 $C^1$ 方程 $F(x,y)=0$，经过给定解的[局部分支](module_05_ZH.html#implicit)满足
$$
y=\phi(x),\qquad D\phi=-[D_yF]^{-1}D_xF .
$$
两块都在 $(x,\phi(x))$ 处计算。若 $f,G$ 为 $C^2$，$G(a)=0$ 且 $DG(a)$ 满行秩，则在[正则约束极小点](module_06_ZH.html#curvature)有
$$
\nabla f(a)=DG(a)^\top\lambda,\qquad
v^\top H_{f-\lambda^\top G}(a)v\ge0\quad(v\in\ker DG(a)).
$$
若满足驻值条件，且上述二次型对所有非零切向量均严格为正，则该点是严格局部极小点。

## 积分与项目 {#volume}

对 $C^1$ [微分同胚](module_07_ZH.html#formula) $F:U\to V$ 和非负博雷尔函数 $g$，
$$
\int_V g(y)\,\dd y=\int_Ug(F(x))\abs{\det DF(x)}\,\dd x .
$$
对[传感器通道](module_08_ZH.html#model)，光滑上分支要求 $b^2+u-v^2/4>0$。此时
$$
x=1+v/2,\qquad y=\sqrt{b^2+u-v^2/4},\qquad
\abs{\det D(F^{-1})}=\frac1{4y}.
$$
