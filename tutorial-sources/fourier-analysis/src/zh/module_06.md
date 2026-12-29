---
title: 卷积与傅里叶反演
part: 3
minutes: 115
needs: 模块 4、5，富比尼定理与收敛定理
lead: 在反演积分中加入高斯因子，保证积分交换合法，再让它消失，恢复信号及其能量。
goals:
  - 用绝对积分估计证明卷积定理
  - 在明确的可积性条件下证明连续点处的反演公式
  - 由普朗歇尔恒等式把变换延拓到平方可积输入
---

## 实直线上的卷积 {#convolution}

传感器可能按照响应函数 $g$ 对邻近数值取加权平均。当各个位置使用同一响应时，$x$ 处的读数自然写成卷积。实直线上始终使用普通长度。

::: theorem 卷积定理
若 $f,g\in L^1(\R)$，则积分 $(f*g)(x)=\int_\R f(x-y)g(y)\,\dd y$ 几乎处处绝对收敛。它给出一个可积函数，满足
$$
\norm{f*g}_1\le\norm f_1\norm g_1,\qquad
\widehat{f*g}(\xi)=\widehat f(\xi)\widehat g(\xi).
$$
:::

::: proof
作乘积积分时，为 $f,g$ 选取博雷尔可测的代表元，使 $(x,y)\mapsto f(x-y)g(y)$ 乘积可测。为说明可以这样做，按模块 5 构造区间阶梯逼近，使 $L^1$ 误差小于 $2^{-2n}$。逐点误差大于 $2^{-n}$ 的集合测度至多为 $2^{-n}$。由第一博雷尔–坎泰利引理，阶梯函数几乎处处收敛于原函数。在收敛处取极限，其余处取零，由柯西准则所得函数博雷尔可测。固定任意 $x$ 后，反射与平移都保持零测集，因此代表元的选取不影响对 $y$ 的卷积积分。

对被积函数的绝对值关于 $(x,y)$ 积分。用托内利定理并令 $u=x-y$，得到
$$
\int_\R\int_\R\abs{f(x-y)}\abs{g(y)}\,\dd x\,\dd y
=\norm f_1\norm g_1<\infty .
$$
这证明了几乎处处存在性和范数估计。变换中附加的指数因子模为一，因此富比尼定理允许同样的交换。令 $x=u+y$，指数因子分解为 $e^{-i\xi u}e^{-i\xi y}$，两部分可以分别积分。
:::

取 $p=\mathbf 1_{[-1/2,1/2]}$。$(p*p)(x)$ 等于中心分别为 $0,x$ 的两个单位区间重叠的长度。因此三角形函数 $h(x)=\max(1-\abs x,0)$ 的变换为 $\operatorname{sinc}^2(\xi/2)$。这次频谱可积，因为包络按 $1/\xi^2$ 衰减。

## 可以交换次序的反演积分 {#regularise}

如果把 $\widehat f$ 的定义直接代入猜测的反演积分，立刻交换积分次序，相应的绝对积分会含有 $\int_\R1\,\dd\xi$。对非零的 $L^1$ 输入，它发散。可在推导中先插入因子 $e^{-s^2\xi^2/2}$，其中 $s>0$。定义
$$
I_s(x)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{-s^2\xi^2/2}e^{i\xi x}\,\dd\xi.
$$
现在二重绝对积分有上界，即 $\norm f_1$ 乘以高斯积分再除以 $2\pi$。交换积分后，由模块 5 的高斯计算及偶性得
$$
\begin{aligned}
I_s(x)&=\int_\R f(y)
\left[\frac1{2\pi}\int_\R e^{-s^2\xi^2/2}e^{i\xi(x-y)}\,\dd\xi\right]\dd y\\
&=\int_\R f(y)g_s(x-y)\,\dd y=(f*g_s)(x),\\
g_s(u)&=\frac1{s\sqrt{2\pi}}e^{-u^2/(2s^2)} .
\end{aligned}
$$
内层积分是直接算出的。若在此调用尚待证明的反演定理，就会造成循环论证。

