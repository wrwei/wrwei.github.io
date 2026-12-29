---
title: 正交投影与表示定理
part: 3
minutes: 95
needs: 模块 4、5
lead: 在闭子空间中寻找最近点，再利用所得几何结构把每个有界线性测量表示为一个向量。
goals:
  - 构造闭子空间中的最近向量
  - 证明里斯表示定理，区分希尔伯特空间中的弱收敛与范数收敛
  - 定义伴随算子并推导最佳拟合的正规方程
---

## 寻找最佳拟合的第一个障碍 {#projection}

设模型所有可能的输出构成实希尔伯特空间 $H$ 的子空间 $M$。给定目标 $x$，记 $d=\inf_{m\in M}\norm{x-m}$。由下确界能得到一列越来越接近最优的拟合。在无穷维空间中，有界向量序列可能没有收敛子列，例如 $\ell^2$ 中不同坐标单位向量之间距离恒为 $\sqrt2$。这里需要利用极小化序列本身的特殊性质。

::: theorem 正交投影定理
设 $M$ 是实希尔伯特空间 $H$ 的闭线性子空间。每个 $x\in H$ 在 $M$ 中都有唯一最近点 $p$。其特征是 $x-p\in M^\perp$，其中 $M^\perp=\{r:\langle r,m\rangle=0,\ \forall m\in M\}$。
:::

::: proof
选 $m_n\in M$ 使得 $\norm{x-m_n}\to d$。把模块 5 的平行四边形恒等式用于 $x-m_n$ 和 $x-m_k$，得到
$$
\begin{aligned}
\norm{m_n-m_k}^2
&=2\norm{x-m_n}^2+2\norm{x-m_k}^2\\
&\quad-4\norm{x-(m_n+m_k)/2}^2\\
&\le 2\norm{x-m_n}^2+2\norm{x-m_k}^2-4d^2.
\end{aligned}
$$
中点属于 $M$，因此有最后一个不等式。两个下标都增大时，上界趋于零。故 $(m_n)$ 是柯西列，由完备性与闭性收敛于 $p\in M$。由范数的连续性，$\norm{x-p}=d$。

任取 $m\in M$ 与实数 $t$，$p+tm$ 也符合要求。展开 $\norm{x-p-tm}^2$，可知在 $t=0$ 取最小值需要 $\langle x-p,m\rangle=0$。因为当 $m\ne0$ 时，使它最小的值为 $\langle x-p,m\rangle/\norm m^2$。反过来，若 $x-p$ 与 $M$ 正交，则对任意 $u\in M$，
$$
\norm{x-u}^2=\norm{x-p}^2+\norm{p-u}^2.
$$
除非 $u=p$，右边严格大于 $\norm{x-p}^2$，故最优性与唯一性都成立。
:::

记 $p=P_Mx$。每个 $x$ 在 $M+M^\perp$ 中都有唯一分解 $x=P_Mx+(x-P_Mx)$。把分解相加或作数乘就能证明 $P_M$ 线性。又有 $P_M^2=P_M$，由勾股定理知 $\norm{P_Mx}\le\norm x$。若子空间非零，用其中的单位向量检验即得 $\norm{P_M}=1$。

## 为每个测量找到一个向量 {#riesz}

::: theorem 实希尔伯特空间的里斯表示定理
每个 $F\in H^*$ 都对应唯一一个 $y\in H$，使所有 $x\in H$ 满足 $F(x)=\langle x,y\rangle$。而且 $\norm F=\norm y$。
:::

::: proof
若 $F=0$，取 $y=0$。否则由连续性，$M=\ker F$ 是闭子空间。取 $x_0$ 使 $F(x_0)\ne0$，令 $z=x_0-P_Mx_0$。则 $z\perp M$，且 $F(z)=F(x_0)\ne0$。减去适当倍数的 $z$ 就进入了核，
$$
x-\frac{F(x)}{F(z)}z\in M.
$$
把它与 $z$ 作内积，得到 $F(x)=\langle x,y\rangle$，其中 $y=F(z)z/\norm z^2$。若有两个表示向量，其差将与每个向量正交，包括它自己。由柯西–施瓦茨不等式得 $\norm F\le\norm y$，当 $y\ne0$ 时，用 $y/\norm y$ 检验就得到等号。
:::

