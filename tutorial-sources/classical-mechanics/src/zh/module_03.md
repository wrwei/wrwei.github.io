---
title: 动量与碰撞
part: 2
minutes: 80
needs: 模块 1–2 与向量投影
lead: 短暂碰撞中的力可能复杂得难以追踪。用冲量和坐标变换来预测两个相向物体的运动。
goals:
  - 联系外力冲量与总动量
  - 将质心平动与相对运动分开
  - 由给定恢复系数计算碰撞结果
---

## 划定系统边界 {#impulse}

想象一辆小车撞向另一辆。若只选第一辆车，接触力是外力。若把两车看作整体，依据牛顿第三定律，两个接触力相互抵消。若各质量恒定且内力两两等大反向，对牛顿方程求和得
$$
\mathbf P=\sum_i m_i\mathbf v_i,\qquad
\dot{\mathbf P}=\sum_i\mathbf F_i^{\mathrm{ext}},\qquad
\mathbf P(t_+)-\mathbf P(t_-)=\int_{t_-}^{t_+}\sum_i\mathbf F_i^{\mathrm{ext}}\,\dd t.
$$
积分就是外力的**冲量**，与动量同量纲。其水平分量可能为零，而竖直分量非零。可以逐个分量应用守恒关系。

若持续时间为 $\Delta t$ 的碰撞过程中总外力大小至多为 $B$，则其冲量大小至多为 $B\Delta t$。当该上界远小于单个物体动量变化的典型尺度时，在相应精度下可以忽略外力冲量。即使碰撞极短，内部接触冲量本身也可能很大。

## 动能去了哪里 {#centre}

对两个正质量，令 $M=m_1+m_2$、$\mu=m_1m_2/M$。定义质心 $\mathbf R$ 和相对位置 $\mathbf r$ 为
$$
\mathbf R=\frac{m_1\mathbf r_1+m_2\mathbf r_2}{M},\qquad
\mathbf r=\mathbf r_1-\mathbf r_2.
$$
因为 $\mathbf P=M\dot{\mathbf R}$，当外力合力为零时质心做匀速运动。记 $\mathbf V=\dot{\mathbf R}$、$\mathbf w=\dot{\mathbf r}$。反解两个方程得
$$
\mathbf v_1=\mathbf V+\frac{m_2}{M}\mathbf w,\qquad
\mathbf v_2=\mathbf V-\frac{m_1}{M}\mathbf w .
$$
代入平动动能之和。交叉项系数分别为 $\mu$ 和 $-\mu$，彼此相消。相对速率平方的系数为 $(m_1m_2^2+m_2m_1^2)/(2M^2)=\mu/2$。于是
$$
K=\frac12M\norm{\mathbf V}^2+\frac12\mu\norm{\mathbf w}^2 .
$$
总动量给定时第一项固定。第二项表示若两物体最终共同运动，平动动能可损失多少。碰撞过程中，形变、振动与发热都可吸收这部分能量。

## 接近速率与分离速率 {#impact}

在直线上取接触前从物体 1 指向物体 2 为正方向。碰前速度记为 $u_1,u_2$，满足 $u_1>u_2$，碰后速度记为 $v_1,v_2$。对不释放内部能量的碰撞模型，给定恢复系数 $0\le e\le1$ 并忽略外力冲量。此时
$$
V=\frac{m_1u_1+m_2u_2}{M},\qquad
v_1-v_2=-e(u_1-u_2).
$$
第二个方程提供了动量守恒以外的物理信息。记 $d=u_1-u_2$。利用逆变换与动能恒等式得
$$
v_1=V-\frac{m_2}{M}ed,\qquad
v_2=V+\frac{m_1}{M}ed,\qquad
K_{\rm in}-K_{\rm out}=\frac12\mu(1-e^2)d^2.
$$
弹性碰撞对应 $e=1$。在这个一维模型中，$e=0$ 时碰撞刚结束的两物体速度相等。仅凭碰后瞬间速度相等，无法确定它们后续的受力。

