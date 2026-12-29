---
title: 刚体运动与螺旋轴
part: 3
minutes: 95
needs: 轴角旋转、指数曲线与伴随作用
lead: 门绕铰链转动，螺钉也绕一条轴线转动，而这些直线都可能不经过原点。从瞬时速度场找出轴线，并恢复完整的有限运动。
goals:
  - 在齐次坐标中复合刚体运动并求逆
  - 由恒定生成元恢复轴线和螺距参数
  - 证明三维空间中每个保向刚体运动都可以表示为矩阵指数
---

## 合并旋转与平移 {#group}

三维空间的保向刚体运动具有形式 $x\mapsto Rx+p$，其中 $R\in SO(3)$、$p\in\mathbb R^3$。它保持距离和定向。为从这些性质推出这个形式，设 $f$ 保距，令 $p=f(0)$ 及 $g(x)=f(x)-p$。则 $g$ 保持长度和距离。由恒等式

$$
2x\cdot y=\|x\|^2+\|y\|^2-\|x-y\|^2
$$

可知它也保持内积。故 $g(e_1),g(e_2),g(e_3)$ 组成标准正交基。分别取内积可得 $g(x)=\sum_i x_i g(e_i)=Rx$，其中 $R$ 为正交矩阵。保持定向就选出了行列式为一的情形。

在**齐次坐标**中，将点写成 $(x,1)^\top$，即末坐标为一的四维列向量。使用矩阵

$$
g=(R,p)=\begin{pmatrix}R&p\\0&1\end{pmatrix}.
$$

这些矩阵组成**特殊欧氏群** $SE(3)$。分块相乘得

$$
\begin{aligned}
(R,p)(S,q)&=(RS,Rq+p),\\
(R,p)^{-1}&=(R^\top,-R^\top p).
\end{aligned}
$$

右侧平移 $q$ 先被旋转，再加到 $p$ 上。作为流形，它是通过上述分块形式嵌入的乘积 $SO(3)\times\mathbb R^3$，逆映射直接读出两个块。维数为六。矩阵乘法将两部分联系起来。

单位元处的切向生成元常称为**运动旋量**，具有形式

$$
X=\begin{pmatrix}\widehat\omega&v\\0&0\end{pmatrix}.
$$

令 $g(t)=e^{tX}$。利用 $g'=Xg$ 对 $g(t)(x_0,1)^\top$ 求导，可知运动点满足空间速度场

$$
x'(t)=\omega\times x(t)+v.
$$

于是 $v$ 给出原点处的速度，$\omega$ 给出角速度，单位为弧度每单位时间。当 $\omega=0$ 时，轨迹为 $x_0+tv$。

## 求螺旋轴 {#screw}

设 $\omega\ne0$。寻找速度平行于 $\omega$ 的点 $c$。要求 $c\cdot\omega=0$，就选出了轴线上离原点最近的点。在 $\omega\times c+v=h\omega$ 中，两边与 $\omega$ 取点积得到 $h$，再从左侧叉乘 $\omega$ 并利用三重积公式得到 $c$。

$$
h=\frac{\omega\cdot v}{\|\omega\|^2},\qquad
c=\frac{\omega\times v}{\|\omega\|^2}.
$$

代回即可验证。给 $c$ 加上 $\omega$ 的任意倍数不改变速度，而且所有解均由此得到，因为 $\omega\times w=0$ 恰在 $w$ 平行于 $\omega$ 时成立。**螺旋轴**为 $c+\mathbb R\omega$。这里的**螺距参数** $h$ 表示沿 $\omega/\|\omega\|$ 方向每弧度的带符号前进距离。每转一整圈前进 $2\pi h$。

::: theorem 恒定运动旋量给出的运动
设 $\omega\ne0$，记 $R(t)=e^{t\widehat\omega}$。从 $x_0$ 出发的点按下式运动。

$$
x(t)=c+R(t)(x_0-c)+th\omega.
$$
:::
::: proof
零时刻给出 $x_0$。求导得 $\omega\times R(t)(x_0-c)+h\omega$。利用 $\omega\times\omega=0$ 与 $h\omega-\omega\times c=v$，可将导数改写为 $\omega\times x(t)+v$。由线性方程解的唯一性即得公式。在矩阵中，$e^{tX}$ 的平移块为 $(I-R(t))c+th\omega$。
:::

::: example 过偏置点的螺旋轴
取 $\omega=(0,0,2)$、$v=(0,-4,1)$。公式给出 $h=1/2$、$c=(2,0,0)$。轴上的点以速率一向上移动。原点最初距轴两个单位。到时刻 $\pi/4$，旋转角为 $\pi/2$，将偏移 $(-2,0,0)$ 送到 $(0,-2,0)$。最终位置为 $(2,-2,\pi/4)$。
```check
w0=Matrix([0,0,2])
v0=Matrix([0,-4,1])
c0=w0.cross(v0)/w0.dot(w0)
h0=w0.dot(v0)/w0.dot(w0)
same(h0,Rational(1,2))
same((c0-Matrix([2,0,0])).norm(),0)
R=Matrix([[0,-1,0],[1,0,0],[0,0,1]])
same(((eye(3)-R)*c0+pi*h0*w0/4-Matrix([2,-2,pi/4])).norm(),0)
```
:::

