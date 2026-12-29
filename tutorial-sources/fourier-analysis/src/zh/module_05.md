---
title: 实直线上的傅里叶变换
part: 3
minutes: 90
needs: 模块 1、3，反常积分与控制收敛
lead: 让周期增大，追踪频率间隔，从而理解连续频谱为什么采用不同的归一化。
goals:
  - 说明角频率约定并推导间距因子
  - 证明可积函数的变换连续并在无穷远处衰减
  - 计算矩形脉冲与高斯函数的变换
---

## 从频率网格到密度 {#convention}

考虑一个支撑在 $(-T/2,T/2)$ 内的脉冲。让它每隔 $T$ 个单位重复一次。在模块 1 的公式中令 $x=2\pi t/T$，得角频率 $\xi_k=2\pi k/T$ 和系数
$$
c_k^{(T)}=\frac1T\int_{-T/2}^{T/2} f(t)e^{-i\xi_k t}\,\dd t
=\frac{\Delta\xi}{2\pi}\widehat f(\xi_k),\qquad
\Delta\xi=\frac{2\pi}{T}.
$$
这里去掉 $1/T$ 后的积分针对原来的单个脉冲，是以下变换在某个频率上的取值。

::: definition 角频率形式的傅里叶变换
设 $f\in L^1(\R)$，即 $\norm f_1=\int_\R\abs{f(t)}\,\dd t<\infty$，定义
$$
\widehat f(\xi)=\int_\R f(t)e^{-i\xi t}\,\dd t,\qquad \xi\in\R .
$$
实直线上使用普通长度。若频率按每单位的周数计量，则把 $\xi$ 换成 $2\pi\nu$。
:::

固定 $B>0$。一旦知道变换连续，当 $T$ 增大时，对 $\abs{\xi_k}\le B$ 求和的合成式就是 $(2\pi)^{-1}\int_{-B}^B\widehat f(\xi)e^{i\xi t}\,\dd\xi$ 的黎曼和。这解释了反演公式中的因子。让 $B\to\infty$ 并恢复原函数，还要在模块 6 中另作论证。

## 绝对可积性带来什么 {#decay}

由三角不等式即得 $\abs{\widehat f(\xi)}\le\norm f_1$。更一般地有 $\norm{\widehat f-\widehat g}_\infty\le\norm{f-g}_1$。为证明连续性，将频率 $\xi+h$ 和 $\xi$ 处的两个积分相减，得到
$$
\abs{\widehat f(\xi+h)-\widehat f(\xi)}
\le\int_\R\abs{f(t)}\abs{e^{-iht}-1}\,\dd t.
$$
右侧与 $\xi$ 无关，由控制收敛定理，以 $2\abs f$ 为控制函数，该积分趋于零。因此变换一致连续。

::: theorem 黎曼–勒贝格引理
若 $f\in L^1(\R)$，则当 $\abs\xi\to\infty$ 时有 $\widehat f(\xi)\to0$。
:::

::: proof
对有界区间的示性函数，非零频率处的变换为 $(e^{-i\xi a}-e^{-i\xi b})/(i\xi)$，模至多为 $2/\abs\xi$。区间示性函数的有限线性组合也满足结论。这样的阶梯函数可以在 $L^1$ 中逼近 $f$。先舍去绝对收敛积分的两端尾部，再截断过大的函数值并舍入到有限网格。对有界区间内所得的各个可测集，像模块 4 那样用有限个区间的并逼近。这次对称差的测度恰是示性函数间的 $L^1$ 误差。

选阶梯函数 $s$ 使 $\norm{f-s}_1<\varepsilon$。当 $\abs\xi$ 充分大时 $\abs{\widehat s(\xi)}<\varepsilon$，由上面的统一估计即得 $\abs{\widehat f(\xi)}<2\varepsilon$。
:::

## 矩形脉冲及其零点 {#pulse}

记 $v\ne0$ 时 $\operatorname{sinc}(v)=\sin(v)/v$，并令 $\operatorname{sinc}(0)=1$。这里自变量以弧度计。对 $a>0$，取 $p_a=\mathbf 1_{[-a,a]}$，由区间公式得
$$
\widehat p_a(\xi)=2a\operatorname{sinc}(a\xi).
$$
零频处的值等于脉冲面积，第一个正零点为 $\pi/a$。宽度加倍使零频处的谱高加倍，同时使到第一个零点的距离减半。一般地，若 $b\ne0$，换元可得
$$
\widehat{f(b\,\cdot)}(\xi)=\frac1{\abs b}\widehat f(\xi/b),\qquad
\widehat{f(\cdot-a)}(\xi)=e^{-ia\xi}\widehat f(\xi).
$$
趋于零并不保证频谱绝对可积。对矩形脉冲，当 $j\ge1$ 时，$\abs{\sin v}/v$ 在 $[j\pi,(j+1)\pi]$ 上的积分至少是 $2/((j+1)\pi)$。求和即知发散。

## 用微分方程确定变换 {#gaussian}

