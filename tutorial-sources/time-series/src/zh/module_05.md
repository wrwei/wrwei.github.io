---
title: 估计与残差检验
part: 2
minutes: 95
needs: 模块 1、3 和 4、最小二乘与高斯密度
lead: 用相邻观测拟合自回归。检查残差还保留哪些记忆，再通过重复整套拟合过程校验诊断量。
goals:
  - 推导条件最小二乘，比较条件似然与平稳似然
  - 区分拟合恒等式与对新数据的实际预测
  - 比较残差相关并用模拟校准诊断量
---

## 用重叠的相邻对估计 {#fit}

AR(1) 模型假定 $X_t=c+\phi X_{t-1}+\varepsilon_t$。给定观测 $x_1,\ldots,x_n$，构造 $N=n-1$ 对 $(u_i,v_i)=(x_i,x_{i+1})$。条件最小二乘将第一个观测视为给定值，使一步误差平方和最小。

$$
S(c,\phi)=\sum_{i=1}^N(v_i-c-\phi u_i)^2.
$$

先对 $c$ 求导。固定斜率时，最小值在 $c=\bar v-\phi\bar u$ 处取得。代入后对余下的中心化二次式关于 $\phi$ 求导。若滞后观测不全相同，

$$
\widehat\phi=\frac{\sum_i(u_i-\bar u)(v_i-\bar v)}{\sum_i(u_i-\bar u)^2},\qquad\widehat c=\bar v-\widehat\phi\bar u.
$$

