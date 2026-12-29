---
title: 最小二乘与高斯–马尔可夫定理
part: 1
minutes: 95
needs: 模块 1、协方差矩阵与正交投影
lead: 停留时间和温度可能同步变化。扣除温度的影响后，还剩多少关于停留时间的信息？证明哪个线性估计能最精确地利用这些信息。
goals:
  - 计算最小二乘估计量的期望与协方差
  - 证明高斯–马尔可夫定理并辨明各项假设的作用
  - 剔除其他列的影响以求得偏回归系数
---

## 四次试验，两个变化的控制量 {#fit}

操作员用两种温度测试胶黏剂。设 $z=(\text{温度}-60)/5$，温度单位为摄氏度，$x=\text{停留时间}-5$，时间单位为秒。剥离力响应 $Y$ 的单位仍为牛顿。以下四组试验结果便于逐步手算矩阵运算。

| 试验 | $z$ | $x$ | 剥离力 |
|---|---:|---:|---:|
| 1 | $-1$ | $-2$ | 6 |
| 2 | $-1$ | $0$ | 8 |
| 3 | $1$ | $0$ | 14 |
| 4 | $1$ | $2$ | 20 |

取 $E[Y_i\mid X]=\beta_0+\beta_z z_i+\beta_x x_i$。在模型中，$\beta_x$ 表示**温度不变时**每增加一秒所对应的平均剥离力变化。高温试验的平均停留时间更长。忽略温度的比较回答的是另一个问题。

先考虑任意一个列向量线性无关的固定 $n\times p$ 设计矩阵 $X$。残差与每列正交，得到 $X^\mathsf T(Y-X\hat\beta)=0$。当 $v\ne0$ 时有 $v^\mathsf T X^\mathsf T Xv=\|Xv\|^2>0$，所以格拉姆矩阵可逆。记

$$
A=(X^\mathsf T X)^{-1}X^\mathsf T,\quad\hat\beta=AY,\quad H=XA.
$$

