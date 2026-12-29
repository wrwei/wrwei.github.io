---
title: 共轭先验与后验预测
part: 1
minutes: 105
needs: 模块 1、初等积分、条件均值和方差
lead: 一个批次的缺陷概率介于零和一之间。更新连续先验，预测新计数，并保留共同未知概率引起的依赖性。
goals:
  - 推导贝塔–二项与伽马–泊松更新及其归一化常数
  - 用两种方法计算预测计数的方差
  - 区分共享潜在参数的未来观测与独立的新抽取
---

## 从两种设置到连续取值 {#beta}

两种设置的模型将批次缺陷概率限制在两个点。现在假设概率 $p$ 可以取 $(0,1)$ 内任意值。给定 $p$，将同一批产品建模为独立伯努利试验。一族便于计算的先验有两个取正值的形状参数 $a,b$，密度为

$$
\pi(p)=\frac{p^{a-1}(1-p)^{b-1}}{B(a,b)},\qquad B(a,b)=\int_0^1u^{a-1}(1-u)^{b-1}\,du.
$$

两个端点的指数都大于 $-1$，因此积分有限。这就定义了**贝塔分布**。要计算矩，先插入 $u+(1-u)$ 将被积函数拆开，得 $B(a,b)=B(a+1,b)+B(a,b+1)$。再积分 $u^a(1-u)^b$ 的导数，由于边界值为零，得到 $aB(a,b+1)=bB(a+1,b)$。解得

$$
\frac{B(a+1,b)}{B(a,b)}=\frac{a}{a+b},\qquad \frac{B(a,b+1)}{B(a,b)}=\frac{b}{a+b}.
$$

记 $s=a+b$ 为**集中参数**，$\mu=a/s$ 为均值。递推两次得 $E[p^2]=a(a+1)/(s(s+1))$，故 $\operatorname{Var}(p)=\mu(1-\mu)/(s+1)$。固定均值时，更大的集中参数会减小先验方差，也会改变哪些检查结果较为合理。

## 归一化后哪些因子留下？ {#conjugacy}

在 $n$ 次检查中有 $K=k$ 个缺陷品时，将先验密度乘以二项概率质量。作为 $p$ 的函数，联合密度正比于 $p^{a+k-1}(1-p)^{b+n-k-1}$。归一化后可认出同一密度族，得到

$$
p\mid K=k\sim\operatorname{Beta}(a+k,b+n-k),\qquad P(K=k)=\binom nk\frac{B(a+k,b+n-k)}{B(a,b)}.
$$

第二式是联合密度的积分。二项式系数不影响 $p$ 的后验，却是计数概率不可缺少的组成部分。更新后保持同一先验分布族的性质称为**共轭性**。它使计算方便。先验能否描述合理的概率仍是建模问题。

当 $n>0$ 时，后验均值可读作加权平均

$$
E[p\mid K=k]=\frac{a+k}{s+n}=\frac{s}{s+n}\mu+\frac n{s+n}\frac kn.
$$

这个恒等式说明为何有时把 $s$ 称为先验样本量。这一类比针对该均值计算。先验可以表示判断或历史信息，其参数无需取整数。

## 预测同一批次的第二次检查 {#prediction}

令 $A=a+k$、$B=b+n-k$、$S=A+B$、$u=A/S$。用 $J$ 表示再检查 $m$ 件产品时的缺陷数。假设给定共同的 $p$ 后，所有新旧观测均为相互独立、缺陷概率为 $p$ 的伯努利试验。将新的二项概率质量按后验积分，得到**后验预测**分布

$$
P(J=j\mid K=k)=\binom mj\frac{B(A+j,B+m-j)}{B(A,B)}=\binom mj\frac{(A)_j(B)_{m-j}}{(S)_m}.
$$

这里 $B(\cdot,\cdot)$ 表示贝塔函数，与标量 $B$ 区分。记 $(z)_r=z(z+1)\cdots(z+r-1)$ 且 $(z)_0=1$。反复使用贝塔递推式即得这个上升阶乘。所得分布称为**贝塔–二项分布**。

