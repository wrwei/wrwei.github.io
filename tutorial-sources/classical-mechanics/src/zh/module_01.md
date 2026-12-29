---
title: 运动与牛顿定律
part: 1
minutes: 75
needs: 向量、求导与初等积分
lead: 把运动描述转化为微分方程，选择能揭示时间尺度的单位，再用极限情形检验答案。
goals:
  - 区分位置、速度、速率与加速度
  - 选择惯性参考系并建立受力方程
  - 求解线性阻力模型并解释其无量纲形式
---

## 曲线与计时 {#motion}

设一个质点沿半径为 $R$ 的圆运动。仅凭圆形轨迹，无法知道一圈需要多长时间、沿哪个方向运动或速率是否变化。位置随时间变化的函数 $\mathbf r(t)$ 既描述运动路径，也告诉我们质点何时到达各处。在固定直角坐标中，记
$$
\mathbf v=\dot{\mathbf r},\qquad
\mathbf a=\dot{\mathbf v},\qquad
v=\norm{\mathbf v}.
$$
速度是向量，速率是其大小。对 $\mathbf v\cdot\mathbf v=v^2$ 求导，当 $v>0$ 时有 $\mathbf v\cdot\mathbf a=v\dot v$。因此若速率恒定且为正，加速度与速度正交，也可能为零。在停止的瞬间，即使速度光滑，速率也可能不可微。

::: example 匀速圆周运动
若 $\mathbf r(t)=R(\cos\omega t,\sin\omega t)$ 且 $\omega\ne0$ 为常数，则速度为 $R\omega(-\sin\omega t,\cos\omega t)$，加速度为 $\mathbf a=-\omega^2\mathbf r$。速率为 $R\abs\omega$，加速度大小为 $v^2/R$。向内的加速度描述方向变化。
```check
position = r*Matrix([cos(w*t),sin(w*t)])
vel = position.diff(t)
acc = vel.diff(t)
same(acc,-w**2*position)
same(vel.dot(acc),0)
same(vel.dot(vel),r**2*w**2)
```
:::

## 方程中应该有哪些力 {#newton}

选取一个质量恒为 $m>0$ 的质点。在**惯性参考系**中，自由质点保持速度不变。牛顿第二定律将动量的变化率与外力之和联系起来。对恒定质量，
$$
\frac{\dd}{\dd t}(m\mathbf v)=m\mathbf a
=\sum_j\mathbf F_j(\mathbf r,\mathbf v,t).
$$
这是关于物理系统的模型假设。推导出的结论取决于代入哪些力学规律及采用哪些近似。要确定一条轨道，需要指定初始位置和速度。若力关于时间连续、关于位置与速度局部利普希茨且在初始时刻附近可取统一的利普希茨常数，则相应的一阶系统具有唯一局部解。

在圆周运动的例子中，所需径向合力为 $mv^2/R$，指向圆心。张力、引力或多个力的合力都可以提供它。若仅因轨迹是圆形就再加一个向内的力，就重复计算了同一个要求。牛顿第三定律中成对的相互作用力作用于不同物体，因此所选质点受到的力的反作用力应写入另一个物体的受力方程。

若两个参考系的坐标轴固定且相互平行，相对运动满足 $\mathbf r'=\mathbf r-\mathbf b-\mathbf U t$，其中 $\mathbf b,\mathbf U$ 为常向量，则两系测得的加速度相同。若原点改为沿 $\mathbf B(t)$ 运动，求两次导数得到 $m\ddot{\mathbf r}'=\sum_j\mathbf F_j-m\ddot{\mathbf B}$。附加项来自原点的加速度。这里坐标轴没有旋转。

## 重力与线性阻力 {#drag}

取向下为正，记位移为 $y$。假设重力加速度 $g>0$ 均匀，静止介质对有符号的速度 $v=\dot y$ 施加力 $-bv$，其中 $b>0$。线性阻力是一个理想化假设。有符号标量方程为
$$
m\dot v=mg-bv,\qquad v(0)=v_0,\quad y(0)=y_0.
$$
$b$ 的量纲为质量除以时间。令 $\dot v=0$ 得终端速度 $v_*=mg/b$。记 $\tau=m/b$，减去平衡方程，差值 $w=v-v_*$ 满足 $\dot w=-w/\tau$。因此
$$
\begin{aligned}
v(t)&=v_*+(v_0-v_*)e^{-t/\tau},\\
y(t)&=y_0+v_*t+(v_0-v_*)\tau(1-e^{-t/\tau}).
\end{aligned}
$$
对第二行求导可核查第一行。每经过 $\tau$ 个时间单位，速度与终端速度之差就缩小到原来的 $1/e$。若 $v_0<0$，在质点改变运动方向前阻力向下，符合符号约定。

