---
title: 约束与拉格朗日方程
part: 3
minutes: 100
needs: 模块 1–2、多元链式法则与分部积分
lead: 选择自动满足约束的坐标，再直接推导运动方程，无需求出每个约束反力。
goals:
  - 区分虚位移与实际运动
  - 推导拉格朗日方程与固定端点变分
  - 分析旋转圆环上的小珠并找出守恒量
---

## 哪些位移是允许的 {#virtual}

平面内的摆球有两个直角坐标，却只有一个自由度。杆长为 $\ell$，竖直坐标 $y$ 向上，取 $x=\ell\sin\theta$、$y=-\ell\cos\theta$，条件 $x^2+y^2=\ell^2$ 便恒成立。无穷小变化 $\delta\mathbf r=\ell(\cos\theta,\sin\theta)\delta\theta$ 沿圆的切向。径向反力与这个位移正交。

更一般地，设光滑位置约束能局部用独立坐标 $q_1,\ldots,q_d$ 解出，各质点位置为 $\mathbf r_i(q,t)$。假设坐标导数张成允许的切空间且满秩。这类约束称为完整约束。某一时刻的**虚位移**和实际速度分别为
$$
\delta\mathbf r_i=\sum_j\frac{\partial\mathbf r_i}{\partial q_j}\delta q_j,\qquad
\mathbf v_i=\sum_j\frac{\partial\mathbf r_i}{\partial q_j}\dot q_j+\frac{\partial\mathbf r_i}{\partial t}.
$$
对于理想约束，约束反力 $\mathbf R_i$ 对所有虚位移都满足 $\sum_i\mathbf R_i\cdot\delta\mathbf r_i=0$。若约束本身运动，速度的最后一项仍可能使反力产生非零功率。

## 投影牛顿方程 {#lagrange}

设主动力来自依赖于位置且可能依赖于时间的光滑势能 $U$。在 $q,t$ 中也用同一字母表示它。将 $m_i\mathbf a_i=-\nabla_i U+\mathbf R_i$ 投影到 $q_j$ 方向并求和。理想约束反力项消失，得到
$$
\sum_i m_i\mathbf a_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}
=-\frac{\partial U}{\partial q_j}.
$$
对 $K=\sum_i m_i\norm{\mathbf v_i}^2/2$，注意到 $\partial\mathbf v_i/\partial\dot q_j=\partial\mathbf r_i/\partial q_j$。由混合偏导数相等又有 $\dd(\partial\mathbf r_i/\partial q_j)/\dd t=\partial\mathbf v_i/\partial q_j$。应用乘积法则得
$$
\begin{aligned}
\frac{\dd}{\dd t}\frac{\partial K}{\partial\dot q_j}
&=\frac{\dd}{\dd t}\sum_i m_i\mathbf v_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}\\
&=\sum_i m_i\mathbf a_i\cdot\frac{\partial\mathbf r_i}{\partial q_j}
+\frac{\partial K}{\partial q_j}.
\end{aligned}
$$
合并这些恒等式并定义拉格朗日量 $L=K-U$，就得到
$$
\frac{\dd}{\dd t}\frac{\partial L}{\partial\dot q_j}
-\frac{\partial L}{\partial q_j}=0.
$$
若 $L$ 不显含 $q_j$，则称 $q_j$ 为循环坐标，其共轭动量 $p_j=\partial L/\partial\dot q_j$ 守恒。极坐标中若势能是中心势，角度就是循环坐标，且 $p_\theta=mr^2\dot\theta$。

## 从作用量驻值得到同一方程 {#action}

对光滑路径定义作用量 $S[q]=\int_a^b L(q,\dot q,t)\,\dd t$。将它与 $q+\epsilon\eta$ 对应的作用量比较，其中 $\eta$ 是两端为零的任意光滑扰动。在 $\epsilon=0$ 处求导，对 $\dot\eta$ 项分部积分得
$$
\left.\frac{\dd}{\dd\epsilon}S[q+\epsilon\eta]\right|_{\epsilon=0}
=\int_a^b\sum_j\left(\frac{\partial L}{\partial q_j}
-\frac{\dd}{\dd t}\frac{\partial L}{\partial\dot q_j}\right)\eta_j\,\dd t .
$$
端点项 $\sum_j[p_j\eta_j]_a^b$ 为零。如果积分中某个连续系数在内点为正，在该分量上取支集局限于小邻域内的非负非零扰动，就得到正的变分。负的情形类似。因此对所有此类扰动取驻值等价于拉格朗日方程。单靠驻值条件无法确定二阶变分的符号。

## 受驱动的约束 {#hoop}

半径为 $R$ 的光滑竖直圆环绕竖直直径以给定的恒定角速度 $\Omega$ 转动。小珠可自由滑动。从最低点量起角度 $\theta$，相对圆心的高度为 $-R\cos\theta$，水平坐标为 $R\sin\theta(\cos\Omega t,\sin\Omega t)$。滑动与转动产生的速度正交，因此
$$
L=\tfrac12mR^2(\dot\theta^2+\Omega^2\sin^2\theta)+mgR\cos\theta,\qquad
\ddot\theta=\sin\theta(\Omega^2\cos\theta-g/R).
$$
当 $\Omega^2<g/R$ 时，最低点附近的线性化运动为振动，而当 $\Omega^2>g/R$ 时，最低点不稳定。可直接证明后一种情形的不稳定性。固定足够小的 $0<\delta<\pi/2$ 使 $\Omega^2\cos\delta>g/R$，从任意 $0<\theta_0<\delta$ 处静止释放小珠。在 $\theta$ 达到 $\delta$ 之前，角加速度至少为 $\sin\theta_0(\Omega^2\cos\delta-g/R)>0$。因此不论起点多接近最低点，小珠都会在有限时间内离开这个邻域。此时出现另外两个平衡点，满足 $\cos\theta_*=g/(R\Omega^2)$。在任一点取右侧的导数均得 $-\Omega^2\sin^2\theta_*<0$，所以两者的线性化运动均为振动。

