---
title: 项目——追踪轨道
part: 4
minutes: 120
needs: 模块 4 与 7、泰勒展开和 Python 函数
lead: 一条数值轨道可以很好地保持角动量，却错过返回近点的时刻。设计一个能同时发现这两类误差的数值实验。
goals:
  - 选择具有已知周期和两个不变量的无量纲初值
  - 构造可逆的二阶步进并证明角动量守恒
  - 检验缩小步长和延长模拟时间对精度的影响
---

## 先制定检验，再选择算法 {#benchmark}

考虑模块 4 的二体相对轨道，半长轴为 $a$，引力参数为 $\gamma$。以 $a$ 为长度单位、$\sqrt{a^3/\gamma}$ 为时间单位。无量纲位置 $\mathbf q$ 与速度 $\mathbf v$ 满足
$$
\dot{\mathbf q}=\mathbf v,\qquad
\dot{\mathbf v}=\mathbf f(\mathbf q)=-\frac{\mathbf q}{\norm{\mathbf q}^3}.
$$
选偏心率 $e=1/2$，从距力心最近的近点出发。初速度与半径正交。对任意 $0\le e<1$，模块 4 的公式给出
$$
\mathbf q_0=(1-e,0),\qquad
\mathbf v_0=\left(0,\sqrt{\frac{1+e}{1-e}}\right),\qquad
T=2\pi .
$$
特别地，每经过 $2\pi$ 的整数倍时间，精确状态就返回初值。运动全程还有两个额外的检验量，
$$
E=\tfrac12\norm{\mathbf v}^2-\frac{1}{\norm{\mathbf q}}=-\tfrac12,\qquad
h=q_xv_y-q_yv_x=\sqrt{1-e^2}.
$$
第一个目标是在这些单位下一个周期后的绝对位置误差小于 $0.01$。还将测量所有步末的最大能量误差和角动量误差。返回检验利用时钟，守恒量则约束轨道大小、偏心率与旋转方向。即使移到同一条精确轨道上的另一个点，两个守恒量也保持不变。

## 拆分哈密顿量 {#verlet}

只有动能项 $K=\norm{\mathbf v}^2/2$ 时，哈密顿演化是速度恒定的直线平移。只有势能项 $U=-1/\norm{\mathbf q}$ 时，位置固定，速度以恒定变化率 $\mathbf f(\mathbf q)$ 改变。两个子问题都能精确求解。在时间步长 $s$ 上依次组合半步速度更新、整步位置更新和半步速度更新，
$$
\begin{aligned}
\mathbf v_{1/2}&=\mathbf v+\tfrac s2\mathbf f(\mathbf q),\\
\mathbf q'&=\mathbf q+s\mathbf v_{1/2},\\
\mathbf v'&=\mathbf v_{1/2}+\tfrac s2\mathbf f(\mathbf q').
\end{aligned}
$$
这就是**速度 Verlet 法**。符号 $\mathbf v_{1/2}$ 表示中间数值。最后一行的力必须在新位置计算。实际实现中可以将该力复用于下一步的第一次速度更新。

::: proof 离散步进的两个精确性质
每次速度更新都在 $\mathbf q$ 固定时给 $\mathbf v$ 加上 $\mathbf q$ 的倍数，因此 $\mathbf q\times\mathbf v$ 不变。位置更新给位置加上速度的倍数，也保持叉积不变。因此在精确算术下，只要避开奇点，每次组合步进都保持 $h$。

每个子步将其时长取负即可求逆。反向顺序仍是速度、位置、速度的更新次序，所以把 $s$ 换为 $-s$ 就得到完整步进的逆。这称为时间对称性。两个论证都没有证明 $E$ 精确守恒。
:::

## 预测收敛阶 {#order}

把第一行代入第二行，精确得到 $\mathbf q'=\mathbf q+s\mathbf v+s^2\mathbf f(\mathbf q)/2$。它与精确解的泰勒展开到二阶一致。在末次速度更新中使用 $\mathbf f(\mathbf q')=\mathbf f(\mathbf q)+sD\mathbf f(\mathbf q)\mathbf v+O(s^2)$ 得
$$
\mathbf v'=\mathbf v+s\mathbf f(\mathbf q)+\tfrac{s^2}2D\mathbf f(\mathbf q)\mathbf v+O(s^3),
$$
这一结果同样与精确流的泰勒展开一致到二阶。在固定有限时间区间内，假设步长 $s$ 足够小且步进和精确轨道都在远离奇点的有界区域内。泰勒余项一致不超过 $Ds^3$。为比较两次更新，设所有求力位置到原点的距离都不小于 $\rho>0$。若两位置相距小于 $\rho/2$，则连接它们的线段距原点至少 $\rho/2$，可用导数界控制力之差。若相距更远，则可用力的大小上界的两倍除以 $\rho/2$ 作为利普希茨常数。于是各次速度和位置更新对状态差的放大倍数都不超过 $1+cs$，其中 $c$ 可统一选取。当 $s$ 足够小时，三者的乘积不超过 $1+Cs$。从精确初值出发，全局误差满足
$$
b_{n+1}\le(1+Cs)b_n+Ds^3,\qquad
b_n\le Ds^3\sum_{j=0}^{n-1}(1+Cs)^j\le DT e^{CT}s^2
$$
其中 $ns\le T$。步长减半时，有非零二次首项的误差预计降到约四分之一。此界随 $T$ 增大，无从保证无穷多个周期内的一致精度。

