---
title: 中心力与开普勒轨道
part: 2
minutes: 110
needs: 模块 2–3、叉积与极坐标
lead: 从两个守恒量推导轨道。一个确定运动平面与面积速度，另一个在角动量已知时确定轨道形状。
goals:
  - 把引力二体问题化为相对运动
  - 推导轨道方程并为解分类
  - 从角动量守恒推导椭圆轨道周期
---

## 运动确定的平面 {#torque}

对于相对固定惯性原点运动的恒定质量质点，角动量为 $\mathbf L=\mathbf r\times m\dot{\mathbf r}$。求导时 $\dot{\mathbf r}\times m\dot{\mathbf r}$ 为零，余项为相对该原点的力矩，
$$
\dot{\mathbf L}=\mathbf r\times\mathbf F .
$$
中心力沿着连接质点与原点的直线，因此力矩为零。若 $\mathbf L\ne0$，位置和速度都位于垂直于 $\mathbf L$ 的固定平面内。零角动量允许径向运动，需要单独处理。

对仅受相互牛顿引力的两个质点，记 $\mathbf r=\mathbf r_1-\mathbf r_2$、$r=\norm{\mathbf r}>0$。它们的加速度为 $-Gm_2\mathbf r/r^3$ 和 $Gm_1\mathbf r/r^3$。相减得
$$
\ddot{\mathbf r}=-\gamma\frac{\mathbf r}{r^3},\qquad
\gamma=G(m_1+m_2).
$$
在相对运动方程两边乘以约化质量 $\mu$，右端就还原为引力 $-Gm_1m_2\mathbf r/r^3$。质心做匀速运动。相对角动量与相对能量分别除以 $\mu$，得到守恒的**比**角动量与比能量
$$
\mathbf h=\mathbf r\times\dot{\mathbf r},\qquad
\varepsilon=\tfrac12\norm{\dot{\mathbf r}}^2-\frac\gamma r.
$$

## 用有效势能描述径向运动 {#radial}

在运动平面内选极坐标，使正方向满足 $h=\norm{\mathbf h}=r^2\dot\theta>0$。微小角度扫过的面积为 $\dd A=r^2\,\dd\theta/2$，故 $\dot A=h/2$。在角动量非零时，**任何**中心力都使相等时间内扫过的面积相等。

径向与横向单位向量求导得 $\dot{\mathbf e}_r=\dot\theta\mathbf e_\theta$ 以及 $\dot{\mathbf e}_\theta=-\dot\theta\mathbf e_r$。因此 $\dot{\mathbf r}=\dot r\mathbf e_r+r\dot\theta\mathbf e_\theta$，径向加速度是 $\ddot r-r\dot\theta^2$。代入 $\dot\theta=h/r^2$ 得
$$
\varepsilon=\tfrac12\dot r^2+U_{\rm eff}(r),\qquad
U_{\rm eff}(r)=\frac{h^2}{2r^2}-\frac\gamma r,\qquad
\ddot r=-U_{\rm eff}'(r).
$$
有效势能的第一项来自横向动能。当 $r\downarrow0$ 时该项占主导，有效势能趋于正无穷。因此 $h>0$ 的有限能量运动不会发生碰撞。唯一极小点为 $p=h^2/\gamma$，在此处若 $\dot r=0$，就得到圆轨道。

## 圆锥曲线方程 {#conic}

因为 $\theta$ 严格递增，可以用它作自变量。令 $u=1/r$，本段用撇号表示对 $\theta$ 求导。由 $\dot\theta=hu^2$ 得 $\dot r=-hu'$ 和 $\ddot r=-h^2u^2u''$。代入 $\ddot r=h^2/r^3-\gamma/r^2$，消去因子 $h^2u^2$，得到线性方程
$$
u''+u=\frac1p,\qquad
r(\theta)=\frac{p}{1+e\cos(\theta-\theta_0)} .
$$
齐次项 $A\cos\theta+B\sin\theta$ 可合并为振幅为 $e/p\ge0$ 的一个余弦项。若 $e>0$，最近点对应 $\theta_0$。只保留分母为正的角度。将 $u$ 和 $u'$ 代入 $\varepsilon=h^2[(u')^2+u^2]/2-\gamma u$ 得
$$
e^2=1+\frac{2\varepsilon h^2}{\gamma^2}.
$$
比能量为负时得到椭圆，其中 $e=0$ 时为圆。比能量为零给出抛物线，正时给出双曲线的一支。作几何检验时取 $\theta_0=0$，写成 $r=p-ex$。平方得 $(1-e^2)x^2+2pex+y^2=p^2$。回到未平方的方程时要保留原来的符号条件。

## 轨道时钟 {#period}

当 $e<1$ 时，配方得半长轴 $a=p/(1-e^2)$ 和半短轴 $b=a\sqrt{1-e^2}$。长轴两端到该焦点的距离分别是 $a(1-e)$ 和 $a(1+e)$。能量关系化为 $\varepsilon=-\gamma/(2a)$。用面积 $\pi ab$ 除以面积速度，再利用 $h^2=\gamma a(1-e^2)$ 得
$$
T=\frac{2\pi ab}{h}=2\pi\sqrt{a^3/\gamma}.
$$
因此总质量固定时，半长轴相同的所有椭圆具有相同周期。沿轨道的速率却可能相差很大。结合 $\varepsilon$ 的两个公式，得到相对速率满足 $v^2=\gamma(2/r-1/a)$。

