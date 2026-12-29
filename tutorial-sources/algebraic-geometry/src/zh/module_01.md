---
title: 仿射代数集
part: 1
minutes: 70
needs: 多项式运算、理想与拓扑的定义
lead: 方程 $xy=0$ 与方程组 $x=y=0$ 的解集不同。从方程相乘和同时成立的区别出发，在复仿射空间上建立拓扑。
goals:
  - 将并集和交集翻译成多项式运算
  - 构造扎里斯基拓扑及其基本开集
  - 利用集合上成立的全部方程求闭包
---

## 从方程到点 {#zeros}

全程在复数域上讨论。**仿射空间** $\mathbb A^n$ 是所有元组 $(a_1,\ldots,a_n)\in\mathbb C^n$ 构成的集合，坐标函数为 $x_1,\ldots,x_n$。记 $R_n=\mathbb C[x_1,\ldots,x_n]$。多项式可以在每一点求值。对多项式族 $S\subseteq R_n$，定义其公共零点集为

$$
V(S)=\{p\in\mathbb A^n:\forall f\in S,\ f(p)=0\}.
$$

这样的集合称为**仿射代数集**。两个方程时写 $V(f,g)$，一个方程时写 $V(f)$。本课程将**簇**一词留给非空不可约代数集，模块 3 会研究这个条件。

对任意 $S$，理想 $(S)$ 由所有有限和 $\sum h_i f_i$ 构成，其中 $f_i\in S$，$h_i$ 是多项式。$S$ 的公共零点使每个这样的和都为零。又因 $S\subseteq(S)$，得到 $V(S)=V((S))$。因此求零点时可以自由更换理想的生成集。

例如 $\mathbb A^2$ 中的 $V(y-x^2,y-1)$ 恰含两点 $(1,1),(-1,1)$。两式相减得到 $x^2-1$ 或其相反数，可以将原生成元换为 $y-1,x^2-1$。如果相减后只保留方程 $x^2-1=0$，就会得到两条完整的竖直线。

## 用多项式构造拓扑 {#topology}

平面上的 $V(xy)$ 由两条坐标轴组成，因为在 $\mathbb C$ 中乘积为零当且仅当某个因子为零。$V(x,y)$ 则只含原点。对 $R_n$ 中的理想 $I,J$ 及理想族 $I_\lambda$，相同的思路给出

$$
\begin{aligned}
V(I)\cup V(J)&=V(IJ),\\
\bigcap_\lambda V(I_\lambda)&=V\left(\sum_\lambda I_\lambda\right).
\end{aligned}
$$

理想 $IJ$ 由所有 $f\in I,g\in J$ 的乘积 $fg$ 生成。并集中的点使所有乘积为零。对并集外的任一点，都能从两个理想中各取一个在该点非零的多项式，其乘积仍取非零值。理想族的和由有限和构成，在其上取零恰好等价于在每个理想上取零。