## 可复现的实验 {#experiment}

::: compute 逐次减半步长，再延长观察时间
各列依次为每周期步数、经过的周期数、最终位置误差、采样点最大能量误差，以及角动量绝对误差是否小于 $10^{-11}$。用 Python 复数表示平面向量，$\overline q v$ 的虚部就是有符号叉积。
```python
from math import pi, sqrt

def force(q):
    return -q/abs(q)**3

def orbit(n, periods=1, e=0.5):
    s = 2*pi/n
    q = q0 = complex(1-e, 0)
    v = 1j*sqrt((1+e)/(1-e))
    h0 = sqrt(1-e*e)
    worst_E = worst_h = 0.0
    f = force(q)
    for _ in range(periods*n):
        v += s*f/2
        q += s*v
        f = force(q)
        v += s*f/2
        energy = abs(v)**2/2-1/abs(q)
        h = (q.conjugate()*v).imag
        worst_E = max(worst_E, abs(energy+0.5))
        worst_h = max(worst_h, abs(h-h0))
    return abs(q-q0), worst_E, worst_h

for n, periods in [(100,1), (200,1), (400,1), (800,1),
                   (1600,1), (800,10), (800,100)]:
    error, dE, dh = orbit(n, periods)
    print(n, periods, f"{error:.7f}", f"{dE:.7f}", dh < 1e-11)
```
```output
100 1 0.1804868 0.0054222 True
200 1 0.0445028 0.0013447 True
400 1 0.0110747 0.0003355 True
800 1 0.0027653 0.0000838 True
1600 1 0.0006911 0.0000210 True
800 10 0.0276488 0.0000838 True
800 100 0.2724116 0.0000838 True
```
:::

在前五行中，每次将步数加倍，返回误差就降为约四分之一。最先达到目标的受测步数为 $800$。在这个分辨率下，经过一百个周期，采样能量误差仍低于 $0.000084$，但返回误差从一个周期后的约 $0.0028$ 增大到一百个周期后的 $0.27$。能量误差很小也无法保证返回时刻准确。

项目报告应给出单位、初值、观察时长、加密误差比和第一次达到目标的受测分辨率。取 $e=0.8$，重复步数加倍实验，直到达到相同的单周期目标。供核查，$3200$ 步时返回误差约为 $0.01479$，$6400$ 步时约为 $0.00370$。近点角速度为 $h/(1-e)^2$，这解释了为何相同周期并不保证相似的计算难度。

## 练习 {#exercises}

:::: exercise 核查初值 {#ex-8-1} ★
取 $e=1/2$，求初始比能量、比角动量和角速度。
::: solution
有 $r=1/2$ 及 $v=\sqrt3$。所以 $E=3/2-2=-1/2$、$h=\sqrt3/2$，且 $\dot\theta=h/r^2=2\sqrt3$。
```check
same(sqrt(3)**2/2-1/S.Half,-S.Half)
same(sqrt(3)*S.Half/S.Half**2,2*sqrt(3))
```
:::
::::

:::: exercise 发现错误的速度更新 {#ex-8-2} ★★
假如最后一次更新错误地复用旧位置的力，推导角动量单步误差关于 $s$、$r$ 与该步开始时的比角动量 $h$ 的表达式。
::: solution nocheck
在末次速度更新前，$h$ 仍精确保持。错误改变量是 $(s/2)\mathbf q'\times\mathbf f(\mathbf q)$。代入 $\mathbf q'=\mathbf q+s\mathbf v_{1/2}$ 与 $\mathbf f=-\mathbf q/r^3$，用有符号平面记号 $\mathbf q\times\mathbf v_{1/2}=h$，得到 $s^2h/(2r^3)$。对这里的逆时针轨道它为正。
:::
::::

:::: exercise 更扁的轨道 {#ex-8-3} ★★★
比较 $e=0.8$ 与 $e=0.5$。为使近点处每步转过的近似角度相同，步数应变为几倍？这能否给出最终位置误差的界？
::: solution
在 $e=0.8$ 时角速度为 $0.6/0.2^2=15$。在 $e=0.5$ 时为 $2\sqrt3$。比值为 $5\sqrt3/2\approx4.33$。这只估计局部分辨率。沿途的速度、计时和方向误差都会影响最终位移，因而需要重新做加密检验。
```check
ecc = Rational(4,5)
rate = sqrt(1-ecc**2)/(1-ecc)**2
same(rate,15)
same(rate/(2*sqrt(3)),5*sqrt(3)/2)
```
:::
::::

## 自测 {#quiz}

```quiz
? 哪个计算说明 Verlet 的速度更新保持角动量？
- [ ] $\mathbf q\cdot\mathbf f=0$
- [x] $\mathbf q\times\mathbf f=0$
- [ ] $\mathbf v\times\mathbf f=0$
> 引力沿当前位置的径向。

? 哪种观察结果支持固定时刻的全局误差首项为二次项？
- [x] 步数加倍后误差降为接近四分之一。
- [ ] 角动量检验通过一次。
- [ ] 轨道看似一条闭合曲线。
> 固定时长时步数加倍意味着步长减半。

? 为什么在 $2\pi$ 时比较计算状态与起点？
- [ ] 能量唯一确定每个位置。
- [ ] 每种数值方法都精确返回。
- [x] 已知返回时间可以暴露计时误差。
> 一个不变量在许多不同的点上可取相同的值。
```
