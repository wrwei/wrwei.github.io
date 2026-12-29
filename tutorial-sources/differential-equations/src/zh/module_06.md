---
title: 边值问题与特征函数
part: 3
minutes: 75
needs: 模块 2 和 3、分部积分
lead: 给定杆两端的温度或固定弦的两端。研究两个边界值何时能确定唯一形状，又何时容许无穷多个形状。
goals:
  - 区分初始数据与边界数据
  - 求两端固定问题的特征值与特征函数
  - 用正交性判断受迫问题是否有解
---

## 不同位置的数据 {#boundary}

一根细杆在 $0\le x\le L$ 上的稳态温度为 $u(x)$。当导热系数为常数、内部均匀发热时，适当缩放后有 $-u''=q$，其中 $q>0$。两端温度保持为零，即 $u(0)=u(L)=0$。左端斜率需要在求解过程中确定。

::: example 均匀发热的杆
积分两次得 $u=-qx^2/2+Ax+B$。第一个端点给出 $B=0$，第二个端点给出 $A=qL/2$。于是 $u=qx(L-x)/2$，在 $x=L/2$ 处达到最大值 $qL^2/8$。在同一缩放发热率下，长度加倍将使峰值变成四倍。
```check
q_,L_=symbols("q_ L_",positive=True)
rod_=q_*x*(L_-x)/2
same(-diff(rod_,x,2),q_)
same([rod_.subs(x,s_) for s_ in [0,L_,L_/2]],[0,0,q_*L_**2/8])
```
:::

指定函数值是**狄利克雷边界条件**，指定法向导数是**诺伊曼边界条件**。完全绝热的端点热通量为零，所以这里导数也为零。若两端都绝热，便不可能有满足 $-u''=q>0$ 的稳态解。积分得到 $qL=u'(0)-u'(L)=0$，产生矛盾。实际的杆会继续升温。

## 哪些形状同时满足两个端点条件？ {#eigenvalues}

寻找满足下列**特征值问题**的非零函数。

$$
-u''=\lambda u,\qquad u(0)=u(L)=0,\quad L>0.
$$

