---
title: 外微分
part: 2
minutes: 90
needs: 微分形式、拉回与混合偏导数
lead: 在平面上除原点外的每一点附近都能光滑地选取角度。各个局部角度的微分却能拼合到整个去心平面。是否存在一个全局实函数，其微分就是拼合得到的一形式？
goals:
  - 定义外微分并核对乘积法则中的符号
  - 证明外微分与拉回可交换
  - 在星形区域构造势函数并识别全局障碍
---

## 先对系数求导 {#definition}

在 $\mathbb R^m$ 的开集上，对递增下标组 $I$，将坐标楔积 $dx^{i_1}\wedge\cdots\wedge dx^{i_k}$ 简记为 $dx^I$。每个光滑 $k$ 形式都能唯一写成 $\omega=\sum_I a_I\,dx^I$。定义其**外微分**为

$$
d\omega=\sum_I da_I\wedge dx^I,\qquad
da_I=\sum_j\partial_j a_I\,dx^j.
$$

所以 $d$ 把次数提高一，在函数上与通常的微分一致。新的微分放在**左边**。对 $\omega=P\,dx+Q\,dy$，需将 $dy\wedge dx$ 项重排，得到

$$
d\omega=(Q_x-P_y)\,dx\wedge dy.
$$

两个恒等式解释了其余运算法则。首先 $d^2=0$。在单项上连续应用两次 $d$，得到以下类型的项。

$$
(\partial_i\partial_j a_I)\,dx^i\wedge dx^j\wedge dx^I.
$$

$i=j$ 的项为零，交换下标的两项由混合偏导对称性与楔积反对称性相互抵消。其次，当 $\alpha$ 的次数为 $k$ 时，有分次乘积法则

$$
d(\alpha\wedge\beta)=d\alpha\wedge\beta+(-1)^k\alpha\wedge d\beta.
$$

事实上，对 $\alpha=a\,dx^I$ 和 $\beta=b\,dx^J$，对 $ab$ 求导产生两项。把 $db$ 移过 $dx^I$ 的 $k$ 个因子需要交换 $k$ 次。由线性即可推广到求和。

## 为什么流形上也有这个定义？ {#natural}

::: theorem 自然性
对欧氏开集之间的光滑映射 $F$ 及目标上的任一光滑形式，有