这些是熟悉的[回归方程](../probability-statistics/module_08_ZH.html#least-squares)。变化在于解释方式。除最后一个以外，每个响应又是下一个预测变量。若对全部预测变量同时取条件，几乎所有响应都已经揭晓。不能直接套用固定设计下的独立误差计算。一步条件模型提供了另一种依据。

::: example 一段记录中的两个不同均值
对记录 $1,3,2,5,4,5$，预测变量均值为三，响应均值为 $19/5$。中心化乘积和为二，预测变量中心化平方和为十。因此 $\widehat\phi=1/5$ 且 $\widehat c=16/5$。拟合平稳均值为四，下一次预测为 $16/5+(1/5)5=21/5$。

残差为 $(-2,-9,7,-1,5)/5$，平方和为 $32/5$。它们的和为零，与预测变量的内积也为零。即使下个月过程完全改变，这两个检查依然只能验证最小化计算。
```check
row_=[1,3,2,5,4,5]
Z_=Matrix([[1,i_] for i_ in row_[:-1]])
Y_=Matrix(row_[1:])
coef_=(Z_.T*Z_).inv()*Z_.T*Y_
err_=Y_-Z_*coef_
same(coef_,Matrix([16,1])/5)
same(err_,Matrix([-2,-9,7,-1,5])/5)
same(err_.dot(err_),Rational(32,5))
same(Z_.T*err_,zeros(2,1))
same(coef_[0]/(1-coef_[1]),4)
same(coef_[0]+coef_[1]*5,Rational(21,5))
```
:::

## 似然以哪些观测为条件？ {#likelihood}

假定冲击相互独立，服从 $N(0,\sigma^2)$，其中 $\sigma^2>0$，且独立于初值。将给定 $x_1$ 后 $x_2,\ldots,x_n$ 的联合条件密度分解为逐步的条件密度。每个因子使用前一个观测作条件预测变量。条件对数似然为

$$
\ell_c(c,\phi,\sigma^2)=-\tfrac N2\log(2\pi\sigma^2)-\frac{S(c,\phi)}{2\sigma^2}.
$$

固定方差时，最大化该似然就得到最小二乘。若残差平方和为正，无额外约束的方差估计为 $\widehat\sigma^2=S(\widehat c,\widehat\phi)/N$。这是似然估计。要给出有限样本无偏修正，需要针对依赖的回归变量另行推导。若要求因果平稳而 $\lvert\widehat\phi\rvert\ge1$，无约束拟合就违反了参数约束。

若使用**平稳高斯似然**，还要计入首项的密度。当 $\lvert\phi\rvert<1$ 时，其均值为 $\mu=c/(1-\phi)$，方差为 $\sigma^2/(1-\phi^2)$。对数似然的附加项为

$$
-\tfrac12\log\!\left(\frac{2\pi\sigma^2}{1-\phi^2}\right)-\frac{(1-\phi^2)(x_1-\mu)^2}{2\sigma^2}.
$$

该项随全部参数而变化。两种优化可能产生不同答案，尤其在记录很短或持续性很强时。比较软件输出时应记录所用选择。

## 时间平均何时能估计模型？ {#moments}

对方差为正的因果 AR(1)，总体方程给出 $\phi=\gamma(1)/\gamma(0)$。矩估计用[样本自协方差](module_01_ZH.html#estimate)替代两项协方差。它使用整段记录的样本均值和特定端点约定，与回归中的两个样本均值不同。短记录的结果为 $11/120$，而最小二乘为 $1/5$。

给出一个具体的相合性论证。对 $\lvert\phi\rvert<1$ 的平稳高斯 AR(1)，令 $Y_t=X_t-\mu$。自协方差几何衰减，由模块 1 知样本均值均方相合。固定滞后 $h\ge0$，乘积序列 $D_t=Y_tY_{t+h}$ 平稳，均值为 $\gamma(h)$，自协方差为

$$
\operatorname{Cov}(D_t,D_{t+k})=\gamma(k)^2+\gamma(k+h)\gamma(k-h).
$$

为推导该恒等式，展开四个中心高斯坐标的四阶矩。在矩母函数 $\exp(s^\top\Sigma s/2)$ 中，$s_1s_2s_3s_4$ 的系数来自二次型的平方。它是将四个下标配成两对所得三种协方差乘积之和。各个乘积 $D$ 内部的配对与均值乘积相消，留下式中的两项。坐标重复时该论证仍然成立。

$D_t$ 的自协方差绝对可求和，所以其时间平均均方收敛到 $\gamma(h)$。展开中心化乘积可知，将 $\mu$ 换成样本均值，只会增加依概率趋于零的项。略去有限个端点也只产生依概率趋于零的变化。当 $\gamma(0)>0$ 时，取比值就证明此模型中两种斜率估计都相合。该论证在拟合恒等式之外，还使用平稳性和依赖的衰减。

## 残差还记得什么？ {#diagnostics}

拟合后，按时间顺序查看残差、残差及其平方的自相关，以及尺度随时间的变化。滞后一相关接近零，模型仍可能从许多方面失效。若白噪声的平方存在依赖，甚至所有非零滞后的总体残差自相关都能为零。重复的季节模式可能在滞后七或二十四处才显现。

::: compute 省去一个滞后再把它加回来
生成系数为 $0.5,0.3$ 的模拟 AR(2)。舍弃早期值以减弱任意初值的影响。两种模型使用相同的 500 个响应，都含截距。依次打印截距、两个滞后系数、滞后一到四的残差相关以及残差平方均值。
```python
from random import Random
from statistics import mean

def gram(a, b):
    ma, mb = mean(a), mean(b)
    return sum((x-ma)*(y-mb) for x, y in zip(a, b))

def acf(a, k):
    m = mean(a)
    return sum((v-m)*(w-m) for v, w in zip(a, a[k:]))/gram(a, a)

rng = Random(802)
series = [0.0, 0.0]
for _ in range(650):
    series.append(0.5*series[-1] + 0.3*series[-2] + rng.gauss(0, 1))
series = series[150:]
u, v, y = series[1:-1], series[:-2], series[2:]
a, b, d = gram(u, u), gram(u, v), gram(v, v)
r, s = gram(u, y), gram(v, y)
det = a*d - b*b
assert det > 0
for f, g in ((r/a, 0.0), ((r*d-s*b)/det, (s*a-r*b)/det)):
    c = mean(y)-f*mean(u)-g*mean(v)
    e = [z-c-f*p-g*q for p, q, z in zip(u, v, y)]
    correlations = [acf(e, k) for k in range(1, 5)]
    mse = mean(w*w for w in e)
    print(*(round(x, 4) for x in (c, f, g, *correlations, mse)))
```
```output
0.0624 0.75 0.0 -0.2201 0.2088 -0.0395 0.1326 1.0992
0.0457 0.5306 0.2919 0.0139 0.0191 -0.05 0.0265 1.0054
```
省去第二个滞后后，残差中有两个明显的相关。此记录中补回第二个滞后可降低两者。仅凭拟合损失更小，证据很有限。AR(2) 包含第二个系数为零的 AR(1) 作为特例，因此在相同数据上最小损失不会更大。
:::

## 拟合后校准统计量 {#calibration}

对预先选定的最大滞后 $m<N$，常见诊断是以 $N$ 个残差及其样本相关 $\widehat r_k$ 计算的 **Ljung–Box 统计量**，汇总多个滞后的偏离。

$$
Q_m=N(N+2)\sum_{k=1}^m\frac{\widehat r_k^2}{N-k}.
$$

多大才值得惊讶？拟合后的残差受参数估计影响。可针对指定参考模型，模拟同样长度的完整记录，对每条记录重新拟合并计算统计量。若生成参数已知，这给出该参考模型下的蒙特卡洛比较。若用估计参数代替，得到的是**参数自助法**近似，精度取决于模型与估计条件。统计量较小不能证明独立性、高斯尾部或预测有效。

::: compute 重新拟合会改变参考分布
用系数 $0.7$、均值零、冲击方差一的固定 AR(1) 生成记录。在每次重复中，比较真实冲击序列的 $Q_6$ 与拟合截距和斜率后所得残差的 $Q_6$。两种统计量使用相同的观测数量。
```python
from math import sqrt
from random import Random

def centre(xs):
    m = sum(xs)/len(xs)
    return [x-m for x in xs]

def dot(xs, ys):
    return sum(x*y for x, y in zip(xs, ys))

def statistic(xs):
    z = centre(xs)
    n = len(z)
    total = dot(z, z)
    return n*(n+2)*sum((dot(z, z[h:])/total)**2/(n-h)
                       for h in range(1, 7))

rng = Random(317)
true, fitted = [], []
for _ in range(600):
    row = [rng.gauss(0, 1/sqrt(1-0.7**2))]
    noise = [rng.gauss(0, 1) for _ in range(120)]
    for shock in noise:
        row.append(0.7*row[-1]+shock)
    x, y = centre(row[:-1]), centre(row[1:])
    slope = dot(x, y)/dot(x, x)
    errors = [b-slope*a for a, b in zip(x, y)]
    true.append(statistic(noise))
    fitted.append(statistic(errors))

for values in (true, fitted):
    print(round(sum(values)/len(values), 3), round(sorted(values)[569], 3))
```
```output
6.006 12.607
5.036 11.102
```
每行给出蒙特卡洛均值和第 570 个顺序统计量，后者估计第 95 百分位数。第一行视参数为已知，第二行在各记录上重新估计。对这个诊断，若根据第一行选阈值，可能使拟合模型看上去异常良好。用 600 次重复得到的分位数本身也有模拟误差。
:::

若要真正比较预测，应保留后期观测，只用早期数据决定滞后范围、变换和选择规则。[模块 8](module_08_ZH.html#origins) 会在多个预测起点实现该过程。

## 练习 {#exercises}

:::: exercise 估计新息方差 {#ex-5-1} ★
使用上述六个观测，求条件高斯模型下 $\sigma^2$ 的估计值。为什么分母用五？
::: solution
有五个一步条件密度。对方差求对数似然导数得 $S/N=(32/5)/5=32/25$。第六个观测是最后一个响应，首个观测作为给定条件。
```check
same(err_.dot(err_)/5,Rational(32,25))
```
:::
::::

:::: exercise 还原矩估计 {#ex-5-2} ★★
对全部六个观测使用同一均值，计算第一阶样本自相关。
::: solution
均值为 $10/3$。中心化平方和为 $40/3$，相邻中心化乘积和为 $11/9$。两者相除得到 $11/120$。回归使用两个分别中心化的长度为五的向量。
```check
z_=[x_-Rational(sum(row_),6) for x_ in row_]
same(sum(z_),0)
same(sum(q_**2 for q_ in z_),Rational(40,3))
same(sum(q_*p_ for q_,p_ in zip(z_,z_[1:])),Rational(11,9))
same(Rational(11,9)/Rational(40,3),Rational(11,120))
```
:::
::::

:::: exercise 为何残差相关仍可能存在？ {#ex-5-3} ★★★
在中心化平稳 AR(2) 中取 $\phi_1=0.5$、$\phi_2=0.3$。若只使用上一个观测，求最佳线性斜率。解释它为何不同于完整模型的系数。
::: solution
只用一阶滞后项时的投影斜率为 $\rho(1)=\phi_1/(1-\phi_2)=5/7$。省略的预测变量与保留的预测变量相关，因此第一滞后吸收了它的一部分影响。误差与第一滞后正交，不能说明第二滞后是否还能解释剩余误差。
```check
same(Rational(1,2)/(1-Rational(3,10)),Rational(5,7))
```
:::
::::

## 自测 {#quiz}

```quiz
? 含截距的最小二乘拟合后自动满足什么？
- [x] 残差和为零。
- [ ] 残差方差为一。
- [ ] 残差在所有滞后都不相关。
> 对截距求导给出第一项等式。

? 平稳高斯 AR(1) 似然比条件似然多包含哪项密度？
- [ ] 每步转移再计一次
- [ ] 只有最后一个观测的分布
- [x] 第一个观测的平稳密度
> 初始状态带有参数信息。

? 模拟拟合残差诊断时，每次重复应包含什么？
- [ ] 只独立抽取一组残差
- [x] 相同的记录长度、拟合步骤和诊断规则
- [ ] 查看每个结果后再选一个新规则
> 重新拟合可复现参数估计的影响。
```
