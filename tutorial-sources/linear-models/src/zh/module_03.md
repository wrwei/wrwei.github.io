---
title: 正态模型下的推断与预测
part: 2
minutes: 95
needs: 模块 1–2、正态密度、协方差与置信区间
lead: 技术员需要平均剥离力的区间，也需要明天那条胶带的区间。从正交分解推导两者，找出区间宽度不同的原因。
goals:
  - 求出残差自由度和方差的无偏估计
  - 证明精确学生化枢轴量所依赖的独立性
  - 分别构造和解释置信区间与预测区间
---

## 残差衡量的是什么？ {#noise}

仍取满列秩设计矩阵 $X$，有 $n$ 行、$p<n$ 列。本课均以 $X$ 为条件。令 $H$ 为拟合值投影，记 $M=I-H$。设 $Y=X\beta+\varepsilon$，误差均值为零、协方差矩阵为 $\sigma^2 I_n$，$\sigma>0$。残差向量是 $e=MY=M\varepsilon$。拟合后可以观察到残差，而相应误差涉及未知的真实均值。

矩阵 $M$ 对称且幂等，所以 $\operatorname{Cov}(e)=\sigma^2 M$。即使各误差不相关，不同残差也可能有非零协方差。若模型含截距，残差之和必为零。它们的长度平方是 $\mathrm{RSS}=e^\mathsf Te$。由于各残差均值为零，长度平方的期望就是方差之和。

$$
E[\mathrm{RSS}]=\sigma^2\operatorname{tr}(I-H)=(n-p)\sigma^2,\qquad s^2=\frac{\mathrm{RSS}}{n-p}.
$$

为核实迹，写成 $H=QQ^\mathsf T$，其中 $Q$ 有 $p$ 个标准正交列。于是 $\operatorname{tr}(QQ^\mathsf T)=\operatorname{tr}(Q^\mathsf TQ)=p$。每个拟合方向消耗一个**自由度**。若有冗余列，就用设计矩阵的秩代替 $p$。秩为 $n$ 时，没有剩余信息可用于估计方差。

## 旋转正态样本 {#rotate}

再假设 $\varepsilon\sim N_n(0,\sigma^2 I_n)$。将 $Q$ 补成方阵形式的正交矩阵 $[Q\ U]$。最后 $n-p$ 列张成残差空间。构造两组坐标

$$
Z_1=Q^\mathsf T\varepsilon/\sigma,\qquad Z_2=U^\mathsf T\varepsilon/\sigma.
$$

正交变换保持长度平方且行列式绝对值为一，因此旋转后的联合密度仍为 $(2\pi)^{-n/2}\exp(-\|z\|^2/2)$，可以分解成 $n$ 个标准正态密度的乘积。两个坐标块相互独立。

系数误差为 $(X^\mathsf T X)^{-1}X^\mathsf T\varepsilon$，由于 $X^\mathsf T U=0$，它只用到 $Z_1$。残差是 $\sigma UZ_2$，只用到 $Z_2$。由此得到以下精确的有限样本结论。

::: theorem 正态拟合中的独立分量
在上述正态模型下，最小二乘系数与残差向量相互独立。令 $\nu=n-p$，则

$$
\hat\beta\sim N_p\!\left(\beta,\sigma^2(X^\mathsf T X)^{-1}\right),\qquad\frac{\mathrm{RSS}}{\sigma^2}=\|Z_2\|^2\sim\chi^2_\nu.
$$

其中 $\chi^2_\nu$ 表示 $\nu$ 个独立标准正态变量的平方和的分布。
:::

即使没有正态性，单凭 $X^\mathsf T M=0$ 也能推出不相关。有了独立性，才能在除以随机估计的噪声尺度后准确确定这里所得的分布。

## 从正态线性组合到 t 区间 {#pivot}

在查看响应前选定非零向量 $c$，记 $v_c=c^\mathsf T(X^\mathsf T X)^{-1}c$。用真实尺度标准化 $c^\mathsf T\hat\beta$ 的误差，得到标准正态变量 $Z$，它独立于 $V=\mathrm{RSS}/\sigma^2$。用 $s$ 代替 $\sigma$ 得

