---
title: 频谱与周期性
part: 3
minutes: 105
needs: 模块 1–3、复指数与傅里叶系数
lead: 一项繁忙服务在每周一个周期附近出现峰值。分析峰值测量什么、为何会向邻近频率扩散，以及何时可能由噪声产生。
goals:
  - 从自协方差推导谱密度并验证归一化
  - 从频率响应理解线性滤波器
  - 区分有限记录的周期图与总体频谱
---

## 频率使用哪种时钟？ {#conventions}

日记录每七天重复一次，其频率为每次观测 $1/7$ 个周期，角频率为每次观测 $2\pi/7$ 弧度。若同一过程按小时记录，周角频率就是 $2\pi/168$。应在每个频率旁注明采样间隔。漏掉单位，报告中的峰值很容易相差 24 倍。

观测时刻为整数时，$e^{i(\omega+2\pi)t}=e^{i\omega t}$，因此只需长度为 $2\pi$ 的一个区间。我们使用 $[-\pi,\pi]$，并把两个端点视作同一点。实信号的正负频率功率相同。若实际采样间隔为 $\Delta$，最高可区分的非负频率为每时间单位 $1/(2\Delta)$ 个周期。更高的频率可能混叠到这个范围。采样论证见[傅里叶分析模块 7](../fourier-analysis/module_07_ZH.html#alias)。

## 总体方差的频率分解 {#spectrum}

令 $X_t$ 是中心化的实值弱平稳过程。假设 $\sum_{h\in\mathbb Z}\lvert\gamma(h)\rvert<\infty$。采用角频率约定时，其双侧**谱密度**为

$$
f(\omega)=\frac1{2\pi}\sum_{h\in\mathbb Z}\gamma(h)e^{-ih\omega}=\frac{\gamma(0)+2\sum_{h\ge1}\gamma(h)\cos(h\omega)}{2\pi}.
$$

绝对可求和性给出级数一致收敛，协方差的对称性给出实值偶函数。乘以 $e^{ik\omega}$ 再积分。非恒定整数频率的复指数在整周期上的积分为零，因此只留下一个系数。

$$
\gamma(k)=\int_{-\pi}^{\pi} e^{ik\omega}f(\omega)\,d\omega,\qquad \gamma(0)=\int_{-\pi}^{\pi}f(\omega)\,d\omega.
$$

总面积就是方差。某个频带的贡献为该频带上的积分。控制样本均值的[长期方差](module_01_ZH.html#average)为 $2\pi f(0)$。下面将通过有限观测与此公式的联系证明非负性。

::: example 平坦输入与两种不同滤波
单位方差白噪声满足 $\gamma(0)=1$，其余自协方差都为零，因此 $f(\omega)=1/(2\pi)$。若以上述噪声构造 $X_t=\varepsilon_t+\theta\varepsilon_{t-1}$，则 $2\pi f_X(\omega)=1+\theta^2+2\theta\cos\omega$。取 $\theta=1$，零频处右边为四，在 $\pi$ 处为零。取 $\theta=-1$ 时两值正好相反。两种输出的方差都是二，但在频率上的分布截然不同。
```check
spec_=(1+u**2+2*u*cos(x))/(2*pi)
same(integrate(spec_,(x,-pi,pi)),1+u**2)
same(integrate(spec_*cos(x),(x,-pi,pi)),u)
same(2*pi*spec_.subs({x:0,u:1}),4)
same(spec_.subs({x:pi,u:1}),0)
```
:::

## 滤波器如何改变频率功率 {#response}

设 $Y_t=\sum_{j\ge0}b_jX_{t-j}$，其中实系数绝对可求和。输入 $e^{i\omega t}$ 经滤波后会乘上**频率响应** $H(\omega)=\sum_j b_je^{-ij\omega}$。对平稳随机输入，展开 $Y$ 在滞后 $h$ 上的协方差。

$$
\gamma_Y(h)=\sum_{j,k}b_j b_k\gamma_X(h-j+k).
$$

关于 $h,j,k$ 的绝对值总和不超过 $(\sum_j\lvert b_j\rvert)^2\sum_h\lvert\gamma_X(h)\rvert$，因此可以交换求和顺序。在频谱级数中令 $r=h-j+k$。两个系数和互为复共轭。于是

$$
f_Y(\omega)=\lvert H(\omega)\rvert^2 f_X(\omega).
$$

对方差为 $\sigma^2$ 的白噪声驱动的稳定 AR(1)，将几何滤波系数求和得 $H(\omega)=1/(1-\phi e^{-i\omega})$。因此

$$
f_X(\omega)=\frac{\sigma^2}{2\pi(1+\phi^2-2\phi\cos\omega)}.
$$

若 $\phi$ 为正，功率更集中在零频附近。取 $\phi=0.8$ 时，比值 $f(0)/f(\pi)=(1+0.8)^2/(1-0.8)^2=81$。强烈的缓慢变化可能只来自持续性，并不一定说明存在确定性的多年周期。

## 有限记录给出周期图 {#periodogram}

给定中心化记录 $X_0,\ldots,X_{n-1}$，定义**周期图**

$$
I_n(\omega)=\frac1{2\pi n}\left\lvert\sum_{t=0}^{n-1} X_t e^{-it\omega}\right\rvert^2.
$$

此计算假定总体均值已知为零。将变换乘以其共轭，取期望，再按差为 $h$ 的 $n-\lvert h\rvert$ 对下标分组。得到

$$
E[I_n(\omega)]=\frac1{2\pi}\sum_{\lvert h\rvert<n}(1-\lvert h\rvert/n)\gamma(h)e^{-ih\omega}.
$$

若自协方差绝对可求和，右边由级数的支配收敛趋于 $f(\omega)$。左边逐项非负，从而证明 $f\ge0$。有限 $n$ 时，三角权重揭示偏差的一个来源。减去样本均值会迫使零频周期图为零，所以不能直接用这个值估计真正的长期方差。

**期望收敛仍会留下抽样噪声。** 对方差为 $\sigma^2$ 的独立高斯白噪声，在满足 $0<k<n/2$ 的傅里叶频率 $\omega_k=2\pi k/n$ 上，余弦和与正弦和是独立的中心正态变量，方差均为 $n\sigma^2/2$。采样正余弦的正交性给出零协方差，两者平方长度均为 $n/2$。因此 $I_n(\omega_k)/f(\omega_k)$ 与独立标准正态变量组成的 $(Z_1^2+Z_2^2)/2$ 同分布。不论记录多长，它的均值和方差都是一。

因此即使记录很长，单个未经平滑的周期图值也可能有很大噪声。在这个高斯白噪声例子中，对 $m$ 个不同的内部正傅里叶频率值求平均，方差除以 $m$，因为对应的傅里叶方向正交且联合正态。对变化的频谱，平均相近的频率可以减少波动，但会损失分辨率。频带太宽可能隐藏狭窄的峰值。

## 周期永不衰减时怎么办？ {#lines}

对满足 $0<\omega_0<\pi$ 的[随机相位余弦](module_01_ZH.html#ex-1-3)，协方差为 $\gamma(h)=\cos(\omega_0 h)/2$，不能绝对求和。不过对一个在 $\omega_0$ 与 $-\omega_0$ 处各有 $1/4$ 质量的**谱测度**积分 $e^{ih\omega}$，仍能还原协方差。两条谱线总共携带 $1/2$ 的方差。它们没有普通密度。这说明为什么重复周期和持续性很强的 AR 过程需要不同解释。

::: compute 改变周周期记录的长度
构造含七天周期和较弱十四天周期的模拟信号。计算去均值周期图中最大的三个正频率格点。检验在整个傅里叶网格上积分是否还原以 $n$ 为分母的样本方差。
```python
from cmath import exp
from math import cos, isclose, pi

for n in (84, 81):
    y = [3*cos(2*pi*t/7) + cos(2*pi*t/14) for t in range(n)]
    z = [x-sum(y)/n for x in y]
    power = []
    for k in range(n):
        coef = sum(x*exp(-2j*pi*k*t/n) for t, x in enumerate(z))
        power.append(abs(coef)**2/(2*pi*n))
    assert isclose((2*pi/n)*sum(power), sum(x*x for x in z)/n)
    best = sorted(range(1, n//2+1), key=power.__getitem__, reverse=True)
    print(n, [(k, round(n/k, 2), round(power[k], 3))
              for k in best[:3] if power[k] > 1e-9])
```
```output
84 [(12, 7.0, 30.08), (6, 14.0, 3.342)]
81 [(12, 6.75, 16.241), (11, 7.36, 7.766), (6, 13.5, 2.503)]
```
每个元组依次给出傅里叶下标、对应的天数周期与周期图高度。84 天时两分量都完成整数个周期。81 天时能量扩散到邻近格点，称为**频谱泄漏**。产生信号的频率并未改变。频率格点变窄也可能使显示峰值升高，所以除了峰高还要比较积分功率。
:::

## 练习 {#exercises}

:::: exercise 找出七天平均消去的频率 {#ex-6-1} ★
对七天后向平均，求角频率 $2\pi/7$ 与零频处的增益。
::: solution nocheck
在 $2\pi/7$ 处，响应等于所有七次单位根之和的七分之一，几何级数给出零。零频处的系数和为一。滤波器保留常数并消去恰好七天一周期的正弦信号。
:::
::::

:::: exercise 由频谱得到长期方差 {#ex-6-2} ★★
若 $\phi=0.8$，驱动噪声方差为一，求 AR(1) 方差与长期方差并作比较。
::: solution
方差为 $1/(1-0.8^2)=25/9$。长期方差为 $2\pi f(0)=1/(1-0.8)^2=25$。因此长序列均值的方差主项，是误认为相同边缘方差的各项相互独立时所得结果的九倍。
```check
phi_=Rational(4,5)
same(1/(1-phi_**2),Rational(25,9))
same(1/(1-phi_)**2,25)
same((1+phi_)**2/(1-phi_)**2,81)
```
:::
::::

:::: exercise 频率格点宽度的作用 {#ex-6-3} ★★★
设 $x_t=A\cos(2\pi kt/n)$，其中 $A\ne0$，整数 $0<k<n/2$。求两个非零周期图高度。解释为什么 $n$ 增长时总面积保持不变。
::: solution
未归一化求和中两个非零傅里叶系数的模为 $n\lvert A\rvert/2$。每个峰的高度为 $nA^2/(8\pi)$。两峰高度之和乘以频率格点宽度 $2\pi/n$，得到正弦信号的均方 $A^2/2$。更高的峰可以表示同样的方差。
```check
same(2*n*a**2/(8*pi)*2*pi/n,a**2/2)
same((n*a/2)**2/(2*pi*n),n*a**2/(8*pi))
```
:::
::::

## 自测 {#quiz}

```quiz
? 这里的双侧谱密度总面积等于什么？
- [x] 边缘方差
- [ ] 总体均值
- [ ] 方差除以时间戳数量
> 在零滞后使用反演恒等式即可。

? 记录增长时，原始周期图为何仍可能很嘈杂？
- [ ] 其期望总是发散。
- [x] 单个傅里叶格点的方差可能始终不趋于零。
- [ ] 只有负频率含有信号。
> 对高斯白噪声，归一化格点值的方差为一。

? 什么会让固定正弦信号扩散到多个傅里叶格点？
- [ ] 观测窗内周期数为整数总会产生这种现象。
- [ ] 只增大振幅就会改变频率。
- [x] 观测窗内含非整数个周期。
> 有限窗口可以产生泄漏。
```
