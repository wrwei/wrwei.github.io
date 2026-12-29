---
title: 抽样、收敛与正态近似
part: 2
minutes: 80
needs: 模块 2 至 4 与初等极限
lead: 判断观测量增至四倍时标准误何时会减半，比较独立抽样、重复记录与马尔可夫链。
goals:
  - 用样本均值的方差界证明弱大数定律
  - 将和标准化并应用连续性校正
  - 量化序列相关性对不确定性的影响
---

## 重复试验，哪些量会变？ {#sampling}

从固定的大型日志中独立、有放回地等概率抽取 $n$ 个请求。若第 $i$ 个请求超时，则 $X_i=1$，否则取 0。整份日志的超时率 $p$ 固定不变，样本超时率 $\bar X_n=(X_1+\cdots+X_n)/n$ 则随抽到的样本变化。重复抽样时这个统计量的分布称为**抽样分布**。

更一般地，设 $X_i$ 独立同分布，均值 $\mu$ 与方差 $\sigma^2$ 均有限。由期望的线性性，$E[\bar X_n]=\mu$，这一步无需独立性。展开方差得

$$
\operatorname{Var}(\bar X_n)=\frac{1}{n^2}
\left(\sum_i\operatorname{Var}(X_i)+
2\sum_{i<j}\operatorname{Cov}(X_i,X_j)\right).
$$

独立时每个协方差都为零，方差为 $\sigma^2/n$。统计量的标准差称为**标准误**，这里是 $\sigma/\sqrt n$。独立观测数量扩大到四倍，标准误减半。

## 每个样本量下都成立的保证 {#lln}

::: theorem 切比雪夫不等式与弱大数定律
在独立同分布且方差有限的假设下，对每个固定的 $\varepsilon>0$，

$$
P(|\bar X_n-\mu|\ge\varepsilon)
\le\frac{\sigma^2}{n\varepsilon^2}
\longrightarrow0.
$$

这表示 $\bar X_n$ **依概率收敛**到 $\mu$。
:::

::: proof
当 $Y$ 非负且 $a>0$ 时，$Y\ge a\mathbf1_{\{Y\ge a\}}$。两边取期望得到马尔可夫不等式 $P(Y\ge a)\le E[Y]/a$。令 $Y=(\bar X_n-\mu)^2$，$a=\varepsilon^2$。此时 $Y$ 的期望就是上面算出的方差，再令 $n$ 趋于无穷即可。
:::

::: example 未知超时率时如何规划样本量
对伯努利变量，$p(1-p)=1/4-(p-1/2)^2\le1/4$。若要求误差达到或超过 5 个百分点的概率至多为 $0.05$，只需 $1/(4n\cdot0.05^2)\le0.05$，即 $n\ge2000$。这是对所有 $p$ 都成立的保守保证，实际所需的样本量可能小得多。
```check
same(x*(1-x),Rational(1,4)-(x-Rational(1,2))**2)
same(1/(4*Rational(1,20)**3),2000)
```
:::

::: widget name=sampling
把 $p$ 设为 50%，比较样本量 20 和 80。再切换到复制同一次抽样的模式，用协方差公式解释图中的两个峰。
:::

## 误差呈现什么分布？ {#clt}

弱大数定律处理固定的容许误差。要观察 $1/\sqrt n$ 尺度的典型误差，可以把样本均值标准化。对于 $0<\sigma^2<\infty$ 的独立同分布观测，**中心极限定理**指出，对每个固定实数 $z$，

$$
P\left(\frac{\sqrt n(\bar X_n-\mu)}{\sigma}\le z\right)
\longrightarrow\Phi(z),\qquad
\Phi(z)=\int_{-\infty}^z \frac{e^{-u^2/2}}{\sqrt{2\pi}}\,du.
$$

$\Phi$ 是标准正态分布函数。这里直接使用该定理。这种依分布收敛描述的是重新缩放后的统计量。单次测量的取值可以始终只有 0 和 1。在有限样本下，正态分布给出近似，精度取决于原分布与所求事件。

::: example 至少成功十四次
若 $K\sim\operatorname{Binomial}(20,1/2)$，则均值为 10，方差为 5。$K\ge14$ 的精确概率为 $2^{-20}\sum_{j=14}^{20}\binom{20}{j}\approx0.057659$。以每个整数 $j$ 为中心画宽为 1 的区间，最先被计入的区间起点是 $13.5$。应用**连续性校正**得到 $1-\Phi((13.5-10)/\sqrt5)\approx0.058762$。
```check
rounds(sum(binomial(20,j_) for j_ in range(14,21))/2**20,"0.057659")
rounds(erfc(Rational(7,2)/sqrt(10))/2,"0.058762")
```
:::

