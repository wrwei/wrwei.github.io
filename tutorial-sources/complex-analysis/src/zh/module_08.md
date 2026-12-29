---
title: 用围道方法求实积分
part: 3
minutes: 80
needs: 反常积分与模块 4–7
lead: 实轴积分只是闭围道的一部分。用留数求值之前，要先估计额外的圆弧积分。周期积分则可沿单位圆周另辟路径。
goals:
  - 区分实线段、闭合圆弧和内部极点
  - 根据频率的符号选择半平面
  - 把三角积分化为单位圆周上的留数计算
---

## 用圆弧封闭实线段 {#semicircle}

考虑 $\int_{-\infty}^\infty dx/(x^2+1)$。当 $|x|\ge1$ 时，被积函数不超过 $1/x^2$，故两侧的反常积分都收敛。这一点很重要，因为我们的围道首先给出对称截断 $[-R,R]$。单独的对称极限可能在两侧分别发散时仍存在。

取 $R>1$，沿实轴从 $-R$ 到 $R$ 积分 $f(z)=1/(z^2+1)$。再沿上半圆弧 $A_R$ 从 $R$ 返回 $-R$，其中 $z=Re^{it}$，$0\le t\le\pi$。这是一个正向围道。两个一阶极点 $i,-i$ 中只有 $i$ 位于内部，留数为 $1/(2i)$。由留数定理得

$$
\int_{-R}^{R}\frac{dx}{x^2+1}
+\int_{A_R} f(z)\,dz=\pi.
$$

在 $A_R$ 上，由反三角不等式得 $|z^2+1|\ge R^2-1$。弧长为 $\pi R$，因此弧上积分的模至多为 $\pi R/(R^2-1)\to0$。现在可以取极限，得原积分为 $\pi$。用通常的原函数 $\arctan x$ 也能得到同样的结果。

::: example 振荡的分子
对实数 $b$ 求

$$
I(b)=\int_{-\infty}^{\infty}
\frac{\cos(bx)}{x^2+1}\,dx.
$$

先设 $b\ge0$。使用 $e^{ibz}/(z^2+1)$，最后取实部。在上半圆弧上，$|e^{ibz}|=e^{-b\operatorname{Im}z}\le1$，因此上述弧积分估计仍成立。$i$ 处的留数为 $e^{-b}/(2i)$，积分为 $\pi e^{-b}$。原实积分关于 $b$ 为偶函数，因此对所有实数 $b$ 都有 $I(b)=\pi e^{-|b|}$。

对 $b<0$，也可以在下半平面封闭指数函数的积分。圆弧此时按顺时针方向行走。内部极点 $-i$ 的留数为 $e^b/(-2i)$，应乘以 $-2\pi i$，得到 $\pi e^b$。在 $b\ne0$ 时，若直接用 $\cos(bz)$ 在上半平面封闭，就会失去上界，因为其中一个指数项会增长。
```check
same(2*pi*I*residue(exp(I*b*z)/(z**2+1),z,I),pi*exp(-b))
same(-2*pi*I*residue(exp(I*b*z)/(z**2+1),z,-I),pi*exp(b))
same(limit(pi*r/(r**2-1),r,oo),0)
```
:::

## 一个周期本身就是闭路径 {#periodic}

对 $0\le t\le2\pi$ 上的三角积分，令 $z=e^{it}$。这样沿单位圆周逆时针走一圈，且

$$
\cos t=\frac{z+z^{-1}}2,\qquad
dt=\frac{dz}{iz}.
$$

取 $J=\int_0^{2\pi}dt/(2+\cos t)$。实数分母始终至少为一。代换得到

$$
J=\frac2i\int_{|z|=1}
\frac{dz}{z^2+4z+1}.
$$

根为 $-2\pm\sqrt3$，只有 $a=-2+\sqrt3$ 落在单位圆内。在 $a$ 处分母的导数为 $2a+4=2\sqrt3$。因此 $J=(2/i)(2\pi i)/(2\sqrt3)=2\pi/\sqrt3$。结果位于 $2\pi/3$ 与 $2\pi$ 之间，符合由原被积函数最小值和最大值给出的界。

## 分清取了哪种极限 {#limits}

无穷远处的**柯西主值**取 $R\to\infty$ 时的对称极限。对奇函数 $x/(1+x^2)$，每个对称区间上的积分都为零，但 $\int_0^R x/(1+x^2)\,dx=\tfrac12\ln(1+R^2)$ 发散。因此通常的双侧反常积分不存在。实轴上直接出现极点时也需另行处理，不能套用上面的半圆围道论证。

