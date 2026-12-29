---
title: 白噪声与移动平均
part: 1
minutes: 90
needs: 模块 1、和的方差与几何级数
lead: 即使原观测独立，七天滑动平均看起来也会很平滑。计算重叠窗口产生的记忆。
goals:
  - 区分不相关与相互独立
  - 推导移动平均的协方差与长期方差
  - 解释可逆性如何消除二阶统计量中的歧义
---

## 白噪声有多随机？ {#noise}

设独立测量误差均值为零、方差为一。看板展示过去七天的平均误差。明天的显示会重复使用其中六个误差。若相邻读数一起变化，我们了解的是测量设备还是看板？要回答这个问题，需要分别建模原始误差与滤波器。

本课中**白噪声** $(\varepsilon_t)$ 指均值为零、方差恒为 $\sigma^2>0$ 且不同时刻协方差为零的过程。若各项还相互独立，则称为**独立白噪声**。需要同分布或高斯分布时会另作说明。对任意确定的有限权重 $a_j,b_j$，展开后所有下标不匹配的项都消失。

$$
\operatorname{Cov}\!\left(\sum_j a_j\varepsilon_j,\sum_j b_j\varepsilon_j\right)=\sigma^2\sum_j a_j b_j.
$$

这是线性时间序列的主要工具。它控制线性组合的协方差，非线性变换则可能揭示这项计算看不到的依赖关系。

::: example 各项的平方相互依赖的白噪声
取独立同分布的 $Z_t$，以 $1/2$ 的概率取零，分别以 $1/4$ 的概率取 $\pm\sqrt2$。则 $E[Z_t]=0$、$E[Z_t^2]=1$、$E[Z_t^4]=2$。定义 $\varepsilon_t=Z_t Z_{t-1}$。它的均值为零、方差为一。由于 $E[Z_t Z_{t-1}^2 Z_{t-2}]=0$，相邻项协方差为零。距离更远的乘积用到不交的独立输入。

然而 $E[\varepsilon_t^2\varepsilon_{t-1}^2]=E[Z_t^2]E[Z_{t-1}^4]E[Z_{t-2}^2]=2$。两个二阶矩的乘积为一。观测到一个非零值就能确定下次乘积中的一个因子非零，从而改变下一项大小的分布。
```check
vals_=[(-sqrt(2),Rational(1,4)),(0,Rational(1,2)),(sqrt(2),Rational(1,4))]
def moment_(r_,s_):
    return sum(pa_*pb_*pc_*(a_*b_)**r_*(b_*c_)**s_ for a_,pa_ in vals_ for b_,pb_ in vals_ for c_,pc_ in vals_)
same(moment_(1,0),0)
same(moment_(2,0),1)
same(moment_(1,1),0)
same(moment_(2,2),2)
```
:::

## 有限滤波器与移动平均模型 {#filter}

给定固定实系数 $b_0,\ldots,b_q$，定义

$$
X_t=\mu+\sum_{j=0}^q b_j\varepsilon_{t-j}.
$$

均值为 $\mu$。当 $h\ge0$ 时，若 $j+h\le q$，输入 $\varepsilon_{t-j}$ 在 $X_t$ 中的系数为 $b_j$，在 $X_{t+h}$ 中的系数为 $b_{j+h}$。匹配共同输入可得

$$
\gamma(h)=\sigma^2\sum_{j=0}^{q-h} b_j b_{j+h}\quad(0\le h\le q),\qquad \gamma(h)=0\quad(h>q).
$$

负滞后用对称性处理。上式证明了弱平稳。若输入独立同分布，整体平移构造保持全部联合分布，因此也严平稳。对独立输入，间隔超过 $q$ 步的值相互独立。若只假设白噪声，这些滞后上可断言的是协方差为零。

统计中的 **MA(q)** 模型通常约定 $b_0=1$，其他系数记为 $\theta_j$。系数可以为负，和也不必为一。看板平滑是人为选择系数的一种特殊线性滤波。拟合移动平均模型时，输入通常解释为不可观测的冲击。

::: example 相距一天的两组七日观测
取 $b_0=\cdots=b_6=1/7$。在零到六之间的滞后 $h$ 上，共有 $7-h$ 项重叠。因此 $\gamma(h)=\sigma^2(7-h)/49$，且 $\rho(1)=6/7$。显示序列的方差为 $\sigma^2/7$，但相邻两天的显示几乎包含同样的信息。
```check
same(7*Rational(1,7)**2,Rational(1,7))
same((6*Rational(1,7)**2)/Rational(1,7),Rational(6,7))
```
:::

## 长期平均保留了什么？ {#average}

