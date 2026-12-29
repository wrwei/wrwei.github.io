---
title: 不变子空间与马施克定理
part: 1
minutes: 85
needs: 子空间、投影、内积与置换表示
lead: 顶点移动后，三个读数的平均值保持不变。各读数相对均值的偏差又如何？分离这两类信息，再证明每个有限群的复矩阵表示都能这样分解到不可约为止。
goals:
  - 证明坐标和为零的表示不可约
  - 通过平均投影构造不变补空间
  - 将有限群表示酉化
---

## 读数中的两个分量 {#standard}

若对每个 $g\in G$ 都有 $gW\subseteq W$，则称子空间 $W\subseteq V$ **不变**。再对 $g^{-1}$ 使用这一条件，即知包含关系实为相等。限制作用使 $W$ 成为**子表示**。非零表示若除了零空间与整个空间外没有其他不变子空间，就称为**不可约表示**。

对 $n\ge2$ 个字母上的对称群 $S_n$，记 $\mathbf1=(1,\ldots,1)^\mathsf{T}$。在置换表示中取

$$
L=\mathbb C\mathbf1,\qquad W=\{v\in\mathbb C^n:\sum_i v_i=0\}.
$$

每个矩阵逐点固定 $L$ 并保持各坐标之和。取 $\bar v=(\sum v_i)/n$，分解 $v=\bar v\mathbf1+(v-\bar v\mathbf1)$。第一项在 $L$ 中，第二项在 $W$ 中，且 $L\cap W=0$。因此 $\mathbb C^n=L\oplus W$。选取适应此**直和**的基，所有作用矩阵就同时成为分块对角矩阵。$W$ 上的作用称为 $S_n$ 的**标准表示**。

::: theorem 标准表示的不可约性
当 $n\ge2$ 时，$S_n$ 在 $\mathbb C$ 上的标准表示不可约。
:::
::: proof
设 $U$ 为 $W$ 的非零不变子空间，取 $0\ne v\in U$。必有两个坐标 $v_i,v_j$ 不同，因为 $W$ 中的常向量只能为零。用原向量减去交换这两个坐标后所得的向量，所得的差

$$
v-(i\ j)v=(v_i-v_j)(e_i-e_j)
$$

属于 $U$。除以非零标量系数，再作用所有置换，得到每个 $a\ne b$ 对应的 $e_a-e_b$。固定 $b$，让 $a$ 取遍其余指标。这些差向量构成 $W$ 的一组基，因为对任意 $v\in W$ 都有 $v=\sum_{a\ne b}v_a(e_a-e_b)$，且第 $b$ 个位置以外的坐标唯一确定展开系数。故 $U=W$。
:::

## 平均一个投影 {#maschke}

在一般表示中，不变子空间未必有显而易见的不变补空间。取 $W$ 的一组基并将其扩充为 $V$ 的基。沿着补上的基向量所张成的子空间向 $W$ 投影，得到 $P$。这个投影可能不与群作用交换。

::: theorem 复数域上的马施克定理
有限群的有限维复表示中，每个不变子空间都有不变补空间。
:::
::: proof
也用 $g$ 表示其作用矩阵，定义

$$
Q=\frac1{|G|}\sum_{g\in G}gPg^{-1}.
$$

因为 $gW=W$，每个求和项都映入 $W$。又因为 $g^{-1}W=W$ 且 $P$ 固定 $W$，每一项在 $W$ 上都等于恒等映射。$Q$ 也有这两条性质，所以 $Q^2=Q$，且其像等于 $W$。

对每个 $h\in G$，$hQh^{-1}$ 的表达式将各处的 $g$ 替换成 $hg$，仅重排了求和项。故 $hQ=Qh$，$\ker Q$ 不变。写 $v=Qv+(v-Qv)$ 得到它在 $W+\ker Q$ 中的分解。由于 $Q$ 逐点固定 $W$，又把核中的向量映到零，两者的交为零。
:::

只要一个非零表示可约，就用这种办法分出一个非零真不变子空间，再在两个较小的空间上重复。对维数归纳可得不可约表示的直和。模块 3 和模块 4 将说明如何确定每种表示的重数，而无需依赖分解时的选择。

## 全群共用的内积 {#unitary}

从任意正定厄米内积出发，约定它对第一变量线性。定义

$$
\langle v,w\rangle_G=\frac1{|G|}\sum_{g\in G}\langle gv,gw\rangle.
$$

