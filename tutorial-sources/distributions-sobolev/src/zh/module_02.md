---
title: 跳跃处的求导
part: 1
minutes: 80
needs: 模块 1 与分部积分
lead: 阶跃函数在跳跃点之外导数为零。在跳跃点取值为一的检验函数能准确测出带符号的高度变化。
goals:
  - 对广义函数求导并解释负号
  - 计算跳跃产生的点质量
  - 确定区间上的所有广义原函数
---

## 转移求导操作 {#derivative}

对 $f\in C^1(\Omega)$ 和检验函数 $\phi$，乘积 $f\phi$ 的支撑远离边界。将乘积作零延拓，沿第 $i$ 个坐标方向的每条直线积分其相应偏导数，两端函数值均为零。再对其余变量积分，得到
$$
\int_\Omega(\partial_i f)\phi=-\int_\Omega f\,\partial_i\phi.
$$
右边只要求 $f$ 局部可积。更一般地，可以把求导后的检验函数交给任意广义函数。

::: definition 广义导数
定义 $\langle\partial_i T,\phi\rangle=-\langle T,\partial_i\phi\rangle$。反复应用得
$$
\langle D^\alpha T,\phi\rangle=(-1)^{\abs\alpha}\langle T,D^\alpha\phi\rangle .
$$
:::

检验函数的导数仍为检验函数，且支撑不会扩大。把模块 1 估计中的 $m_K$ 增加 $\abs\alpha$ 即可。混合偏导数可交换，因为在光滑检验函数上可以交换。若 $T_n\to T$ 在广义函数意义下收敛，把收敛条件用于 $\partial_i\phi$ 即得 $\partial_iT_n\to\partial_iT$ 在广义函数意义下收敛。这里没有假定逼近序列的经典导数有一致控制。

## 逐一计算端点项 {#jump}

在实直线上用 $D$ 表示求导，把局部可积函数与它定义的正则广义函数等同。设 $H_c(x)=\mathbf1_{\{x>c\}}$，则
$$
\langle DH_c,\phi\rangle=-\int_c^\infty\phi'(x)\,\dd x=\phi(c),
\qquad DH_c=\delta_c .
$$
修改 $c$ 处指定的函数值没有影响。点质量来自两侧极限。设 $f$ 在开区间内只有有限个分点 $c_i$，每段上属于 $C^1$，并且函数与导数都可从两侧分别连续延拓到分点。用 $f'_{\rm pw}$ 表示逐段求得的导数。则
$$
Df=f'_{\rm pw}+\sum_i [f]_{c_i}\delta_{c_i},
\qquad [f]_c=f(c+)-f(c-).
$$
事实上，在 $-\int f\phi'$ 中，左边一段的右端点贡献 $-f(c-)\phi(c)$，右边一段的左端点贡献 $+f(c+)\phi(c)$。最外侧的端点没有贡献。[守恒律](../partial-differential-equations/module_02_ZH.html#weak)中移动间断处也用到这种平衡关系。

对 $r(x)=\max(x,0)$，函数值没有跳跃，故 $Dr=H_0$。斜率跳跃一个单位，得到 $D^2r=\delta_0$。由 $\abs x=2r-x$ 可知其二阶导数为 $2\delta_0$。折角比函数值跳跃晚一阶产生点质量。

## 乘法需要谨慎 {#product}

对光滑函数 $a$，定义 $\langle aT,\phi\rangle=\langle T,a\phi\rangle$。利用检验函数的乘积法则及 $a$ 的各阶导数在紧集上的有界性可得局部估计。由 $a\partial_i\phi=\partial_i(a\phi)-(\partial_i a)\phi$ 得
$$
\partial_i(aT)=a\partial_iT+(\partial_i a)T.
$$
例如 $x\delta_0=0$。求导得 $xD\delta_0=-\delta_0$。这个规则无法定义 $H_0\delta_0$ 之类的乘积。若直接指定 $H_0(0)$ 的值，结果将依赖于原正则广义函数无法区分的选择。

## 求导丢失了什么？ {#constant}

