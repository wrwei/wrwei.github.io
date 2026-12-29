---
title: 线性方程组与模态
part: 2
minutes: 75
needs: 模块 3、矩阵乘法与特征向量
lead: 两块相连的物体彼此传热，同时都向室内散热。解释为何较冷的一块先升温再降温。
goals:
  - 把二阶标量方程化为一阶方程组
  - 将耦合方程分解成独立模态
  - 识别矩阵指数中的旋转与重根效应
---

## 用状态描述后续演化所需的信息 {#state}

物块经过平衡位置时可能向左，也可能向右。仅知道位置无法确定未来运动，需要把速度也作为一个坐标。[模块 3](module_03_ZH.html#spring) 的振子就变成

$$
\frac{d}{dt}\begin{pmatrix}x\\v\end{pmatrix}
=\begin{pmatrix}0&1\\-\omega_0^2&-2\gamma\end{pmatrix}
\begin{pmatrix}x\\v\end{pmatrix}
+\begin{pmatrix}0\\f(t)\end{pmatrix}.
$$

第一行给出 $x'=v$，代入第二行就恢复了原方程。一般的一阶线性方程组可以写为 $\mathbf y'=A\mathbf y+\mathbf b(t)$。下面设 $A$ 为常矩阵，先考虑没有外部输入的情形。

## 保持方向不变的模态 {#modes}

若 $A\mathbf v=\lambda\mathbf v$ 且 $\mathbf v\ne0$，则函数 $\mathbf y(t)=e^{\lambda t}\mathbf v$ 是齐次方程组的解。求导和左乘矩阵都会使它乘以同一个 $\lambda$。若有一组特征向量构成基，就在该基下展开初始状态，让每个系数独立演化。

设两块热容量相同的物体都向室内散热。选取合适的单位，使各自的散热速率等于其相对于室温的温差。此外，两物体按温差相互传热，比例系数取 1。用 $u,v$ 表示各自高于室温的温差。两方程相加时，内部传热项必须抵消。

$$
u'=-u-(u-v),\qquad v'=-v+(u-v).
$$

这个矩阵的特征向量为 $(1,1)^\mathsf T$ 和 $(1,-1)^\mathsf T$，特征值分别为 $-1$ 和 $-3$。把两个方程相加和相减，在新坐标下也能看到同一结果。

$$
m=\frac{u+v}{2},\quad d=\frac{u-v}{2},\qquad
m'=-m,\quad d'=-3d.
$$

::: example 暂时升温
初值取 $u=50,v=10$。初始均值为 30，半差为 20。再由 $u=m+d$、$v=m-d$ 还原得到

$$
u(t)=30e^{-t}+20e^{-3t},\qquad
v(t)=30e^{-t}-20e^{-3t}.
$$

初始时 $v'(0)=30>0$。当 $e^{2t}=2$ 时导数为零，之后为负。较冷物体在 $(\log 2)/2$ 时温度最高，而两个物体的总热量始终在减少。
```check
A_=Matrix([[-2,1],[1,-2]])
y_=Matrix([30*exp(-t)+20*exp(-3*t),30*exp(-t)-20*exp(-3*t)])
same(y_.diff(t),A_*y_)
same(y_.subs(t,0),Matrix([50,10]))
same(diff(y_[1],t).subs(t,0),30)
same(diff(y_[1],t).subs(t,log(2)/2),0)
```
:::

::: compute 区分时间尺度
最后一列给出 $v/u$。两块物体的温度都趋近室温，但两者之差比均值衰减得更快。
```python
from math import exp

for t in (0, 0.5, 1, 2):
    m = 30*exp(-t)
    d = 20*exp(-3*t)
    u, v = m+d, m-d
    print(t, round(u, 4), round(v, 4), round(v/u, 4))
```
```output
0 50.0 10.0 0.2
0.5 22.6585 13.7333 0.6061
1 12.0321 10.0406 0.8345
2 4.1096 4.0105 0.9759
```
:::

::: widget name=spectra
选择对角元为 $(-1,-3)$ 的负定矩阵。将输入看成按比例缩放后的 $m,d$。显示的二次型等于 $(m^2+d^2)/2$ 的变化率。比较 $(1,0)$ 与 $(0,1)$。
:::

## 矩阵指数 {#exponential}

矩阵未必有一组特征向量构成基，但**矩阵指数**总是存在，可用收敛级数定义。

$$
e^{At}=I+tA+\frac{t^2A^2}{2!}+\cdots .
$$

在有界时间区间内逐项求导，得到导数 $Ae^{At}$，且 $e^{A0}=I$。因此从零时刻出发，在连续输入下的解为

$$
\mathbf y(t)=e^{At}\mathbf y(0)+\int_0^t e^{A(t-s)}\mathbf b(s)\,ds .
$$

对右端求导。变上限贡献 $\mathbf b(t)$，其余各项合为 $A\mathbf y(t)$。这就是[标量受迫解公式](module_02_ZH.html#forcing)的矩阵版本。

::: example 只有一个特征向量方向的矩阵
设 $A=-I+N$，其中 $N=\begin{pmatrix}0&1\\0&0\end{pmatrix}$，则 $N^2=0$。由于 $-I$ 和 $N$ 可交换，$e^{At}=e^{-t}(I+tN)$。从 $(0,1)^\mathsf T$ 出发得到 $e^{-t}(t,1)^\mathsf T$。因子 $t$ 与重根振子的情形相同。
```check
N_=Matrix([[0,1],[0,0]])
same(N_**2,zeros(2))
M_=exp(-t)*(eye(2)+t*N_)
same(M_.diff(t),(-eye(2)+N_)*M_)
same(M_.subs(t,0),eye(2))
```
:::

## 半径变化的旋转 {#spirals}

令 $J=\begin{pmatrix}0&-1\\1&0\end{pmatrix}$。由于 $J^2=-I$，矩阵指数的偶次项和奇次项分别给出余弦与正弦。对 $A=aI+bJ$，

$$
e^{At}=e^{at}\begin{pmatrix}
\cos(bt)&-\sin(bt)\\
\sin(bt)&\cos(bt)
\end{pmatrix}.
$$

特征值 $a\pm ib$ 给出径向增长率和角速度的大小。当 $b>0$ 时，运动方向为逆时针。对非零初始状态，若 $a<0$ 则向内螺旋，若 $a=0$ 则沿圆周运动，若 $a>0$ 则向外螺旋。

## 练习 {#exercises}

:::: exercise 相同的初温 {#ex-4-1} ★
若两块物体的初始温差均为 12，求两者随时间变化的温差。
::: solution
此时 $d(0)=0$ 且 $m(0)=12$。传热项始终为零，两者温差均为 $12e^{-t}$。
```check
same(A_*Matrix([12,12]),Matrix([-12,-12]))
```
:::
::::

:::: exercise 旋转一周 {#ex-4-2} ★★
设 $A=-I+2J$，初值为 $(1,0)^\mathsf T$。轨迹何时首次转满一周？此时半径是多少？
::: solution
由 $2t=2\pi$ 得 $t=\pi$。此时半径为 $e^{-\pi}$。
```check
same((exp(-t)*Matrix([cos(2*t),sin(2*t)])).subs(t,pi),Matrix([exp(-pi),0]))
```
:::
::::

:::: exercise 同时等量加热 {#ex-4-3} ★★★
在两个温度方程右端各加常数 6，两块物体初温均为室温。求各自的温差和平衡值。
::: solution
相同输入在半差方程中抵消，故 $d=0$。均值满足 $m'=-m+6$，初值为零。两个温差都等于 $6(1-e^{-t})$，趋于 6。
```check
p_=6*(1-exp(-t))*ones(2,1)
same(p_.diff(t),A_*p_+6*ones(2,1))
same(A_*ones(2,1)*6+6*ones(2,1),zeros(2,1))
```
:::
::::

## 自测 {#quiz}

```quiz
? 两块物体的哪个模态衰减更快？
- [ ] 均值
- [x] 半差
- [ ] 衰减速率相等。
> 半差衰减速率为 3，均值为 1。

? $e^{A0}$ 等于什么？
- [ ] 零矩阵
- [ ] $A$
- [x] 单位矩阵
> 定义级数中只剩常数项。

? 何时可以对所有 $t$ 将 $e^{(A+B)t}$ 写成 $e^{At}e^{Bt}$？
- [x] 当 $AB=BA$ 时
- [ ] 只要矩阵都是方阵
- [ ] 只要两个矩阵均可逆
> 可交换矩阵满足相乘两级数所需的二项式展开式。
```
