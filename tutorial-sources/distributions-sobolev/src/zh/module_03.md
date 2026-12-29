---
title: 磨光核与逼近
part: 2
minutes: 85
needs: 模块 1、2，富比尼定理与控制收敛
lead: 把广义函数变成局部的光滑读数。对普通密度，可以明确指出传感器缩小时哪些误差趋于零。
goals:
  - 在远离边界的区域磨光广义函数
  - 证明有限指数积分范数下的逼近
  - 在几乎处处相等的意义下恢复局部可积函数
---

## 移动光滑窗口 {#mollifier}

把模块 1 的径向凸起函数按积分归一化，得到偶的非负检验函数 $\rho$，支撑在 $\R^d$ 的闭单位球内，积分为一。对 $\varepsilon>0$ 定义**磨光核**
$$
\rho_\varepsilon(z)=\varepsilon^{-d}\rho(z/\varepsilon).
$$
这个幂次补偿体积的变化。对到 $\Omega$ 外部距离大于 $\varepsilon$ 的 $x\in\Omega$，令
$$
T_\varepsilon(x)=\langle T,\rho_\varepsilon(x-\cdot)\rangle .
$$
对密度，这就是卷积 $f*\rho_\varepsilon$。对 $\delta_c$，读数就是凸起函数 $\rho_\varepsilon(x-c)$。在边界附近窗口可能伸出 $\Omega$，必须先决定怎样延拓才能在那里取值。

::: theorem 求导与磨光可交换
只要窗口严格落在定义域内部，读数就是光滑的，且有 $\partial_iT_\varepsilon=(\partial_i T)_\varepsilon$。
:::

::: proof
在一个容许中心周围取足够小的闭球，所有平移检验函数的支撑都包含在 $\Omega$ 内的同一个紧集中。$\rho_\varepsilon(x-y)$ 关于 $x_i$ 的差商对 $y$ 一致收敛到相应偏导数。由紧集上的泰勒定理，即使先对 $y$ 作广义函数估计中所需的任一阶求导，结论仍然成立。因此求导可以移入尖括号。又因 $\partial_{x_i}\rho_\varepsilon(x-y)=-\partial_{y_i}\rho_\varepsilon(x-y)$，结果恰为磨光后的导数。反复应用即可得到光滑性。
:::

固定检验函数 $\phi$，取足够小的 $\varepsilon$，使以其支撑内各点为中心的窗口都完全位于定义域内。由偶性得
$$
\int T_\varepsilon(x)\phi(x)\,\dd x
=\langle T,\phi*\rho_\varepsilon\rangle .
$$
为说明交换的合理性，在包含 $\phi$ 支撑的长方体中用黎曼和逼近 $\phi(x)\rho_\varepsilon(x-y)$ 对 $x$ 的积分，略去为零的项。由紧长方体上的一致连续性，这些和及其所需各阶 $y$ 导数一致收敛，且支撑都在 $\Omega$ 内同一个紧邻域中。应用广义函数估计即可取极限。

对任意检验函数导数 $g=D^\alpha\phi$，平均所造成的变化不超过 $\sup_{x,\abs z\le\varepsilon}\abs{g(x-z)-g(x)}\to0$。半径足够小时，所有支撑都在同一个紧邻域内。因此上式读数趋于 $\langle T,\phi\rangle$。虽然容许中心依赖于 $\varepsilon$，在每个固定紧区域上这个论证仍然有效。

## 对密度能得到什么更强的结果？ {#lp}

设 $f\in L^p(\R^d)$，其中 $1\le p<\infty$。平移满足 $h\to0$ 时 $\norm{f(\cdot-h)-f}_p\to0$。对有界长方体的示性函数，范数的 $p$ 次方等于它与平移长方体的对称差体积。只有各面附近的薄层有贡献。对有限线性组合用三角不等式即可。

这类组合是稠密的。利用 $\abs f^p$ 可积性，舍去空间尾部和绝对值过大的部分。把有限长方体中剩余的有界函数值舍入到细网格。由勒贝格外测度的定义，长方体内所得的每个可测水平集都可用可数个开长方体覆盖，总体积任意接近该集合的测度。只保留有限个长方体的并，遗漏的体积可任意小。由容斥原理，并集的示性函数是长方体示性函数的有限组合。平移保持范数，故用这样的逼近 $s$ 作平移估计，至多增加 $2\norm{f-s}_p$ 的误差。

取 $f$ 的博雷尔代表元，保证 $(x,z)\mapsto f(x-\varepsilon z)$ 联合可测。具体地，选取上述长方体逼近，使 $\sum_n\norm{s_n-f}_p^p<\infty$。由托内利定理，$\sum_n\abs{s_n(x)-f(x)}^p<\infty$ 几乎处处成立。取 $s_n$ 的极限，在不存在有限极限处赋值为零，就得到与 $f$ 几乎处处相等的博雷尔函数。