::: compute 精确尾概率与近似尾概率
样本量之后的三列依次为成功率至少达到 70% 的精确概率、未校正的正态近似与校正后的近似。
```python
from math import comb, sqrt
from statistics import NormalDist

for n in (10, 20, 50, 100):
    k = 7*n // 10
    exact = sum(comb(n, j) for j in range(k, n+1)) / 2**n
    normal = NormalDist(n/2, sqrt(n)/2)
    values = exact, 1-normal.cdf(k), 1-normal.cdf(k-0.5)
    print(n, *(round(v, 6) for v in values))
```
```output
10 0.171875 0.102952 0.171391
20 0.057659 0.036819 0.058762
50 0.0033 0.002339 0.003605
100 3.9e-05 3.2e-05 4.8e-05
```
以标准差计的阈值按 $0.4\sqrt n$ 增长，尾部位置随之移动。很小的绝对误差也可能对应很大的相对误差。固定 $z$ 的中心极限定理并不保证这里的相对误差。
:::

## 一条链相当于多少个独立观测？ {#dependence}

让[服务状态链](module_04_ZH.html#stationarity)从平稳分布出发，令 $I_i$ 为慢状态的示性变量。此时 $p=1/3$，$\sigma^2=2/9$。模块 4 的递推式给出 $P(I_{i+h}=1\mid I_i=1)=p+(1-p)4^{-h}$。乘以 $p$ 再减去 $p^2$，得协方差 $\sigma^2 4^{-h}$。相隔 $h$ 步的观测对有 $n-h$ 个，于是

$$
\frac{\operatorname{Var}(\bar I_n)}{\sigma^2/n}
=1+2\sum_{h=1}^{n-1}(1-h/n)4^{-h}
\longrightarrow1+2\sum_{h=1}^\infty4^{-h}=\frac53.
$$

被省略的尾和是几何级数，而 $\sum h4^{-h}$ 有限，故含 $h/n$ 的修正项趋于零。对这个均值，在 $n$ 很大时，连续 $n$ 次观测的精度约相当于 $3n/5$ 个独立观测。这个比例取决于所观测的量和所用的链。

## 练习 {#exercises}

:::: exercise 均值及其标准误 {#ex-5-1} ★
各次观测独立，均值为 7，方差为 9。36 次观测的平均值的均值与标准误分别是多少？
::: solution
各均值的平均仍是 7。平均值的方差为 $9/36$，所以标准误是 $1/2$。
```check
same(sqrt(Rational(9,36)),Rational(1,2))
```
:::
::::

:::: exercise 重复记录 {#ex-5-2} ★★
把一个 $p=1/2$ 的伯努利观测复制成 $n$ 条记录。用协方差展开式求均值的方差。
::: solution
任意一对记录的协方差均为 $1/4$。分子为 $n/4+n(n-1)/4=n^2/4$，除以 $n^2$ 得 $1/4$。均值就是最初的观测。
```check
same((n/4+n*(n-1)/4)/n**2,Rational(1,4))
```
:::
::::

:::: exercise 相邻读数的代价 {#ex-5-3} ★★★
对于平稳服务链中恰好三个连续读数，计算相对于三个独立同分布读数的方差膨胀因子，并与极限比较。
::: solution
有两对相隔一步，一对相隔两步，因子为 $1+(2/3)(2/4+1/16)=11/8$，小于 $5/3$。记录很短时，能贡献协方差的观测对较少。
```check
same(1+Rational(2,3)*(Rational(2,4)+Rational(1,16)),Rational(11,8))
same(1+2*summation(Rational(1,4)**k,(k,1,oo)),Rational(5,3))
```
:::
::::

## 自测 {#quiz}

```quiz
? 对方差为固定正有限值的独立同分布观测，样本均值的方差按什么尺度变化？
- [ ] $1/\sqrt n$
- [x] $1/n$
- [ ] $n$
> 方差除以 $n$，其平方根除以 $\sqrt n$。

? 切比雪夫不等式提供什么？
- [ ] 精确的尾概率
- [ ] 正态密度
- [x] 上界
> 方差相同的分布也可以有不同的尾概率。

? 对 $K\le8$ 做连续性校正后，连续区域的右端点在哪里？
- [x] 8.5
- [ ] 8
- [ ] 7.5
> 该区域包括以 8 为中心的整个区间。
```
