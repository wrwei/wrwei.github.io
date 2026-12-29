---
title: 公式表
lead: 坐标列描述切向量，对偶分量列描述测量，定向决定最高次形式积分的符号。
---

## 坐标卡与微分 {#charts}

[坐标卡](module_01_ZH.html#chart) $x:U\to x(U)$ 将流形上的点映到坐标。对转移映射 $z=T(x)$ 令 $J=DT$。速度 $v$ 和余切向量 $a$ 的分量列按下式变换。

$$
v_z=Jv_x,\qquad a_z=J^{-\top}a_x.
$$

对[光滑映射](module_02_ZH.html#differential) $F:M\to N$，微分的坐标矩阵为 $D(y\circ F\circ x^{-1})_{x(p)}$。对零时刻经过 $p$ 的曲线，

$$
\begin{aligned}
dF_p[\gamma]&=[F\circ\gamma],\\
d(G\circ F)_p&=dG_{F(p)}\circ dF_p.
\end{aligned}
$$

若 $q$ 是[正则值](module_03_ZH.html#regular)且原像 $S$ 非空，则 $\dim S=\dim M-\dim N$，对 $p\in S$ 有 $T_pS=\ker dF_p$。

## 向量场与形式 {#forms}

对坐标中的[向量场](module_04_ZH.html#bracket)，采用以下约定。

$$
\begin{aligned}
[X,Y]f&=X(Yf)-Y(Xf),\\
[X,Y]&=DY\,X-DX\,Y.
\end{aligned}
$$

对[一形式](module_05_ZH.html#wedge)，$\alpha_1\wedge\cdots\wedge\alpha_k$ 在 $v_1,\ldots,v_k$ 上的取值是 $\det(\alpha_i(v_j))$。交换次数为 $k,\ell$ 的形式产生符号 $(-1)^{k\ell}$。拉回时先对每个输入应用 $dF_p$ 再送入目标形式。

$$
\begin{aligned}
F^*(df)&=d(f\circ F),\\
F^*(\alpha\wedge\beta)&=F^*\alpha\wedge F^*\beta,\\
(G\circ F)^*&=F^*\circ G^*.
\end{aligned}
$$

对[外微分](module_06_ZH.html#definition)，令 $\deg\alpha=k$，$dx^I$ 为坐标楔积。

$$
\begin{aligned}
d(a\,dx^I)&=da\wedge dx^I,\\
d(\alpha\wedge\beta)&=d\alpha\wedge\beta+(-1)^k\alpha\wedge d\beta,\\
d^2&=0,\qquad dF^*=F^*d.
\end{aligned}
$$

## 定向与斯托克斯定理 {#stokes}

在[正向坐标卡](module_07_ZH.html#integral)内，对紧支撑最高次形式积分就是积分其拉回后的系数。负向参数化要额外取负号。对定向光滑带边界 $n$ 维流形与光滑紧支撑的 $(n-1)$ 形式 $\omega$，

$$
\int_M d\omega=\int_{\partial M}i^*\omega.
$$

这里 $i$ 是包含映射，[边界定向](module_08_ZH.html#sign)把外向向量放在第一位。当 $n\ge2$ 时，正向半空间坐标卡 $x^1\le0$ 在边界上诱导坐标顺序 $x^2,\ldots,x^n$。当 $n=1$ 时，若外向向量与定向一致，端点取符号 $+1$，否则取 $-1$。