## 向量彼此离得很远，还能谈收敛吗？ {#weak}

若对每个 $F\in H^*$ 都有 $F(x_n)\to F(x)$，就说 $x_n$ **弱收敛**于 $x$，记为 $x_n\rightharpoonup x$。根据里斯表示定理，这等价于对每个固定的 $y\in H$ 都有 $\langle x_n,y\rangle\to\langle x,y\rangle$。由柯西–施瓦茨不等式，范数收敛蕴含弱收敛。

再看 $\ell^2$ 中的坐标向量 $e_n$。固定 $y$ 后，由 $\sum_j y_j^2<\infty$ 可知 $\langle e_n,y\rangle=y_n\to0$。于是 $e_n\rightharpoonup0$，尽管 $\norm{e_n}=1$。能测出单位长度的测试向量 $y=e_n$ 随 $n$ 改变。反过来，**只**检验各个坐标也会漏掉问题。$n e_n$ 的每个坐标最终都变成零，但同一个向量 $y=(1/j)_{j\ge1}\in\ell^2$ 对所有 $n$ 都给出 $\langle n e_n,y\rangle=1$。

::: theorem 弱收敛子列
希尔伯特空间中的每个有界序列都有弱收敛子列。
:::

::: proof
设 $\norm{x_n}\le B$。按顺序对 $x_1,x_2,\ldots$ 作格拉姆–施密特正交化，遇到零残差就跳过。所得标准正交向量 $u_j$ 的张成空间在 $M=\overline{\operatorname{span}}\{x_n:n\ge1\}$ 中稠密。若只得到有限多个 $u_j$，由有限维空间中闭球的紧性已可得范数收敛子列。

否则先取使第一个系数收敛的子列，再从中取使第二个系数收敛的子列，如此继续。每个系数列都以 $B$ 为界。取第 $k$ 个子列的第 $k$ 项组成对角序列 $z_k$，对每个固定的 $j$ 都有 $\langle z_k,u_j\rangle\to a_j$。对任意有限的 $m$，贝塞尔不等式给出
$$
\sum_{j=1}^m a_j^2=\lim_{k\to\infty}\sum_{j=1}^m\langle z_k,u_j\rangle^2\le B^2.
$$
由勾股定理，级数 $x=\sum_j a_j u_j$ 的部分和构成柯西列，因而在 $M$ 中收敛且 $\norm x\le B$。任取 $y\in H$，用 $u_j$ 的有限线性组合 $v$ 逼近 $P_My$。由于 $z_k-x\in M$，
$$
\abs{\langle z_k-x,y\rangle}
\le\abs{\langle z_k-x,v\rangle}+2B\norm{P_My-v}.
$$
先选取 $v$ 使第二项任意小，再由系数收敛取足够大的 $k$ 使第一项也足够小。这就证明了 $z_k\rightharpoonup x$。
:::

这对求最小值有什么用？若 $x_n\rightharpoonup x$，展开平方可得
$$
\norm{x_n}^2=\norm x^2+2\langle x_n-x,x\rangle+\norm{x_n-x}^2.
$$
中间项趋于零，最后一项非负，于是 $\norm x^2\le\liminf_n\norm{x_n}^2$。这种**弱下半连续性**保证取弱极限时范数平方不会向上跳跃。若要由极小化序列得到极小元，还需检验约束能否在取弱极限时保持。

## 伴随算子与正规方程 {#adjoint}

设 $A:H\to K$ 是两个实希尔伯特空间之间的有界线性映射，固定 $y\in K$。泛函 $x\mapsto\langle Ax,y\rangle$ 的范数至多为 $\norm A\norm y$。把它在 $H$ 中的唯一表示向量记为 $A^*y$。这样定义的**伴随算子**满足

$$
\langle Ax,y\rangle_K=\langle x,A^*y\rangle_H.
$$

由唯一性，$A^*$ 对 $y$ 线性。范数估计给出 $\norm{A^*}\le\norm A$。由对称性，$(A^*)^*=A$，故范数相等。在标准欧氏坐标下，伴随算子就是转置。

为了最小化 $\norm{Ax-b}$，残差 $b-Ax$ 必须与每个 $Av$ 正交。等价地，$A^*(b-Ax)=0$，即**正规方程** $A^*Ax=A^*b$。由勾股定理，这个条件也充分。若 $A$ 的值域闭，投影定理保证对每个 $b$ 都有最佳输出。若 $\ker A$ 非零，不同的输入可能给出相同的最佳输出。

