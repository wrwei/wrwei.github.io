---
title: 指数、对数与分支
part: 1
minutes: 55
needs: 实指数函数、弧度与模块 1
lead: 对数应能撤销指数运算。在复平面上转一整圈后，这个要求却有了歧义。找出可以连续选取逆映射的区域。
goals:
  - 解指数方程并列出全部可能的虚部
  - 区分全部对数值与一个选定的分支
  - 说明为什么需要割线，并在割平面上定义平方根
---

## 具有周期的指数函数 {#exponential}

定义复指数函数为

$$
e^{x+iy}=e^x(\cos y+i\sin y).
$$

实坐标控制模，虚坐标控制方向。令 $x=0$ 就得到欧拉公式 $e^{iy}=\cos y+i\sin y$。也可将[指数函数幂级数](../calculus/module_15_ZH.html#euler)的奇偶项分开来推导它。

极坐标乘法给出 $e^{u+v}=e^u e^v$。模为正，因此指数函数不会取零值。若 $e^u=e^v$，由实指数函数的单射性，两者实部相等。虚部则相差整数圈。写成公式就是

$$
e^u=e^v\iff u-v\in 2\pi i\mathbb Z.
$$

::: example 求出所有原像
解 $e^w=-2i$。由模的等式得 $\operatorname{Re}w=\ln 2$。向下的方向有辐角 $-\pi/2$，还可加上 $2\pi$ 的整数倍。因此全部解为

$$
w=\ln2+i(-\pi/2+2\pi k),\quad k\in\mathbb Z.
$$

它们分布在同一条竖线上，相邻两点间距为 $2\pi$。
```check
j0=Symbol('j0',integer=True)
same(exp(log(2)+I*(-pi/2+2*pi*j0)),-2*I)
```
:::

## 连续地选择一个值 {#branches}

每个非零复数 $z$ 都有无穷多个对数值。取 $z$ 的任一辐角 $\theta$，它的对数值恰为 $\ln|z|+i(\theta+2\pi k)$，其中 $k$ 遍历整数。在不含零的连通开区域 $D$ 上，**对数分支**指满足 $e^{L(z)}=z$ 的连续函数 $L:D\to\mathbb C$。模块 3 将说明这样的函数自动具有复导数。

在 $D=\mathbb C\setminus(-\infty,0]$ 上选用**主分支**。这个割平面上的每个方向都有唯一辐角 $-\pi<\operatorname{Arg}z<\pi$。令

$$
\operatorname{Log}z=\ln|z|+i\operatorname{Arg}z.
$$

要说明连续性，可对 $D$ 中的 $z=x+iy$ 使用半角公式 $\operatorname{Arg}z=2\arctan(y/(|z|+x))$。分母始终为正。在负实轴上的点，从上方靠近时辐角趋于 $\pi$，从下方靠近时趋于 $-\pi$。有些软件在该点取角 $\pi$，但这种约定无法消除跳跃。

::: theorem 去心平面上不存在连续对数
在 $\mathbb C\setminus\{0\}$ 上不存在处处满足 $e^{L(z)}=z$ 的连续函数 $L$。
:::

::: proof
令 $z=e^{it}$，沿 $0\le t\le2\pi$ 走完一圈。对每个 $t$，差 $L(e^{it})-it$ 都属于 $2\pi i\mathbb Z$。若它连续就必为常数，因为它的虚部无法在两个不同的 $2\pi$ 倍数之间变化而不经过中间值。比较两个端点就会得到 $L(1)=L(1)+2\pi i$，不可能。
:::

## 幂依赖于分支选择 {#powers}

若 $L_1,L_2$ 是同一连通开集上的分支，则 $L_1-L_2$ 取值于 $2\pi i\mathbb Z$。这个差连续，因而必为常数。事实上，连通集的连续像连通，而两个不同的倍数可用相邻倍数之间的一条水平直线分离。因此可用同一个整数描述整个定义域上的分支变化。

给定分支 $L$ 和指数 $\alpha\in\mathbb C$，在该分支的定义域上令 $z^\alpha=\exp(\alpha L(z))$。给 $L$ 加上 $2\pi i$ 会使结果乘以 $e^{2\pi i\alpha}$。整数次幂保持不变。若 $\alpha=1/2$，这个因子是 $-1$，从而得到另一个平方根。在主分支的割平面上，$\exp(\operatorname{Log}z/2)$ 的实部为正，因为其辐角介于 $-\pi/2$ 和 $\pi/2$ 之间。

::: compute 从割线两侧靠近
对 $h>0$，比较 $-1+ih$ 和 $-1-ih$ 的对数的虚部。
```python
from cmath import log

for h in (0.1, 0.01, 0.001, 0.0001):
    upper = log(-1 + 1j*h).imag
    lower = log(-1 - 1j*h).imag
    print(h, round(upper, 5), round(lower, 5), round(upper-lower, 5))
```
```output
0.1 3.04192 -3.04192 6.08385
0.01 3.13159 -3.13159 6.26319
0.001 3.14059 -3.14059 6.28119
0.0001 3.14149 -3.14149 6.28299
```
两个输入互相接近，最后一列却趋于 $2\pi$。移动割线也会移动跳跃的位置。
:::

## 练习 {#exercises}

:::: exercise 指数函数何时取值为一？ {#ex-2-1} ★
求 $e^{2z}=1$ 的所有复数解。
::: solution
必须有 $2z=2\pi i k$，其中 $k\in\mathbb Z$，故 $z=\pi i k$。每个候选解都对应整数圈。
```check
same(exp(2*pi*I*j0),1)
```
:::
::::

:::: exercise 对数的乘积法则成立吗？ {#ex-2-2} ★★
令 $z=w=e^{3\pi i/4}$。比较 $\operatorname{Log}(zw)$ 与 $\operatorname{Log}z+\operatorname{Log}w$。
::: solution
乘积的辐角为 $3\pi/2$，在所选分支中应化为 $-\pi/2$。因此 $\operatorname{Log}(zw)=-\pi i/2$，而两项之和为 $3\pi i/2$。尽管三个输入都在割平面内，两者仍相差一个虚周期。
```check
same(exp(3*pi*I/4)**2,-I)
same(log(-I),-pi*I/2)
```
:::
::::

:::: exercise 复数幂的全部值 {#ex-2-3} ★★★
用 $i$ 的所有对数值求出 $i^i$ 的全部值。有负数吗？
::: solution
所有对数值为 $i(\pi/2+2\pi k)$，其中 $k\in\mathbb Z$。乘以 $i$ 后取指数，得到 $e^{-\pi/2-2\pi k}$。每个值都是正实数。主分支对应 $k=0$，给出 $e^{-\pi/2}$。
```check
same(exp(I*log(I)),exp(-pi/2))
```
:::
::::

## 自测 {#quiz}

```quiz

? 哪个数是 $e^z$ 的非零周期？
- [ ] $\pi i$
- [x] $2\pi i$
- [ ] $2\pi$
> 虚坐标使辐角按弧度变化。

? 哪个点不在这里使用的主分支割平面内？
- [x] $-1$
- [ ] $i$
- [ ] $1$
> 我们去掉了零与负实轴。

? 给对数加上 $2\pi i$，相应的平方根会乘以什么因子？
- [ ] $i$
- [ ] $1$
- [x] $-1$
> 增量减半得到 $\pi i$，而 $e^{\pi i}=-1$。
```
