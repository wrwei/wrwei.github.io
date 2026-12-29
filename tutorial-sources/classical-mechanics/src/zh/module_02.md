---
title: 功与势能
part: 1
minutes: 90
needs: 模块 1、梯度与积分换元
lead: 先用能量找出转向点，再用能量积分解释摆的周期为什么随振幅改变。
goals:
  - 沿运动路径推导动能定理
  - 从势能读出可达区域与平衡点
  - 推导周期积分及其小振幅极限
---

## 沿路径累积力的作用 {#work}

与速度正交的力可以改变运动方向而不改变速率。要单独研究速率的改变，对 $m\dot{\mathbf v}=\mathbf F$ 两边与 $\mathbf v$ 作内积。质量 $m$ 恒定时，
$$
\frac{\dd}{\dd t}\left(\frac12m\norm{\mathbf v}^2\right)=\mathbf F\cdot\mathbf v .
$$
括号内是动能 $K$，右侧是瞬时功率。在两个时刻之间积分，得到动能定理
$$
K(t_2)-K(t_1)=\int_{t_1}^{t_2}\mathbf F\cdot\dot{\mathbf r}\,\dd t=W.
$$
若力场只依赖位置，这个功就是沿有向路径的线积分 $\int_C\mathbf F\cdot\dd\mathbf r$。它可能依赖于端点之间所取的路径。对 $\mathbf F=(-y,x)$，沿单位圆 $\mathbf r(t)=(\cos t,\sin t)$ 逆时针运动一周，其中 $0\le t\le2\pi$。力场与单位切向量均为 $(-\sin t,\cos t)$，故所做的功为 $2\pi$。

## 用势能记录储存的能量 {#potential}

保守力有单值势能函数 $U(\mathbf r)$，满足 $\mathbf F=-\nabla U$。沿任意光滑路径，链式法则给出 $\mathbf F\cdot\dot{\mathbf r}=-\dd U/\dd t$。功为 $U(\mathbf r_1)-U(\mathbf r_2)$，沿闭合回路为零。由此可知上面的旋转力场不存在全局势能。给 $U$ 加一个常数，不会改变力或任何能量差。

若允许势能显含时间 $U(\mathbf r,t)$，并有其余的力 $\mathbf F_{\mathrm{other}}$，再用一次链式法则得
$$
\frac{\dd}{\dd t}(K+U)=\frac{\partial U}{\partial t}+\mathbf F_{\mathrm{other}}\cdot\mathbf v .
$$
若势能不显含时间且其余力的总功率为零，$E=K+U$ 守恒。若唯一的附加力是线性阻力 $-b\mathbf v$，机械能就以 $b\norm{\mathbf v}^2$ 的速率减少。失去的机械能可以转化为周围环境的热量。

## 一维势能曲线 {#turning}

对在直线上运动且只受保守力的质点，
$$
\frac12m\dot x^2+U(x)=E,\qquad
\dot x=\pm\sqrt{\frac2m(E-U(x))}.
$$
从能量上看，只有 $U(x)\le E$ 的位置可以到达。从该集合一个连通分支出发的运动无法跨过禁区到达另一个分支。速度符号由运动方向决定。若在端点 $x_*$ 有 $U(x_*)=E$ 且 $U'(x_*)\ne0$，则速度为零，非零加速度 $-U'(x_*)/m$ 使质点反向。

如果还有 $U'(x_*)=0$，把质点静止放在那里便处于平衡。若力局部利普希茨，具有该能量的非常值轨道不能在有限时间到达该状态，否则由反向解的唯一性，它一直处于平衡。不过，它仍可在时间趋于无穷时趋于该状态。例如对 $U(x)=-kx^2/2$，取 $k>0$、$E=0$，从 $x_0>0$ 出发可以有递减解 $x(t)=x_0e^{-\sqrt{k/m}\,t}$。只有当 $t\to\infty$ 时才趋于原点。

若两个简单转向点 $a<b$ 之间有 $U<E$，则完整振动周期为单程时间的两倍，
$$
T=2\sqrt{\frac m2}\int_a^b\frac{\dd x}{\sqrt{E-U(x)}} .
$$
简单端点附近，被积函数与距离平方根的倒数的某个常数倍等价，这种奇性可积。对 $U=kx^2/2$，令 $E=kA^2/2$、$x=A\sin\phi$。$\dd x$ 中的余弦与平方根相消，得到 $T=2\pi\sqrt{m/k}$，与 $A>0$ 无关。

## 不作小角近似的单摆 {#pendulum}