::: example 再看十件产品中有两个缺陷品
从 $\operatorname{Beta}(1,9)$ 出发。其均值为 $0.1$，集中参数为十。两个缺陷品将其更新为 $\operatorname{Beta}(3,17)$，均值为 $0.15$。接下来五件产品中无缺陷的概率为

$$
\frac{(17)_5}{(20)_5}=\frac{969}{2024}\approx0.47875.
$$

把 $p$ 固定为后验均值代入二项分布，得到 $0.85^5\approx0.44371$。对一件未来产品，均值给出正确概率。对多件未来产品，共同缺陷概率的不确定性会改变联合分布。
```check
same(Rational(1+2,10+10),Rational(3,20))
same(rf(17,5)/rf(20,5),Rational(969,2024))
rounds(rf(17,5)/rf(20,5),"0.47875")
rounds(Rational(17,20)**5,"0.44371")
```
:::

## 预测波动的两个来源 {#spread}

给定旧计数，预测均值为 $m\,u$。由全方差公式得

$$
\begin{aligned}\operatorname{Var}(J\mid K)&=E[mp(1-p)\mid K]+\operatorname{Var}(mp\mid K)\\&=m\,u(1-u)+(m^2-m)\frac{u(1-u)}{S+1}\\&=m\,u(1-u)\frac{S+m}{S+1}.\end{aligned}
$$

第一行将固定概率时新产品的随机性与该概率本身的不确定性分开。利用 $E[p^2\mid K]=u^2+\operatorname{Var}(p\mid K)$ 得到第二行。在 $m=1$ 时额外波动消失，这与单个二元结果相符。

还有一种推导。每个预测指示量的方差为 $u(1-u)$。任意两个不同指示量的协方差为 $E[p^2\mid K]-u^2=u(1-u)/(S+1)$。将 $m$ 个方差与 $m(m-1)$ 个有序对对应的协方差相加，就得到同一结果。若每件产品都从后验独立重新抽一个 $p$，就会消去这种协方差。模拟同一批次的更多产品时，从后验中只抽取一次缺陷概率，让所有新增产品共用这个值。

::: compute 逐项比较两种预测概率
用精确算术计算均值相同的贝塔–二项分布与固定概率二项分布。检查总质量和方差。
```python
from fractions import Fraction as F
from math import comb, prod

def rising(a, j):
    return prod(range(a, a+j))

a, b, m = 3, 17, 5
u = F(a, a+b)
mixed, fixed = [], []
for j in range(m+1):
    mixed.append(F(comb(m,j)*rising(a,j)*rising(b,m-j), rising(a+b,m)))
    fixed.append(comb(m,j)*u**j*(1-u)**(m-j))
    print(j, f"{float(mixed[-1]):.6f} {float(fixed[-1]):.6f}")
for law in (mixed, fixed):
    assert sum(law) == 1
    mean = sum(j*w for j, w in enumerate(law))
    var = sum((j-mean)**2*w for j, w in enumerate(law))
    print(mean, var)
```
```output
0 0.478755 0.443705
1 0.341968 0.391505
2 0.136787 0.138178
3 0.035997 0.024384
4 0.005999 0.002152
5 0.000494 0.000076
3/4 85/112
3/4 51/80
```
对两个分布各自最后三项求和，比较至少三个缺陷品的概率。即使预测均值相同，由异常高计数触发的决策仍可能对额外波动敏感。
:::

## 适用于暴露数据的另一组共轭分布 {#rate}

设各计数 $K_i$ 在给定参数后条件独立，服从均值为 $\lambda t_i$ 的泊松分布，其中暴露时间 $t_i$ 已知且为正。记 $k=\sum_i K_i$ 和 $t=\sum_i t_i$。采用**形状–速率**约定，参数 $\alpha,\beta>0$ 的伽马先验密度为

$$
\pi(\lambda)=\frac{\beta^\alpha}{\Gamma(\alpha)}\lambda^{\alpha-1}e^{-\beta\lambda},\qquad\lambda>0.
$$

似然可写成 $\lambda^k e^{-\lambda t}$ 乘一个与速率无关的因子。后验为 $\operatorname{Gamma}(\alpha+k,\beta+t)$，均值为 $(\alpha+k)/(\beta+t)$。这个伽马分布的速率参数具有暴露时间的单位。若软件使用尺度参数，应传入速率参数的倒数。