::: compute 比较三个椭圆
固定 $\gamma=a=1$。用最近距离和该处速率重建能量、角动量及周期。
```python
from math import sqrt, pi

for e in (0, 0.5, 0.9):
    rp = 1-e
    vp = sqrt(2/rp-1)
    h = rp*vp
    energy = vp*vp/2-1/rp
    b = sqrt(1-e*e)
    period = 2*pi*b/h
    print(e, f"{vp:.6f}", f"{h:.6f}", f"{energy:.6f}", f"{period:.6f}")
```
```output
0 1.000000 1.000000 -0.500000 6.283185
0.5 1.732051 0.866025 -0.500000 6.283185
0.9 4.358899 0.435890 -0.500000 6.283185
```
偏心率越大，近点处运动越快。若用固定步长模拟，可能需要缩小步长，才能准确描述这一段运动。
:::

::: widget name=kepler-sectors
取 $a=\gamma=1$。先选圆轨道，时长为 $T/8$。两块扇形的夹角都是 $45^\circ$。保持时长不变，把 $e$ 调到 $0.6$。预测哪个角增大。能否不求角度直接算出一块区域的面积？

椭圆总面积为 $\pi b$，其中 $b=\sqrt{1-e^2}$。在时间 $T/8$ 内，每个扇形的面积都占总面积的 $1/8$。当 $e=0.6$ 时，每块面积为 $\pi(0.8)/8=\pi/10$。以焦点为原点，椭圆上的点坐标为 $(\cos u-e,b\sin u)$，参数 $u$ 称为**偏近点角**。扫过的面积微元为 $(x\,\dd y-y\,\dd x)/2=b(1-e\cos u)\,\dd u/2$。从最近点积分得到 $b(u-e\sin u)/2$。所以走过周期的 $f$ 倍要解 $u-e\sin u=2\pi f$。左边导数至少为 $1-e>0$，故可用二分法。从最远点出发时初始参数增加 $\pi$，增量方程中的减号变为加号。图中角度以焦点为顶点，从各自的初始半径量起。
:::

## 练习 {#exercises}

:::: exercise 还原椭圆 {#ex-4-1} ★
当 $\gamma=1$ 时，最近与最远距离分别为 $1$ 和 $3$。求 $a,e,h^2$ 以及两点的速率之比。
::: solution
两距离之和为 $2a=4$，差为 $2ae=2$，故 $a=2$、$e=1/2$ 且 $h^2=a(1-e^2)=3/2$。两点处运动均沿横向，所以 $r_pv_p=r_av_a=h$，即 $v_p/v_a=3$。
```check
same(2*(1-S.Half**2),Rational(3,2))
same((1+S.Half)/(1-S.Half),3)
```
:::
::::

:::: exercise 径向扰动 {#ex-4-2} ★★
固定非零 $h$，在半径为 $p$ 的圆轨道附近线性化径向方程。比较所得角频率与圆轨道角速度。
::: solution
当 $h^2=\gamma p$ 时，$U_{\rm eff}''(p)=3h^2/p^4-2\gamma/p^3=\gamma/p^3$。故 $\delta=r-p$ 在一阶近似下满足 $\ddot\delta+(\gamma/p^3)\delta=0$。其角频率 $\sqrt{\gamma/p^3}$ 等于所选方向下的 $h/p^2$。
```check
p,gamma = symbols('p gamma',positive=True)
U = gamma*p/(2*r**2)-gamma/r
same(diff(U,r).subs(r,p),0)
same(diff(U,r,2).subs(r,p),gamma/p**3)
```
:::
::::

:::: exercise 逃逸与径向运动 {#ex-4-3} ★★★
从半径 $r_0$ 处沿切向发射，求逃逸所需的最小初速率。为什么不能仅凭 $e$ 为径向发射分类？
::: solution nocheck
到达任意远处要求 $\varepsilon\ge0$。取等号时 $v=\sqrt{2\gamma/r_0}$，切向发射有 $h>0$、$p=2r_0$ 且 $e=1$，从无界抛物线顶点出发。若 $h=0$，$e^2$ 的表达式对任何能量都给出一，角度也不能用作时钟。径向运动需用有符号速度和能量来研究。
:::
::::

## 自测 {#quiz}

```quiz
? 相等时间内扫过相等面积的原因是什么？
- [ ] 速率恒定
- [x] 相对力心的力矩为零
- [ ] 必须是圆轨道
> 面积速度是比角动量大小的一半。

? 若 $h>0$ 且 $\varepsilon>0$，引力轨道是什么？
- [ ] 椭圆
- [ ] 抛物线
- [x] 双曲线
> 偏心率大于一。

? 总质量固定，$a$ 变成四倍时，周期变成多少倍？
- [x] $8$
- [ ] $4$
- [ ] $16$
> 指数为 $3/2$。
```