将方程乘以 $mR^2\dot\theta$ 并积分，得到守恒量
$$
E_L=\tfrac12mR^2\dot\theta^2-\tfrac12mR^2\Omega^2\sin^2\theta-mgR\cos\theta .
$$
小珠的机械能 $K+U$ 与 $E_L$ 之差为 $mR^2\Omega^2\sin^2\theta$，该项可变。保持圆环转速的驱动装置可以向小珠传递能量。

::: compute 追踪稳定位置
取 $g/R=1$。依次输出圆环的角速度、一个稳定平衡位置对应的角度（度）和线性化得到的小振动角频率。
```python
from math import acos, degrees, sqrt, sin

for omega in (0, 0.8, 1, 1.2, 2, 5):
    if omega <= 1:
        angle = 0
        frequency = sqrt(1-omega**2)
    else:
        angle = acos(1/omega**2)
        frequency = omega*sin(angle)
    print(omega, f"{degrees(angle):.3f}", f"{frequency:.4f}")
```
```output
0 0.000 1.0000
0.8 0.000 0.6000
1 0.000 0.0000
1.2 46.017 0.8635
2 75.522 1.9365
5 87.708 4.9960
```
为何称这些角度为稳定位置？把 $E_L$ 中与速度无关的部分记作 $W(\theta)$，将方程写成 $\ddot\theta=F(\theta)$。于是 $W''(\theta_*)=-mR^2F'(\theta_*)$。线性化运动为振动时，此值为正。因此 $E_L$ 在 $(\theta_*,0)$ 处有严格局部极小值，利用练习 2 中的守恒论证可将邻近轨道限制在该点附近。阈值处线性项系数为零。练习 2 用完整方程判断稳定性。
:::

## 练习 {#exercises}

:::: exercise 回到单摆 {#ex-5-1} ★
令 $\Omega=0$。还原单摆方程和模块 2 的小角周期。
::: solution nocheck
方程变为 $\ddot\theta=-(g/R)\sin\theta$。一阶近似为 $\ddot\theta+(g/R)\theta=0$，故周期趋于 $2\pi\sqrt{R/g}$。此时 $E_L$ 就是按所选高度原点定义的机械能。
:::
::::

:::: exercise 阈值情形 {#ex-5-2} ★★
当 $\Omega^2=g/R$ 时，证明尽管线性化得到的角频率为零，最低点仍稳定。
::: solution
$E_L$ 中的有效势能与最低点值之差为 $mgR(1-\cos\theta)^2/2$，在该处有四阶严格局部极小值。在任意给定的充分小的球形邻域边界上，守恒的超额能量都有正的最小值。充分接近静止平衡态的初值有更小的超额能量，因而不能越过该边界。
```check
same(trigsimp(1-cos(x)-sin(x)**2/2-(1-cos(x))**2/2),0)
same(series((1-cos(x))**2/2,x,0,6).removeO(),x**4/8)
```
:::
::::

:::: exercise 作用量取驻值时，邻近路径的作用量可能更小 {#ex-5-3} ★★★
对 $L=(\dot q^2-\omega^2q^2)/2$，取 $\omega>0$，考察 $[0,T]$ 上的 $q=0$。求 $q_\epsilon=\epsilon\sin(\pi t/T)$ 的作用量，并解释 $T>\pi/\omega$ 时的情形。
::: solution
正弦和余弦的平方分别积分都得 $T/2$。故 $S[q_\epsilon]=\epsilon^2T[(\pi/T)^2-\omega^2]/4$，在给定条件下对非零 $\epsilon$ 为负。尽管 $q=0$ 满足运动方程且作用量为零，任意小的扰动仍有可能降低它。
```check
same(integrate(sin(pi*x)**2,(x,0,1)),S.Half)
same(integrate(cos(pi*x)**2,(x,0,1)),S.Half)
```
:::
::::

## 自测 {#quiz}

```quiz
? 定义虚位移时什么保持不变？
- [ ] 所有坐标
- [x] 时刻
- [ ] 机械能
> 在所选时刻的约束内改变坐标。

? 在这里的方程中，什么条件保证 $p_j$ 守恒？
- [x] $\partial L/\partial q_j=0$ 恒成立
- [ ] 初始 $q_j=0$
- [ ] 某点处 $U=0$
> 拉格朗日方程给出 $\dot p_j=\partial L/\partial q_j$。

? 转动的理想约束可因哪一项而产生功率？
- [ ] 虚位移中的 $\delta t$
- [ ] 所有情况下必需的摩擦力
- [x] 实际速度中的 $\partial\mathbf r_i/\partial t$
> 虚功为零时约束本身仍能运动。
```
