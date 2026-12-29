---
title: 术语表
lead: 区分各种误差、问题本身的性质和数值方法的性质。
---

## 误差与敏感性 {#error}

- **[绝对误差](module_01_ZH.html#errors) · absolute error**　计算结果与参考值之差的绝对值。
- **相对误差 · relative error**　绝对误差除以非零参考值的绝对值。
- **单位舍入误差 · unit roundoff**　在指定运算条件下，对正规数范围内的值进行舍入时的相对误差上界。
- **消去 · cancellation**　相近两数相减时高位有效数字被抵消，此前的输入误差可能因此支配结果。
- **[条件数](module_02_ZH.html#conditioning) · condition number**　衡量指定问题可能将输入扰动放大多少的量。
- **后向误差 · backward error**　使计算结果成为精确解所需的数据扰动的大小，通常在允许的扰动中取最小值。

## 方程与逼近 {#methods}

- **[有根区间](module_03_ZH.html#bisection) · bracket**　这里指连续标量函数在两端异号的区间。
- **单根 · simple root**　可微函数的一个零点，且该点处导数不为零。
- **[主元](module_04_ZH.html#pivoting) · pivot**　消去某列下方元素时用作除数的系数。
- **残差 · residual**　将候选值代回方程后的不匹配量，例如线性方程组中的 $b-A\hat x$。
- **[插值函数](module_05_ZH.html#interpolation) · interpolant**　在每个采样节点都与指定数据相符的函数。
- **首一多项式 · monic polynomial**　首项系数为 1 的多项式。

## 离散化 {#discrete}

- **[数值求积](module_06_ZH.html#quadrature) · quadrature**　利用函数值的加权和近似积分。
- **截断误差 · truncation error**　用有限近似代替数学运算所产生的误差，即使运算精确也存在。
- **[局部误差](module_07_ZH.html#euler) · local error**　这里指从精确值出发走一个时间步产生的偏差。
- **全局误差 · global error**　经历多次时间步进后，数值状态与精确状态之间的偏差。
- **刚性 · stiffness**　快速模态迫使显式方法使用远小于仅跟踪慢运动所需步长的现象。
- **[相容性](module_08_ZH.html#convergence) · consistency**　对光滑精确解，网格细化时差分方程对原微分方程的逼近越来越准确。
- **放大因子 · amplification factor**　一次数值更新作用于给定模态的乘子。
