---
title: 振动与共振
part: 1
minutes: 75
needs: 模块 2、复数与三角函数
lead: 弹簧可能缓慢复位，也可能来回振动。若反复施力，振幅还可能逐渐增大。找出区分这些行为的参数条件。
goals:
  - 用特征根求解二阶齐次方程
  - 跟踪机械能并区分三种阻尼状态
  - 计算受迫振幅，辨别共振的两种情形
---

## 从受力分析到微分方程 {#spring}

设 $x$ 表示偏离平衡位置的位移。劲度系数为 $k>0$ 的弹簧施加回复力 $-kx$，系数为 $c\ge0$ 的黏性阻尼器施加阻力 $-cx'$。对质量 $m>0$ 和外力 $F(t)$，牛顿定律给出

$$
mx''+cx'+kx=F(t).
$$

令 $2\gamma=c/m$，$\omega_0^2=k/m$，$f=F/m$。本课中的频率均指角频率，$\omega_0>0$ 为固有角频率。外力连续时，初始位移 $x(0)$ 和初始速度 $x'(0)$ 两个数据确定运动。原方程乘以 $x'$ 后，可以得到检验计算的另一种方法。

$$
\frac{d}{dt}\left(\frac{m(x')^2}{2}+\frac{kx^2}{2}\right)
=F(t)x'-c(x')^2.
$$

括号中的两项分别是动能和弹性势能。没有外力时总能量不能增加。有外力时，力与速度之积给出外力做功的功率。

## 解读特征根 {#damping}

当 $f=0$ 时，尝试 $x=e^{rt}$，得到**特征方程** $r^2+2\gamma r+\omega_0^2=0$。不同的根对应的指数解线性无关。由于方程线性且齐次，解的线性组合仍是解。

- **过阻尼**，$\gamma>\omega_0$。两个负实根 $r_\pm=-\gamma\pm\sqrt{\gamma^2-\omega_0^2}$ 给出 $x=Ae^{r_+t}+Be^{r_-t}$。
- **临界阻尼**，$\gamma=\omega_0$。令 $x=e^{-\gamma t}u(t)$，方程化为 $u''=0$，因此 $x=(A+Bt)e^{-\gamma t}$。
- **振荡情形**，$0\le\gamma<\omega_0$。根为 $-\gamma\pm i\omega_d$，其中 $\omega_d=\sqrt{\omega_0^2-\gamma^2}$，对应 $x=e^{-\gamma t}(A\cos\omega_d t+B\sin\omega_d t)$。当 $\gamma=0$ 时为无阻尼，当 $0<\gamma<\omega_0$ 时为欠阻尼。

::: example 从静止状态释放
对 $x''+2x'+5x=0$，特征根为 $-1\pm2i$。令 $x(0)=1$，$x'(0)=0$。第一条条件给出 $A=1$。由乘积法则有 $x'(0)=-A+2B$，故 $B=1/2$。运动为

$$
x(t)=e^{-t}(\cos 2t+\tfrac12\sin 2t).
$$
```check
X_=exp(-t)*(cos(2*t)+sin(2*t)/2)
same(diff(X_,t,2)+2*diff(X_,t)+5*X_,0)
same([X_.subs(t,0),diff(X_,t).subs(t,0)],[1,0])
```
:::

## 外力驱动下的振动 {#resonance}

外部输入为 $f_0\cos(\omega t)$，$f_0>0$ 时，先对复输入 $f_0e^{i\omega t}$ 求解，再取实部。代入 $x_p=Ce^{i\omega t}$ 得

$$
(\omega_0^2-\omega^2+2i\gamma\omega)C=f_0.
$$

若 $\gamma>0$，所有自由解都会衰减，留下的稳态响应（$\omega=0$ 时为常量）的振幅为

$$
|C|=\frac{f_0}{\sqrt{(\omega_0^2-\omega^2)^2+4\gamma^2\omega^2}}.
$$

要在 $\omega\ge0$ 时最大化振幅，可把分母的平方看作 $z=\omega^2$ 的二次函数并求最小值。无约束最小值点为 $z=\omega_0^2-2\gamma^2$。只有 $\gamma<\omega_0/\sqrt2$ 时峰值才出现在正频率处。其频率与自由振动频率 $\omega_d$ 不同。

::: compute 定位峰值
取 $f_0=1,\omega_0=2$。对每个阻尼率依次输出峰值频率、最大振幅与固有频率处的振幅。
```python
from math import hypot, sqrt

def amplitude(w, gamma):
    return 1/hypot(4-w*w, 2*gamma*w)

for gamma in (0.1, 0.5, 1):
    peak = sqrt(max(0, 4-2*gamma**2))
    values = peak, amplitude(peak, gamma), amplitude(2, gamma)
    print(gamma, *(round(v, 4) for v in values))
```
```output
0.1 1.995 2.5031 2.5
0.5 1.8708 0.5164 0.5
1 1.4142 0.2887 0.25
```
:::

::: example 无阻尼系统在固有频率处受迫
对于 $x''+4x=\cos(2t)$，复系数方程变为 $0C=1$，因为试探振动本身就是自由解。改用 $t$ 乘上正弦函数。把 $t\sin(2t)$ 求两次导数，再加上自身的四倍，得到 $4\cos(2t)$。因此当初始位移和速度都为零时，

$$
x(t)=\tfrac14 t\sin(2t).
$$

振动包络随时间线性增长，在 $t=n\pi$（$n=0,1,\ldots$）时有 $x=0$、$x'=t/2$。尽管瞬时输入功率可能变号，在这些时刻测得的单位质量能量却按 $t^2/8$ 增长。这就是无阻尼共振。
```check
res_=t*sin(2*t)/4
same(diff(res_,t,2)+4*res_,cos(2*t))
same([res_.subs(t,0),diff(res_,t).subs(t,0)],[0,0])
```
:::

## 输入功率去了哪里？ {#phase}

重新令 $\gamma>0$。复系数还记录了位移相对驱动力的滞后。记 $C=Ae^{-i\phi}$，其中 $A=|C|$。复分母 $\omega_0^2-\omega^2+2i\gamma\omega$ 的辐角 $\phi$ 位于 $[0,\pi]$ 内。因此即使 $\omega>\omega_0$、分母实部为负，也能确定正确的象限。

$$
x_p(t)=A\cos(\omega t-\phi),\qquad
\phi=\operatorname{atan2}(2\gamma\omega,\omega_0^2-\omega^2).
$$

::: widget name=drive-response
这里 $f_0=1$ 且 $\omega_0=2$。保持 $\omega=2$ 不变并调节阻尼，相位滞后是否变化？然后逐渐增加阻尼，观察位移振幅峰值的位置。
:::

在 $\omega=\omega_0$ 时分母是正虚数，故 $\phi=\pi/2$。位移滞后四分之一个周期，此时**速度**与外力同相。对任意 $\omega>0$，稳态下每过一个周期能量就回到初始值。因此平均输入功率等于平均耗散功率，

$$
\langle F x'\rangle=c\langle(x')^2\rangle
=\frac{cA^2\omega^2}{2}
=\frac{cf_0^2}{2\left[(\omega_0^2/\omega-\omega)^2+4\gamma^2\right]}.
$$

最后一个表达式恰在 $\omega_0$ 处达到最大。因此把问题从位移最大改为吸收功率最大，就会改变应选的驱动频率。
```check
g_,w_,w0_=symbols("g_ w_ w0_",positive=True)
D_=(w0_**2-w_**2)**2+4*g_**2*w_**2
same(D_/w_**2,(w0_**2/w_-w_)**2+4*g_**2)
same(integrate(sin(t)**2,(t,0,2*pi))/(2*pi),Rational(1,2))
```

## 练习 {#exercises}

:::: exercise 两种衰减速率 {#ex-3-1} ★
求解 $x''+5x'+6x=0$，$x(0)=1,x'(0)=0$。
::: solution
根为 $-2,-3$。由 $A+B=1$ 和 $-2A-3B=0$ 得 $A=3,B=-2$，故解为 $3e^{-2t}-2e^{-3t}$。
```check
same(solve([a+b-1,-2*a-3*b],[a,b]),{a:3,b:-2})
same(factor(x**2+5*x+6),(x+2)*(x+3))
```
:::
::::

:::: exercise 一个二重根 {#ex-3-2} ★★
求临界阻尼方程 $x''+4x'+4x=0$ 满足 $x(0)=0,x'(0)=1$ 的解。它在 $t\ge0$ 的范围内何时达到最大值？
::: solution
写成 $(A+Bt)e^{-2t}$。初值得 $A=0,B=1$。导数 $(1-2t)e^{-2t}$ 在 $t=1/2$ 处由正变负。
```check
U_=t*exp(-2*t)
same(diff(U_,t,2)+4*diff(U_,t)+4*U_,0)
same(diff(U_,t),(1-2*t)*exp(-2*t))
```
:::
::::

:::: exercise 能自由振动但没有正频率峰值 {#ex-3-3} ★★★
取 $\omega_0=2,\gamma=3/2$。系统能否自由振动？受迫振幅在哪个非负频率最大？
::: solution
自由振动频率为 $\sqrt{4-9/4}=\sqrt7/2$。令 $z=\omega^2$，分母的平方为 $(4-z)^2+9z=16+z+z^2$，在 $z\ge0$ 上递增，因此受迫振幅在零频率处最大。
```check
same(sqrt(4-Rational(9,4)),sqrt(7)/2)
same((4-z)**2+9*z,16+z+z**2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 确定这个二阶运动需要几个独立的初始值？
- [ ] 一个
- [x] 两个
- [ ] 三个
> 需要指定位移和速度。

? 当 $F=0$ 且 $c=0$ 时，什么量守恒？
- [ ] 位移
- [ ] 速度
- [x] 机械能
> 能量导数中的两项都为零。

? 在正弦输入下，哪种现象表示发生了精确的无阻尼共振？
- [x] 以固有频率驱动时，振幅包络持续增大
- [ ] 负特征根重复
- [ ] 平衡位置保持不变
> 外力与自由模态同频，产生时间与正弦函数相乘的项。
```