对所有正负滞后与零滞后的自协方差求和。每对系数 $b_j,b_k$ 恰在滞后 $k-j$ 出现一次。因此[长期方差](module_01_ZH.html#average)为

$$
\sum_{h=-q}^q\gamma(h)=\sigma^2\left(\sum_{j=0}^q b_j\right)^2.
$$

七日滑动平均的系数之和为一。对很多天的显示再平均，主要方差项与直接平均原始日误差相同，因为正依赖抵消了单日方差的下降。观测窗口的端点会产生有限样本修正。

对一阶差分 $X_t=\varepsilon_t-\varepsilon_{t-1}$，系数和为零。样本均值相消后为 $(\varepsilon_n-\varepsilon_0)/n$，方差为 $2\sigma^2/n^2$。长期方差为零仍可伴随显著的短期波动。

::: compute 直接计算重叠权重
设输入方差为一。用两种方法精确计算连续 $n$ 个七日滑动平均值的样本均值的方差。先收集每个原始误差在最终平均中的系数，再使用滞后公式。最后一列给出误把显示值当作独立观测时得到的方差。
```python
from collections import Counter
from fractions import Fraction as F

for n in (1, 7, 14, 70):
    count = Counter(t-j for t in range(n) for j in range(7))
    direct = sum(F(c, 7*n)**2 for c in count.values())
    pairs = sum((n-h)*(7-h) for h in range(1, min(7, n)))
    by_lag = F(7*n + 2*pairs, 49*n*n)
    assert direct == by_lag
    print(n, direct, float(n*direct), F(1, 7*n))
```
```output
1 1/7 0.14285714285714285 1/7
7 33/343 0.673469387755102 1/49
14 41/686 0.8367346938775511 1/98
70 237/17150 0.9673469387755103 1/490
```
第三列趋于一。按独立假设计算的方差乘以 $n$ 总是得到 $1/7$。重复使用日误差的影响体现在相邻显示的高度重叠中。
:::

## 哪种冲击可以还原？ {#invert}

考虑 $X_t=\varepsilon_t+\theta\varepsilon_{t-1}$。此时 $\gamma(0)=(1+\theta^2)\sigma^2$ 且 $\gamma(1)=\theta\sigma^2$。对非零 $\theta$，把 $\theta$ 换成 $1/\theta$、$\sigma^2$ 换成 $\theta^2\sigma^2$，这两个量均保持不变。两者在更高阶滞后处的自协方差都为零。若输入为联合高斯白噪声，整个输出的联合分布也相同。只用二阶统计量无法区分这两组参数。

一种实用的选择标准是**可逆性**。要求能通过绝对可求和的线性滤波器，稳定地从当前及过去观测还原冲击。反复代入 $\varepsilon_{t-1}=X_{t-1}-\theta\varepsilon_{t-2}$ 得

$$
\varepsilon_t=\sum_{j=0}^{m}(-\theta)^j X_{t-j}+(-\theta)^{m+1}\varepsilon_{t-m-1}.
$$

当 $\lvert\theta\rvert<1$ 时，最后一项均方趋于零，系数绝对可求和。这个重构只使用截至 $t$ 的信息。边界 $\lvert\theta\rvert=1$ 上稳定逆失效。若 $\lvert\theta\rvert>1$，此展开会放大未知的过去冲击。稳定的因果逆必须满足相同的系数递推，因此不存在这样的逆。

更一般地，只要 $\sum_j b_j^2<\infty$，无限滤波 $\sum_{j\ge0} b_j\varepsilon_{t-j}$ 就有均方极限。尾部方差为 $\sigma^2$ 乘以其系数平方和，因此部分和在完备空间 $L^2$ 中构成柯西列。下一课的自回归模型就用这种方式构造。

## 练习 {#exercises}

:::: exercise 正负权重各一个 {#ex-2-1} ★
对 $X_t=\varepsilon_t-\varepsilon_{t-1}/2$ 且 $\sigma^2=4$，计算方差、滞后一自相关以及长期方差。
::: solution
有 $\gamma(0)=4(1+1/4)=5$ 和 $\gamma(1)=-2$，故 $\rho(1)=-2/5$。长期方差为 $5+2(-2)=1$，与 $4(1-1/2)^2$ 一致。
```check
same(4*(1+Rational(1,4)),5)
same(4*(1-Rational(1,2))**2,1)
```
:::
::::

:::: exercise 同一组自协方差的两种拟合 {#ex-2-2} ★★
找出满足 $\gamma(0)=5$ 和 $\gamma(1)=2$ 的两种 MA(1) 表示。哪一种可逆？
::: solution
解 $\theta/(1+\theta^2)=2/5$ 得 $\theta=1/2$ 或 $\theta=2$。相应输入方差分别为四和一。较小系数给出稳定的逆。
```check
same_set(solve(2*x**2-5*x+2,x),[Rational(1,2),2])
same(4*(1+Rational(1,2)**2),1+2**2)
same(4*Rational(1,2),2)
```
:::
::::

:::: exercise 这个相关系数能来自 MA(1) 吗？ {#ex-2-3} ★★★
某个候选总体自相关在滞后一为 $\rho(1)=0.7$，更高滞后都为零。它能来自实值 MA(1) 吗？有任何弱平稳过程能满足这些相关系数吗？
::: solution
对 MA(1)，$2\lvert\theta\rvert\le1+\theta^2$ 强制 $\lvert\rho(1)\rvert\le1/2$。对任何满足这些候选相关系数的平稳过程，四个连续值交替取正负号后求和的方差将为 $\gamma(0)[4-2(3)(0.7)]<0$，因而整个候选方案都不可能。
```check
holds(4-6*Rational(7,10)<0)
same(expand((1-x)**2),1+x**2-2*x)
```
:::
::::

## 自测 {#quiz}

```quiz
? 非零滞后上的自相关为零保证什么？
- [ ] 所有非线性函数都独立。
- [ ] 噪声为高斯分布。
- [x] 不同时刻的观测不相关。
> 它们的平方仍可能相关。

? 相邻七天后向平均共用多少个原始误差？
- [ ] 七个
- [x] 六个
- [ ] 一个
> 去掉一个旧值，加入一个新值。

? 对哪个 MA(1) 系数，可以利用当前及过去的观测稳定求逆？
- [x] $0.6$
- [ ] $1$
- [ ] $2$
> 逆滤波系数的绝对值为 $\lvert\theta\rvert^j$。
```
