---
title: 哈密顿动力学
part: 4
minutes: 100
needs: 模块 5、矩阵行列式与偏导数
lead: 用位置与动量描述力学运动。比较两种一阶近似相同、却在多次振动后给出截然不同预测的算法。
goals:
  - 进行正则勒让德变换并推导哈密顿方程
  - 在明确条件下证明能量与相体积恒等式
  - 求辛欧拉法的二次不变量与步长限制
---

## 用动量代替速度 {#legendre}

单摆的状态可用角度和角速度表示，也可用角度和角动量表示。对具有 $d$ 个自由度的一般拉格朗日量 $L(q,v,t)$，定义 $p_j=\partial L/\partial v_j$。假设 $L$ 光滑且对 $v$ 的海森矩阵非奇异。由反函数定理，局部可解出 $v=v(q,p,t)$。

用勒让德变换定义**哈密顿量**
$$
H(q,p,t)=p\cdot v(q,p,t)-L(q,v(q,p,t),t).
$$
求微分后，由 $p$ 的定义，$p\cdot\dd v$ 与 $\dd L$ 中的速度部分抵消。剩下的项为
$$
\dd H=v\cdot\dd p-\nabla_q L\cdot\dd q-\frac{\partial L}{\partial t}\,\dd t .
$$
在解上 $v=\dot q$ 且拉格朗日方程给出 $\dot p=\nabla_q L$。比较系数即得**哈密顿方程**
$$
\dot q=\nabla_p H,\qquad \dot p=-\nabla_q H .
$$
这是 $2d$ 个一阶方程。沿解计算 $\dot H$ 时，链式法则中的两个内积相消，留下 $\dd H/\dd t=\partial H/\partial t=-\partial L/\partial t$。特别地，自治哈密顿量守恒。

对 $L=v^\mathsf{T}M(q)v/2-U(q)$，若 $M$ 对称正定，则 $p=Mv$ 且 $H=p^\mathsf{T}M^{-1}p/2+U=K+U$。对于模块 5 的受驱动圆环，$p=mR^2\dot\theta$，变换得到该处的守恒量 $E_L$。当提供约束的装置能与物体交换能量时，这一区别十分重要。

## 一片初始状态会怎样变化 {#volume}

坐标 $(q,p)$ 描述相空间。从一小块区域出发，让每个点按同一哈密顿流演化。轨道可以在某个方向拉伸区域、在另一个方向压缩区域，但体积守恒。

::: proof 光滑哈密顿流的相体积
记 $F=(\nabla_pH,-\nabla_qH)$。由混合偏导数相等得
$$
\nabla\cdot F=\sum_j\left(
\frac{\partial^2 H}{\partial q_j\partial p_j}
-\frac{\partial^2 H}{\partial p_j\partial q_j}\right)=0 .
$$
记 $A(t)$ 为流对初始点的导数矩阵，则 $\dot A=(DF)A$ 且 $A(0)=I$。在光滑流存在且局部可逆处，行列式求导公式给出
$$
\frac{\dd}{\dd t}\det A=\det A\,\operatorname{tr}(A^{-1}\dot A)
=\det A\,\operatorname{tr}(DF)=0.
$$
因此 $\det A=1$。换元公式表明，只要区域内的轨道在整个时间区间都存在，该区域的体积就保持不变。即使显含时间，证明也成立。
:::

对于一个自由度，保持有向面积就是辛条件。更高维时，辛性要求 $A^\mathsf{T}JA=J$，其中 $J=\left(\begin{smallmatrix}0&I\\-I&0\end{smallmatrix}\right)$，这个条件比体积守恒更强。此时只检验行列式会遗漏重要结构。

## 一个振子的两种更新 {#euler}

取无量纲振子 $H=(q^2+p^2)/2$。哈密顿方程为 $\dot q=p$、$\dot p=-q$，故精确轨道为圆或原点。取步长 $s>0$，显式欧拉法给出
$$
q'=q+sp,\qquad p'=p-sq.
$$
这里撇号表示新状态。展开平方得 $H'=(1+s^2)H$，步进矩阵行列式为 $1+s^2$。从任一非零状态出发，数值轨道都向外螺旋发散。固定终止时间 $T=ns$ 时，因子 $(1+s^2)^n$ 在 $s\to0$ 时趋于一。因此固定时间下的收敛与固定步长下的长期增长可以并存。

现在先更新动量，用新动量更新位置。这一形式的**辛欧拉法**给出
$$
p'=p-sq,\quad q'=q+sp',\qquad
\begin{pmatrix}q'\\p'\end{pmatrix}
=\begin{pmatrix}1-s^2&s\\-s&1\end{pmatrix}
\begin{pmatrix}q\\p\end{pmatrix}.
$$
每个子步都是剪切变换，两者乘积的行列式为一。能量是否恒定？从 $(q,p)=(1,0)$ 出发，取 $s=1/2$，新状态 $(3/4,-1/2)$ 的能量为 $13/32$，与原来的 $1/2$ 不同。另一个二次表达式却严格守恒。