::: compute 用采样核对周期积分
将等间隔采样的函数值取平均，再乘以周期。起点只计一次。
```python
from math import cos, pi, sqrt

exact = 2*pi/sqrt(3)
for n in (4, 8, 16, 32):
    values = [1/(2+cos(2*pi*k/n)) for k in range(n)]
    estimate = 2*pi*sum(values)/n
    print(n, round(estimate, 8), round(abs(estimate-exact), 8))
```
```output
4 3.66519143 0.0375927
8 3.62779152 0.00019279
16 3.62759873 1e-08
32 3.62759873 0.0
```
计算只用实数，可以独立核对围道的方向符号以及来自 $dt$ 的因子。
:::

## 练习 {#exercises}

:::: exercise 改变极点位置 {#ex-8-1} ★
对 $a>0$，用上半圆围道计算 $\int_{-\infty}^\infty dx/(x^2+a^2)$。
::: solution
两端都可与 $1/x^2$ 比较得到收敛。上半平面的极点为 $ia$，留数为 $1/(2ia)$。当 $R>a$ 时，弧积分的上界为 $\pi R/(R^2-a^2)\to0$。因此实积分为 $2\pi i/(2ia)=\pi/a$。
```check
aa=Symbol('aa',positive=True)
same(2*pi*I*residue(1/(z**2+aa**2),z,I*aa),pi/aa)
same(limit(pi*r/(r**2-aa**2),r,oo),0)
```
:::
::::

:::: exercise 四次分母 {#ex-8-2} ★★
计算 $\int_{-\infty}^\infty dx/(1+x^4)$，并说明取极限的依据。
::: solution
两端可与 $1/x^4$ 比较得到收敛。上半平面的极点为 $p=(1+i)/\sqrt2$ 和 $q=(-1+i)/\sqrt2$。对任一根 $w$，由 $w^4=-1$ 可知留数为 $1/(4w^3)=-w/4$。二者之和为 $-i\sqrt2/4$。当 $R>1$ 时，弧积分的模不超过 $\pi R/(R^4-1)\to0$。将留数之和乘以 $2\pi i$，得到 $\pi/\sqrt2$。
```check
p0,q0=(1+I)/sqrt(2),(-1+I)/sqrt(2)
same(p0**4,-1)
same(q0**4,-1)
same(2*pi*I*(1/(4*p0**3)+1/(4*q0**3)),pi/sqrt(2))
same(limit(pi*r/(r**4-1),r,oo),0)
```
:::
::::

:::: exercise 一族周期积分 {#ex-8-3} ★★★
对实数 $a>1$，用单位圆周代换求 $\int_0^{2\pi}dt/(a+\cos t)$。当 $a=1$ 时有什么问题？
::: solution
代换后的积分具有因子 $2/i$，分母为 $z^2+2az+1$，根为 $-a\pm\sqrt{a^2-1}$。取加号的根的模为 $1/(a+\sqrt{a^2-1})<1$，另一根位于圆外。分母在内部根处的导数为 $2\sqrt{a^2-1}$。计算留数得到 $2\pi/\sqrt{a^2-1}$。当 $a=1$ 时，二重根 $-1$ 落在围道上，实数分母在 $t=\pi$ 处有二阶零点，导致积分发散。
```check
inner=-aa+sqrt(aa**2-1)
same(inner**2+2*aa*inner+1,0)
same((2/I)*(2*pi*I)/(2*inner+2*aa),2*pi/sqrt(aa**2-1))
same(limit((1+cos(t))/(t-pi)**2,t,pi),S.Half)
```
:::
::::

## 自测 {#quiz}

```quiz

? 当 $b>0$ 时，在哪个半平面内 $|e^{ibz}|$ 不超过一？
- [ ] 下半平面
- [x] 上半平面
- [ ] 右半平面
> 模为 $e^{-b\operatorname{Im}z}$。

? 当 $z=e^{it}$ 时，用什么替代 $dt$？
- [x] $dz/(iz)$
- [ ] $iz\,dz$
- [ ] $dz/z$
> 求微分得到 $dz=iz\,dt$。

? 在无穷远处，只有有限的对称极限能说明什么？
- [ ] 绝对收敛
- [ ] 两端分别收敛
- [x] 无穷远处的主值存在
> 两侧方向相反的发散可在对称截断时互相抵消。
```
