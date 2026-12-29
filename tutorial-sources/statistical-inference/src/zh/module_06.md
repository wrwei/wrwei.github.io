---
title: 似然的渐近理论
part: 3
minutes: 115
needs: 模块 2、5，泰勒展开、大数定律与中心极限定理
lead: 即使估计量有偏，为什么信息量的倒数仍能衡量误差？证明似然极限定理，并度量小样本下近似区间的准确程度。
goals:
  - 给出使似然最大化点趋向真实参数的条件
  - 推导渐近正态性、德尔塔方法与似然比极限
  - 评估两种近似区间的实际覆盖率并诊断非正则例子
---

## 峰值首先要出现在正确位置 {#consistency}

设 $X_1,\ldots,X_n$ 为从标量模型在 $\theta_0$ 处独立抽出的样本。单个观测的对数似然记为 $l_\theta(x)=\log f_\theta(x)$，完整对数似然记为 $\ell_n(\theta)=\sum_i l_\theta(X_i)$。若全局最大化点存在，以可测方式选取其中一个就得到极大似然估计 $\widehat\theta_n$。边界处的解未必满足导数方程。即使在内部，导数为零本身也无法说明找到了哪一个峰。

下面给出证明**相合性**的一组充分条件。假设参数区间紧，密度有共同的正值支集，模型可识别。设 $l_\theta(X)$ 至少在一个参数处对真实分布可积。再假设除去一个共同的零测集后，任意参数对都满足

$$
\lvert l_\theta(X)-l_\eta(X)\rvert\le L(X)\lvert\theta-\eta\rvert,\qquad E_{\theta_0}L(X)<\infty.
$$

极限目标 $M(\theta)=E_{\theta_0}l_\theta(X)$ 有限且连续。将 $\log u\le u-1$ 用于密度比，得到

$$
M(\theta)-M(\theta_0)=E_{\theta_0}\log\frac{f_\theta}{f_{\theta_0}}\le E_{\theta_0}\left[\frac{f_\theta}{f_{\theta_0}}-1\right]=0.
$$

取等要求两密度几乎处处相等，进而参数相同。与真值距离至少为固定 $\epsilon>0$ 的闭区域若非空，由紧性可知它与最大值之间存在严格正的差距。

