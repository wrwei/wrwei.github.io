---
title: 空间曲线的标架
part: 1
minutes: 75
needs: 弧长、点积与叉积
lead: 螺距非零的圆柱螺旋线的弯曲速率恒定，却不包含在任何平面内。跟踪三个相互垂直的箭头，测量弯曲所在的平面如何转动。
goals:
  - 在曲率为正处构造弗雷内标架
  - 从正交性推导标架方程
  - 计算螺旋线的曲率与挠率
---

## 一点处的三个方向 {#frame}

设 $\gamma$ 为 $\mathbb R^3$ 中的正则 $C^3$ 曲线。暂以弧长 $s$ 为参数，撇号表示对 $s$ 求导。和平面情形一样，$T=\gamma'$ 是单位向量，且 $T'\perp T$。现在垂直于 $T$ 的法平面里有无穷多个方向。当 $\kappa=\|T'\|>0$ 时，转弯本身选出了一个方向。

$$
N=\frac{T'}{\kappa},\qquad B=T\times N.
$$

单位切向量 $T$、**主法向量** $N$、**副法向量** $B$ 组成右手弗雷内标架。过该点由 $T,N$ 张成的平面是**密切平面**。二阶近似为

$$
\gamma(s+h)=\gamma(s)+hT+\tfrac12h^2\kappa N+o(h^2).
$$

这解释了密切平面为什么能反映弯曲。在直线段上 $\kappa=0$，定义无法选出 $N$。下文在曲率严格为正的区间上讨论。

## 对标准正交标架求导 {#equations}

定义**挠率**为 $\tau=-B'\cdot N$。由于 $B$ 是单位向量，有 $B'\perp B$。对 $B\cdot T=0$ 求导得到 $B'\cdot T=-B\cdot\kappa N=0$，故 $B'=-\tau N$。对两个点积 $N\cdot T$ 和 $N\cdot B$ 求导就得到 $N'$ 的其余系数。由 $N\cdot N=1$ 可知，$N'$ 沿 $N$ 的分量为零。这样得到弗雷内–塞雷公式。

$$
\begin{aligned}
T'&=\kappa N,\\
N'&=-\kappa T+\tau B,\\
B'&=-\tau N.
\end{aligned}
$$

::: theorem 平面曲线的判据
在曲率为正的区间上，曲线包含于一个固定平面当且仅当 $\tau$ 恒为零。
:::
::: proof
挠率为零时 $B$ 恒定。于是 $(\gamma\cdot B)'=T\cdot B=0$，积分后就是固定平面的方程。反过来，平面曲线的切向量及其导数都平行于该平面。因此 $B$ 只能是两个固定单位法向量之一。由区间上的连续性，这个选择保持不变，故 $\tau=0$。
:::

## 一般参数下的公式 {#helix}

用点表示对时间求导，令 $v=ds/dt>0$。由 $\dot\gamma=vT$ 和 $\ddot\gamma=\dot vT+v^2\kappa N$ 可得 $\dot\gamma\times\ddot\gamma=v^3\kappa B$。对加速度求导时，只有 $N$ 的导数贡献副法向分量，故 $\dddot\gamma\cdot B=v^3\kappa\tau$。于是

$$
\begin{aligned}
\kappa&=\frac{\|\dot\gamma\times\ddot\gamma\|}{v^3},\\
\tau&=\frac{(\dot\gamma\times\ddot\gamma)\cdot\dddot\gamma}
{\|\dot\gamma\times\ddot\gamma\|^2}.
\end{aligned}
$$

::: example 弹簧的一圈
设 $\gamma(t)=(a\cos t,a\sin t,bt)$，其中 $a>0$。速率为 $v=\sqrt{a^2+b^2}$。叉积为 $(ab\sin t,-ab\cos t,a^2)$，长度为 $av$。它与三阶导数的点积是 $a^2b$。所以

$$
\kappa=\frac{a}{a^2+b^2},\qquad
\tau=\frac{b}{a^2+b^2}.
$$

关于水平面反射将 $b$ 换成 $-b$，挠率变号，曲率保持不变。每圈的高度增量为 $2\pi b$。
```check
d=Matrix([a*cos(t),a*sin(t),b*t]).diff(t)
cross=d.cross(d.diff(t))
same(trigsimp(d.dot(d)),a**2+b**2)
same(trigsimp(cross.dot(cross)),a**2*(a**2+b**2))
same(trigsimp(cross.dot(d.diff(t,2))),a**2*b)
```
:::

::: compute 用副法向量估算挠率
对这条螺旋线，副法向量等于上面的叉积除以 $av$，且 $N(0)=(-1,0,0)$。用中心差分估算 $dB/dt$，再换成对弧长的导数。
```python
from math import sin, hypot

a, b = 2, 1
speed = hypot(a, b)

def binormal_x(t):
    return b * sin(t) / speed

for h in (0.5, 0.1, 0.01, 0.001):
    rate = (binormal_x(h) - binormal_x(-h)) / (2*h)
    print(h, f"{rate/speed:.8f}")
```
```output
0.5 0.19177022
0.1 0.19966683
0.01 0.19999667
0.001 0.19999997
```
当 $a=2$、$b=1$ 时，将估计值与挠率的精确值 $b/(a^2+b^2)=1/5$ 比较。漏掉最后一次除法，测到的就是单位时间内的变化。
:::

## 练习 {#exercises}

:::: exercise 求标架 {#ex-2-1} ★
取 $a=3,b=4$，求 $t=0$ 时的 $T,N,B$。
::: solution
速度为 $(0,3,4)$，长度为五，故 $T=(0,3/5,4/5)$。加速度为 $(-3,0,0)$，速率恒定，故 $N=(-1,0,0)$。取叉积得 $B=(0,-4/5,3/5)$。
```check
same(Matrix([0,3,4]).cross(Matrix([-1,0,0]))[1],-4)
same(Matrix([0,3,4]).cross(Matrix([-1,0,0]))[2],3)
```
:::
::::

:::: exercise 扭三次曲线 {#ex-2-2} ★★
求 $(t,t^2,t^3)$ 在零处的曲率与挠率。
::: solution
零处的前三阶导数为 $(1,0,0),(0,2,0),(0,0,6)$。速率为一，前两个导数的叉积是 $(0,0,2)$。于是 $\kappa=2$，$\tau=12/4=3$。
```check
d1,d2,d3=[Matrix([t,t**2,t**3]).diff(t,j).subs(t,0) for j in (1,2,3)]
b0=d1.cross(d2)
same(b0.dot(b0),4)
same(b0.dot(d3)/b0.dot(b0),3)
```
:::
::::

:::: exercise 反向行进 {#ex-2-3} ★★★
将参数改为 $t\mapsto-t$ 时挠率如何变化？
::: solution nocheck
在对应点，一阶和三阶导数都变号，二阶导数不变。叉积变号，故分子中的混合积不变，分母的模长平方也不变。反向行进保持挠率，镜面反射则会改变其符号。
:::
::::

## 自测 {#quiz}

```quiz

? 正则空间曲线在哪些地方有弗雷内主法向量？
- [ ] 常速曲线上的每一点
- [ ] 只在直线上
- [x] 曲率为正处
> 主法向量由切向量对弧长的导数归一化得到。

? 哪个向量垂直于密切平面？
- [ ] $N$
- [x] $B$
- [ ] $T$
> 该平面由 $T,N$ 张成。

? 关于水平面反射，螺旋线的哪个量变号？
- [x] $b\ne0$ 时的挠率
- [ ] 速率
- [ ] 曲率
> 反射使每圈的带符号升高量变号。
```