对概率权重 $\rho(z)\,\dd z$，利用 $\abs{\cdot}^p$ 的凸性应用詹森不等式。再对 $x$ 积分并使用托内利定理，得到
$$
\norm{f*\rho_\varepsilon-f}_p^p
\le\int\rho(z)\norm{f(\cdot-\varepsilon z)-f}_p^p\,\dd z\to0.
$$
由上界 $(2\norm f_p)^p\rho(z)$ 可用控制收敛定理。对 $\Omega$ 上局部属于 $L^p$ 的数据，固定紧集 $K$，在 $\Omega$ 内选稍大的紧邻域，把邻域外的 $f$ 截为零并作零延拓。在 $K$ 上，小窗口仍给出原读数，故在 $L^p(K)$ 中收敛。

## 读数何时能确定函数？ {#unique}

若局部可积的 $f,g$ 定义相同的广义函数，则在所有有定义的地方都有 $(f-g)*\rho_\varepsilon=0$。取局部 $L^1$ 极限可得在每个紧子集上 $f=g$ 几乎处处成立。定义域可以由其内部可数个闭球覆盖，故在整个定义域上也几乎处处相等。这就证明了广义函数一旦有密度，其密度便在几乎处处意义下唯一。

::: compute 观察过渡层
对阶跃 $H_0$，当 $\abs t\le1$ 时，在 $\varepsilon t$ 处的磨光值是 $\int_{-1}^t\rho(z)\,\dd z$。用中点分箱逼近该累积积分。输出半径、跳跃点处的磨光值以及整条实直线上的 $L^1$ 和 $L^2$ 误差。只有过渡层有贡献。
```python
from math import exp, fsum, sqrt

m = 4000
z = [-1+(2*i+1)/m for i in range(m)]
w = [exp(-1/(1-t*t)) for t in z]
total, acc, errors = fsum(w), 0, []
for t, a in zip(z, w):
    errors.append(abs((acc+a/2)/total - int(t > 0)))
    acc += a
for eps in (1, 0.5, 0.25, 0.125):
    dx = 2*eps/m
    print(eps, *(f"{x:.6f}" for x in
          (fsum(w[:m//2])/total, dx*fsum(errors),
           sqrt(dx*fsum(a*a for a in errors)))))
```
```output
1 0.500000 0.334454 0.325143
0.5 0.500000 0.167227 0.229911
0.25 0.500000 0.083614 0.162572
0.125 0.500000 0.041807 0.114955
```
中心始终为二分之一。单调过渡曲线在两侧与目标值之差均不超过二分之一，而由连续性可知，在正长度的区间内误差能任意接近二分之一。因此对任何半径，误差的本质上确界都恰好为二分之一。另一方面，代换 $x=\varepsilon t$ 表明，对任意 $1\le p<\infty$，$L^p$ 误差为单位半径时误差的 $\varepsilon^{1/p}$ 倍。阶跃本身在实直线上仅局部可积，但误差具有紧支撑。
:::

## 练习 {#exercises}

:::: exercise 二次函数的读数 {#ex-3-1} ★
在 $\R$ 上取 $f(x)=x^2$，用二阶矩 $\mu_2=\int z^2\rho(z)\,\dd z$ 计算 $f*\rho_\varepsilon$。
::: solution
展开 $(x-\varepsilon z)^2$。奇次项积分为零，得到 $x^2+\varepsilon^2\mu_2$。
```check
same(((x-t*z)**2+(x+t*z)**2)/2,x**2+t**2*z**2)
```
:::
::::

:::: exercise 收缩的导数 {#ex-3-2} ★★
在实直线上求 $\norm{\rho_\varepsilon'}_1$。磨光的点质量集中时它保持有界吗？
::: solution nocheck
导数为 $\varepsilon^{-2}\rho'(x/\varepsilon)$。换元得 $\varepsilon^{-1}\norm{\rho'}_1$，由于单位凸起函数不是常值函数，结果无界。根据模块 2，广义函数收敛仍然成立。
:::
::::

:::: exercise 检验函数的稠密性 {#ex-3-3} ★★★
证明当 $1\le p<\infty$ 时 $C_c^\infty(0,1)$ 在 $L^p(0,1)$ 中稠密。为什么先截断再磨光？
::: solution nocheck
保留 $[h,1-h]$ 上的值，在实直线其余部分取零。由控制收敛定理，舍弃部分的范数趋于零。固定 $h$ 后取足够小的 $\varepsilon<h/2$ 磨光，使误差满足剩余要求。所得支撑仍在 $(0,1)$ 内。仅对零延拓作磨光可能让非零值延伸至端点附近。
:::
::::

## 自测 {#quiz}

```quiz
? 为何使用因子 $\varepsilon^{-d}$？
- [ ] 保持峰高
- [x] 保持积分
- [ ] 保持半径
> 体积按其倒数缩放。

? 在定义域内部，磨光和求导有什么关系？
- [ ] 所有导数都变为零。
- [ ] 导数变号。
- [x] 在窗口放得下的地方可以交换。
> 两个负号相消。

? 两个正则广义函数相等能推出关于密度的什么结论？
- [x] 几乎处处相等
- [ ] 处处相等
- [ ] 连续
> 磨光在局部积分范数下恢复密度。
```
