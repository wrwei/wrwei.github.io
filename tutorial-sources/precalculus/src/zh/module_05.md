---
title: 角与单位圆
part: 2
minutes: 55
needs: 第 4 课与勾股定理
lead: 沿圆形跑道走过一段给定路程。向东和向北分别移动了多远？用正弦、余弦跟踪一整圈中的两个坐标。
goals:
  - 在角度、弧度与弧长之间换算
  - 推导正弦与余弦的常用精确值
  - 求出具有给定坐标的所有角度
---

## 用弧长度量转角 {#radians}

从横轴正方向出发，规定逆时针旋转为正。半径为 $r>0$ 的圆的周长为 $2\pi r$。将半径加倍，同一个圆心角对应的弧长也加倍。因此弧长与半径之比可以度量角度，且不受圆的大小影响。

一**弧度**是弧长等于半径时的圆心角。一整圈为 $2\pi$ 弧度，半圈为 $\pi$ 弧度，四分之一圈为 $\pi/2$ 弧度。将角度数乘以 $\pi/180$ 即可换成弧度数。若沿单一方向转过 $\theta$ 弧度，沿圆周走过的路程为 $r|\theta|$。$\theta$ 的符号记录方向。

::: example 路程与起终点的距离 nocheck
在半径 10 米的跑道上走四分之一圈，沿跑道走过 $5\pi$ 米。起点为 $(10,0)$，终点为 $(0,10)$。直线距离为 $\sqrt{10^2+10^2}=10\sqrt2$ 米，小于弧长。
:::

## 一对坐标 {#unit}

**单位圆**以 $(0,0)$ 为圆心，半径为 1。从 $(1,0)$ 转过 $\theta$ 后到达的点定义了坐标对 $(\cos\theta,\sin\theta)$。由于该点落在 $x^2+y^2=1$ 上，

$$
\cos^2\theta+\sin^2\theta=1.
$$

这里 $\cos^2\theta$ 表示 $(\cos\theta)^2$。两个坐标每隔 $2\pi$ 重复一次。关于横轴反射把 $\theta$ 变成 $-\theta$，所以余弦是偶函数，正弦是奇函数。关于纵轴反射把 $\theta$ 变成 $\pi-\theta$，正弦不变，余弦变号。

将半径放大到 $r$，坐标为 $(r\cos\theta,r\sin\theta)$。在第一象限向横轴作垂线，就得到斜边长为 $r$ 的直角三角形。对边和邻边分别除以 $r$ 就得到正弦和余弦。只要 $\cos\theta\ne0$，从圆心到该点的直线斜率就是 $\tan\theta=\sin\theta/\cos\theta$。

## 从两幅图得到精确值 {#exact}

画边长为 1 的正方形。对角线长为 $\sqrt2$，与底边夹角为 $\pi/4$。因此对应单位圆上的两个坐标都是 $1/\sqrt2=\sqrt2/2$。

再画边长为 2 的等边三角形。一条高把它分成两个直角三角形，每个三角形斜边长为 2，短直角边长为 1，长直角边长为 $\sqrt{4-1}=\sqrt3$。这条高把顶角 $\pi/3$ 平分成两个 $\pi/6$ 的角。分别从两个锐角读出边长比。

| 角度 | 弧度 | 余弦 | 正弦 |
|---|---|---|---|
| $0^\circ$ | $0$ | $1$ | $0$ |
| $30^\circ$ | $\pi/6$ | $\sqrt3/2$ | $1/2$ |
| $45^\circ$ | $\pi/4$ | $\sqrt2/2$ | $\sqrt2/2$ |
| $60^\circ$ | $\pi/3$ | $1/2$ | $\sqrt3/2$ |
| $90^\circ$ | $\pi/2$ | $0$ | $1$ |

## 一个坐标可能对应两个方向 {#angles}

求解 $\sin\theta=1/2$。高度为 $1/2$ 的水平线与圆相交两次。在一圈内，查表得到 $\pi/6$，再由反射得到 $5\pi/6$。加上任意整数圈就得到所有解。

