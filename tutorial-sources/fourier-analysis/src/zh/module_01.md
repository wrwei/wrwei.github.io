---
title: 三角多项式与傅里叶系数
part: 1
minutes: 75
needs: 复数、积分与内积
lead: 按某个频率反向旋转，再对一整圈取平均，从混合信号中提取这个频率的分量。
goals:
  - 推导复指数函数的正交性
  - 在复系数与正弦、余弦振幅之间换算
  - 计算方波的谐波并追踪时间平移的影响
---

## 分辨一个频率 {#modes}

设信号每 $T$ 秒重复一次。令 $x=2\pi t/T$，一个周期就对应 $2\pi$ 的角度。每周期转动 $n$ 圈的振荡写成 $e_n(x)=e^{inx}$。这里 $n\in\Z$，$i^2=-1$，欧拉公式给出 $e^{ix}=\cos x+i\sin x$。负的 $n$ 表示反向旋转。$e_0=1$ 完全不动。

考虑有限叠加 $p(x)=\sum_{n=-N}^N a_ne^{inx}$，称为次数至多为 $N$ 的**三角多项式**。要检测第 $k$ 个模态，就乘以 $e^{-ikx}$。所求项变为常数，其余各项仍转动非零整数圈，平均值为零。

具体来说，在圆周 $\mathbb T=\R/(2\pi\Z)$ 上用 $\dd m(x)=\dd x/(2\pi)$ 表示归一化长度。对 $\mathbb T$ 积分可选任一完整周期。若 $r=n-k\ne0$，则
$$
\int_{\mathbb T}e^{irx}\,\dd m(x)
=\frac{e^{ir\pi}-e^{-ir\pi}}{2\pi ir}=0.
$$
当 $r=0$ 时积分为一。因此对复内积 $\langle f,g\rangle=\int_{\mathbb T}f\overline g\,\dd m$，有 $\langle e_n,e_k\rangle=\mathbf 1_{\{n=k\}}$。这里在三角多项式空间中使用这个内积。模块 4 还会用于平方可积函数空间，把几乎处处相等的函数视为同一个元素。内积对第一变量线性。对第二变量取共轭，才能得到**频率差**。

## 先测量，再重建 {#coefficients}

::: definition 傅里叶系数
对绝对可积的周期函数 $f$，定义
$$
c_k(f)=\int_{\mathbb T}f(x)e^{-ikx}\,\dd m(x)
=\frac1{2\pi}\int_{-\pi}^{\pi}f(x)e^{-ikx}\,\dd x.
$$
特别地，$c_0(f)$ 是均值，且由三角不等式得 $\abs{c_k(f)}\le\int_{\mathbb T}\abs f\,\dd m$。
:::

对上面的有限叠加，由正交性，在频率范围内 $c_k(p)=a_k$，范围外为零。这就证明了系数的唯一性。对一般 $f$，积分仍有定义。用无限多项的和重建 $f$ 则是另一个问题。只改变 $f$ 在一点的值，所有积分都不变，因此单靠系数无法知道这个点值。

对实值 $f$，取共轭可得 $c_{-k}=\overline{c_k}$。把 $k>0$ 和 $-k$ 的两项合并得到
$$
c_ke^{ikx}+c_{-k}e^{-ikx}
=2\operatorname{Re}(c_k)\cos(kx)-2\operatorname{Im}(c_k)\sin(kx).
$$
因此正弦项系数等于虚部的负二倍。采用实数形式 $a_0/2+\sum_{k\ge1}(a_k\cos kx+b_k\sin kx)$ 时，$a_0=2c_0$，且 $k>0$ 时 $c_k=(a_k-ib_k)/2$。

::: example 还原两个旋转分量
对 $p(x)=2+3\cos(2x)-4\sin(2x)$，有 $c_0=2$、$c_2=3/2+2i$ 和 $c_{-2}=3/2-2i$。两个旋转项各有大小 $5/2$，实信号相对均值的振幅为 $5$。
```check
coef = Rational(3,2)+2*I
same(2*re(coef),3)
same(-2*im(coef),-4)
same(2*Abs(coef),5)
```
:::

## 贯穿本课的方波 {#square}

