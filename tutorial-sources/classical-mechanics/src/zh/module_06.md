---
title: 刚体转动与转动惯量
part: 3
minutes: 90
needs: 模块 3–5 与初等重积分
lead: 圆环与实心圆盘从同一斜坡上开始滚动。预测谁先到达底端，再检验接触处能否支持所假设的运动。
goals:
  - 分离质心平动与刚体转动
  - 用平行轴定理计算绕不同转轴的转动惯量
  - 推导滚动加速度和所需摩擦力
---

## 平面刚体运动 {#rigid}

考察一个各点间距离恒定、在平面内平移和转动的刚性质点系。记质心为 $\mathbf R$，$\mathbf V=\dot{\mathbf R}$ 且 $\boldsymbol\rho_i=\mathbf r_i-\mathbf R$。所有相对向量都转过同一个角度 $\theta$，因此对平面旋转矩阵求导得
$$
\mathbf v_i=\mathbf V+\omega\mathbf e_z\times\boldsymbol\rho_i,\qquad
\omega=\dot\theta .
$$
这里 $\mathbf e_z$ 是平面的单位法向量。由于 $\sum_i m_i\boldsymbol\rho_i=0$，总动能中的交叉项消失。其余各项给出
$$
K=\tfrac12M\norm{\mathbf V}^2+\tfrac12 I_C\omega^2,\qquad
I_C=\sum_i m_i\norm{\boldsymbol\rho_i}^2 .
$$
**转动惯量** $I_C$ 针对穿过质心且垂直于平面的轴。其量纲为质量乘以长度平方。轴固定时，把质量向外移动会增加达到给定角速率所需的能量。

相对质心的角动量法向分量为 $\sum_i m_i(\boldsymbol\rho_i\times\dot{\boldsymbol\rho}_i)\cdot\mathbf e_z=I_C\omega$。求导时，质心加速度引出的项含有 $\sum_i m_i\boldsymbol\rho_i$，所以为零。若内力合力与总力矩均为零，平面运动方程就是
$$
M\dot{\mathbf V}=\mathbf F_{\rm ext},\qquad
I_C\dot\omega=\tau_{C,z}^{\rm ext}.
$$
该标量转动方程利用了固定的法向方向。在一般三维转动中，惯量是张量，角动量未必与角速度同向。

## 质量分布与轴的选择 {#inertia}

对连续物体，求和变为 $I=\int r_\perp^2\,\dd m$，其中 $r_\perp$ 是到所选轴的距离。质量为 $M$、半径为 $R$ 的薄圆环绕过圆心的法线转动时，$I_C=MR^2$，因为每个质量元到轴的距离都是 $R$。

::: example 均匀圆盘
面密度为 $\sigma=M/(\pi R^2)$。半径 $r$ 处的薄圆环质量为 $2\pi r\sigma\,\dd r$。所以
$$
I_C=2\pi\sigma\int_0^R r^3\,\dd r=\tfrac12 MR^2 .
$$
同质量同半径下，结果为圆环的一半是合理的，因为圆盘有不少质量更接近转轴。
```check
M,R = symbols("M R",positive=True)
sigma = M/(pi*R**2)
same(integrate(2*pi*sigma*x,(x,0,R)),M)
same(integrate(2*pi*sigma*x**3,(x,0,R)),M*R**2/2)
```
:::

若平行轴在平面内平移了向量 $\mathbf d$，展开 $\norm{\boldsymbol\rho_i-\mathbf d}^2$。相对质心的加权线性项再次消失，得到**平行轴定理**
$$
I_{\rm shifted}=I_C+M\norm{\mathbf d}^2 .
$$
这个简单加法公式要求参考轴通过质心。无论物体是否真的绕其中某根轴转动，该定理都适用于转动惯量本身。

## 圆盘能否无滑动地滚下 {#rolling}

取质心位于几何中心的圆形物体，写成 $I_C=\kappa MR^2$。令它沿倾角 $0<\alpha<\pi/2$ 的固定直斜面滚下。假设重力均匀、接触刚性且无滚动阻力。沿斜面向下选为平移正方向，沿滚下方向转动选为转动正方向。瞬时接触点相对地面的速度为 $v-R\omega$，故纯滚动满足
$$
v=R\omega,\qquad a=R\dot\omega .
$$
记沿斜面向上的有符号摩擦力为 $f$。重力和支持力对质心的力矩都为零。沿斜面的平动方程及相对质心的转动方程为
$$
Ma=Mg\sin\alpha-f,\qquad I_C\dot\omega=fR .
$$
在这一滚下过程中，第二式给出 $f=\kappa Ma>0$。代入第一式得
$$
a=\frac{g\sin\alpha}{1+\kappa},\qquad
f=\frac{\kappa}{1+\kappa}Mg\sin\alpha .
$$
由 $N=Mg\cos\alpha$ 和静摩擦系数 $\mu_s$，条件 $f\le\mu_s N$ 要求 $\mu_s\ge\kappa\tan\alpha/(1+\kappa)$。若不满足，无滑动假设就不自洽。滑动模型需要新的摩擦定律，并分别为 $v$ 和 $\omega$ 列方程。

## 独立核查能量 {#contact}

在固定表面上纯滚动时，物体上瞬间接触的那一点静止。摩擦力的功率为零。等价地说，平动功率 $-fv$ 和转动功率 $fR\omega$ 相消。从静止下降竖直高度 $H$ 后，
$$
MgH=\tfrac12M(1+\kappa)v^2.
$$
由 $H=s\sin\alpha$ 得 $v^2=2as$，与前面一致。虽然瞬时接触点速度为零，该物质点通常仍有非零加速度。滚动过程中，物体上与斜面接触的点在不断更换。