::: compute 在中心化网格上拟合直线
在 $t=-1,0,1$ 处，用 $u+vt$ 拟合观测值 $1,2,6$。因各时刻之和为零，各项都为一的常数列与时间列正交。把与每一列的内积除以该列的长度平方，再精确检验残差的两个条件。
```python
from fractions import Fraction

t = [-1, 0, 1]
b = [1, 2, 6]
u = Fraction(sum(b), len(b))
v = Fraction(sum(s*y for s, y in zip(t, b)), sum(s*s for s in t))
r = [y-u-v*s for s, y in zip(t, b)]
print(u, v)
print(*(str(a) for a in r))
print(sum(r), sum(s*a for s, a in zip(t, r)))
```
```output
3 5/2
1/2 -1 1/2
0 0
```
:::

## 练习 {#exercises}

:::: exercise 投影到常数向量 {#ex-6-1} ★
在欧氏空间中，求 $(1,1,1)$ 的张成空间中离 $(2,3,7)$ 最近的向量。
::: solution
系数为 $(2+3+7)/3=4$，故最近向量为 $(4,4,4)$。残差 $(-2,-1,3)$ 的各项之和为零，与常数方向正交。
```check
v=Matrix([2,3,7])
e=Matrix([1,1,1])
same(v.dot(e)/e.dot(e),4)
same((v-4*e).dot(e),0)
```
:::
::::

:::: exercise 移位算子的伴随 {#ex-6-2} ★★
在 $\ell^2$ 上令 $S(x_1,x_2,\ldots)=(0,x_1,x_2,\ldots)$。求 $S^*$ 并比较 $S^*S$ 与 $SS^*$。
::: solution nocheck
由 $\langle Sx,y\rangle=\sum_{j\ge1}x_jy_{j+1}$ 得 $S^*y=(y_2,y_3,\ldots)$。因此 $S^*S=I$，而 $SS^*y=(0,y_2,y_3,\ldots)$，是向首坐标为零的数列子空间的投影。
:::
::::

:::: exercise 有距离却无最近点 {#ex-6-3} ★★★
在 $\ell^2$ 中令 $M=c_{00}$。证明 $x=(1,1/2,1/3,\ldots)$ 到 $M$ 的距离为零，但其中没有最近点。
::: solution nocheck
平方倒数级数收敛。截断 $x$ 得到 $M$ 中的向量，误差平方为 $\sum_{j>n}1/j^2\to0$。若存在最近点，其距离必为零，只能是 $x$ 本身，但 $x$ 有无穷多个非零坐标。这个子空间不闭。
:::
::::

:::: exercise 何时恢复范数收敛？ {#ex-6-4} ★★
设希尔伯特空间中 $x_n\rightharpoonup x$。证明 $x_n$ 依范数收敛于 $x$ 当且仅当 $\norm{x_n}\to\norm x$。为什么仅知道长度数列收敛还不够？
::: solution nocheck
一个方向由 $\abs{\norm{x_n}-\norm x}\le\norm{x_n-x}$ 得到。反过来，由两个假设可知 $\norm{x_n-x}^2=\norm{x_n}^2-2\langle x_n,x\rangle+\norm x^2$ 的极限为零。$\ell^2$ 的坐标向量 $e_n$ 长度恒为一，却弱收敛于零向量，而零向量长度为零。可见长度还要收敛到正确的值。
:::
::::

## 自测 {#quiz}

```quiz
? 哪条性质刻画 $x$ 在 $M$ 上的投影 $p\in M$？
- [x] $x-p\perp M$
- [ ] $p\perp M$
- [ ] $x+p=0$
> 残差与每个允许的调整方向正交。

? 对 $F\in H^*$，为什么 $\ker F$ 闭？
- [ ] 它总是有限维的。
- [ ] 它只含零向量。
- [x] $F$ 连续。
> 一列零点若收敛，极限仍是零点。

? 最佳输出已经存在时，什么条件保证对应输入唯一？
- [ ] $A$ 有界。
- [x] $\ker A=\{0\}$
- [ ] $b$ 范数为一。
> 输出相同的两个输入之差属于核。
```
