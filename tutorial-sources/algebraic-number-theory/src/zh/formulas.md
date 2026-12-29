---
title: 公式表
lead: 取零和一以外的无平方因子整数 d。以下理想恒等式都针对相应二次域的完整整数环。
---

## 二次域坐标 {#field}

设 $K=\mathbb Q(\sqrt d)$，$\alpha=x+y\sqrt d$，其中 $x,y\in\mathbb Q$。共轭固定有理数并将 $\sqrt d$ 映到 $-\sqrt d$。

$$
\begin{aligned}
\operatorname{Tr}(\alpha)&=\alpha+\bar\alpha=2x,\\
N(\alpha)&=\alpha\bar\alpha=x^2-dy^2,\\
\alpha^{-1}&=\bar\alpha/N(\alpha)\quad(\alpha\ne0).
\end{aligned}
$$

迹有加法性，范数有乘法性。在此二次域中，$\alpha$ 为代数整数当且仅当二者均为整数。整数环中的元素为单位当且仅当其范数为 $\pm1$。见[模块 3](module_03_ZH.html#criterion)。

## 整数基 {#basis}

写 $R=\mathcal O_K=\mathbb Z+\mathbb Z\omega$。[整数基与判别式](module_02_ZH.html#basis)由下式给出

$$
(\omega,\Delta_K)=
\begin{cases}
((1+\sqrt d)/2,d)&d\equiv1\pmod4,\\
(\sqrt d,4d)&d\equiv2,3\pmod4.
\end{cases}
$$

置 $T=\operatorname{Tr}(\omega)$、$U=N(\omega)$。则

$$
\begin{aligned}
\omega^2&=T\omega-U,\quad\Delta_K=T^2-4U,\\
N(a+b\omega)&=a^2+Tab+Ub^2.
\end{aligned}
$$

## 理想与指数 {#index}

对非零整理想取[加法基表示](module_05_ZH.html#normal)，其中 $m,a$ 是正整数，$b$ 为满足 $0\le b<a$ 的整数。

$$
\begin{aligned}
I&=m(\mathbb Za+\mathbb Z(b+\omega)),\\
a&\mid b^2+Tb+U,\\
\mathbf N(I)&=[R:I]=m^2a.
\end{aligned}
$$

[共轭恒等式](module_06_ZH.html#inverse)给出消去律与乘法规律。这里 $I,J$ 是非零整理想，且 $0\ne\alpha\in R$。

$$
\begin{aligned}
\mathbf N((\alpha))&=|N(\alpha)|,\\
I\bar I&=(\mathbf N(I)),\quad I^{-1}=\bar I/\mathbf N(I),\\
\mathbf N(IJ)&=\mathbf N(I)\mathbf N(J).
\end{aligned}
$$

对有理素数 $p$，将 $t^2-Tt+U$ 模 $p$ 约化。若无根，$(p)$ 是素理想。若按重数计有根 $r,s$，则 $(p)=P_rP_s$，其中 $P_r=(p,\omega-r)$ 且 $\mathbf N(P_r)=p$。出现重根当且仅当 $p\mid\Delta_K$。见[模块 7](module_07_ZH.html#cases)。

## 虚二次域理想类的界 {#class}

若 $d<0$，将 $K$ 视为 $\mathbb C$ 的子域。非零整理想的余体积 $A(I)$ 与每个类中某个整理想代表 $J$ 的范数界为

$$
A(I)=\frac{\sqrt{|\Delta_K|}}2\mathbf N(I),
\qquad
\mathbf N(J)\le\frac2\pi\sqrt{|\Delta_K|}.
$$

要代表 $C$，取 $[I]=C^{-1}$，再取 $I$ 中具有最小范数的非零元素 $\alpha$。由[圆盘论证](module_08_ZH.html#bound)，$J=(\alpha)I^{-1}$ 满足要求。