::: compute 比较滚动物体
斜面长 $4$ 米，倾角 $30$ 度，取 $\mu_s=0.25$。输出 $\kappa$、所需最小静摩擦系数和纯滚动可行时预计的下滑时间，单位为秒。
```python
from math import radians, sin, tan, sqrt, isclose

s, angle, g, friction = 4, radians(30), 9.81, 0.25
for kappa in (0.4, 0.5, 1.0):
    minimum = kappa*tan(angle)/(1+kappa)
    if friction < minimum:
        print(kappa, f"{minimum:.4f}", "---")
        continue
    a = g*sin(angle)/(1+kappa)
    time = sqrt(2*s/a)
    speed = a*time
    assert isclose(0.5*(1+kappa)*speed**2, g*s*sin(angle))
    print(kappa, f"{minimum:.4f}", f"{time:.4f}")
```
```output
0.4 0.1650 1.5111
0.5 0.1925 1.5641
1.0 0.2887 ---
```
圆环所需的静摩擦力超过了最大静摩擦力，因此用短横线表示没有相应的纯滚动时间。若摩擦足够大，圆盘因 $\kappa$ 较小而比圆环更早到达。
:::

::: widget name=rolling-limit
在 $30^\circ$ 斜面上取 $\mu_s=0.25$，圆盘和圆环谁能从静止开始纯滚动？增大 $\mu_s$，观察加速度何时停止变化。再把系数降到零。滑得越厉害，能量损失一定越大吗？

圆盘要求 $\mu_s\ge\tan(30^\circ)/3\approx0.19245$，而圆环要求 $\mu_s\ge\tan(30^\circ)/2\approx0.28868$。若静摩擦条件不成立，这里另**选取**动摩擦模型 $\mu_k=0.8\mu_s$，并假设接触处向下滑。令 $A=a/g$、$B=R\dot\omega/g$。代入沿斜面向上的摩擦力 $f=\mu_k Mg\cos\alpha$，由平动和转动方程得
$$
A=\sin\alpha-\mu_k\cos\alpha,\qquad B=\mu_k\cos\alpha/\kappa .
$$
静摩擦条件不成立意味着 $A>B$，于是 $t>0$ 时滑动速度 $(A-B)gt$ 确实为正。经过时间 $t$，质心走了 $Agt^2/2$，两表面相对滑动的距离是 $(A-B)gt^2/2$。摩擦耗散的能量为 $f$ 乘以后一个距离。取 $\mu_s=0$ 时滑动距离最大，但力为零。纯滚动时则是滑动距离为零。
:::

## 练习 {#exercises}

:::: exercise 细杆 {#ex-6-1} ★
均匀细杆长为 $\ell$，质量为 $M$。两条转轴均垂直于杆，分别通过杆的中心和一端。求细杆绕这两条轴的转动惯量。
::: solution
将 $(M/\ell)x^2$ 从 $-\ell/2$ 积分至 $\ell/2$ 得 $I_C=M\ell^2/12$。加上 $M(\ell/2)^2$ 得 $I_{\rm end}=M\ell^2/3$。
```check
ell = symbols('ell',positive=True)
rod = integrate(M*x*x/ell,(x,-ell/2,ell/2))
same(rod,M*ell**2/12)
same(rod+M*(ell/2)**2,M*ell**2/3)
```
:::
::::

:::: exercise 复摆 {#ex-6-2} ★★
让练习 1 的杆绕固定端在竖直平面内摆动。求小角周期，以及具有相同极限周期的单摆长度。
::: solution
重力对支点的力矩为 $-Mg(\ell/2)\sin\theta$。除以 $M\ell^2/3$ 并线性化得 $\ddot\theta+3g\theta/(2\ell)=0$。周期趋于 $2\pi\sqrt{2\ell/(3g)}$，等效单摆长度为 $2\ell/3$。
```check
same((M*ell/2)/(M*ell**2/3),3/(2*ell))
```
:::
::::

:::: exercise 空心圆柱 {#ex-6-3} ★★★
一个均匀厚壁圆柱内半径为 $R/2$，外半径为 $R$。求 $\kappa$，并在 $\mu_s=1/4$ 时求从静止开始纯滚动所允许的最大斜面倾角。
::: solution
用比值 $\int_{R/2}^R r^3\,\dd r/\int_{R/2}^R r\,\dd r=5R^2/8$ 计算 $I_C/M$。于是 $\kappa=5/8$，$\tan\alpha\le(1+\kappa)/(4\kappa)=13/20$。最大倾角为 $\arctan(13/20)$。
```check
kap = integrate(x**3,(x,R/2,R))/integrate(x,(x,R/2,R))/R**2
same(kap,Rational(5,8))
same((1+kap)/(4*kap),Rational(13,20))
```
:::
::::

## 自测 {#quiz}

```quiz
? 把质量移到离固定轴更远处，转动惯量怎样变化？
- [ ] 减小。
- [ ] 不变。
- [x] 增大。
> 每项贡献含有距离的平方。

? 从静止沿固定斜面纯滚动时，静摩擦力的瞬时总功率是多少？
- [x] $0$
- [ ] 对每个正速率都是 $-fv$
- [ ] 对每个正速率都是 $fR\omega$
> 作用点瞬时静止。

? 解出滚动方程后必须核查哪个条件？
- [ ] 始终有 $f=\mu_s N$
- [x] $\abs{f}\le\mu_s N$
- [ ] $N=0$
> 静摩擦力可在界限内取所需的值。
```
