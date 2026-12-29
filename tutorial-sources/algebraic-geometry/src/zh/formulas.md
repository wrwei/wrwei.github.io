---
title: 公式表
lead: 所有点集和多项式都在复数域上。应用公式前请检查环境空间、所用理想和坐标图。
---

## 理想与点 {#ideals}

对于 $R=\mathbb C[x_1,\ldots,x_n]$ 中的理想 $J,K$ 和任意子集 $Y\subseteq\mathbb A^n$，[零点集运算规则](module_01_ZH.html#topology)为

$$
\begin{aligned}
V(J+K)&=V(J)\cap V(K),\\
V(JK)&=V(J)\cup V(K),\\
Y\subseteq V(J)&\iff J\subseteq I(Y),\\
\overline Y&=V(I(Y)).
\end{aligned}
$$

这里 $I(Y)$ 由在 $Y$ 上消失的全部多项式组成。由[零点定理](module_02_ZH.html#strong)，

$$
\begin{aligned}
I(V(J))&=\sqrt J=\{f:\exists m\ge1,\ f^m\in J\},\\
V(J)=\varnothing&\iff 1\in J.
\end{aligned}
$$

## 坐标环与映射 {#maps}

对 $X=V(J)$，其坐标环为 $\mathbb C[X]=R/\sqrt J$。对非空的 $X$，下列条件[等价](module_03_ZH.html#criterion)。

- $X$ 不可约。
- $X$ 中任意两个非空开集相交。
- $I(X)$ 是素理想。
- $\mathbb C[X]$ 是整环。

对仿射簇之间的态射 $F:X\to Y$、$G:Y\to Z$，

$$
\begin{aligned}
F^*:\mathbb C[Y]&\to\mathbb C[X],\quad h\mapsto h\circ F,\\
(G\circ F)^*&=F^*\circ G^*.
\end{aligned}
$$

映射 $F$ 为同构当且仅当 $F^*$ 为复代数同构。$F$ 的像稠密当且仅当 $F^*$ 为单射。$\mathbb C(X)=\operatorname{Frac}(\mathbb C[X])$ 中的分式 $a/b$ 在 $b\ne0$ 处正则。在断言函数无法正则延拓到某点之前，须考虑其他表示。见[模块 4](module_04_ZH.html#regular)。

## 切空间 {#tangent}

若 $p\in X\subseteq\mathbb A^n$ 且 $I(X)=(f_1,\ldots,f_r)$，[雅可比判据](module_05_ZH.html#first)给出

$$
\begin{aligned}
J(p)_{ij}&=\frac{\partial f_i}{\partial x_j}(p),\\
T_pX&=\ker J(p),\\
\dim T_pX&=n-\operatorname{rank}J(p).
\end{aligned}
$$

对约化方程为 $f=0$ 的平面曲线，在 $p$ 处光滑即 $\nabla f(p)\ne0$。此时仿射切线方程为 $\nabla f(p)\cdot(x-p)=0$，采用不取复共轭的双线性配对。

## 射影坐标图与次数 {#projective}

在 $W\ne0$ 处采用坐标 $x_i=X_i/W$。对 $d$ 次多项式 $f$，

$$
f^h(X,W)=W^d f(X/W).
$$

[射影闭包](module_07_ZH.html#closure)由**所有** $f\in I(X)$ 对应的齐次方程 $f^h=0$ 共同定义。对 $C=V_+(XZ-Y^2)$，[模块 8](module_08_ZH.html#count)采用

$$
\begin{aligned}
\nu([S:T])&=[S^2:ST:T^2],\\
H(S,T)&=G(S^2,ST,T^2),\\
h(s)&=H(s,1).
\end{aligned}
$$

若 $G$ 是 $d\ge1$ 次齐次式且 $H\ne0$，则 $h$ 的有限根的阶数之和为 $\deg h$。无穷远处的阶为 $2d-\deg h$。沿 $C$ 的总交点计数为 $2d$。