::: example 修正椭圆
令 $Q_s=q^2+p^2-sqp$。代入 $q'=q+sp'$ 得 $(q')^2+(p')^2-sq'p'=q^2+(p')^2+sqp'=q^2+pp'=Q_s$。由 $2\abs{qp}\le q^2+p^2$，
$$
(2-s)H\le Q_s\le(2+s)H.
$$
当 $0<s<2$ 时，正值等高线都是椭圆，所有数值轨道均有界。这一计算针对这里的振子。
```check
q,p = symbols('q p')
qn,pn = (1-s*s)*q+s*p,p-s*q
same(qn**2+pn**2-s*qn*pn,q**2+p**2-s*q*p)
same(Matrix([[1-s*s,s],[-s,1]]).det(),1)
same((Rational(3,4)**2+S.Half**2)/2,Rational(13,32))
```
:::

::: compute 同时检查能量和不变量
从 $(1,0)$ 出发，取 $s=0.1$。随时间推进比较两种方法。
```python
s = 0.1
x, y = 1, 0
q, p = 1, 0
for step in range(1, 1001):
    x, y = x+s*y, y-s*x
    p -= s*q
    q += s*p
    conserved = q*q+p*p-s*q*p
    assert abs(conserved-1) < 1e-12
    if step in (1, 10, 100, 500, 1000):
        print(step, f"{(x*x+y*y)/2:.5f}", f"{(q*q+p*p)/2:.5f}",
              f"{conserved:.8f}")
```
```output
1 0.50500 0.49505 1.00000000
10 0.55231 0.47902 1.00000000
100 1.35241 0.47781 1.00000000
500 72.38639 0.51191 1.00000000
1000 10479.57782 0.52132 1.00000000
```
最后三列分别是显式欧拉能量、辛欧拉能量和 $Q_s$。即使轨道有界，也可能累积相位误差。下一模块分别检验相位与守恒性。
:::

## 练习 {#exercises}

:::: exercise 相空间中的单摆 {#ex-7-1} ★
对 $L=m\ell^2\dot\theta^2/2-mg\ell(1-\cos\theta)$ 求 $p$、$H$ 和两个哈密顿方程。
::: solution nocheck
有 $p=m\ell^2\dot\theta$ 且 $H=p^2/(2m\ell^2)+mg\ell(1-\cos\theta)$。因此 $\dot\theta=p/(m\ell^2)$、$\dot p=-mg\ell\sin\theta$。消去 $p$ 就还原二阶单摆方程。
:::
::::

:::: exercise 步长的临界值 {#ex-7-2} ★★
证明 $s=2$ 时，尽管行列式为一，辛欧拉法仍有某些轨道无界。
::: solution
矩阵可写为 $A=-I+B$，其中 $B=\left(\begin{smallmatrix}-2&2\\-2&2\end{smallmatrix}\right)$ 且 $B^2=0$。因此 $A^n=(-1)^n(I-nB)$。作用于 $(1,0)$ 后，状态大小呈线性增长。此步长下 $Q_s=(q-p)^2$ 已不能控制整个状态。
```check
B = Matrix([[-2,2],[-2,2]])
same(B**2,zeros(2))
same((-eye(2)+B)**5,-eye(2)+5*B)
```
:::
::::

:::: exercise 数值角频率 {#ex-7-3} ★★★
当 $0<s<2$ 时，由辛欧拉矩阵的特征值求每步振动相角。比较小步长下的数值角频率与精确角频率。
::: solution
行列式为一，迹为 $2-s^2$。特征值为 $e^{\pm i\phi}$ 且 $\cos\phi=1-s^2/2$，故取 $0<\phi<\pi$ 有 $\phi=2\arcsin(s/2)$。数值角频率 $\phi/s=1+s^2/24+O(s^4)$，在小正步长下高于精确值一。经过 $n$ 步后，未对 $2\pi$ 取模的累积相位差为 $n(\phi-s)$。这里的相位来自特征值，修正椭圆上点的极角并不一定每步都改变同样的量。
```check
same(series(2*asin(s/2)/s,s,0,4).removeO(),1+s**2/24)
```
:::
::::

## 自测 {#quiz}

```quiz
? 什么条件使我们能从 $p=\nabla_v L$ 局部解出 $v$？
- [ ] 势能为零
- [ ] 动量恒定
- [x] 拉格朗日量关于速度的海森矩阵非奇异
> 这就是反函数定理所需的雅可比矩阵条件。

? 沿哈密顿轨道，哪个量等于 $\dd H/\dd t$？
- [x] $\partial H/\partial t$
- [ ] $\nabla_p H\cdot\nabla_q H$
- [ ] $H$
> 位置项与动量项相互抵消。

? 在精确算术下，辛欧拉振子严格保持什么？
- [ ] 任何步长下的精确相位
- [x] $q^2+p^2-sqp$
- [ ] 每个初态的 $q^2+p^2$
> 在 $0<s<2$ 时，修正不变量正定。
```