## 由方程选择尺度 {#scaling}

令 $s=t/\tau$、$V=v/v_*$ 和 $Y=(y-y_0)/(v_*\tau)$。由于 $v_*/\tau=g$，方程化为
$$
\frac{\dd V}{\dd s}=1-V,\qquad \frac{\dd Y}{\dd s}=V.
$$
在此模型中，所有从静止释放的运动都遵循同一组无量纲曲线 $V=1-e^{-s}$ 与 $Y=s-1+e^{-s}$。当 $s$ 很小时，$Y=s^2/2+O(s^3)$，所以 $y-y_0=gt^2/2+O(gt^3/\tau)$。固定 $t$ 并令 $b\downarrow0$，也就证明了只受重力时的极限。直接把 $b=0$ 代入 $mg/b$ 会掩盖这个极限。

::: compute 比较两种时间尺度
选用一致单位并令 $g=10$。比较质量不同、线性阻力系数相同的两个物体。分别在释放后经过半个时间常数和两个时间常数时观察。
```python
from math import expm1

g, b = 10, 2
for mass in (1, 4):
    tau = mass/b
    terminal = g*tau
    for s in (0.5, 2.0):
        time = s*tau
        speed = -terminal*expm1(-s)
        distance = terminal*tau*(s+expm1(-s))
        print(mass, time, f"{speed:.4f}", f"{distance:.4f}",
              f"{speed/terminal:.5f}", f"{distance/(terminal*tau):.5f}")
```
```output
1 0.25 1.9673 0.2663 0.39347 0.10653
1 1.0 4.3233 2.8383 0.86466 1.13534
4 1.0 7.8694 4.2612 0.39347 0.10653
4 4.0 17.2933 45.4134 0.86466 1.13534
```
相同无量纲时刻的最后两列一致，带单位的速率和距离却不同。函数 expm1 在 $z$ 很小时能准确计算 $e^z-1$。在极短时间下，位移公式仍有消去误差，此时可利用上面的展开式。
:::

## 练习 {#exercises}

:::: exercise 恒力 {#ex-1-1} ★
质量为 $m$ 的质点受恒力 $\mathbf F$。由初值 $\mathbf r_0,\mathbf v_0$ 推导位置。换到匀速平移的参考系后，结果怎样变化？
::: solution nocheck
积分两次得 $\mathbf r=\mathbf r_0+\mathbf v_0t+\mathbf Ft^2/(2m)$。换系后将初值换为 $\mathbf r_0-\mathbf b,\mathbf v_0-\mathbf U$。二次项不变。
:::
::::

:::: exercise 终端速率的一半 {#ex-1-2} ★★
在线性阻力模型中从静止出发，求达到 $v_*/2$ 所需的时间与距离。
::: solution
解 $1-e^{-s}=1/2$ 得 $s=\log 2$。所需时间为 $\tau\log 2$，距离为 $v_*\tau(\log 2-1/2)$。由 $\log 2>1/2$ 知距离为正。
```check
same(1-exp(-log(2)),S.Half)
same((s-1+exp(-s)).subs(s,log(2)),log(2)-S.Half)
holds(log(2)>S.Half)
```
:::
::::

:::: exercise 向上的初速度 {#ex-1-3} ★★★
设 $v_0=-u$，其中 $u>0$。求速度变号前经过的时间以及上升的高度，并证明高度为正。
::: solution
在转向时刻 $e^{-t/\tau}=v_*/(v_*+u)$，故 $t=\tau\log(1+u/v_*)$。代入位移公式得上升高度 $y_0-y=\tau[u-v_*\log(1+u/v_*)]$。由于 $z>0$ 时 $\log(1+z)=\int_0^z(1+s)^{-1}\,\dd s<z$，故该高度为正。
```check
same(v-(u+v)*v/(u+v),0)
same((u+v)*(1-v/(u+v)),u)
```
:::
::::

## 自测 {#quiz}

```quiz
? 在圆周上以恒定的正速率运动时，哪个量会变化？
- [ ] 速度的大小
- [x] 速度向量
- [ ] 质量
> 速率恒定时方向仍在转动。

? 在线性阻力模型中，哪个量具有时间量纲？
- [x] $m/b$
- [ ] $b/m$
- [ ] $mg/b$
> 阻力系数的量纲是质量除以时间。

? 所选质点受到的力，其反作用力作用在哪里？
- [ ] 按定义作用于同一质点
- [ ] 在参考系原点
- [x] 在另一个相互作用的物体上
> 这一对力分别出现在不同物体的受力方程中。
```