$$
T=\frac{c^\mathsf T\hat\beta-c^\mathsf T\beta}{s\sqrt{v_c}}=\frac{Z}{\sqrt{V/\nu}}\sim t_\nu.
$$

最后一个分布关系定义了学生氏 $t$ 分布。它的尾部更厚，反映分母的不确定性。记 $t_{\nu,1-\alpha/2}$ 为累积概率等于 $1-\alpha/2$ 的分位数。由对称性有 $P(-t_{\nu,1-\alpha/2}\le T\le t_{\nu,1-\alpha/2})=1-\alpha$。将这组不等式对未知目标量求解，得到**置信区间**

$$
c^\mathsf T\hat\beta\ \pm\ t_{\nu,1-\alpha/2}s\sqrt{v_c}.
$$

覆盖率陈述针对固定参数下的重复抽样。对选定目标，这给出的是**逐点**保证。从大量比较中选取观测差最大的一个，再当作唯一比较报告此区间，可能破坏覆盖率。参见[检验反演](../statistical-inference/module_07_ZH.html#invert)与[模块 4](module_04_ZH.html#multiple)。

## 一条新胶带，还是平均值？ {#prediction}

取固定的新设计行 $x_0^\mathsf T$，包括截距及变换后的预测变量。记 $h_0=x_0^\mathsf T(X^\mathsf T X)^{-1}x_0$。若 $h_0>0$，取 $c=x_0$ 即得**平均值** $x_0^\mathsf T\beta$ 的区间。新观测则满足 $Y_0=x_0^\mathsf T\beta+\varepsilon_0$。要求 $\varepsilon_0\sim N(0,\sigma^2)$，且独立于拟合样本。于是

$$
Y_0-x_0^\mathsf T\hat\beta=\varepsilon_0-x_0^\mathsf T(\hat\beta-\beta)\sim N(0,\sigma^2(1+h_0)).
$$

两项合在一起也与 $s$ 独立。除以 $s\sqrt{1+h_0}$ 后同样得到 $t_\nu$ 分布。因此一条新胶带的**预测区间**为 $x_0^\mathsf T\hat\beta\pm t_{\nu,1-\alpha/2}s\sqrt{1+h_0}$。此时的重复包括重新抽取拟合样本和新胶带。若未来胶带与训练样本共享未建模的批次效应，预测误差就未必服从这一规律。

::: example 固定温度下的校准
在中心化停留时间 $x=-2,-1,0,1,2$ 处各测一条胶带，剥离力为 $7,7,10,11,15$。采用 $\mathbf1,x$ 两列。两列内积为零，故 $X^\mathsf T X=\operatorname{diag}(5,10)$。系数估计为 $10,2$，残差为 $1,-1,0,-1,1$。因此 $s^2=4/3$，在中心化时间 $u$ 处有 $h_0=1/5+u^2/10$。

在 $u=0$ 处，拟合均值为 10。三个残差自由度下 95% 区间的临界值约为 $3.18245$。均值区间半宽 $1.6434$ 牛顿，预测区间半宽 $4.0255$ 牛顿。所求时间越偏离中心，两种区间都越宽。外推还增大了线性形式失效的风险，公式无法衡量这类风险。
```check
X_=Matrix([[1,i_] for i_ in range(-2,3)])
y_=Matrix([7,7,10,11,15])
V_=(X_.T*X_).inv()
bh_=V_*X_.T*y_
same(bh_,Matrix([10,2]))
same(y_-X_*bh_,Matrix([1,-1,0,-1,1]))
t3_=Rational(3182446305284263,10**15)
rounds(t3_*sqrt(Rational(4,15)),"1.6434")
rounds(t3_*sqrt(Rational(8,5)),"4.0255")
```
:::

::: widget name=strip-intervals
先比较 $u=0$ 与 $u=2$ 处的区间，再移到测量范围以外。然后改变置信水平。哪些变化还会使区间中心移动？
:::

## 计算小样本临界值 {#critical}

自由度为三的 $t$ 密度为 $2(1+t^2/3)^{-2}/(\pi\sqrt3)$。一种推法是将独立的 $Z,V$ 变换为 $(T,V)$。固定 $v>0$，在正态密度中代入 $z=t\sqrt{v/3}$，乘以 $\sqrt{v/3}$ 和 $\chi^2_3$ 密度 $v^{1/2}e^{-v/2}/\sqrt{2\pi}$。最后的积分用到 $a>0$ 时 $\int_0^\infty v e^{-av}\,dv=1/a^2$。

::: compute 用二分法反演分布
对上面的密度积分，得到以下函数。用二分法求其 0.975 分位数。最后两列分别输出均值和新胶带区间的半宽。
```python
from math import atan, pi, sqrt

def cdf3(t):
    z = t/sqrt(3)
    return 0.5 + (atan(z)+z/(1+z*z))/pi

lo, hi = 0.0, 10.0
for _ in range(60):
    mid = (lo+hi)/2
    if cdf3(mid) < 0.975:
        lo = mid
    else:
        hi = mid
critical = (lo+hi)/2
print(round(critical, 6))
for u in (0, 1, 2, 3):
    h = 1/5 + u*u/10
    print(u, 10+2*u, round(critical*sqrt(4*h/3), 4),
          round(critical*sqrt(4*(1+h)/3), 4))
```
```output
3.182446
0 10 1.6434 4.0255
1 12 2.0128 4.1899
2 14 2.8465 4.6483
3 16 3.8541 5.3253
```
整组区间便于比较宽度，但并未对整条直线给出同时覆盖保证。
:::

## 练习 {#exercises}

:::: exercise 斜率置信区间 {#ex-3-1} ★
在五条胶带的校准试验中，给出每增加一秒所产生变化的 95% 区间。
::: solution
采用 $c=(0,1)^\mathsf T$，得到 $v_c=1/10$。区间为 $2\pm3.18245\sqrt{4/30}$，约为每秒 $(0.838,3.162)$ 牛顿。
```check
rounds(2-t3_*sqrt(Rational(4,30)),"0.838")
rounds(2+t3_*sqrt(Rational(4,30)),"3.162")
```
:::
::::

:::: exercise 四条新胶带的平均值 {#ex-3-2} ★★
在中心位置，预测相同条件下四条独立新胶带的平均剥离力。额外方差如何变化？
::: solution
四个新误差的均值服从正态分布，方差为 $\sigma^2/4$，且该均值独立于拟合样本。将 $1+h_0$ 换为 $1/4+h_0$。半宽约为 $2.465$ 牛顿，介于先前两个值之间。
```check
rounds(t3_*sqrt(Rational(4,3)*(Rational(1,4)+Rational(1,5))),"2.465")
```
:::
::::

:::: exercise 仅有截距模型中的残差 {#ex-3-3} ★★★
对 $n>1$ 个独立同方差误差，拟合公共均值时，求任意两个不同残差的协方差。需要正态性吗？
::: solution
各拟合值都是样本均值，故 $H$ 每个元素都为 $1/n$。$\sigma^2(I-H)$ 的非对角元为 $-\sigma^2/n$。这里只用到了二阶矩。
```check
n_=symbols("n_",positive=True)
same(-1/n_-1/n_+n_/n_**2,-1/n_)
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里证明残差平方和与估计系数独立的关键是什么？
- [ ] 误差之和为零。
- [x] 球对称正态噪声的正交坐标块相互独立。
- [ ] 拟合样本很大。
> 两个量用到互不重叠的独立旋转坐标。

? 用秩为四的设计矩阵拟合 15 个响应，残差自由度是多少？
- [x] 11
- [ ] 4
- [ ] 15
> 减去拟合空间的秩。

? 为什么同一输入处的预测区间比均值区间宽？
- [ ] 拟合斜率变了。
- [ ] 它使用更多预测变量。
- [x] 独立的新误差增加了方差。
> 新响应会围绕自身的条件均值变化。
```