对于实函数 $u$，两边乘以 $u$ 并分部积分。端点项 $[-uu']_0^L$ 为零，得到

$$
\lambda\int_0^L u^2\,dx=\int_0^L(u')^2\,dx.
$$

非零连续函数的平方积分为正。右侧为零只可能出现在常值解上，而边界条件又要求该常数为零。因此 $\lambda>0$。令 $\lambda=k^2$ 且 $k>0$，则方程为 $u''+k^2u=0$，解为 $u=A\cos(kx)+B\sin(kx)$。左端条件消去余弦项，右端条件要求 $B\sin(kL)=0$。要得到非零解，还须有 $B\ne0$。所以

$$
\lambda_n=\left(\frac{n\pi}{L}\right)^2,\qquad
\phi_n(x)=\sin\left(\frac{n\pi x}{L}\right),\qquad
n=1,2,\ldots .
$$

称 $\phi_n$ 为**特征函数**，乘以任意非零常数仍然成立。下标 $n$ 表示区间内半波的数目。

::: compute 接近奇异情形的边值问题
取 $L=\pi$，将右端值换成 $u(\pi)=1$。对 $u''+k^2u=0$ 和 $u(0)=0$，分母非零时系数为 $B=1/\sin(k\pi)$。依次输出 $k,B,u(\pi/2)$。
```python
from math import pi, sin

for k in (0.5, 0.9, 0.99, 0.999):
    B = 1/sin(k*pi)
    print(k, round(B, 3), round(B*sin(k*pi/2), 3))
```
```output
0.5 1.0 0.707
0.9 3.236 3.196
0.99 31.836 31.832
0.999 318.31 318.31
```
当 $k=1$ 时，这个边值问题无解。浮点计算得到的 $\sin\pi$ 可能很小却不等于零。此时算出的巨大系数源于舍入误差。
:::

### 把初始斜率作为调节量 {#shooting}

取 $k>0$。从 $u(0)=0$ 出发，初始斜率 $u'(0)=kB$ 给出曲线 $u=B\sin(kx)$。选定目标右端值 $r$。**打靶法**通过调节初始斜率使偏差 $R(B)=B\sin(k\pi)-r$ 变为零。这里偏差是试探系数的仿射函数，因此当 $\sin(k\pi)\ne0$ 时只需做一次除法。

::: widget name=boundary-sine
选 $k=1$，调节 $B$，比较目标值 0 和 1。再把目标值固定为 1，让波数从 $k=0.99$ 变为 $k=1.01$。为什么拟合的曲线在中点附近变号？
:::

当 $k$ 为正整数时，任意初始斜率都能命中零目标，非零目标则无法命中。设 $k=1+\varepsilon$，其中 $\varepsilon$ 很小且非零，则 $\sin(k\pi)=-\sin(\pi\varepsilon)\approx-\pi\varepsilon$。因此 $B\approx-r/(\pi\varepsilon)$，而 $\sin(k\pi/2)$ 仍接近 1。在 1 两侧，端点值都唯一确定解，但微小的绝对误差 $\Delta r$ 会产生系数误差 $\Delta B=\Delta r/\sin(k\pi)$，它可能比原误差大得多。
```check
e_=symbols("e_",real=True)
same(limit(e_/sin(pi*(1+e_)), e_, 0),-1/pi)
same(sin(pi*Rational(99,100)),-sin(pi*Rational(101,100)))
```

## 用积分证明正交性 {#orthogonality}

连续实函数的一种内积为 $\langle f,g\rangle=\int_0^L f(x)g(x)\,dx$。若该值为零，就称两个函数**正交**。设 $u,v$ 二阶连续可微且在两端都取零值，分部积分得

$$
\langle -u'',v\rangle=\int_0^L u'v'\,dx=\langle u,-v''\rangle.
$$

取 $u=\phi_n$、$v=\phi_m$，则 $(\lambda_n-\lambda_m)\langle\phi_n,\phi_m\rangle=0$。不同特征值对应的特征函数正交。由倍角公式还有 $\int_0^L\phi_n^2\,dx=L/2$。利用这两条性质，我们可以从模态之和中分离出各个系数。

::: example 无法平衡的外部输入
设区间为 $[0,\pi]$，考虑两端为零的方程 $-u''-u=\sin x$。两边与 $\sin x$ 作内积，左端成为 $\langle u,-(\sin x)''-\sin x\rangle=0$，右端为 $\pi/2$，故无解。若输入改为 $\sin(2x)$，则 $\sin(2x)/3$ 是一个解。再加上任意倍的 $\sin x$ 仍为解。
```check
same(integrate(sin(x)**2,(x,0,pi)),pi/2)
same(integrate(sin(x)*sin(2*x),(x,0,pi)),0)
part_=sin(2*x)/3+a*sin(x)
same(-diff(part_,x,2)-part_,sin(2*x))
```
:::

## 练习 {#exercises}

:::: exercise 改变长度 {#ex-6-1} ★
当 $L=2\pi$ 时，求前两个特征值，并对每个特征值给出一个相应的特征函数。
::: solution
波数为 $1/2$ 和 $1$，平方后得到 $1/4$ 与 1。相应特征函数为 $\sin(x/2)$ 和 $\sin x$。
```check
same(-diff(sin(x/2),x,2),sin(x/2)/4)
same([sin(pi),sin(2*pi)],[0,0])
```
:::
::::

:::: exercise 绝热杆 {#ex-6-2} ★★
在 $[0,L]$ 上求 $-u''=0$ 满足 $u'(0)=u'(L)=0$ 的全部解。增加什么数据可选出唯一解？
::: solution
通解是仿射函数 $u=Ax+B$。导数条件令 $A=0$，$B$ 仍任意。给定平均温度即可确定 $B$，因为常数的平均值等于它本身。
```check
same(integrate(b,(x,0,L_))/L_,b)
```
:::
::::

:::: exercise 两种不同的端点条件 {#ex-6-3} ★★★
求方程 $-u''=\lambda u$ 在边界条件 $u(0)=0$、$u'(L)=0$ 下的所有正特征值。
::: solution
令 $k=\sqrt\lambda>0$，由左端条件得 $u=B\sin(kx)$。非零解要求 $\cos(kL)=0$，故 $\lambda_n=((n+1/2)\pi/L)^2$，$n=0,1,\ldots$。
```check
j_=symbols("j_",integer=True,nonnegative=True)
same(cos((j_+Rational(1,2))*pi),0)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪组数据表示固定两端温度？
- [x] $u(0),u(L)$
- [ ] $u(0),u'(0)$
- [ ] $u'(0),u'(L)$
> 温度就是各端点处的函数值。

? 特征值问题为何排除 $u=0$？
- [ ] 单位错误。
- [ ] 它不满足边界条件。
- [x] 它对每个 $\lambda$ 都满足齐次方程。
> 若允许零解，就无法筛选出特殊的参数值。

? 不同的两端固定模态之间，哪个量为零？
- [ ] 处处的逐点乘积
- [x] 乘积在区间上的积分
- [ ] 各自平方的积分
> 正交性是关于积分的结论。
```
