---
title: 公式表
lead: 复习误差估计、收敛阶和相应的适用条件。
---

## 精度与条件性 {#accuracy}

**[舍入](module_01_ZH.html#rounding)。** 有效二进制位数为 $p$（含首位）且舍入到最近值时，单位舍入误差 $u=2^{-p}$。若精确结果在正规数范围内且没有上溢，正确舍入满足 $\operatorname{fl}(z)=z(1+\delta)$，其中 $|\delta|\le u$。

**[敏感性](module_02_ZH.html#conditioning)。** 若 $f$ 可微且 $xf(x)\ne0$，则局部相对条件数为 $|xf'(x)/f(x)|$，它在一阶近似下联系输入与输出的微小相对变化。

**[线性方程组](module_04_ZH.html#residual)。** 对可逆矩阵 $A$、$b\ne0$、$Ax=b$ 及 $r=b-A\hat x$，使用向量范数与相应的诱导矩阵范数。

$$
\frac{\|x-\hat x\|}{\|x\|}
\le \|A\|\|A^{-1}\|\frac{\|r\|}{\|b\|}.
$$

## 求根与插值 {#roots}

**[二分法](module_03_ZH.html#bisection)。** 连续函数在 $[a,b]$ 两端异号时，区间内有根。若符号判断可靠，二分 $n$ 次后，中点到保留区间内某个根的距离至多为 $(b-a)/2^{n+1}$。

**[牛顿迭代](module_03_ZH.html#newton)。** 在满足 $|f'|\ge m>0$ 且 $|f''|\le M$ 的单根邻域，使用 $x_{j+1}=x_j-f(x_j)/f'(x_j)$。新的绝对误差至多为旧误差平方的 $M/(2m)$ 倍。

**[插值](module_05_ZH.html#remainder)。** 给定 $n+1$ 个不同节点与相应精确值，在包含所有节点和求值点的区间上令 $M_{n+1}=\max |f^{(n+1)}|$，则

$$
|f(x)-p_n(x)|\le
\frac{M_{n+1}}{(n+1)!}\prod_{j=0}^n |x-x_j|.
$$

## 网格与收敛性 {#grids}

用 $M_k$ 表示连续的 $k$ 阶导数的绝对值上界，采用均匀步长 $h$。以下误差界忽略算术舍入。

| 方法 | 误差界或稳定性条件 |
|---|---|
| [中心差分](module_06_ZH.html#differences)，采样误差至多为 $\eta$ | $M_3h^2/6+\eta/h$ |
| $[a,b]$ 上的[复合梯形公式](module_06_ZH.html#quadrature) | $(b-a)M_2h^2/12$ |
| [复合辛普森公式](module_06_ZH.html#simpson)，区间数为偶数 | $(b-a)M_4h^4/12$ 是一个充分上界 |
| [前向欧拉法](module_07_ZH.html#stiffness)，$y'=-\lambda y$，$\lambda>0$ | 衰减条件为 $0<h\lambda<2$ |
| 扩散率为 $\kappa$ 的[显式热方程更新](module_08_ZH.html#stability) | $\kappa\tau/h^2\le1/2$ 保证权重非负 |

在固定时间区间内，若解足够光滑、步长足够小且满足稳定性条件、舍入误差可忽略，则欧拉法、显式中点法和[经典 RK4](module_07_ZH.html#rk) 的全局收敛阶分别为一、二、四。