有两种有用的操作。若 $t f(t)$ 与 $f(t)$ 可积，则由 $\abs{(e^{-iht}-1)/h}\le\abs t$ 及控制收敛得 $(\widehat f)'(\xi)=-i\widehat{t f}(\xi)$。若 $f$ 为 $C^1$ 函数，$f,f'\in L^1$ 且 $f$ 在实直线两端趋于零，则分部积分给出 $\widehat{f'}(\xi)=i\xi\widehat f(\xi)$。现在把两者用于 $g(t)=e^{-t^2/2}$。

由 $g'=-tg$，其变换 $G$ 满足 $G'=i\widehat{g'}=-\xi G$。所以 $G(\xi)=G(0)e^{-\xi^2/2}$。为确定 $G(0)$，把积分平方，利用非负性合并成二重积分，再换成极坐标，
$$
G(0)^2=\int_{\R^2}e^{-(x^2+y^2)/2}\,\dd x\,\dd y
=2\pi\int_0^\infty e^{-r^2/2}r\,\dd r=2\pi.
$$
取正根。利用缩放公式可知，宽度为 $s>0$ 的高斯密度 $g_s(t)=e^{-t^2/(2s^2)}/(s\sqrt{2\pi})$ 的变换为 $e^{-s^2\xi^2/2}$。下面将用这对函数证明反演。

::: compute 区分截断误差与求积误差
在 $\xi=2$ 处近似计算标准高斯密度的变换。先固定较短窗口，加密网格，再扩大窗口。
```python
from math import pi, exp, sqrt, cos, fsum

def estimate(radius, count):
    step = 2*radius/count
    grid = (-radius+(j+0.5)*step for j in range(count))
    return step*fsum(exp(-t*t/2)*cos(2*t) for t in grid)/sqrt(2*pi)

for radius, count in ((2, 16), (2, 512), (4, 512), (8, 1024)):
    value = estimate(radius, count)
    print(radius, count, f"{value:.8f}", f"{abs(value-exp(-2)):.8f}")
```
```output
2 16 0.13593422 0.00059894
2 512 0.13673005 0.00139476
4 512 0.13536685 0.00003157
8 1024 0.13533528 0.00000000
```
半径为二时，加密网格反而使观测误差增大。原来粗网格上的求积误差恰好抵消了一部分截断误差。扩大窗口后，这种影响就变小了。由于虚部为奇函数，这里只需计算余弦积分。
:::

## 练习 {#exercises}

:::: exercise 频率平移 {#ex-5-1} ★
设 $f$ 可积，求 $e^{i\omega t}f(t)$ 与 $\cos(\omega t)f(t)$ 的变换。
::: solution nocheck
合并指数项得到 $\widehat f(\xi-\omega)$。将余弦写成两个指数项之和，得到 $[\widehat f(\xi-\omega)+\widehat f(\xi+\omega)]/2$。
:::
::::

:::: exercise 两条半轴 {#ex-5-2} ★★
设 $a>0$，求 $e^{-a\abs t}$ 的变换，并与矩形脉冲的衰减比较。
::: solution
把负半轴反射后，两个积分分别为 $1/(a+i\xi)$ 和 $1/(a-i\xi)$。相加为 $2a/(a^2+\xi^2)$，按频率平方的倒数衰减且绝对可积。矩形脉冲频谱的包络按频率倒数衰减，变换并不绝对可积。
```check
same(1/(a+I*x)+1/(a-I*x),2*a/(a**2+x**2))
same(integrate(2/(1+x**2),(x,-oo,oo)),2*pi)
```
:::
::::

:::: exercise 由变换恢复高斯矩 {#ex-5-3} ★★★
利用零频处的二阶导数证明 $\int_\R t^2g_s(t)\,\dd t=s^2$，并说明为什么能求两次导数。
::: solution
任意固定多项式乘高斯函数都绝对可积，因为在无穷远处该多项式的模可以用 $e^{t^2/(4s^2)}$ 的常数倍控制。两次应用求导公式得到 $\widehat g_s''(0)=-\int t^2g_s(t)\,\dd t$。对 $e^{-s^2\xi^2/2}$ 求两次导数并令频率为零，得 $-s^2$。
```check
same(diff(exp(-s**2*x**2/2),x,2).subs(x,0),-s**2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 采用角频率时，周期为 $T$ 对应的频率间距是多少？
- [ ] $1/T$
- [ ] $T/(2\pi)$
- [x] $2\pi/T$
> 每完成一圈，相位变化 $2\pi$。

? $\widehat f(0)$ 测量什么？
- [x] $f$ 在实直线上的积分
- [ ] 函数值 $f(0)$
- [ ] $f$ 的范数平方
> 零频处指数项恒等于一。

? 以下哪个结论对所有绝对可积的输入都成立？
- [ ] 变换绝对可积。
- [x] 变换一致连续且在无穷远处趋于零。
- [ ] 变换总是非负。
> 矩形脉冲说明衰减不一定保证可积性。
```