## 恢复一个点值 {#inversion}

::: theorem 傅里叶反演
若 $f,\widehat f\in L^1(\R)$ 且 $f$ 在 $x$ 处连续，则
$$
f(x)=\frac1{2\pi}\int_\R\widehat f(\xi)e^{i\xi x}\,\dd\xi .
$$
:::

::: proof
在频率一侧，以 $\abs{\widehat f}$ 为控制函数，由控制收敛定理，$s\downarrow0$ 时 $I_s(x)$ 的极限就是上式右端。在空间一侧，利用 $\int g_s=1$ 减去 $f(x)$。由连续性选 $\delta>0$，使 $\abs u<\delta$ 时 $\abs{f(x-u)-f(x)}<\varepsilon$。近处贡献至多为 $\varepsilon$，远处贡献至多为
$$
\norm f_1 g_s(\delta)+\abs{f(x)}\int_{\abs v\ge\delta/s}g_1(v)\,\dd v.
$$
两项都趋于零。固定正距离处的高斯指数衰减比 $1/s$ 增长更快，而积分是可积函数的尾部。因此 $I_s(x)\to f(x)$。
:::

对 $h$ 在零点应用反演。因 $h(0)=1$，令 $v=\xi/2$，就得到精确积分 $\int_\R\operatorname{sinc}^2(v)\,\dd v=\pi$。

## 不假设频谱绝对可积，仍可恢复能量 {#plancherel}

先取实直线上的 $f\in L^1\cap L^2$。一个有用事实是平移在 $L^2$ 中连续。对区间示性函数，平移前后之差的范数平方是对称差的测度，平移 $u$ 时至多为 $2\abs u$。先截去实直线两端，再用模块 4 的方法以有限区间阶梯函数在 $L^2$ 中逼近 $f$。平移保持范数，所以两次逼近的误差之和至多为原误差的两倍。这就证明了 $\norm{f(\cdot-u)-f}_2\to0$。

在卷积内对概率密度 $g_1(v)$ 使用柯西–施瓦茨不等式，再用托内利定理积分，得到
$$
\norm{I_s-f}_2^2
\le\int_\R g_1(v)\norm{f(\cdot-sv)-f}_2^2\,\dd v\to0.
$$
内部的范数平方至多为 $4\norm f_2^2$，因此可以使用控制收敛定理。

::: theorem 普朗歇尔恒等式
对 $f\in L^1\cap L^2$，通常定义的变换属于 $L^2$，且有
$$
\norm f_2^2=\frac1{2\pi}\norm{\widehat f}_2^2.
$$
:::

::: proof
将 $I_s(x)\overline{f(x)}$ 对 $x$ 积分。由于 $\widehat f$ 有界、$f$ 可积且高斯因子可积，频率表示允许使用富比尼定理。关于 $x$ 的内层积分等于 $\overline{\widehat f(\xi)}$，故
$$
\langle I_s,f\rangle=\frac1{2\pi}\int_\R\abs{\widehat f(\xi)}^2e^{-s^2\xi^2/2}\,\dd\xi .
$$
沿着 $s=1/n$，由柯西–施瓦茨不等式及刚证明的范数收敛，左端趋于 $\norm f_2^2$。由单调收敛定理，右端增至 $(2\pi)^{-1}\norm{\widehat f}_2^2$，从而也证明了有限性。
:::

对任意 $f\in L^2$，截断为 $f_n=f\mathbf 1_{[-n,n]}$。由柯西–施瓦茨不等式，每个 $f_n$ 可积。普朗歇尔恒等式使 $\widehat f_n$ 成为完备空间 $L^2$ 中的柯西列。定义 $\widehat f$ 为它的范数极限。对差使用同一恒等式，说明任何来自 $L^1\cap L^2$ 的逼近序列都给出相同极限。由连续性，延拓后仍满足恒等式。所得结果是函数等价类，原来的积分甚至可能在任何频率处都不绝对收敛。

