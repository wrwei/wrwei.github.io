---
title: 用有限元解析点源
part: 4
minutes: 100
needs: 模块 5–7、线性方程组与正交性
lead: 计算可以给出完全准确的节点温度，却仍然漏掉最热点。构造求解器，测量节点之间的误差，再判断应该在哪里增加节点。
goals:
  - 组装刚度矩阵和点载荷，保留载荷的点作用
  - 证明能量范数下的最佳逼近
  - 精确预测误差并检验网格加密效果
---

## 替换试探函数空间 {#galerkin}

考虑[复合杆](module_07_ZH.html#rod)，在 $c=1/3$ 放置单位热源。用四等分网格计算，能检出这个热源吗？在 $c$ 以外采样密度会一无所获。弱形式已经告诉我们怎样把载荷作用在每个候选试验函数上。

选择节点 $0=x_0<x_1<\cdots<x_n=1$，其中包含 $1/2$。记 $h_i=x_i-x_{i-1}$，$k_i$ 为单元 $[x_{i-1},x_i]$ 内部的常值导热系数。取 $V_h$ 为每个单元上仿射、整体连续、两端点为零的函数空间。它们的弱导数分段常值且迹为零，故属于 $V=H_0^1(0,1)$。求**伽辽金解**
$$
u_h\in V_h,\qquad a(u_h,v_h)=v_h(c)\quad(v_h\in V_h),\qquad
a(w,v)=\int_0^1kw'v'.
$$
该有限维子空间闭。由于 $1\le k\le4$，能量范数 $\norm w_a=\sqrt{a(w,w)}$ 与斜率范数等价。从精确方程中减去离散方程，对任意 $v_h\in V_h$ 有 $a(u-u_h,v_h)=0$。因此 $u_h$ 是 $u$ 到 $V_h$ 的能量内积正交投影，唯一存在。对每个 $w_h\in V_h$，
$$
\norm{u-w_h}_a^2=\norm{u-u_h}_a^2+\norm{u_h-w_h}_a^2.
$$
第一项是在这个网格上所能达到的最小误差平方。这把逼近空间的选择和线性求解器的舍入误差区分开了。

## 组装方程 {#matrix}

帽函数 $\varphi_j$ 在内部节点 $j$ 取一，在其余节点取零，节点之间线性变化。逐个用帽函数检验，写成 $u_h=\sum_{j=1}^{n-1}U_j\varphi_j$，就得到 $KU=b$，其中 $K_{ij}=a(\varphi_j,\varphi_i)$、$b_i=\varphi_i(c)$。非零向量 $U$ 对应的函数具有正能量 $U^\top KU$，故矩阵正定。

在一个单元上只有两端的形函数起作用，斜率为 $-1/h_i,1/h_i$。积分两两斜率的加权乘积，在相应节点的下标处累加所得矩阵块，去掉固定端的行与列。若 $c\in[x_{i-1},x_i]$，定义 $\theta=(c-x_{i-1})/h_i$。局部贡献为
$$
K^{(i)}=\frac{k_i}{h_i}\begin{pmatrix}1&-1\\-1&1\end{pmatrix},
\qquad b^{(i)}=\binom{1-\theta}{\theta}.
$$
只有含热源的单元贡献载荷。当 $c$ 是节点时，只在该处放一次单位载荷。用四个等长单元，完整的内部方程为
$$
\begin{pmatrix}
8&-4&0\\-4&20&-16\\0&-16&32
\end{pmatrix}U
=\begin{pmatrix}2/3\\1/3\\0\end{pmatrix},
\qquad U=\begin{pmatrix}7/60\\1/15\\1/30\end{pmatrix}.
$$

## 为什么所有节点值都正确 {#exact}

设 $I_hu$ 插值精确节点值。在每个单元上 $kv_h'$ 为常数，故
$$
\int_{x_{i-1}}^{x_i} k(u-I_hu)'v_h'
=k_iv_h'\big[(u-I_hu)(x_i)-(u-I_hu)(x_{i-1})\big]=0 .
$$
求和得到伽辽金正交性，由唯一性得 $u_h=I_hu$。这里用到一维性质和单元内导热系数恒定。若接缝位于单元内部，就不能直接推断相同的结论。

只有热源所在的单元可能含有未被解析的折角。本项目中这个单元的导热系数为一。设该单元长度为 $h$，精确斜率 $s_L,s_R$ 满足 $s_L-s_R=1$，插值斜率为 $\theta s_L+(1-\theta)s_R$。因此
$$
\norm{u-u_h}_a^2
=h\{\theta(1-\theta)^2+(1-\theta)\theta^2\}
=h\theta(1-\theta).
$$
还有另一种误差测量法。记 $e=u-u_h$，由正交性和精确方程得 $\norm e_a^2=a(u,e)=e(c)$。**实际热源处**低估的温度等于能量误差平方。它未必等于两个最大温度之差，因为计算得到的最大温度可能出现在别处。

## 项目与决策 {#project}

::: compute 用有理数运算求解组装后的问题
方程组是三对角的。存储对角元与相邻元，从左向右消元，再回代。正定性保证主元为正。比较均匀网格与加入源点后的网格。输出单元数、$c$ 处的计算温度、由刚度矩阵做功得到的能量误差平方和独立预测的误差。
```python
from fractions import Fraction as F
from bisect import bisect_left

c, seam, peak = F(1,3), F(1,2), F(7,45)

def solve(nodes):
    w = [(1 if b <= seam else 4)/(b-a)
         for a,b in zip(nodes, nodes[1:])]
    m = len(nodes)-2
    diag = [w[i]+w[i+1] for i in range(m)]
    off = [-w[i] for i in range(1,m)]
    i = bisect_left(nodes, c)
    h = nodes[i]-nodes[i-1]
    theta = (c-nodes[i-1])/h
    b = [F(0)] * (m+2)
    b[i-1], b[i] = 1-theta, theta
    rhs = b[1:-1]
    for j in range(1,m):
        factor = off[j-1]/diag[j-1]
        diag[j] -= factor*off[j-1]
        rhs[j] -= factor*rhs[j-1]
    u = [F(0)] * (m+2)
    for j in range(m-1,-1,-1):
        r = rhs[j] if j+1 == m else rhs[j]-off[j]*u[j+2]
        u[j+1] = r/diag[j]
    reading = sum(x*y for x,y in zip(b,u))
    work = sum(a*(y-x)**2 for a,x,y in zip(w,u,u[1:]))
    predicted = h*theta*(1-theta)
    assert work == reading and peak-work == predicted
    print(m+1, reading, peak-work, predicted)

for n in (2, 4, 8, 16, 32):
    mesh = [F(j,n) for j in range(n+1)]
    solve(mesh)
    solve(sorted(mesh+[c]))
```
```output
2 2/45 1/9 1/9
3 7/45 0 0
4 1/10 1/18 1/18
5 7/45 0 0
8 23/180 1/36 1/36
9 7/45 0 0
16 17/120 1/72 1/72
17 7/45 0 0
32 107/720 1/144 1/144
33 7/45 0 0
```
当 $n$ 是二的幂时，$\theta$ 在 $1/3$ 与 $2/3$ 之间交替。误差平方为 $2/(9n)$。单元数翻倍时，能量范数误差变为原来的 $1/\sqrt2$。对于这种分段常值材料和纯点源，只增加缺失的那个折角就能得到精确结果。
:::

因此应在材料界面和已知点源处**都**设置节点。若存在分布热源，即使界面对齐，精确温度在单元内也可能弯曲。这时仍需研究网格加密效果。在扩展模型前，可先用上述精确基准检验符号、组装和集中载荷的处理。

## 练习 {#exercises}

:::: exercise 节点之间的点值 {#ex-8-1} ★
用方程组核对四单元解。比较 $u_h(c)$、$\max u_h$ 与真实峰值。
::: solution
矩阵相乘得 $(2/3,1/3,0)^\top$。插值得 $u_h(c)=1/10$，而 $\max u_h=7/60$，在 $1/4$ 处取得。真实峰值 $7/45$ 比源点读数高 $1/18$。
```check
K=Matrix([[8,-4,0],[-4,20,-16],[0,-16,32]])
U=Matrix([7,4,2])/60
b=Matrix([2,1,0])/3
same(K*U,b)
same(b.dot(U),Rational(1,10))
same(Rational(7,45)-b.dot(U),Rational(1,18))
```
:::
::::

:::: exercise 移动热源并改变功率 {#ex-8-2} ★★
若源点所在单元导热系数为 $k$，长度为 $h$，功率为 $P$，网格包含所有接缝且无其他热源，求能量误差平方。
::: solution
斜率差为 $P/k$，积分的权重为 $k$。故误差平方为 $P^2h\theta(1-\theta)/k$。由正交性，同一个量现在等于 $P e(c)$。
```check
same(z*(x*(1-x)**2+(1-x)*x**2)*(y/z)**2,y**2*x*(1-x)/z)
```
:::
::::

:::: exercise 遗漏的材料界面 {#ex-8-3} ★★★
考虑无源杆，两端温度为零和一，$1/4$ 前导热系数为一，此后为四。用两个等长单元并精确积分，比较 $1/2$ 处的计算值和精确值。
::: solution
精确值为热阻之比 $(1/4+1/16)/(1/4+3/16)=5/7$。左单元的刚度因子为 $(1/4+4/4)/(1/2)^2=5$，右单元为 $8$。故离散方程 $5U+8(U-1)=0$ 给出 $8/13$。单元内导热系数变化时，加权的试验函数斜率不能再移到积分号外。
```check
same((Rational(1,4)+Rational(1,16))/(Rational(1,4)+Rational(3,16)),Rational(5,7))
same(solve(5*x+8*(x-1),x)[0],Rational(8,13))
```
:::
::::

## 自测 {#quiz}

```quiz
? 单位点源的载荷向量由什么给出？
- [ ] 节点处的密度样本
- [x] 帽函数在源点的值
- [ ] 仅单元长度
> 广义函数直接作用在每个试验函数上。

? 这里的伽辽金解最小化哪种误差？
- [ ] 最大斜率误差
- [ ] 所有问题中的最大温度误差
- [x] 误差的能量范数
> 误差在能量内积下与试验空间正交。

? 项目中两个折角都被解析后，为什么解精确？
- [x] 精确温度属于试探空间。
- [ ] 所有有限元解都精确。
- [ ] 点源消失了。
> 正交投影保持子空间中的元素不变。
```
