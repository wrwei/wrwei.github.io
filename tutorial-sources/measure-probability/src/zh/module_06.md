---
title: 独立随机变量之和与强大数定律
part: 3
minutes: 110
needs: 模块 2 和 5、单调收敛、级数与积分比较
lead: 一条样本均值序列在何时会稳定下来？只用有限一阶绝对矩证明独立同分布情形的强大数定律。
goals:
  - 证明方差可求和时独立中心化级数的收敛
  - 用分部求和将加权级数收敛转化成强大数定律
  - 用截断消去二阶矩条件并证明逆命题
---

## 单一时刻的界还是整条路径的结论？ {#target}

设观测 $X_i$ 独立同分布，均值为 $\mu$，方差 $\sigma^2$ 有限。切比雪夫不等式给出

$$
P\!\left(\left\lvert\frac1n\sum_{i=1}^n X_i-\mu\right\rvert>\varepsilon\right)\le\frac{\sigma^2}{n\varepsilon^2}.
$$

这就证明了依概率收敛。若方差为正，上界对 $n$ 求和得到发散的调和级数。不能直接对这些界使用第一条博雷尔–坎泰利引理。此外，相继的均值共用观测，因此原始观测独立并不意味着偏差事件独立。

我们要对更广的一类分布得到更强的结论。证明有两个主要步骤。先把每个中心化观测除以自己的下标，形成增量较小的级数。然后用分部求和还原样本均值。若观测方差无穷，还得先决定暂时舍去哪些罕见值。

## 构造收敛级数 {#series}

::: theorem 独立中心化级数
设 $Y_1,Y_2,\ldots$ 相互独立、均值为零且平方可积。若 $\sum_i E[Y_i^2]<\infty$，则 $\sum_iY_i$ 几乎必然收敛并在 $L^2$ 中收敛。
:::