## 从有限运动恢复生成元 {#reconstruct}

给定 $(R,p)$，能否找出某个 $X$ 满足 $e^X=(R,p)$？若 $R=I$，取 $v=p$ 的纯平移即可。否则由[轴角定理](module_05_ZH.html#axis)找出单位轴 $a$ 和角度 $0<\theta\le\pi$。令 $\omega=\theta a$ 并分解

$$
p_\parallel=(a\cdot p)a,\qquad
p_\perp=p-p_\parallel.
$$

取 $h=(a\cdot p)/\theta$。在 $a^\perp$ 上，映射 $I-R$ 可逆，因为非恒等的平面旋转只固定零向量。在该平面内求解 $(I-R)c=p_\perp$。最后取 $v=h\omega-\omega\times c$。将时间取为一，上式给出的平移块为 $p_\perp+p_\parallel=p$，旋转也符合要求。这证明了 $SE(3)$ 的指数映射为满射。其他角度选择可能产生其他生成元。

::: compute 验证恢复出的轴线
给定绕竖直方向正转四分之一圈、平移 $(3,1,2)$ 的运动，求解 $c_x+c_y=3$ 与 $-c_x+c_y=1$，取 $c_z=0$。追踪恢复的运动中原点的轨迹，并检查它到轴的距离。
```python
from math import pi, cos, sin, hypot

px, py, rise = 3, 1, 2
cx, cy = (px-py)/2, (px+py)/2
theta = pi/2
pitch = rise/theta
for t in (0, 0.25, 0.5, 0.75, 1):
    x = cx - cx*cos(t*theta) + cy*sin(t*theta)
    y = cy - cx*sin(t*theta) - cy*cos(t*theta)
    z = t*pitch*theta
    radius = hypot(x-cx, y-cy)
    print(t, *(f"{a:.5f}" for a in (x, y, z, radius)))
```
```output
0 0.00000 0.00000 0.00000 2.23607
0.25 0.84149 -0.23044 0.50000 2.23607
0.5 1.70711 -0.12132 1.00000 2.23607
0.75 2.46508 0.31075 1.50000 2.23607
1 3.00000 1.00000 2.00000 2.23607
```
终点为给定的平移向量，半径始终为 $\sqrt5$。与直接对平移块做线性插值比较。后者通常描述端点相同的另一种中间运动。
:::

## 练习 {#exercises}

:::: exercise 旋转与平移的次序 {#ex-8-1} ★
取绕 $e_3$ 正转四分之一圈的 $R$ 及沿 $e_1$ 的单位平移。分别求两个次序下原点的像。
::: solution
先平移再旋转得 $Re_1=e_2$。先旋转时原点不动，再平移就得到 $e_1$。分块乘法解释了该差异。
```check
same((R*Matrix([1,0,0])-Matrix([0,1,0])).norm(),0)
```
:::
::::

:::: exercise 铰链 {#ex-8-2} ★★
求一个生成元，使刚体绕经过 $(3,2,0)$ 的竖直轴以单位角速度旋转，且不沿轴向平移。求原点旋转半圈后的位置。
::: solution
取 $\omega=e_3,h=0,c=(3,2,0)$，故 $v=-\omega\times c=(2,-3,0)$。时刻 $\pi$ 的旋转将两个水平分量取负。原点到达 $2c=(6,4,0)$。
```check
c1=Matrix([3,2,0])
same((-Matrix([0,0,1]).cross(c1)-Matrix([2,-3,0])).norm(),0)
same(((eye(3)-diag(-1,-1,1))*c1-2*c1).norm(),0)
```
:::
::::

:::: exercise 更换空间标架 {#ex-8-3} ★★★
用二元组记法 $(\omega,v)$ 计算 $\operatorname{Ad}_{(R,p)}X$。
::: solution nocheck
分块计算 $gXg^{-1}$。左上块为 $R\widehat\omega R^\top=\widehat{R\omega}$。右上块为 $Rv-\widehat{R\omega}p=Rv+p\times(R\omega)$。所以新的二元组为 $(R\omega,Rv+p\times(R\omega))$。由于 $v$ 是原点处的速度，标架平移也有影响。
:::
::::

## 自测 {#quiz}

```quiz

? 在 $(R,p)(S,q)$ 中，平移块是什么？
- [ ] $p+q$
- [x] $Rq+p$
- [ ] $Sp+q$
> 右因子先作用，其平移随后被 $R$ 旋转。

? 恒定运动旋量中 $\omega=0$ 时会怎样？
- [x] 纯平移，也可能静止
- [ ] 总是旋转半圈
- [ ] 指数无定义
> 点的运动方程化为 $x'=v$。

? 螺距参数 $h$ 按每弧度计算，正转一圈的带符号前进量是多少？
- [ ] $h$
- [ ] $h/(2\pi)$
- [x] $2\pi h$
> 一整圈为 $2\pi$ 弧度。
```