::: compute 动量固定时改变恢复系数
取质量 $2,1$，入射速度 $3,-1$。输出恢复系数、两个碰后速度、总动量与动能损失。
```python
from math import isclose

m1, m2, u1, u2 = 2, 1, 3, -1
mass = m1 + m2
mu = m1*m2/mass
V = (m1*u1+m2*u2)/mass
d = u1-u2
for e in (0, 0.5, 1):
    v1 = V-m2*e*d/mass
    v2 = V+m1*e*d/mass
    momentum = m1*v1+m2*v2
    loss = (m1*(u1*u1-v1*v1)+m2*(u2*u2-v2*v2))/2
    assert isclose(loss, mu*(1-e*e)*d*d/2, abs_tol=1e-12)
    print(e, f"{v1:.4f}", f"{v2:.4f}", f"{momentum:.4f}", f"{abs(loss):.4f}")
```
```output
0 1.6667 1.6667 5.0000 5.3333
0.5 1.0000 3.0000 5.0000 4.0000
1 0.3333 4.3333 5.0000 0.0000
```
三次碰撞总动量相同，分离速率依次为零、二和四。只有最后一次碰撞保留了全部平动动能。
:::

## 斜碰 {#normal}

对两个光滑圆盘，取接触时从圆心 1 指向圆心 2 的单位法向量 $\mathbf n$。设每个圆盘的质心都在圆心处，速度均指质心速度。瞬时无摩擦碰撞的接触冲量沿两质心连线，因此自转角速度不变。假设每个圆盘各自受到的外力冲量都可忽略。仅两者之和为零只能保证总动量守恒。只有法向分量 $d=(\mathbf u_1-\mathbf u_2)\cdot\mathbf n>0$ 进入恢复定律。物体 1 受冲量 $-J\mathbf n$，物体 2 受冲量 $J\mathbf n$。投影碰后相对速度得
$$
d-J(1/m_1+1/m_2)=-ed,\qquad J=\mu(1+e)d .
$$
每个物体的切向速度都不变。把法向分量 $d$ 代入动能损失公式，结论仍成立。此时即使 $e=0$，仍可有相对切向运动。若圆盘已在分离，再次应用碰撞规则就会错误地使其反向。

## 练习 {#exercises}

:::: exercise 交换速度 {#ex-3-1} ★
证明等质量物体在弹性正碰后交换速度。
::: solution
此时 $V=(u_1+u_2)/2$ 且 $e=1$。减去接近速率的一半得 $v_1=u_2$，加上它则得 $v_2=u_1$。
```check
same((u+v)/2-(u-v)/2,v)
same((u+v)/2+(u-v)/2,u)
```
:::
::::

:::: exercise 一次斜碰 {#ex-3-2} ★★
取 $m_1=m_2=1$、$\mathbf n=(1,0)$、$\mathbf u_1=(4,3)$、$\mathbf u_2=(0,-1)$ 与 $e=1/2$。求碰后速度和动能损失。
::: solution
有 $d=4$，$J=(1/2)(3/2)4=3$。速度变为 $(1,3)$ 和 $(3,-1)$。总动能从 $13$ 降到 $10$，损失 $3$。
```check
same(S.Half*(1+S.Half)*4,3)
same(S.Half*(25+1-10-10),3)
same(S.Half*S.Half*(1-S.Half**2)*16,3)
```
:::
::::

:::: exercise 更换参考系 {#ex-3-3} ★★★
在以常速度 $\mathbf U$ 平移的参考系中，推导变换后的动能，并证明总动量守恒时碰撞损失不变。
::: solution nocheck
展开 $\sum_i m_i\norm{\mathbf v_i-\mathbf U}^2/2$ 得 $K'=K-\mathbf U\cdot\mathbf P+M\norm{\mathbf U}^2/2$。两个附加项在碰前与碰后相等。尽管动能本身依赖参考系，作差时两项都会消去。
:::
::::

## 自测 {#quiz}

```quiz
? 总水平动量的变化取决于什么？
- [x] 外力的总水平冲量
- [ ] 仅内部接触力的大小
- [ ] 仅恢复系数
> 内部冲量在求和中相消。

? 在质心参考系中，哪一项表示动能？
- [ ] $M\norm{\mathbf V}^2/2$
- [ ] $M\norm{\mathbf w}^2/2$
- [x] $\mu\norm{\mathbf w}^2/2$
> 该参考系中整体平动消失。

? 在理想光滑圆盘碰撞中，每个圆盘的哪个速度分量不变？
- [ ] 法向分量
- [x] 切向分量
- [ ] 所有情形下沿入射速度的分量
> 冲量平行于接触法线。
```