若未来暴露时间为 $v>0$，记 $a_*=\alpha+k$ 和 $b_*=\beta+t$。将后验密度乘以未来泊松概率质量，再对 $\lambda$ 积分。使用 $r,s>0$ 时的 $\int_0^\infty x^{r-1}e^{-sx}\,dx=\Gamma(r)/s^r$，得到负二项预测分布

$$
P(J=j\mid K)=\frac{\Gamma(a_*+j)}{\Gamma(a_*)j!}\left(\frac{b_*}{b_*+v}\right)^{a_*}\left(\frac{v}{b_*+v}\right)^j,\qquad j=0,1,\ldots.
$$

[删失指数寿命的似然](../statistical-inference/module_08_ZH.html#observed)也能这样更新，用失效数替代计数、总观测时间替代暴露时间。预测分布取决于下一次观测的内容。对一个新寿命，存活超过 $v$ 的概率为 $E[e^{-\lambda v}\mid K]=(b_*/(b_*+v))^{a_*}$。

## 练习 {#exercises}

:::: exercise 再出现两个缺陷品的概率 {#ex-2-1} ★
在 $\operatorname{Beta}(3,17)$ 后验下，求后两件产品都有缺陷的概率，并与各自边缘概率的乘积比较。
::: solution
联合概率为 $E[p^2\mid K]=3\cdot4/(20\cdot21)=1/35$。边缘概率的乘积为 $(3/20)^2=9/400$。两者之差 $17/2800$ 是 $p$ 的后验方差。
```check
same(rf(3,2)/rf(20,2),Rational(1,35))
same(Rational(1,35)-Rational(3,20)**2,Rational(17,2800))
```
:::
::::

:::: exercise 带额外波动的预测计数 {#ex-2-2} ★★
伽马先验的形状为二、速率为五。十五小时中观察到三次事件，求后验平均速率和接下来十小时计数的预测均值、方差。
::: solution
后验为 $\operatorname{Gamma}(5,20)$，均值为 $1/4$，方差为 $5/20^2$。由全期望公式，计数均值为 $10/4=2.5$。全方差公式在该值上加 $10^2(5/20^2)=1.25$，得到 $3.75$。
```check
same(Rational(2+3,5+15),Rational(1,4))
same(10*Rational(5,20)+100*Rational(5,20**2),Rational(15,4))
```
:::
::::

:::: exercise 为什么均匀先验会给出均匀计数？ {#ex-2-3} ★★★
取 $a=b=1$ 的贝塔先验。证明检查前每个计数 $0,\ldots,n$ 都等可能。有序二元序列也都等可能吗？
::: solution
上升阶乘公式给出 $\binom nk k!(n-k)!/(n+1)!=1/(n+1)$。恰有 $k$ 个缺陷品的某一序列概率为 $1/((n+1)\binom nk)$。$n\ge2$ 时各个序列并非等可能。全零序列的概率是指定的单缺陷序列的 $n$ 倍。不过由对称性，缺陷品数分别为 $k$ 和 $n-k$ 的两个序列概率相同。
```check
for kk_ in range(7):
    same(binomial(6,kk_)*factorial(kk_)*factorial(6-kk_)/factorial(7),Rational(1,7))
```
:::
::::

## 自测 {#quiz}

```quiz
? 在贝塔–二项模型中，缺陷品计数的先验预测概率由哪些因子相乘得到？
- [ ] 只有后验均值
- [x] 二项式系数和更新后的贝塔积分与原贝塔积分之比
- [ ] 只有对应缺陷品的形状参数
> 计数汇集了具有该缺陷品数的所有排列。

? 怎样模拟共享未知批次概率的五件新产品？
- [x] 从后验抽一次概率，五件都使用该值
- [ ] 每件独立重抽一个概率
- [ ] 将后验方差当作概率
> 共享抽取值保留了预测依赖。

? 泊松抽样下伽马先验的速率参数累加什么？
- [ ] 观测事件数
- [ ] 暴露时间的倒数
- [x] 总暴露时间
> 指数因子通过相加未知强度前的系数来合并。
```