若 $v\ne0$，取 $w=v$ 时幺元对应的项为正，其他各项非负。逐项可见半双线性（对第一个变量线性，对第二个变量共轭线性）和共轭对称性。对两个变量同时作用 $h$ 相当于按 $g\mapsto gh$ 重排，和不变。在此内积的标准正交基下矩阵都是酉矩阵，所以 $\rho(g)^{-1}=\rho(g)^*$，星号表示共轭转置。这样也能给 $W$ 找到不变补空间，即对平均内积取正交补。

::: compute 平均一个不对称的投影
映射 $P(v)=(v_0,v_0,v_0)$ 向常向量空间投影。用三角形的每个变换将它共轭，再取平均。
```python
from itertools import permutations
from fractions import Fraction

G = list(permutations(range(3)))
v = (4, 7, 9)
def move(g, u):
    return tuple(u[g.index(i)] for i in range(3))

images = []
for g in G:
    inv = tuple(g.index(i) for i in range(3))
    u = move(inv, v)
    images.append(move(g, (u[0],)*3))
mean = [Fraction(sum(col), len(G)) for col in zip(*images)]
print(images)
print([str(q) for q in mean])
print(sum(x-q for x,q in zip(v,mean)))
```
```output
[(4, 4, 4), (4, 4, 4), (7, 7, 7), (7, 7, 7), (9, 9, 9), (9, 9, 9)]
['20/3', '20/3', '20/3']
0
```
每个坐标都贡献两次。最后的零检验了余向量确实属于坐标和为零的空间。
:::

## 练习 {#exercises}

:::: exercise 分解读数 {#ex-2-1} ★
对 $v=(2,4,9)^\mathsf{T}$ 求常向量部分与坐标和为零的部分。用 $e_0-e_2,e_1-e_2$ 表示后者。
::: solution
均值为 5，减去常向量后剩 $(-3,-1,4)^\mathsf{T}$。这等于 $-3(e_0-e_2)-(e_1-e_2)$，因为前两个坐标已经决定第三个。
```check
same(Matrix([2,4,9])-5*ones(3,1),Matrix([-3,-1,4]))
same(-3*Matrix([1,0,-1])-Matrix([0,1,-1]),Matrix([-3,-1,4]))
```
:::
::::

:::: exercise 一个非正交的反射 {#ex-2-2} ★★
设二阶群的生成元通过 $A=\begin{pmatrix}1&2\\0&-1\end{pmatrix}$ 作用。对投影 $P=\operatorname{diag}(1,0)$ 作群平均，求出对应的一维不变补空间。
::: solution
有 $A^2=I$。于是 $APA^{-1}=\begin{pmatrix}1&2\\0&0\end{pmatrix}$，$Q=(P+APA^{-1})/2=\begin{pmatrix}1&1\\0&0\end{pmatrix}$。其核由 $(-1,1)^\mathsf{T}$ 张成，$A$ 将它送到自身的相反向量。
```check
A=Matrix([[1,2],[0,-1]])
P=diag(1,0)
same(A*A,eye(2))
same((P+A*P*A)/2,Matrix([[1,1],[0,0]]))
same(A*Matrix([-1,1]),Matrix([1,-1]))
```
:::
::::

:::: exercise 不动向量与轨道 {#ex-2-3} ★★★
对有限集 $X$ 上的置换表示，证明不动子空间 $V^G=\{v:gv=v\ \forall g\}$ 的维数等于轨道数。
::: solution nocheck
不动条件是对每个 $g,x$ 有 $v_{g^{-1}x}=v_x$。因此同一轨道上各点的取值相同，反之每个在各轨道上分别为常数的函数也不动。每个轨道上的常数可以独立选取，故各轨道的示性函数张成整个不动子空间。各非空轨道互不相交，故这些函数线性无关。
:::
::::

## 自测 {#quiz}

```quiz

? $S_4$ 的标准表示维数是多少？
- [ ] $4$
- [ ] $1$
- [x] $3$
> 四维空间中施加了一条独立的线性方程。

? 为什么有 $hQh^{-1}=Q$？
- [x] 左乘 $h$ 置换了群的元素
- [ ] $P$ 本来就与每个群元素交换
- [ ] 所有群都是阿贝尔群
> 重新编排指标后整个和不变。

? 平均投影给出哪个补空间？
- [ ] $\operatorname{im}Q$
- [x] $\ker Q$
- [ ] 总是整个 $V$
> 投影将定义域分解成像与核的直和。
```