由 $AX=I_p$ 得 $\hat\beta=\beta+A\varepsilon$。这些恒等式适合代数推导。数值实现时，特别是各列几乎重合时，宜用 [QR 分解求解](../linear-algebra/module_08_ZH.html#solve)或奇异值分解。

## 精度来自哪里？ {#variance}

设 $E[\varepsilon\mid X]=0$、$\operatorname{Cov}(\varepsilon\mid X)=\sigma^2 I_n$，且 $\sigma^2>0$。第二个等式要求方差相同，任意两个不同误差的协方差为零。这里无需指定分布形状。下文省略条件 $X$，得到

$$
E[\hat\beta]=\beta,\qquad\operatorname{Cov}(\hat\beta)=\sigma^2 AA^\mathsf T=\sigma^2(X^\mathsf T X)^{-1}.
$$

对固定系数向量 $c$，以 $c^\mathsf T\hat\beta$ 估计 $c^\mathsf T\beta$。方差为 $\sigma^2 c^\mathsf T(X^\mathsf T X)^{-1}c$。这里包含拟合系数间的协方差。不检查协方差就直接相加两项的方差，可能得出误导性的结果。

::: example 从数据中看出协方差的作用
使用上面的 $\mathbf1,z,x$ 三列。两个预测变量均值都为零，内积为 4。格拉姆矩阵的逆与拟合系数为

$$
X^\mathsf T X=\begin{pmatrix}4&0&0\\0&4&4\\0&4&8\end{pmatrix},\quad (X^\mathsf T X)^{-1}=\frac14\begin{pmatrix}1&0&0\\0&2&-1\\0&-1&1\end{pmatrix},\quad \hat\beta=\begin{pmatrix}12\\3\\2\end{pmatrix}.
$$

两个经编码的控制量同时增加一个单位，估计的变化为 $3+2=5$，其方差是 $\sigma^2(2+1-2)/4=\sigma^2/4$。漏掉负协方差将使方差估计变成三倍。关于两个控制量同向变化的信息，比关于一个增加另一个减少的信息更多。
```check
X_=Matrix([[1,-1,-2],[1,-1,0],[1,1,0],[1,1,2]])
y_=Matrix([6,8,14,20])
V_=(X_.T*X_).inv()
same(4*V_,Matrix([[1,0,0],[0,2,-1],[0,-1,1]]))
same(V_*X_.T*y_,Matrix([12,3,2]))
c_=Matrix([0,1,1])
same(c_.dot(V_*c_),Rational(1,4))
```
:::

## 为何使用这些观测权重？ {#best}

::: theorem 高斯–马尔可夫定理
在上述固定满秩设计和矩假设下，对于任意 $\beta$ 都无偏估计 $c^\mathsf T\beta$ 的线性估计量 $w^\mathsf T Y$ 中，$c^\mathsf T\hat\beta$ 的方差最小。达到最小值的权重唯一。
:::

**证明。** 根据[可估性判据](module_01_ZH.html#estimable)，无偏性要求 $X^\mathsf T w=c$。最小二乘权重 $w_*=X(X^\mathsf T X)^{-1}c$ 满足条件且属于 $X$ 的列空间。将其他可行权重写成 $w=w_*+d$，有 $X^\mathsf T d=0$，故 $w_*$ 与 $d$ 正交。因此

$$
\operatorname{Var}(w^\mathsf TY)=\sigma^2\|w\|^2=\sigma^2\|w_*\|^2+\sigma^2\|d\|^2.
$$

当 $d\ne0$ 时最后一项严格为正，故对每个线性目标结论均成立。对所有 $c$ 应用这一结论，就得到任一其他线性无偏向量估计量的协方差矩阵减去最小二乘的协方差矩阵为半正定矩阵。

定理比较的是特定的一类估计量。有偏估计在部分参数空间内可能有更小的[平方误差风险](../statistical-inference/module_04_ZH.html#loss)。方差不等时，要最小化的是加权二次型。[模块 5](module_05_ZH.html#weights)将说明怎样利用已知精度差异。

## 先剔除其他预测变量 {#partial}

为分离一个斜率，将设计写成 $[Z\ x]$，其中 $Z$ 包含其他所有列。记 $M_Z=I-H_Z$，$H_Z$ 是到 $Z$ 列空间的投影。对任意候选斜率 $b$，其他列的最优拟合将 $Y-bx$ 投影到该空间。因此剩余平方和为

$$
\|M_Z(Y-bx)\|^2=\|\tilde Y-b\tilde x\|^2,\qquad\tilde x=M_Zx,\quad\tilde Y=M_ZY.
$$

将此一元二次式最小化。当 $\tilde x\ne0$ 时，可得**弗里施–沃–洛弗尔恒等式**与斜率方差。

$$
\hat\beta_x=\frac{\tilde x^\mathsf T\tilde Y}{\|\tilde x\|^2}=\frac{\tilde x^\mathsf T Y}{\|\tilde x\|^2},\qquad \operatorname{Var}(\hat\beta_x)=\frac{\sigma^2}{\|\tilde x\|^2}.
$$

第二个等号利用了 $M_Z^\mathsf T M_Z=M_Z$。读出权重即可求得方差。这里剔除截距和温度后，$\tilde x=(-1,1,-1,1)^\mathsf T$，观测响应对应的 $\tilde Y=(-1,1,-3,3)^\mathsf T$。两者内积为 8，除以 4 得每秒 2 牛顿。若只用停留时间和截距做回归，则得到 $28/8=3.5$。

::: widget name=partial-slope
保持四个响应不变，将 $x$ 换成 $z+\delta(-1,1,-1,1)^\mathsf T$。依次试取 $\delta=1,0.5,0$。相同温度内部还有多少变化？
:::

::: compute 近似共线性有何代价？
在各个正的离散程度下，调整后的斜率只利用剔除温度影响后剩下的停留时间变异。输出未调整斜率、调整后斜率与以 $\sigma$ 为单位的调整后标准差。
```python
from math import sqrt

z = [-1, -1, 1, 1]
w = [-1, 1, -1, 1]
y = [6, 8, 14, 20]

def dot(a, b):
    return sum(u*v for u, v in zip(a, b))

for delta in (2, 1, 0.5, 0.25):
    x = [u+delta*v for u, v in zip(z, w)]
    proj = dot(x, z)/dot(z, z)
    residual = [v-proj*u for u, v in zip(z, x)]
    unadjusted = dot(x, y)/dot(x, x)
    adjusted = dot(residual, y)/dot(residual, residual)
    sd = 1/sqrt(dot(residual, residual))
    print(delta, unadjusted, adjusted, sd)
```
```output
2 1.8 1.0 0.25
1 3.5 2.0 0.5
0.5 4.8 4.0 1.0
0.25 5.176470588235294 8.0 2.0
```
输入已经中心化，截距对其投影的贡献为零。这里 $\|\tilde x\|^2=4\delta^2$。把 $\delta$ 减半会使标准差加倍。在这个人为比较中，保持相同响应还会使调整后的斜率更陡。即使每次都按同一真实斜率和噪声尺度重新生成响应，精度依然会损失。离散程度为零时，没有可以单独估计的斜率。
:::

## 练习 {#exercises}

:::: exercise 估计反向变化 {#ex-2-1} ★
估计 $z$ 增加一而 $x$ 减少一时的变化，并计算其方差。
::: solution
使用 $c=(0,1,-1)^\mathsf T$ 得 $3-2=1$。方差为 $\sigma^2(2+1+2)/4=5\sigma^2/4$，是同时增加时的五倍。
```check
c_=Matrix([0,1,-1])
same(c_.dot(V_*c_),Rational(5,4))
```
:::
::::

:::: exercise 未调整的斜率会怎样？ {#ex-2-2} ★★
在原始设计的双预测变量模型下，省略温度时斜率的期望是多少？
::: solution
两个预测变量都已中心化。将均值左乘 $x^\mathsf T$，除以 $x^\mathsf T x$，得到 $\beta_x+\beta_z(x^\mathsf T z)/(x^\mathsf T x)=\beta_x+\beta_z/2$。在这个设计中，除非温度系数为零，否则省略温度会改变目标量。
```check
same(X_[:,2].dot(X_[:,1])/X_[:,2].dot(X_[:,2]),Rational(1,2))
```
:::
::::

:::: exercise 与最小二乘竞争的估计量 {#ex-2-3} ★★★
给调整后停留时间斜率的估计权重加上 $d=(1,-1,-1,1)^\mathsf T/4$。检验无偏性并求方差增加量。
::: solution
有 $X^\mathsf T d=0$，故无偏性保持。由正交性，在原方差 $\sigma^2/4$ 上增加 $\sigma^2\|d\|^2=\sigma^2/4$。新估计量的方差为原来的两倍。
```check
d_=Matrix([1,-1,-1,1])/4
same(X_.T*d_,zeros(3,1))
same(d_.dot(d_),Rational(1,4))
```
:::
::::

## 自测 {#quiz}

```quiz
? 高斯–马尔可夫定理的欧氏权重证明用到哪个假设？
- [ ] 正态误差
- [ ] 随机设计与全部响应独立
- [x] 条件误差协方差矩阵与单位矩阵成比例
> 该条件使方差等于权重长度平方乘以常数。

? 噪声方差固定时，哪个量控制偏回归系数的精度？
- [x] 该预测变量剔除其他列后的变异
- [ ] 样本总均值
- [ ] 拟合截距的大小
> 预测变量的剩余变异决定权重的长度平方。

? 若 $x$ 完全落在 $Z$ 张成的空间中，会怎样？
- [ ] 偏回归系数可以零方差估计。
- [x] 偏回归系数无法单独估计。
- [ ] 系数必为零。
> 剔除其他列后预测变量变为零。
```