因为 $V(1)=\varnothing$ 且 $V(0)=\mathbb A^n$，代数集满足[拓扑的闭集公理](../geometry-topology/module_04_ZH.html#topology)。这个拓扑称为**扎里斯基拓扑**。代数集 $X$ 的子集在 $X$ 中闭，当且仅当它形如 $X\cap V(I)$。我们总在子集上使用这种相对拓扑。

**基本开集**是 $D(f)=\{p:f(p)\ne0\}$。任一开集都是这种集合的并，因为 $V(I)$ 的补集就是所有 $f\in I$ 对应的 $D(f)$ 的并。有 $D(f)\cap D(g)=D(fg)$。在 $X$ 上记 $D_X(f)=X\cap D(f)$。

## 从点回到方程 {#closure}

对任意 $Y\subseteq\mathbb A^n$，记 $I(Y)$ 为在 $Y$ 各点取零的全部多项式组成的**消失理想**。对和与积求值就能验证这是一个理想。$V$ 与 $I$ 都反转包含关系。由定义立即有

$$
Y\subseteq V(S)\iff S\subseteq I(Y).
$$

::: theorem 由方程求闭包
扎里斯基闭包 $\overline Y$ 是包含 $Y$ 的最小闭集，等于 $V(I(Y))$。
:::
::: proof
右边是包含 $Y$ 的闭集。若 $V(S)$ 为任意包含 $Y$ 的闭集，就有 $S\subseteq I(Y)$。反转包含关系得到 $V(I(Y))\subseteq V(S)$，即证。
:::

在 $\mathbb A^1$ 中，每个真闭子集都是有限集。其定义多项式族必含有非零多项式，而非零多项式只有有限多个根。反过来，有限个点可由相应一次因子的乘积定义，空乘积取一。因此在这个拓扑下，整数集在复仿射直线上稠密。尽管单点集是闭集，任意两个非空开集仍然相交。

::: compute 在网格上数点
比较一个乘积、一组同时成立的方程，以及同一个交集的两种表示。有限样本展示这些恒等式，上面的论证则说明它们在全部复数点上成立。
```python
from itertools import product

grid = list(product(range(-3, 4), repeat=2))
def zeros(*equations):
    return {p for p in grid if all(f(*p) == 0 for f in equations)}

A = zeros(lambda x, y: x)
B = zeros(lambda x, y: y)
assert zeros(lambda x, y: x*y) == A | B
print(len(A | B), sorted(A & B))
C = zeros(lambda x, y: y-x*x, lambda x, y: y-1)
D = zeros(lambda x, y: x*x-1, lambda x, y: y-1)
print(C == D, sorted(C))
```
```output
13 [(0, 0)]
True [(-1, 1), (1, 1)]
```
试在第二种表示中去掉 $y-1=0$。数一数网格上有多少点满足余下的唯一方程。
:::

## 练习 {#exercises}

:::: exercise 两个并集的交集 {#ex-1-1} ★
化简生成理想，描述 $\mathbb A^2$ 中的 $V(xy,x(y-1))$。
::: solution
差 $xy-x(y-1)=x$ 在理想中。两个生成元又都是 $x$ 的倍数，故理想为 $(x)$，零点集为纵轴。也可以分别将两个零点集写成直线的并，它们的交集正是这条公共直线。
```check
same(expand(x*y-x*(y-1)),x)
```
:::
::::

:::: exercise 挖去一点的抛物线 {#ex-1-2} ★★
求 $Y=\{(t,t^2):t\in\mathbb C,\ t\ne0\}$ 在 $\mathbb A^2$ 中的扎里斯基闭包。
::: solution nocheck
抛物线 $V(y-x^2)$ 闭且包含 $Y$。对任意 $f\in I(Y)$，一元多项式 $f(t,t^2)$ 在每个非零复数处取零，所以恒为零，特别地在零处也取零。整条抛物线都在 $V(I(Y))$ 中，故它就是所求闭包。
:::
::::

:::: exercise 无穷个闭集的并 {#ex-1-3} ★★★
证明直线 $x=m$（$m\in\mathbb Z$）的并是 $\mathbb A^2$ 的真稠密子集。
::: solution nocheck
并集不含 $(1/2,0)$。若多项式在并集上消失，对任意固定的 $y=c$，就得到一个以每个整数为根的关于 $x$ 的多项式。因此它对每个 $x$ 取零。让 $c$ 遍历复数，就知该多项式在整个平面上消失。用闭包公式即得稠密性。
:::
::::

## 自测 {#quiz}

```quiz

? 方程作什么运算可以得到 $V(f)\cup V(g)$？
- [ ] $V(f+g)$
- [x] $V(fg)$
- [ ] $V(f,g)$
> 两个复数的乘积为零当且仅当至少一个为零。

? 若 $Y\subseteq Z$，哪个包含关系总成立？
- [x] $I(Z)\subseteq I(Y)$
- [ ] $I(Y)\subsetneq I(Z)$
- [ ] $V(I(Z))\subsetneq Y$
> 在大集合上消失的多项式也在小集合上消失。

? 正整数集在 $\mathbb A^1$ 中的扎里斯基闭包是什么？
- [ ] 正整数集
- [ ] 实轴
- [x] 整条仿射直线
> 非零一元多项式只有有限多个根。
```