设质点位于长为 $\ell$ 的无质量刚杆末端，支点固定。从竖直向下的方向量角 $\theta$，取最低点势能为零。速率为 $\ell\abs{\dot\theta}$，高出最低点的距离为 $\ell(1-\cos\theta)$。由于速度沿切向，理想径向约束力不做功。从 $0<\theta_0<\pi$ 处静止释放，得到
$$
\tfrac12m\ell^2\dot\theta^2
=mg\ell(\cos\theta-\cos\theta_0).
$$
令 $k=\sin(\theta_0/2)$，在从零到 $\theta_0$ 的四分之一周期积分中换元 $\sin(\theta/2)=k\sin\phi$。有 $\cos\theta-\cos\theta_0=2k^2\cos^2\phi$ 且 $\dd\theta=2k\cos\phi\,\dd\phi/\sqrt{1-k^2\sin^2\phi}$。所以
$$
T(\theta_0)=4\sqrt{\frac\ell g}\int_0^{\pi/2}
\frac{\dd\phi}{\sqrt{1-k^2\sin^2\phi}} .
$$
对内部的 $\phi$，被积函数随振幅增加而增大。当 $\theta_0\downarrow0$ 时它一致趋于一，得 $T_0=2\pi\sqrt{\ell/g}$。当 $\theta_0\uparrow\pi$ 时，它递增到 $1/\cos\phi$，后者在 $\pi/2$ 处积分发散。从倒立平衡位置附近释放，完成一次摆动可能需要很长时间。

::: compute 小角周期有多准确
在去掉端点奇性的变量 $\phi$ 上用中点法计算 $T/T_0$，并比较两种网格大小。
```python
from math import sin, sqrt, pi, radians, fsum

def ratio(angle, n):
    k = sin(radians(angle)/2)
    grid = ((j+0.5)*pi/(2*n) for j in range(n))
    return fsum(1/sqrt(1-(k*sin(phi))**2) for phi in grid)/n

for angle in (5, 30, 90, 150, 179):
    print(angle, f"{ratio(angle,32):.7f}", f"{ratio(angle,4096):.7f}")
```
```output
5 1.0004762 1.0004762
30 1.0174088 1.0174088
90 1.1803406 1.1803406
150 1.7622037 1.7622037
179 3.5325191 3.9010652
```
第一列的角度以度为单位。接近 $180$ 度时被积函数出现陡峰，粗网格可能漏掉一部分。端点处的发散由前面的积分论证得出。
:::

## 练习 {#exercises}

:::: exercise 路径相关的力场 {#ex-2-1} ★
对 $\mathbf F=(-y,x)$，分别沿对角线和先水平后竖直的折线，从 $(0,0)$ 到 $(1,1)$ 计算功。
::: solution
沿 $(t,t)$，被积函数为 $-t+t=0$。在 $y=0$ 的水平段，功也为零。在 $x=1$ 的竖直段，功为 $\int_0^1 1\,\dd y=1$。沿两条路径所做的功不同，故该力场在平面上没有势能函数。
```check
same(Matrix([-t,t]).dot(Matrix([1,1])),0)
same(integrate(Matrix([-y,1]).dot(Matrix([0,1])),(y,0,1)),1)
```
:::
::::

:::: exercise 双势阱 {#ex-2-2} ★★
对 $U(x)=(x^2-1)^2$ 及能量 $E=1/4$，求两个允许区间。从 $x=1$ 出发的质点能到达 $x=-1$ 吗？
::: solution
由 $\abs{x^2-1}\le1/2$ 得 $1/2\le x^2\le3/2$。允许区间是 $[\sqrt{1/2},\sqrt{3/2}]$ 及其关于零的反射。连续轨道不能越过中间的间隙，因为 $U(0)=1>E$。
```check
U = (x**2-1)**2
for q in (S.Half,Rational(3,2)):
    same(U.subs(x,sqrt(q)),Rational(1,4))
    same(U.subs(x,-sqrt(q)),Rational(1,4))
```
:::
::::

:::: exercise 振幅对周期的首个修正项 {#ex-2-3} ★★★
用弧度表示振幅 $\theta_0$。当 $\theta_0\to0$ 时，推导 $T/T_0=1+\theta_0^2/16+O(\theta_0^4)$。
::: solution
当 $k$ 很小时，泰勒定理给出 $(1-k^2\sin^2\phi)^{-1/2}=1+k^2\sin^2\phi/2+O(k^4)$，且关于 $\phi$ 一致，因为 $(1-z)^{-1/2}$ 的二阶导数在 $[0,1/2]$ 上有界。$\sin^2\phi$ 在四分之一圆上的平均值为 $1/2$。因此 $T/T_0=1+k^2/4+O(k^4)$。再利用 $k^2=\theta_0^2/4+O(\theta_0^4)$ 即可。
```check
same(2*integrate(sin(x)**2,(x,0,pi/2))/pi,S.Half)
same(series(1+sin(x/2)**2/4,x,0,4).removeO(),1+x**2/16)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪个量等于动能的变化率？
- [ ] 任何运动下的 $\norm{\mathbf F}\norm{\mathbf v}$
- [ ] $\mathbf F\cdot\mathbf r$
- [x] $\mathbf F\cdot\mathbf v$
> 只有沿运动方向的分量贡献瞬时功率。

? 在简单转向点，哪种说法成立？
- [x] 速度为零而加速度非零。
- [ ] 速度与加速度都为零。
- [ ] 能量低于势能。
> 势能斜率给出使运动反向的力。

? 在倒立位置以下摆动的单摆，周期如何随振幅改变？
- [ ] 严格不变。
- [x] 随振幅增大而增大。
- [ ] 减小到零。
> 换元后的四分之一周期被积函数随振幅增大而增大。
```