$$
d(F^*\omega)=F^*(d\omega).
$$
:::
::: proof
对单项 $a\,dy^{i_1}\wedge\cdots\wedge dy^{i_k}$ 考察。由[拉回公式](module_05_ZH.html#pullback)，系数变为 $a\circ F$，每个因子变为 $dF^{i_j}$。用乘积法则求导。对这些因子求导的项因 $d^2F^{i_j}=0$ 而为零。剩下的因子 $d(a\circ F)$ 由链式法则等于 $F^*(da)$，恰好得到外微分的拉回。
:::

将定理应用于转移映射，可知坐标定义在重叠处一致。因此在光滑流形上全局定义了 $d$。在坐标卡中作同样计算，即得流形间光滑映射的自然性。

## 闭形式与恰当形式 {#potential}

若 $d\omega=0$，则称 $\omega$ **闭**。若存在全局定义且次数低一的形式 $\eta$ 使 $\omega=d\eta$，则称 $\omega$ **恰当**。恰当形式必闭。在星形开集上的一形式也满足逆命题。

设 $U$ 关于原点为星形，即从零到任意 $x\in U$ 的线段都包含在 $U$ 中。对闭一形式 $\alpha=\sum_i a_i\,dx^i$，定义

$$
f(x)=\int_0^1\sum_i x^i a_i(tx)\,dt.
$$

闭性给出 $\partial_j a_i=\partial_i a_j$。在 $x$ 的局部，被积函数在紧参数区间上光滑，可以对积分求导。所得 $\partial_j f$ 的被积函数为

$$
\begin{aligned}
a_j(tx)+t\sum_i x^i\partial_j a_i(tx)
&=\frac{d}{dt}\bigl(t a_j(tx)\bigr).
\end{aligned}
$$

积分得 $\partial_j f=a_j(x)$，故 $df=\alpha$。平移后可对任意星形中心使用同一结论。流形上每点的坐标卡都能缩小到坐标球，因此每个闭一形式都局部恰当。

## 孔洞阻止全局势函数的存在 {#angle}

在去心平面上记 $r^2=x^2+y^2$，考虑角度形式

$$
\alpha=\frac{-y\,dx+x\,dy}{x^2+y^2}.
$$

其系数满足 $Q_x=P_y=(y^2-x^2)/r^4$，故它是闭的。在能光滑选取角度的区域中，代入极坐标得到 $d\theta$。沿单位圆 $\gamma(t)=(\cos t,\sin t)$ 有 $\gamma^*\alpha=dt$。从零积分到 $2\pi$ 得 $2\pi$。

若全局有 $\alpha=df$，则其拉回应为 $d(f\circ\gamma)$，积分应等于两个相同端点值之差。矛盾说明不存在全局势函数。闭一形式空间对恰当一形式空间取商，得到第一**德拉姆上同调**群。这个论证在去心平面上找到了一个非零的类，尚未对所有类进行分类。

::: compute 比较不同圆心的环路
对 $\gamma(t)=(c+\cos t,\sin t)$，角度形式拉回后为系数 $(1+c\cos t)/(1+c^2+2c\cos t)$ 乘 $dt$。以圈为单位近似计算其积分。应排除 $c=1$ 和 $c=-1$。前者在 $t=\pi$ 时经过缺失的原点，后者在 $t=0$ 时经过原点。
```python
from math import cos, pi

def turns(c, n):
    angles = (2*pi*(j+0.5)/n for j in range(n))
    return sum((1+c*cos(t))/(1+c*c+2*c*cos(t)) for t in angles)/n

for c in (0, 0.75, 1.1, 2):
    print(c, *(f"{abs(turns(c,n)):.6f}" for n in (16, 64, 256)))
```
```output
0 1.000000 1.000000 1.000000
0.75 0.990077 1.000000 1.000000
1.1 0.178732 0.002238 0.000000
2 0.000015 0.000000 0.000000
```
输出取绝对值以免零附近的微小舍入误差产生多余的负号。哪条环路需要更细的分割？考察 $t=\pi$ 附近的分母。
:::

## 练习 {#exercises}

:::: exercise 核对符号 {#ex-6-1} ★
求 $d(xy\,dx+x^2\,dy)$。
::: solution
用 $Q_x-P_y=2x-x=x$，得到 $x\,dx\wedge dy$。
```check
same(diff(x**2,x)-diff(x*y,y),x)
```
:::
::::

:::: exercise 恢复势函数 {#ex-6-2} ★★
在平面上为 $\alpha=(2xy+1)\,dx+x^2\,dy$ 找一个势函数。
::: solution
将第一系数对 $x$ 积分得 $f=x^2y+x+h(y)$。对 $y$ 求导得 $x^2+h'(y)$，故 $h$ 必为常数。取零就得到一个势函数。
```check
f=x**2*y+x
same(diff(f,x),2*x*y+1)
same(diff(f,y),x**2)
```
:::
::::

:::: exercise 角度积分 {#ex-6-3} ★★★
沿 $\gamma(t)=(3\cos(2t),-3\sin(2t))$ 拉回角度形式，其中 $0\le t\le2\pi$。求积分。
::: solution
分母为九，分子作用于速度的值为 $-18$。因此形式变成 $-2\,dt$，积分为 $-4\pi$。负号记录顺时针转了两圈。
```check
a,b=3*cos(2*t),-3*sin(2*t)
coef=trigsimp((a*diff(b,t)-b*diff(a,t))/(a**2+b**2))
same(coef,-2)
same(integrate(coef,(t,0,2*pi)),-4*pi)
```
:::
::::

## 自测 {#quiz}

```quiz

? 对任意光滑函数，$d(df)$ 是什么？
- [ ] 海森矩阵
- [x] 零
- [ ] 梯度
> 混合偏导对称性与楔积反对称性使各项抵消。

? 哪个命题在任意光滑流形上成立？
- [x] 每个恰当形式都闭
- [ ] 每个闭一形式都全局恰当
- [ ] 所有一形式都闭
> 连续应用两次 $d$ 结果为零。

? 若 $\alpha$ 为一形式，$f$ 为函数，哪个公式正确？
- [ ] $d(f\alpha)=f\,d\alpha$
- [ ] $d(f\alpha)=df\wedge\alpha-f\,d\alpha$
- [x] $d(f\alpha)=df\wedge\alpha+f\,d\alpha$
> $f$ 的次数为零，因此取正号。
```
