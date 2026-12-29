---
title: 常见错误
lead: 将候选解代入原方程和给定条件，并核对它声称适用的区间。
---

## 求解与衔接 {#solving}

### 除以可能为零的量 {#division}

将 $u'=u(1-u)$ 两边除以 $u(1-u)$ 会丢掉两个常值解。如果初值为 $u(0)=1$，答案恰好是其中之一。先列出[平衡解](module_01_ZH.html#separation)。

### 开关切换后将状态清零 {#switch}

[加热器](module_02_ZH.html#forcing)关闭时，输入变为零，温度在切换瞬间仍是关闭前的数值。下一段应以这个温度为初值，从关闭时刻重新计算经过的时间。

### 重复使用同一个指数函数 {#roots}

对 $x''+4x'+4x=0$，两个 $e^{-2t}$ 的常数倍合并后仍只有一个自由系数。应使用 $te^{-2t}$ 作为[第二个解](module_03_ZH.html#damping)。

## 稳定性与边界 {#stability}

### 对矩阵逐项取指数 {#matrix}

零矩阵的[矩阵指数](module_04_ZH.html#exponential)是单位矩阵，逐项取指数则得到全为 1 的矩阵。检验 $e^{At}$ 的候选表达式 $M(t)$ 时，应核对 $M(0)=I$ 和 $M'(t)=AM(t)$。

### 一看到零特征值就判为不稳定 {#zero}

对于 $x'=-x^3$，原点有吸引性，但右端在原点的导数为零。用[相线](module_05_ZH.html#linearisation)检查两侧的符号。

### 只数条件个数，忽略相容性 {#boundary}

对于 $u''+u=0$、$u(0)=0$，所有解都满足 $u(\pi)=0$。若另一端指定为 1，则无解。指定为零时，振幅仍可任取。参见[边值问题](module_06_ZH.html#eigenvalues)。

## 场 {#fields}

### 热方程指数的符号写反 {#growth}

正弦函数取正值处，二阶导数为负。因此在 $u_t=\kappa u_{xx}$ 下，振幅按 $e^{-\kappa k^2 t}$ 衰减。拟合完整级数前先检查[单个模态](module_07_ZH.html#separation)。

### 遗漏初速度 {#velocity}

$u=0$ 和 $u=\sin x\sin t$ 都满足 $u_{tt}=u_{xx}$，在 0 和 $\pi$ 两端固定，且初位移为零。它们的[初速度](module_08_ZH.html#standing)不同。只有一张弦的照片，无法确定它未来的全部运动。