::: compute 尾部衰减缓慢的反演积分
在频率 $B$ 处截断三角形函数的频谱，估计其中心值。由于非零处 $\operatorname{sinc}^2(\xi/2)\le4/\xi^2$，遗漏部分至多为 $4/(\pi B)$。该界只涉及尾部。
```python
from math import fsum, pi, sin

for cutoff in (4, 16, 64, 256):
    count = 100*cutoff
    step = cutoff/count
    grid = ((j+0.5)*step for j in range(count))
    value = step/pi * fsum((sin(x/2)/(x/2))**2 for x in grid)
    print(cutoff, f"{value:.6f}", f"{4/(pi*cutoff):.6f}")
```
```output
4 0.856122 0.318310
16 0.960626 0.079577
64 0.989912 0.019894
256 0.997523 0.004974
```
被积函数为偶函数，因此只计算正频率部分并将贡献加倍。
:::

## 练习 {#exercises}

:::: exercise 归一化检查 {#ex-6-1} ★
对 $e^{-a\abs x}$ 在零点使用反演，其中 $a>0$，求 $\int_\R(a^2+\xi^2)^{-1}\,\dd\xi$。
::: solution
模块 5 给出可积的变换 $2a/(a^2+\xi^2)$。由反演得 $1=(a/\pi)\int_\R(a^2+\xi^2)^{-1}\,\dd\xi$，故积分为 $\pi/a$。
```check
bpos = symbols('bpos', positive=True)
same(integrate(1/(bpos**2+x**2),(x,-oo,oo)),pi/bpos)
```
:::
::::

:::: exercise 连续模糊两次 {#ex-6-2} ★★
证明当 $s,t>0$ 时，$g_s*g_t=g_{\sqrt{s^2+t^2}}$。为什么等式在每一点都成立？
::: solution nocheck
两个变换的乘积为 $e^{-(s^2+t^2)\xi^2/2}$，正是所求密度的变换。三个频谱都可积。把平移后的 $g_s$ 用其最大值控制，再乘可积的 $g_t$，由控制收敛可知卷积连续。故反演给出处处相等。
:::
::::

:::: exercise 有界频率窗口 {#ex-6-3} ★★★
设 $H\in L^2(\R)$ 支撑于 $[-B,B]$，其中 $B>0$。令 $u(x)=(2\pi)^{-1}\int_{-B}^B H(\xi)e^{ix\xi}\,\dd\xi$。证明 $u$ 连续且 $\norm u_2^2=(2\pi)^{-1}\norm H_2^2$。
::: solution nocheck
由柯西–施瓦茨不等式，$\norm H_1\le\sqrt{2B}\norm H_2$。由模块 5，$u(x)=\widehat H(-x)/(2\pi)$ 连续。反射保持范数平方。对 $H$ 使用普朗歇尔恒等式，再除以 $(2\pi)^2$ 即得结论。
:::
::::

## 自测 {#quiz}

```quiz
? 正则化反演中为什么可以交换积分？
- [ ] 原脉冲连续。
- [x] 高斯因子使二重绝对积分有限。
- [ ] 指数函数积分总是零。
> 复指数相位因子的模为一，衰减来自高斯因子。

? 按本课约定，哪个恒等式成立？
- [x] $\widehat{f*g}=\widehat f\,\widehat g$
- [ ] $\widehat{f*g}=2\pi\widehat f\,\widehat g$
- [ ] $\widehat{f*g}=\widehat f+\widehat g$
> 这里的卷积采用实直线上的普通长度。

? 本课如何定义一般平方可积输入的变换？
- [ ] 在每个频率上计算绝对收敛的积分。
- [ ] 只对整数频率求和。
- [x] 取平方可积范数下的极限。
> 对差应用恒等式可知极限与逼近方式无关。
```