**证明。** 令 $\mathcal F_n=\sigma(Y_1,\ldots,Y_n)$、$M_n=\sum_{i=1}^n Y_i$。由独立性有 $E[Y_{n+1}\mid\mathcal F_n]=0$，因此部分和构成鞅。由独立性和中心化有 $E[M_n^2]=\sum_{i=1}^n E[Y_i^2]$，按假设它一致有界。应用[平方可积鞅收敛定理](module_05_ZH.html#maximal)即可。

::: example 随机符号调和级数
设 $\xi_i$ 为相互独立的等概率正负号。随机级数 $\sum_{i\ge1}\xi_i/i$ 几乎必然收敛，因为 $\sum_i1/i^2<\infty$。每条路径的绝对值级数却都发散。截断到第 $n$ 项后，剩余均方误差为 $\sum_{i>n}1/i^2\le\int_n^\infty x^{-2}\,dx=1/n$。将均方误差等同于尾部方差用到了 $L^2$ 收敛。
```check
n_=symbols('n_',positive=True)
same(integrate(x**-2,(x,n_,oo)),1/n_)
holds(sum(Rational(1,k_**2) for k_ in range(21,201))<Rational(1,20))
```
:::

## 还原普通均值 {#kronecker}

下一步是纯确定性的。给定实数 $z_i$，假设 $s_n=\sum_{i=1}^n z_i/i$ 收敛到有限值 $s$，并令 $s_0=0$。则 $z_i=i(s_i-s_{i-1})$。重新整理有限和得到

$$
\frac1n\sum_{i=1}^n z_i=s_n-\frac1n\sum_{i=1}^{n-1}s_i.
$$

第二项由切萨罗平均论证趋于 $s$。先分离固定的开头部分，其贡献趋于零，再让余下各 $s_i$ 任意靠近 $s$。两项之差趋于零。这就是权为 $i$ 的**克罗内克引理**。对加权级数收敛的每条路径分别应用即可。

对相互独立且平方可积的 $X_i$，无需同分布，取 $Y_i=(X_i-E[X_i])/i$。我们已经证明

$$
\sum_{i=1}^\infty\frac{\operatorname{Var}(X_i)}{i^2}<\infty\quad\Longrightarrow\quad\frac1n\sum_{i=1}^n(X_i-E[X_i])\xrightarrow{\mathrm{a.s.}}0.
$$

特别地，若方差一致有界，假设就成立。要得到原样本均值的极限，还要检查期望的确定性平均值。即使独立，也不能排除均值本身持续漂移。

## 只出现有限次的过大观测 {#truncate}

::: theorem 独立同分布强大数定律
若 $X_1,X_2,\ldots$ 相互独立且与 $X$ 同分布，并且 $E[\lvert X\rvert]<\infty$，则 $n^{-1}\sum_{i=1}^n X_i\to E[X]$ 几乎必然成立。反之，若这些均值几乎必然收敛到有限极限，则一阶绝对矩必须有限。
:::

**第一步，按增长的阈值截断。** 令 $Z_i=X_i\mathbf1\{\lvert X_i\rvert\le i\}$。它们仍然独立，但分布随下标变化。利用截断前同分布并交换非负和与期望，得到

$$
\sum_{i=1}^\infty P(X_i\ne Z_i)=E\!\left[\sum_{i=1}^\infty\mathbf1\{\lvert X\rvert>i\}\right]\le E[\lvert X\rvert].
$$

由[第一条博雷尔–坎泰利引理](module_02_ZH.html#infinitely)可知，几乎必然只有有限项被改变。在这样的路径上，两个部分和之差最终变为有限常数，所以两者的平均值具有相同极限行为。

**第二步，证明截断后方差的加权和有限。** 直接用 $i^2$ 估计 $Z_i^2$ 过于粗糙。令 $V=\lvert X\rvert$，把给定大小 $V$ 在所有下标上的贡献汇总起来。由托内利定理，

$$
\sum_{i\ge1}\frac{\operatorname{Var}(Z_i)}{i^2}\le E\!\left[V^2\sum_{i\ge1,\ i\ge V} i^{-2}\right].
$$

若 $0\le V\le1$，该和不超过 $1+\int_1^\infty x^{-2}\,dx=2$，且 $2V^2\le2V$。若 $V>1$，令 $m=\lceil V\rceil$。则 $\sum_{i=m}^\infty i^{-2}\le m^{-2}+1/m\le2/V$。因此整个表达式至多为 $2E[V]<\infty$。前面的独立级数论证可以应用于截断后再中心化的变量。

**第三步，恢复均值。** 由同分布可知， $E[Z_i]$ 等于 $E[X\mathbf1\{\lvert X\rvert\le i\}]$。支配收敛定理给出 $E[Z_i]\to E[X]$。这些数的平均也有相同极限。先把它们加回中心化均值，再用第一步恢复原观测。强大数定律得证。

## 为什么矩条件恰到好处 {#converse}

若 $A_n=n^{-1}\sum_{i=1}^n X_i$ 几乎必然收敛到有限值，则 $X_n/n=A_n-(1-1/n)A_{n-1}\to0$ 几乎必然成立。因此 $\{\lvert X_n\rvert>n\}$ 几乎必然只发生有限次。这些事件独立。用第二条博雷尔–坎泰利引理的逆否命题得 $\sum_n P(\lvert X\rvert>n)<\infty$。由于对每个 $v\ge0$ 都有 $v\le1+\sum_{n\ge1}\mathbf1\{v>n\}$，取期望得到 $E[\lvert X\rvert]<\infty$。再由正向定理确定极限。

## 罕见大值的影响 {#pareto}

考虑独立抽样，密度在 $x\ge1$ 上为 $(3/2)x^{-5/2}$，其余处为零。均值为三，二阶矩无穷大。强大数定律适用，但无法使用基于总体方差有限这一条件的标准误。给定阈值 $b\ge1$，被舍去的期望恰为

$$
E[X\mathbf1\{X>b\}]=\int_b^\infty\tfrac32 x^{-3/2}\,dx=3/\sqrt b.
$$

阈值取 100 时，被舍去的概率只有 $0.001$，但被舍去的部分对均值的贡献为 $0.3$，占全部均值的十分之一。短期运行没有出现大观测，可能使人误判。

::: compute 比较证明用的截断与固定数据过滤
在 $(0,1)$ 上均匀的 $U$ 经过 $X=U^{-2/3}$ 变换后具有所需尾部。跟踪原样本均值、舍去大于各自下标的贡献后的均值，以及始终舍去超过 100 的贡献后的均值。所有舍去的项都以零代替，分母始终为原始样本数。
```python
from random import Random

rng = Random(218)
raw = increasing = fixed = 0.0
changes = 0
for n in range(1, 100001):
    x = (1-rng.random())**(-2/3)
    raw += x
    if x <= n:
        increasing += x
    else:
        changes += 1
    if x <= 100:
        fixed += x
    if n in (100, 1000, 10000, 100000):
        print(n, *(round(s/n, 4) for s in (raw, increasing, fixed)), changes)
```
```output
100 2.175 2.0905 2.175 2
1000 2.7185 2.7101 2.7185 2
10000 2.8234 2.8226 2.6612 2
100000 2.9466 2.9465 2.6973 2
```
最后一列统计增长阈值下的替换次数。由强大数定律，三列均值依次趋于 $3,3,2.7$。有限轨迹无法证明定理，也不能排除很久以后再发生一次替换。固定过滤改变了目标。
:::

## 练习 {#exercises}

:::: exercise 变化的方差 {#ex-6-1} ★
设独立中心化变量满足 $\operatorname{Var}(X_i)=\sqrt i$。证明均值几乎必然趋于零。若方差为 $i$，同一论证还适用吗？
::: solution nocheck
加权方差和为 $\sum_i i^{-3/2}$，由积分比较知它收敛。若方差为 $i$，则变成发散的 $\sum_i 1/i$。此时上述充分条件无法给出结论。
:::
::::

:::: exercise 使普通平均失效的尾部 {#ex-6-2} ★★
独立观测具有相同的尾概率 $P(X>x)=1/x$，其中 $x\ge1$。求一阶矩，并直接说明均值为何不可能几乎必然收敛到有限极限。
::: solution nocheck
有 $P(X>1)=1$，且尾积分 $\int_1^\infty dx/x$ 发散。由独立性及调和级数发散，事件 $X_n>n$ 几乎必然无穷多次发生。所以 $X_n/n$ 不会趋于零，违反均值有有限极限的必要条件。
:::
::::

:::: exercise 将大值封顶而非舍去 {#ex-6-3} ★★★
在密度例子中，把每个值换成 $\min(X,100)$。新的均值极限是多少？与将大值换为零作比较。
::: solution
阈值以下保留的贡献均值为 $3-0.3=2.7$。由于 100 处无原子，在阈值及以上增加的贡献均值为 $100P(X>100)=0.1$。由强大数定律，新极限为 $2.8$。
```check
density_=Rational(3,2)*x**Rational(-5,2)
same(integrate(density_,(x,1,oo)),1)
same(integrate(x*density_,(x,1,oo)),3)
same(integrate(x*density_,(x,100,oo)),Rational(3,10))
tail_=integrate(density_,(x,100,oo))
same(tail_,Rational(1,1000))
same(integrate(x*density_,(x,1,100))+100*tail_,Rational(14,5))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么把中心化观测除以其下标？
- [ ] 使观测同分布
- [ ] 免除任何矩条件
- [x] 构造方差之和有限的级数
> 之后用分部求和还原平均值。

? 第一个截断步骤证明了什么？
- [x] 几乎必然只有有限个观测被改变。
- [ ] 任何观测都不会改变。
- [ ] 截断后仍同分布。
> 发生改变的概率之和有限。

? 对于独立同分布的观测，哪个矩条件足以保证样本均值几乎必然收敛到有限期望？
- [ ] 二阶矩必须有限。
- [x] 一阶绝对矩有限。
- [ ] 不需要矩条件。
> 逆命题说明有限一阶绝对矩也是必要的。
```
