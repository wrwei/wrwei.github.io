---
title: 常见错误
lead: 在使用某条规则前，先用这些例子检验它的适用范围。
---

## 函数与分支 {#functions}

### 仅凭正切值确定方向 {#quadrant}

点 $1+i$ 与 $-1-i$ 的比值 $y/x$ 相同，但它们的[辐角](module_01_ZH.html#polar)按 $2\pi$ 取模后相差 $\pi$。要检查象限，并单独处理 $x=0$。

### 以为对数总能撤销指数运算 {#log}

尽管在[主分支](module_02_ZH.html#branches)上有 $e^{\operatorname{Log}z}=z$，但 $\operatorname{Log}(e^{2\pi i})=0$。对数从无穷多种可能的虚部中选择一个。

### 只检验水平与竖直增量 {#directions}

[模块 3](module_03_ZH.html#ex-3-3) 的例子沿坐标轴的差商为零，沿对角线却非零。要么证明完整的极限，要么检查柯西–黎曼判据要求的正则性假设。

## 围道与级数 {#integration}

### 漏掉微分因子 {#differential}

在 $z=e^{it}$ 上有 $dz=ie^{it}\,dt$。漏掉此因子就会把 [$1/z$ 的积分](module_04_ZH.html#definition)误算成 $\int_0^{2\pi}e^{-it}\,dt$，从而误以为积分为零。

### 只检验路径上的全纯性 {#interior}

函数 $1/z$ 在单位圆周附近全纯，但在圆心处有奇点。要由[柯西积分定理](module_05_ZH.html#theorem)得出零积分，须检查整个内部，或者把孔洞的边界也计入。

### 忘记阶乘 {#factorial}

计算 $f(z)/(z-a)^3$ 的积分时，若分子 $f$ 全纯，$a$ 在正向简单闭围道内，且满足[积分公式的条件](module_05_ZH.html#derivatives)，则积分是 $2\pi i f''(a)/2!$。先将指数减一，再取阶乘。

### 用远处的展开求局部留数 {#local}

对 $1/(z-2)$，[外层展开式](module_06_ZH.html#laurent)中 $1/z$ 的系数为一。函数在零点全纯，局部展开没有负幂项。先说明圆环域。

### 混淆极点阶数与留数 {#order}

在零点处 $1/z^2$ 有二阶极点，留数却为零。加上 $7/z$ 后，[留数](module_07_ZH.html#residue)变成七，阶数保持不变。

### 不经估计就丢掉圆弧 {#arc}

在半径为 $R$ 的半圆弧上，$1/R$ 量级的上界可能只能保证积分有界。对于 $1/z$，从 $R$ 到 $-R$ 的上半圆弧对任意 $R$ 都贡献 $i\pi$。对照[二次分母](module_08_ZH.html#semicircle)的例子，那里弧积分才趋于零。