令 $q(x)$ 在 $(0,\pi)$ 上为 $1$，在 $(-\pi,0)$ 上为 $-1$，跳跃点取零，再周期延拓。由奇性得 $c_0=0$，所有余弦项消失。对 $k\ne0$，乘积 $q(x)\sin(kx)$ 为偶函数，故
$$
c_k(q)=-\frac i\pi\int_0^\pi\sin(kx)\,\dd x
=-\frac{i(1-(-1)^k)}{\pi k}.
$$
只剩奇次谐波。把正负频率配对，取到频率 $2m-1$ 的和为
$$
\frac4\pi\sum_{j=0}^{m-1}\frac{\sin((2j+1)x)}{2j+1}.
$$
在 $x=\pi/2$，仅第一项就得到 $4/\pi>1$。增加项数可能减小中心的误差。跳跃点附近会怎样？模块 2 将继续研究。

## 平移怎样改变相位 {#shift}

若 $g(x)=f(x-a)$，在系数积分中令 $u=x-a$。由周期性可以把平移后的积分区间移回原位，得到 $c_k(g)=e^{-ika}c_k(f)$。各项大小保持不变。即使知道所有系数的模，也无法区分原信号及其平移。

::: compute 测量前三个模态
取偶数个小区间，使用中点矩形法，避免在跳跃点采样。每行依次给出网格大小、模态编号及虚部的绝对误差。
```python
from math import pi
from cmath import exp

for size in (16, 256):
    points = [-pi + (j+0.5)*2*pi/size for j in range(size)]
    for k in (1, 2, 3):
        c = sum((1 if x > 0 else -1)*exp(-1j*k*x)
                for x in points)/size
        exact = -(1-(-1)**k)/(pi*k)
        print(size, k, f"{abs(c.imag-exact):.7f}")
```
```output
16 1 0.0041091
16 2 0.0000000
16 3 0.0127875
256 1 0.0000160
256 2 0.0000000
256 3 0.0000479
```
加密网格可以更准确地估计某个**固定**系数。有限网格无法确定所有系数，模块 7 将解释其原因。
:::

## 练习 {#exercises}

:::: exercise 振荡的平方 {#ex-1-1} ★
求 $\sin^2(3x)$ 的所有非零系数。
::: solution
由 $\sin^2(3x)=(1-\cos(6x))/2$，得到 $c_0=1/2$、$c_{\pm6}=-1/4$。
```check
same(trigsimp(sin(3*x)**2-(1-cos(6*x))/2),0)
same(integrate(sin(3*x)**2,(x,-pi,pi))/(2*pi),S.Half)
```
:::
::::

:::: exercise 宽度可变的脉冲 {#ex-1-2} ★★
设 $0<a<\pi$，取 $(-a,a)$ 的示性函数并周期延拓。求包括 $k=0$ 在内的 $c_k$。中心移到 $\pi/2$ 后 $c_1$ 怎样改变？
::: solution
均值为 $a/\pi$。当 $k\ne0$ 时，利用余弦部分的偶性积分，得 $c_k=\sin(ka)/(\pi k)$。平移使 $c_1$ 乘上 $e^{-i\pi/2}=-i$。
```check
j = symbols('j', integer=True, nonzero=True)
same(integrate(cos(j*x),(x,0,a))/pi,sin(j*a)/(pi*j))
same(exp(-I*pi/2),-I)
```
:::
::::

:::: exercise 消失的谐波 {#ex-1-3} ★★★
证明若可积周期函数 $f$ 几乎处处满足 $f(x+\pi)=-f(x)$，则其偶次谐波全部为零。仅有奇性是否足够？
::: solution nocheck
平移 $-\pi$ 一方面使 $c_k$ 乘以 $(-1)^k$，另一方面使信号变号，所以 $((-1)^k+1)c_k=0$。当 $k$ 为偶数时因子为二。奇函数 $\sin(2x)$ 只含偶次频率，因此仅有奇性不够。
:::
::::

## 自测 {#quiz}

```quiz
? 取平均前要乘什么才能测量 $c_3$？
- [ ] $e^{3ix}$
- [x] $e^{-3ix}$
- [ ] $\cos(3x)$
> 只有反向旋转能把第三模态变为常数，同时不混入负三模态。

? 若实信号满足 $c_2=i$，则 $c_{-2}$ 等于多少？
- [x] $-i$
- [ ] $i$
- [ ] $0$
> 两频率满足共轭对称性。

? 改变方波在一个点的值，系数怎样变化？
- [ ] 只改变均值。
- [ ] 奇次谐波全部变号。
- [x] 所有系数都不变。
> 一个点对任何积分的贡献都为零。
```
