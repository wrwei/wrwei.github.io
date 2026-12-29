---
title: 泊松方程的弱解
part: 4
minutes: 115
needs: 分部积分、平方可积性与希尔伯特空间投影
lead: 点载荷会产生尖角。即使二阶导数不再是普通函数，也可以求解平衡问题。
goals:
  - 推导弱狄利克雷问题与能量泛函
  - 用希尔伯特空间方法证明存在唯一性
  - 求解点载荷问题并用分段线性函数逼近
---

## 把一个导数转移给测试函数 {#weak}

在单位正方形 $\Omega=(0,1)^2$ 上考虑平衡问题
$$
-\Delta u=f\quad (x,y)\in\Omega,\qquad u=0\quad (x,y)\in\partial\Omega .
$$
其中 $f$ 是分布源项或载荷，负号使能量的二次部分非负。先假设 $u$ 光滑，乘以在边界附近为零的实值光滑测试函数 $v$，对两个坐标分别分部积分，得到
$$
\int_\Omega\nabla u\cdot\nabla v\,\dd A
=\int_\Omega f v\,\dd A .
$$
现在只出现了 $u$ 的一阶导数。若解有尖角，或数据仅平方可积，这就很有用。我们需要一个函数空间，使两边都有意义，且取极限后仍保留零边界条件。

## 构造能量空间 {#space}

若对每个紧支撑于 $\Omega$ 内的光滑测试函数 $\varphi$ 都有下式，则称 $w_j\in L^2(\Omega)$ 为 $u\in L^2(\Omega)$ 的**弱导数**，
$$
\int_\Omega u\,\partial_j\varphi\,\dd A=-\int_\Omega w_j\varphi\,\dd A .
$$
若 $w_j$ 和 $\widetilde w_j$ 满足同一恒等式，则 $z=w_j-\widetilde w_j$ 与任意测试函数的乘积积分为零。取一列在 $L^2$ 中收敛于 $z$ 的测试函数，由柯西–施瓦茨不等式得 $\int_\Omega z^2=0$，故弱导数在几乎处处的意义下唯一。要构造这样的测试函数，先截去边界附近的窄带，它对 $\int_\Omega z^2$ 的贡献趋于零。再用小于带宽的半径[在正方形内磨光](../distributions-sobolev/module_03_ZH.html#lp)。对于导数平方可积的光滑函数，分部积分给出通常的导数。

令 $H^1(\Omega)$ 由自身和两个弱导数都平方可积的函数组成。其范数平方为 $\norm u_2^2+\norm{\nabla u}_2^2$。这个空间完备。事实上，$H^1$ 柯西列给出三个 $L^2$ 极限，分别对应函数本身及两个导数。由柯西–施瓦茨不等式在测试恒等式中取极限，可知后两个极限正是第一个极限的弱导数。

::: definition 零边界空间
把 $\Omega$ 内光滑紧支撑函数在 $H^1$ 中的闭包定义为 $H_0^1(\Omega)$。这样通过逼近施加零边界值。若仅把任意 $L^2$ 代表元在每个边界点的值改成零，对其等价类没有任何影响。
:::

对正方形上的光滑紧支撑函数 $v$，从 $0$ 开始沿水平方向积分。由柯西–施瓦茨不等式，
$$
\abs{v(x,y)}^2=\abs{\int_0^x v_x(s,y)\,\dd s}^2
\le\int_0^1\abs{v_x(s,y)}^2\,\dd s .
$$
对 $x,y$ 积分并延伸到闭包，得到 $H_0^1$ 上的**庞加莱不等式** $\norm v_2\le\norm{\nabla v}_2$。因此在这个闭子空间上，梯度范数 $\norm v_E=\norm{\nabla v}_2$ 与完整范数等价。取内积 $a(u,v)=\int_\Omega\nabla u\cdot\nabla v\,\dd A$，就得到了实希尔伯特空间。

## 存在性、唯一性与极小化 {#existence}

::: theorem 弱狄利克雷问题
对 $f\in L^2(\Omega)$，存在唯一的 $u\in H_0^1(\Omega)$，使得每个 $v\in H_0^1(\Omega)$ 都满足 $a(u,v)=L(v)=\int_\Omega f v\,\dd A$。并且 $\norm u_E\le\norm f_2$。
:::

::: proof
载荷是有界线性泛函，因为 $\abs{L(v)}\le\norm f_2\norm v_2\le\norm f_2\norm v_E$。由实希尔伯特空间中的里斯表示定理，存在唯一表示向量 $u$，满足 $a(u,v)=L(v)$。取 $v=u$，得 $\norm u_E^2\le\norm f_2\norm u_E$。若 $u\ne0$ 则相除，零解则已满足所需估计。
:::

定义 $J(v)=a(v,v)/2-L(v)$。在解附近展开得 $J(u+w)=J(u)+a(u,w)-L(w)+a(w,w)/2=J(u)+\norm w_E^2/2$。因此弱解唯一地最小化能量。对任何有界线性载荷，使用泛函范数也能作同样估计。这个证明没有额外给出经典可微性。

## 弦上的点载荷 {#point}

对 $[0,1]$ 上的具体一维问题，取两端为零、绝对连续且 $v'\in L^2$ 的函数作为能量空间。这个空间在范数 $\norm{v'}_2$ 下完备。事实上，映射 $v\mapsto v'$ 把它等距对应到积分为零的 $L^2$ 函数构成的闭子空间，逆映射就是从左端开始积分。