必须在**所有**候选值上控制随机目标，因为拟合点本身取决于样本。在网格间距至多为 $\delta$ 的有限网格上，由[强大数定律](../measure-probability/module_06_ZH.html#truncate)，网格点处 $\ell_n/n$ 与 $M$ 的最大偏差几乎必然趋于零。网格点之间额外偏差至多为 $\delta(\bar L_n+E_{\theta_0}L)$，其中 $\bar L_n=n^{-1}\sum_i L(X_i)$。后一个平均值几乎必然收敛。选取一列间距趋于零的有限网格便得

$$
\sup_\theta\left\lvert\ell_n(\theta)/n-M(\theta)\right\rvert\longrightarrow0\qquad\text{a.s.}
$$

当该上确界小于差距的三分之一时，最大化点就必须落在真值的 $\epsilon$ 邻域内。对 $\epsilon=1/j$ 应用这一论证即可证明强相合性。紧性是一种方便的手段。有显式公式时也可能在更大的参数空间中证明相合性。

## 真实值附近的得分 {#local}

::: theorem 内部极大值的正态极限
设 $\theta_0$ 为内点，$\widehat\theta_n\to\theta_0$ 依概率成立，且估计量为内部最大化点的概率趋于一。设单个观测在真值附近满足模块 5 的[正则条件](module_05_ZH.html#score)，并有 $I_0=I_1(\theta_0)\in(0,\infty)$。再假设对数密度在此邻域有三阶连续导数，满足 $\lvert\partial_\theta^3 l_\theta(X)\rvert\le H(X)$，且 $E_{\theta_0}H<\infty$。则

$$
\sqrt n(\widehat\theta_n-\theta_0)\ \xrightarrow{d}\ N(0,I_0^{-1}).
$$
:::

**证明。** 真值处得分是独立零均值项之和，每项方差为 $I_0$。由[中心极限定理](../measure-probability/module_07_ZH.html#clt)，$\ell_n'(\theta_0)/\sqrt n\to N(0,I_0)$ 依分布成立。同时，由大数定律及曲率恒等式，$-\ell_n''(\theta_0)/n$ 依概率趋于 $I_0$。用 $B_n$ 表示拟合值与真值之间的线段。三阶导数上界给出

$$
\sup_{\theta\in B_n}\frac{\lvert\ell_n''(\theta)-\ell_n''(\theta_0)\rvert}{n}\le\lvert\widehat\theta_n-\theta_0\rvert\frac1n\sum_i H(X_i)
$$

只要拟合点落在该邻域内就有此界。由相合性与右边平均值的有限极限，右边依概率趋于零。因此整条线段上的曲率估计仍然成立。在内部最大化点得分为零。对得分用泰勒定理，在某个中间点 $\widetilde\theta_n$ 处得到

$$
\sqrt n(\widehat\theta_n-\theta_0)=\frac{\ell_n'(\theta_0)/\sqrt n}{-\ell_n''(\widetilde\theta_n)/n}.
$$

分母依概率趋于正常数。由斯卢茨基定理，商具有所述极限。理解替换分母的理由时，注意由分布极限可知，当 $n$ 充分大时，分子以任意高的概率落在某个有界区间内。在该区间内，替换误差依概率消失。估计值不在所需内点邻域中的概率趋于零，无法改变极限。

这是关于分布的结论。若要方差或均方误差也收敛，还需要进一步的[尾部控制](../measure-probability/module_03_ZH.html#tails)。

## 同一展开的两种用途 {#consequences}

若 $g$ 在 $\theta_0$ 处可微，将变换后的差写为原差乘以一个依概率趋于 $g'(\theta_0)$ 的差商。两点重合时用导数定义差商。这个**德尔塔方法**给出

$$
\sqrt n(g(\widehat\theta_n)-g(\theta_0))\ \xrightarrow{d}\ N\left(0,\frac{g'(\theta_0)^2}{I_0}\right).
$$

若导数为零，这个极限是点质量，一阶尺度可能无法反映波动。若导数非零，而且 $I_1$ 与 $g'$ 在真值处连续，就用拟合值替换渐近标准误 $\lvert g'(\theta_0)\rvert/\sqrt{nI_0}$ 中的相应量。以估计值为中心加减标准正态分位数乘以标准误，即得到近似的**沃尔德区间**。

也可围绕一阶导数为零的拟合点展开 $\ell_n(\theta_0)$。在另一个中间点 $\theta_n^*$ 处得到

$$
2\{\ell_n(\widehat\theta_n)-\ell_n(\theta_0)\}=\frac{-\ell_n''(\theta_n^*)}{n}\big[\sqrt n(\widehat\theta_n-\theta_0)\big]^2\xrightarrow{d}\chi^2_1.
$$

这就是**似然比极限**，因为极限乘积为标准正态变量的平方。这里比较一个指定真值和含一个自由标量参数的最佳拟合。参数边界或可识别性的丧失都可能改变极限。

## 正态近似有多准？ {#rate}

::: example 速率还是对数速率？
对速率为 $\lambda>0$、总和为 $S$ 的独立指数寿命，对数似然为 $n\log\lambda-\lambda S$。因此 $\widehat\lambda=n/S$ 且 $I_1(\lambda)=1/\lambda^2$。由强大数定律 $S/n\to1/\lambda$ 直接得到相合性。在任意紧的正参数邻域内，密度各阶导数由可积的多项式乘衰减指数函数控制，对数密度三阶导数有界。局部定理适用。

记 $z$ 为标准正态分布的 97.5% 分位数。直接构造与在对数尺度上构造的两个近似 95% 速率区间分别为

$$
\widehat\lambda(1\pm z/\sqrt n),\qquad\widehat\lambda\exp(\pm z/\sqrt n).
$$

对第二个区间，取 $g(\lambda)=\log\lambda$ 用德尔塔方法，其导数抵消标准误中的速率，再将两个端点取指数。两个公式的渐近覆盖率都是 95%。第二个的端点总为正。
```check
la_,nn_,ss_=symbols('la_ nn_ ss_',positive=True)
ll_=nn_*log(la_)-la_*ss_
same(diff(ll_,la_).subs(la_,nn_/ss_),0)
same(-diff(ll_,la_,2)/nn_,1/la_**2)
same(diff(log(la_),la_)**2/(1/la_**2),1)
same(diff(ll_,la_,3)/nn_,2/la_**3)
```
:::

::: compute 对抽样分布积分评估覆盖率
缩放后的和 $Y=\lambda S$ 是 $n$ 个独立单位速率指数变量之和。由[到达时间公式](../stochastic-processes/module_04_ZH.html#arrivals)，它在 $y\ge0$ 处的分布函数是 $1-e^{-y}\sum_{j=0}^{n-1}y^j/j!$。区间 $[\widehat\lambda a,\widehat\lambda b]$ 恰好在 $na\le Y\le nb$ 时覆盖速率。因此概率无需模拟，且与真实速率无关。
```python
from math import exp, sqrt
from statistics import NormalDist

def cdf(n, y):
    if y <= 0:
        return 0.0
    term = total = exp(-y)
    for j in range(1, n):
        term *= y/j
        total += term
    return 1-total

z = NormalDist().inv_cdf(0.975)
for n in (2, 5, 25, 100):
    w = z/sqrt(n)
    for name, a, b in (("direct", 1-w, 1+w), ("log", exp(-w), exp(w))):
        left = cdf(n, n*a)
        right = 1-cdf(n, n*b)
        print(f"{n:3} {name:6} {left:.4f} {right:.4f} {1-left-right:.4f}")
```
```output
  2 direct 0.0000 0.0489 0.9511
  2 log    0.0903 0.0030 0.9067
  5 direct 0.0004 0.0433 0.9562
  5 log    0.0603 0.0075 0.9322
 25 direct 0.0129 0.0348 0.9523
 25 log    0.0383 0.0153 0.9464
100 direct 0.0192 0.0302 0.9506
100 log    0.0312 0.0198 0.9491
```
方法之后依次为缩放总和落在接受区间外的左尾概率、右尾概率和覆盖率。看似合理的总覆盖率可能掩盖两端误差失衡。端点为正本身也不保证覆盖率准确。下一模块将为这个模型构造精确区间。
:::

## 不同的收敛速度 {#endpoint}

对 $(0,\theta]$ 上的均匀样本，最大值 $M_n$ 在 $0\le t\le\theta$ 时满足 $P_\theta(M_n\le t)=(t/\theta)^n$。固定 $y\ge0$，当 $n>y$ 时，

$$
P_\theta\left(\frac{n(\theta-M_n)}{\theta}>y\right)=(1-y/n)^n\longrightarrow e^{-y}.
$$

极限分布是指数分布，误差尺度为 $1/n$。这一移动端点已在[模块 5](module_05_ZH.html#support)中破坏了得分均值恒等式。这里出现的额外精度并不在正则定理的适用范围内。

## 练习 {#exercises}

:::: exercise 计算拟合区间 {#ex-6-1} ★
在 $n=25,S=50$ 时取 $z=1.96$，比较直接与对数尺度的速率区间。
::: solution
拟合速率为 $0.5$，直接尺度上相对半宽为 $0.392$。直接在速率尺度上得到的区间为 $[0.304,0.696]$。取指数得到的对数尺度区间约为 $[0.338,0.740]$。
```check
width_=Rational(196,100)/sqrt(25)
same((1-width_)/2,Rational(304,1000))
same((1+width_)/2,Rational(696,1000))
rounds(exp(-width_)/2,"0.338")
rounds(exp(width_)/2,"0.740")
```
:::
::::

:::: exercise 当导数为零时 {#ex-6-2} ★★
对独立 $N(\theta,1)$ 观测，用 $\bar X^2$ 估计 $\theta^2$。在 $\theta=0$ 处，什么尺度给出非平凡极限，什么尺度给出退化极限？
::: solution nocheck
在零处，对每个样本量，$\sqrt n\bar X$ 都服从标准正态分布。所以 $n\bar X^2$ 精确服从 $\chi_1^2$ 分布，而 $\sqrt n\bar X^2$ 依概率趋于零。平方函数在零处导数为零。
:::
::::

:::: exercise 边界改变似然比 {#ex-6-3} ★★★
对同一正态模型限制 $\theta\ge0$。在真值为零时，求最大对数似然相对于零点的增量的两倍的分布。
::: solution
忽略常数，对数似然为 $-n(\theta-\bar X)^2/2$，因此拟合值为 $\max(0,\bar X)$。均值非正时统计量为零，否则为 $n\bar X^2$。由对称性，中心正态变量的符号与绝对值独立。因此分布在零处有一半质量，并以一半权重混入 $\chi_1^2$。真值位于边界上。
```check
loss_=-nn_*(theta-x)**2/2
same(2*(loss_.subs(theta,x)-loss_.subs(theta,0)),nn_*x**2)
same(integrate(exp(-x**2/2)/sqrt(2*pi),(x,0,oo)),Rational(1,2))
```
:::
::::

## 自测 {#quiz}

```quiz
? 为什么既要控制网格点也要控制网格点之间的似然？
- [ ] 为保证无偏
- [ ] 为计算先验
- [x] 因为候选最大化点取决于数据
> 每个固定参数处的逐点收敛未必能控制随机最大化点。

? 正则标量模型中，最大对数似然相对于内部真值的增量的两倍有什么极限？
- [ ] 标准正态
- [x] 一自由度卡方分布
- [ ] 速率一的指数分布
> 局部二次展开给出标准正态变量的平方。

? 均匀分布端点的例子说明什么？
- [x] 支集变化可以同时改变收敛速度与极限形状
- [ ] 所有最大值都有正态误差
- [ ] 所有相合估计量速度都相同
> 缩放后的端点间距趋于指数分布。
```
