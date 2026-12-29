---
title: 采样与离散傅里叶变换
part: 4
minutes: 110
needs: 模块 1、4、6
lead: 判断网格何时能确定信号，重建带限函数，识别有限记录中无法区分的频率。
goals:
  - 推导有限角频带上的 sinc 插值公式
  - 在明确归一化约定下证明离散傅里叶变换的反演和能量恒等式
  - 诊断混叠并区分有限窗口造成的频谱泄漏
---

## 网格中的歧义 {#alias}

在 $t_j=j\Delta$ 处对复振荡采样，其中 $\Delta>0$，$j\in\Z$。对于任意整数 $m$，
$$
e^{i(\xi+2\pi m/\Delta)t_j}=e^{i\xi t_j}e^{2\pi imj}=e^{i\xi t_j}.
$$
这种精确的歧义称为**混叠**。即使有无穷多个采样点，也不能区分这些旋转。若每秒采样 $100$ 次，$80$ Hz 的旋转与 $-20$ Hz 的旋转无法区分。取实部后，$80$ Hz 与 $20$ Hz 的余弦在网格上完全一致。

为了唯一恢复信号，需要限制允许出现的频率。先研究整条实直线上的无限网格，然后再研究有限的采样向量。

## 有界区间上的频谱 {#sampling}

固定 $B>0$，考虑所有可表示为下式的函数，
$$
u(t)=\frac1{2\pi}\int_{-B}^{B}H(\xi)e^{i\xi t}\,\dd\xi,\qquad
H\in L^2([-B,B]).
$$
把 $H$ 在频带外延拓为零。模块 6 练习 3 表明，$u$ 连续且 $\norm u_2^2=\norm H_2^2/(2\pi)$。采样用的是点值，所以选取这个连续代表很重要。

::: theorem 有限频带内的采样定理
令 $\Delta=\pi/B$。取 $\operatorname{sinc}(v)=\sin(v)/v$，并规定零处值为一，则
$$
u(t)=\sum_{k\in\Z}u(k\Delta)\operatorname{sinc}(B(t-k\Delta)),\qquad
\norm u_2^2=\Delta\sum_{k\in\Z}\abs{u(k\Delta)}^2 .
$$
对称部分和既一致收敛，又在 $L^2(\R)$ 中收敛。
:::

::: proof
在频率区间上把 $H$ 展开为傅里叶级数。使用归一化测度 $\dd\xi/(2B)$，由变换 $x=\pi\xi/B$ 和模块 4，$e^{-ik\Delta\xi}$ 构成标准正交基。负号只是把编号反转。对应第 $k$ 个基函数的系数为
$$
\frac1{2B}\int_{-B}^B H(\xi)e^{ik\Delta\xi}\,\dd\xi
=\Delta\,u(k\Delta).
$$
令 $H_N$ 为保留 $\abs k\le N$ 的有限展开。将每一项代入反演积分。系数 $\Delta/(2\pi)=1/(2B)$ 使 $e^{i\xi(t-k\Delta)}$ 的积分变成 $\operatorname{sinc}(B(t-k\Delta))$。这就得到了有限重建 $u_N$ 的表达式。

普通长度下也有 $\norm{H-H_N}_2\to0$，由模块 6 得 $\norm{u-u_N}_2\to0$。为证明一致收敛，在积分中用柯西–施瓦茨不等式，对每个 $t$ 都有 $\abs{u(t)-u_N(t)}\le\sqrt{2B}\norm{H-H_N}_2/(2\pi)$。最后在频率区间上用帕塞瓦尔恒等式，
$$
\frac1{2\pi}\norm H_2^2
=\frac{2B}{2\pi}\sum_k\Delta^2\abs{u(k\Delta)}^2
=\Delta\sum_k\abs{u(k\Delta)}^2 .
$$
:::

在采样点上，除对应项外的 sinc 因子全为零。对更小的间距，可将频带扩大到 $[-\pi/\Delta,\pi/\Delta]$，在新增部分给 $H$ 补零。临界间距下，纯正弦波 $\sin(Bt)$ 在网格上处处为零，但它的能量无穷，不符合本定理。若要容许任意相位的纯音，通常要求最高角频率严格小于 $\pi/\Delta$。

## 有限变换究竟恢复什么？ {#dft}

现在只给出 $N$ 个复数 $x_0,\ldots,x_{N-1}$，其中 $N\ge1$。下面的有限问题不需要对连续信号来源作任何假设。

::: definition 离散傅里叶变换（DFT）
正变换使用未经缩放的和，反演时乘 $1/N$。
$$
X_r=\sum_{j=0}^{N-1}x_j e^{-2\pi irj/N},\qquad
x_j=\frac1N\sum_{r=0}^{N-1}X_r e^{2\pi irj/N}.
$$
:::

为证明反演，将第一个和式代入第二个。输入 $x_\ell$ 的系数为 $N^{-1}\sum_{r=0}^{N-1}e^{2\pi ir(j-\ell)/N}$。当 $j-\ell$ 是 $N$ 的倍数时，它等于一。否则公比是一个不等于一的 $N$ 次单位根，等比和为零。在指定的下标范围内只剩 $\ell=j$。将反演公式乘以 $\overline{x_j}$ 并求和，得
$$
\sum_{j=0}^{N-1}\abs{x_j}^2=\frac1N\sum_{r=0}^{N-1}\abs{X_r}^2 .
$$
快速傅里叶变换（FFT）是计算同一组数的算法。若把反演公式用于所有整数 $j$，得到的是以 $N$ 为周期延拓的记录。