::: theorem 区间上的常数
在任意开区间 $I$ 上，若 $DT=0$，则 $T$ 是常值正则广义函数。
:::

::: proof
将积分为零的检验函数 $\eta$ 作零延拓，则 $\Phi(x)=\int_{-\infty}^x\eta(t)\,\dd t$ 是它的一个原函数，而且仍是检验函数。在支撑左侧它为零，关键是在右侧也为零。若 $\eta$ 非零，则 $\Phi$ 的支撑包含在由 $\eta$ 的支撑的最左点和最右点确定的闭区间中。因此 $\langle T,\eta\rangle=-\langle DT,\Phi\rangle=0$。

在 $I$ 内固定积分为一的检验函数 $\theta$。对任意 $\phi$ 取 $\eta=\phi-(\int_I\phi)\theta$，得到 $\langle T,\phi\rangle=\langle T,\theta\rangle\int_I\phi$，恰为常数的作用。
:::

因此，在含 $c$ 的区间上，$DU=\delta_c$ 的每个解均为 $H_c+C$。区间这一条件很重要。在两个不相交的开区间上可分别选取常数。

::: compute 对收缩脉冲求导
取 $c=0$，模块 1 中对称密度的导数为 $(\delta_{-h}-\delta_h)/(2h)$。让它作用于在脉冲附近等于 $x+x^3$ 的检验函数。把读数与 $\langle D\delta_0,\phi\rangle=-1$ 比较。
```python
from fractions import Fraction

def sensor(x):
    return x + x**3

for n in (2, 4, 8, 16):
    h = Fraction(1, n)
    value = (sensor(-h)-sensor(h))/(2*h)
    print(h, value, abs(value+1))
```
```output
1/2 -5/4 1/4
1/4 -17/16 1/16
1/8 -65/64 1/64
1/16 -257/256 1/256
```
两个点值相减的次序与传感器函数的中心差分相反。
:::

## 练习 {#exercises}

:::: exercise 两个边缘 {#ex-2-1} ★
在实直线上求 $D(x^2\mathbf1_{(1,3)})$。用在 $[1,3]$ 附近等于 $x$ 的函数检验。
::: solution
结果为 $2x\mathbf1_{(1,3)}+\delta_1-9\delta_3$。读数 $\int_1^3 2x^2\,\dd x+1-27=-26/3$ 与 $-\int_1^3x^2\,\dd x$ 相符。
```check
same(integrate(2*x**2,(x,1,3))+1-27,-Rational(26,3))
same(-integrate(x**2,(x,1,3)),-Rational(26,3))
```
:::
::::

:::: exercise 点质量的导数 {#ex-2-2} ★★
对光滑的 $a$，用 $\delta_c,D\delta_c$ 表示 $aD\delta_c$。
::: solution nocheck
读数为 $-(a\phi)'(c)=-a'(c)\phi(c)-a(c)\phi'(c)$。故 $aD\delta_c=a(c)D\delta_c-a'(c)\delta_c$。
:::
::::

:::: exercise 折角源的所有原函数 {#ex-2-3} ★★★
在 $\R$ 上求满足 $D^2T=2\delta_0$ 的全部广义函数。
::: solution nocheck
减去 $\abs x$，记 $V=T-\abs x$。由定理，$DV$ 是常数 $A$。再对 $V-Ax$ 应用一次定理得 $T=\abs x+Ax+B$。代入验证均成立。
:::
::::

## 自测 {#quiz}

```quiz
? $D\delta_c$ 的作用结果是什么？
- [ ] $\phi'(c)$
- [ ] $\phi(c)$
- [x] $-\phi'(c)$
> 转移一阶导数并变号。

? 函数从三跳到一，导数中出现多大的点质量？
- [ ] $2$
- [x] $-2$
- [ ] $4$
> 右极限减去左极限。

? 什么条件使区间上的检验函数具有紧支撑原函数？
- [x] 其积分为零。
- [ ] 其峰值为一。
- [ ] 区间有界。
> 从零开始的积分越过支撑后必须回到零。
```