$$
\theta=\frac{\pi}{6}+2k\pi\quad\text{或}\quad
\theta=\frac{5\pi}{6}+2k\pi,\qquad k\in\mathbb Z.
$$

反函数 $\arcsin$ 从 $[-\pi/2,\pi/2]$ 中选出正弦等于给定值的唯一角。类似地，$\arccos$ 从 $[0,\pi]$ 中选取一个角。如[第 3 课](module_03_ZH.html#inverse)所述，这些限制让每个反函数都能成为函数。例如 $\arcsin(\sin(5\pi/6))=\pi/6$。

::: compute 由两个坐标恢复方向
仅知道斜率无法区分相反方向。Python 的 ```atan2(y, x)``` 同时使用两个坐标的符号，结果用弧度表示。这里把同一方向表示为大于等于 0 且小于 360 的角度数。
```python
from math import atan2, degrees, hypot, sin, cos, isclose

for x, y in [(3, 4), (-3, -4), (0, 2), (-3, 4), (3, -4)]:
    r = hypot(x, y)
    assert r > 0
    angle = atan2(y, x)
    assert isclose(r*cos(angle), x, abs_tol=1e-12)
    assert isclose(r*sin(angle), y, abs_tol=1e-12)
    print((x,y), "radius", r, "degrees", round(degrees(angle) % 360, 3))
```
```output
(3, 4) radius 5.0 degrees 53.13
(-3, -4) radius 5.0 degrees 233.13
(0, 2) radius 2.0 degrees 90.0
(-3, 4) radius 5.0 degrees 126.87
(3, -4) radius 5.0 degrees 306.87
```
在原点处，几何上没有确定的方向。示例在求角前排除了这一输入。
:::

## 练习 {#exercises}

:::: exercise 弧长 {#ex-5-1} ★
把 $150^\circ$ 换算为弧度。半径为 6 的圆上，对应弧长是多少？
::: solution
乘以 $\pi/180$ 得 $5\pi/6$。弧长为 $6(5\pi/6)=5\pi$。
```check
same(6*Rational(150,180),5)
```
:::
::::

:::: exercise 缺失的符号 {#ex-5-2} ★★
已知 $\cos\theta=-3/5$ 且 $\pi<\theta<3\pi/2$。求 $\sin\theta$ 和 $\tan\theta$。
::: solution
正弦的平方为 $1-9/25=16/25$。在第三象限两个坐标都为负。因此 $\sin\theta=-4/5$，$\tan\theta=4/3$。
```check
same(Rational(-3,5)**2+Rational(-4,5)**2,1)
same(Rational(-4,5)/Rational(-3,5),Rational(4,3))
```
:::
::::

:::: exercise 两圈内的全部解 {#ex-5-3} ★★★
求 $0\le\theta<4\pi$ 内满足 $\cos\theta=-1/2$ 的全部 $\theta$。
::: solution nocheck
在第一圈，横坐标为 $-1/2$ 的竖直线与圆交于角 $2\pi/3$ 和 $4\pi/3$ 对应的点。分别加 $2\pi$ 得到第二圈的 $8\pi/3$ 与 $10\pi/3$。每圈这条直线与圆只有两个交点。
:::
::::

## 自测 {#quiz}

```quiz
? 单位圆上的哪个坐标给出正弦？
- [x] 纵坐标
- [ ] 横坐标
- [ ] 到原点的距离
> 有序对为 $(\cos\theta,\sin\theta)$。

? 在哪个角处正切没有定义？
- [ ] $\pi$
- [ ] $0$
- [x] $\pi/2$
> 在 $\pi/2$ 处余弦为零，对应的直线竖直。

? 半径为 3 的圆上一点转过 $-2$ 弧度，走了多远？
- [ ] $-6$
- [x] $6$
- [ ] $6\pi$
> 弧长使用弧度数的绝对值。
```