对 $0<a<1$，令 $L(v)=v(a)$。由 $\abs{v(a)}\le\sqrt a\,\norm{v'}_2$ 可知点值测量有界。在二维中，支撑于某内点周围小圆盘内的[光滑尖峰](../distributions-sobolev/module_05_ZH.html#dimension)可以在能量范数趋于零的同时保持单位高度。用平移与固定倍数的缩放即可把该圆盘放入正方形。因此在正方形的能量范数下，点值泛函无界。现在求解
$$
\int_0^1 u'v'\,\dd x=v(a).
$$
三角形函数 $u(x)$ 在 $x\le a$ 时取 $(1-a)x$，在 $x\ge a$ 时取 $a(1-x)$，斜率跳变量为 $-1$。确实，
$$
\int_0^1 u'v'\,\dd x
=(1-a)(v(a)-v(0))-a(v(1)-v(a))=v(a).
$$
这样就在弱意义下求解了 $-u''=\delta_a$，其中 $\delta_a$ 表示通过点值作用的单位点载荷。两侧的二阶导数均为零，整个载荷都来自斜率跳跃。

## 把逼近写成投影 {#galerkin}

在能量空间中选一个有限维子空间 $V_h$。**伽辽金近似** $u_h$ 对每个 $v_h\in V_h$ 满足 $a(u_h,v_h)=L(v_h)$。存在性来自子空间内的里斯表示定理。两式相减得 $a(u-u_h,v_h)=0$，因此由勾股定理，
$$
\norm{u-u_h}_E=\min_{v_h\in V_h}\norm{u-v_h}_E .
$$
对一维网格，取两端为零的连续分段线性函数。逐节点插值 $u$ 得到的函数恰为伽辽金解。在每个单元上 $v_h'$ 为常数，而插值误差导数的积分为零，因为两端误差均为零。对各单元求和就得到所需的正交性。这一精确节点性质依赖于本例一维能量中的常系数。

::: compute 将载荷放在节点之间
令 $a=1/3$。在各单元的每一段上积分斜率差的平方，计算插值函数的能量误差。
```python
from math import sqrt

a = 1/3

def exact(x):
    return min((1-a)*x, a*(1-x))

for n in (4, 8, 12, 16, 32):
    total = 0.0
    for j in range(n):
        x, y = j/n, (j+1)/n
        slope = (exact(y)-exact(x))/(y-x)
        left = max(0.0, min(y,a)-x)
        total += left*(slope-(1-a))**2 + (y-x-left)*(slope+a)**2
    print(n, f"{sqrt(total):.6f}")
```
```output
4 0.235702
8 0.166667
12 0.000000
16 0.117851
32 0.083333
```
十二个区间的网格恰好包含尖角。对其他网格，在精确算术下只有包含载荷的那个单元贡献误差。
:::

## 练习 {#exercises}

:::: exercise 光滑的分布源项 {#ex-7-1} ★
在 $(0,1)$ 上求解 $-u''=2$，两端为零。验证能量恒等式 $\int_0^1(u')^2=2\int_0^1u$。
::: solution
积分两次并使用两端值，得 $u=x(1-x)$。计入系数后等式两侧均为 $1/3$。这正是取 $u$ 为测试函数得到的弱方程。
```check
ans = x*(1-x)
same(-diff(ans,x,2),2)
same(integrate(diff(ans,x)**2,(x,0,1)),Rational(1,3))
same(2*integrate(ans,(x,0,1)),Rational(1,3))
```
:::
::::

:::: exercise 一个内部帽函数 {#ex-7-2} ★★
只用在 $1/2$ 处为一、在 $0,1$ 处为零的分段线性基函数 $\phi$。对 $a=1/3$ 处的点载荷，求 $u_h=C\phi$。
::: solution
两段斜率为 $2,-2$，故 $\int(\phi')^2=4$。载荷为 $\phi(1/3)=2/3$，所以 $4C=2/3$，即 $C=1/6$。这正是 $1/2$ 处的精确位移。
```check
same((2*Rational(1,3))/4,Rational(1,6))
same(Rational(1,3)*(1-S.Half),Rational(1,6))
```
:::
::::

:::: exercise 含尖角单元上的误差 {#ex-7-3} ★★★
设 $a$ 位于长度为 $h$ 的某单元内，距左端占该单元长度的比例为 $\theta$，其中 $0\le\theta\le1$。证明点载荷的能量误差平方为 $h\theta(1-\theta)$。
::: solution
插值斜率为加权平均 $\theta(1-a)+(1-\theta)(-a)=\theta-a$。两个精确斜率与它之差分别为 $1-\theta$ 和 $-\theta$。因此误差平方为 $h[\theta(1-\theta)^2+(1-\theta)\theta^2]=h\theta(1-\theta)$。其他单元都精确。
```check
same(theta*(1-a)+(1-theta)*(-a),theta-a)
same(h*(theta*(1-theta)**2+(1-theta)*theta**2),h*theta*(1-theta))
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里什么条件使梯度范数成为真正的范数？
- [ ] 所有导数都连续。
- [ ] 每个载荷都为正。
- [x] 零边界空间上的庞加莱不等式
> 梯度范数为零就迫使函数本身范数为零。

? 点载荷怎样作用于一维测试函数？
- [x] $v\mapsto v(a)$
- [ ] $v\mapsto v'(a)$
- [ ] $v\mapsto\int_0^1 v$
> 从端点积分一阶导数即可控制点值。

? 这里的伽辽金投影最小化哪个误差？
- [ ] 任意维数下的最大点值误差
- [x] 误差的能量范数
- [ ] 二阶导数误差
> 正交性是相对能量内积而言的。
```