## 混叠与泄漏 {#leakage}

若在 $2\pi j/N$ 处采样三角多项式 $p$，将其有限展开代入 DFT。由同一个等比和得
$$
X_r/N=\sum_{k\equiv r\pmod N}c_k(p).
$$
因此 $N\ge2K+1$ 足以唯一恢复任意次数至多为 $K$ 的三角多项式。允许的下标 $-K,\ldots,K$ 模 $N$ 的余数互不相同。若 $N=2K$，则 $K$ 与 $-K$ 冲突。

另一种现象来自 $x_j=e^{2\pi i\alpha j/N}$，其中 $\alpha$ 不是整数。在 $N$ 个采样间距内，旋转圈数不是整数。此时
$$
X_r=\frac{1-e^{2\pi i\alpha}}{1-e^{2\pi i(\alpha-r)/N}}.
$$
每个频率格点的值都非零。这种在多个格点上的扩散称为有限观测窗导致的**频谱泄漏**。混叠使两个不同的旋转产生完全相同的样本，而单个旋转就可以产生泄漏。

::: compute 三个旋转与一个有限网格
计算能量最集中的那个频率格点占总频谱能量的比例，并直接比较两个发生混叠的旋转。
```python
from cmath import exp
from math import pi

n = 16

def tone(turns):
    return [exp(2j*pi*turns*j/n) for j in range(n)]

def dft(x):
    return [sum(z*exp(-2j*pi*r*j/n) for j, z in enumerate(x))
            for r in range(n)]

for turns in (3, 19, 3.25):
    energy = [abs(z)**2 for z in dft(tone(turns))]
    print(turns, energy.index(max(energy)), f"{max(energy)/sum(energy):.5f}")
print(max(abs(a-b) for a, b in zip(tone(3), tone(19))) < 1e-12)
```
```output
3 3 1.00000
19 3 1.00000
3.25 3 0.81122
True
```
最后一行的容差考虑了指数函数的舍入误差。理想样本完全相同，这是因为圈数恰好相差 $16$。
:::

::: widget name=alias-leakage
取 $\alpha=2$，把第二个单频信号从 $\alpha$ 改为 $\alpha+N$。上图只画出前四个采样点之间的**实部**。下图则使用全部 $N$ 个**复数**样本。由于输入模长恒为一，DFT 总能量为 $N^2$，所以每根柱的高度是 $\abs{X_r}^2/N^2$。

现在把两个信号都设为 $\alpha=2.5$。有两个格点并列占比最高，连最小的格点也非零。再给第二个信号增加 $N$ 圈。哪个控件能产生采样值相同的另一个连续信号？哪个控件改变了泄漏程度？
:::

## 练习 {#exercises}

:::: exercise 四个样本 {#ex-7-1} ★
求 $(1,0,-1,0)$ 的 DFT，核对能量恒等式。
::: solution
只有 $j=0,2$ 有贡献，故 $X_r=1-(-1)^r$。变换为 $(0,2,0,2)$。输入能量为二，频谱能量除以四也为二。
```check
vals = [1-exp(-I*pi*j) for j in range(4)]
same(vals,[0,2,0,2])
same(sum(Abs(z0)**2 for z0 in vals)/4,2)
```
:::
::::

:::: exercise 辨认负频率 {#ex-7-2} ★★
设 $N=12$，采样间距 $\Delta=1/120$ 秒。给出使复指数落在第 $10$ 格的两个频率，单位为每秒周数。哪一个位于 $[-60,60)$？
::: solution
格点间距为 $1/(N\Delta)=10$ Hz，故对应 $100$ Hz。减去采样率 $120$ Hz 得 $-20$ Hz，这就是指定区间内的代表。
```check
same(10/(12*Rational(1,120)),100)
same((-2)%12,10)
```
:::
::::

:::: exercise sinc 插值的精确尾部 {#ex-7-3} ★★★
沿用采样定理的记号，证明 $\norm{u-u_N}_2^2=\Delta\sum_{\abs k>N}\abs{u(k\Delta)}^2$。为什么这不能给出整个单位球上的一致收敛速度？
::: solution nocheck
对余项应用能量恒等式。保留的下标处样本为零，其余位置与原样本相同。对每个 $N$，取 $\Delta^{-1/2}\operatorname{sinc}(B(t-(N+1)\Delta))$，它来自频率区间上的单个指数函数。唯一的非零样本刚好落在截断范围之外，因此函数范数和残差范数都为一。
:::
::::

## 自测 {#quiz}

```quiz
? 间距为 $\Delta$ 时，哪个角频率与 $\xi$ 产生相同的样本？
- [ ] $\xi+\pi/\Delta$
- [x] $\xi+2\pi/\Delta$
- [ ] $\xi+1/(2\Delta)$
> 每个网格点处的相位差都是整圈的整数倍。

? 本课中整条实直线上的插值定理使用多少个样本？
- [ ] 每个信号恰好 $N$ 个
- [ ] 每周期只用一个
- [x] 以所有整数为下标的网格点
> 有限 DFT 解决的是另一种重建问题。

? 本例中偏离格点的单频信号为什么会扩散到多个 DFT 格点？
- [x] 观测窗口内的旋转圈数不是整数
- [ ] DFT 失去可逆性
- [ ] 选择快速实现
> 其他格点处的等比和不再为零。
```
