---
title: 开集、闭集与拓扑
part: 2
minutes: 55
needs: 集合、补集与模块 3
lead: 走到小路尽头时，只能朝一个方向前进。判断哪些点在附近，取决于你在哪个空间里行走。
goals:
  - 证明开集的并与交所满足的规则
  - 在指定空间中求内部、闭包与边界
  - 检验一族集合是否给出了拓扑
---

## 在每个点周围留出空间 {#open}

在度量空间 $X$ 中，若每个 $x\in U$ 都有某个半径 $r>0$ 满足 $B(x,r)\subseteq U$，则称 $U$ 为**开集**。半径可以依赖于 $x$。例如在 $(0,1)$ 中可取 $r=\min(x,1-x)$，靠近两端时它会缩小。若 $F$ 的补集 $X\setminus F$ 是开集，则称 $F$ 为**闭集**。空集与 $X$ 都既开又闭。

每个开球都是开集。给定 $y\in B(x,r)$，取 $\delta=r-d(x,y)>0$。对 $z\in B(y,\delta)$，三角不等式给出 $d(x,z)\le d(x,y)+d(y,z)<r$。因此以 $y$ 为中心的这个小球包含在原球内。

::: theorem 开集的组合
任意多个开集的并是开集。有限多个开集的交是开集。
:::

::: proof
并集中的点属于其中某个集合。落在该集合中的球也落在并集中。对 $k\ge1$ 个开集交集中的点，在每个集合中各取一个半径。它们的最小值为正，适用于所有 $k$ 个集合。空并为 $\varnothing$，空交为 $X$。
:::

无限多个半径的下确界可能为零。在 $\R$ 中对所有正整数 $n$ 取 $(-1/n,1/n)$ 的交，只剩下零，没有正半径球能装进这个单点集。定理中各集合取补就得到闭集的对偶规则，即任意交与有限并仍为闭集。

## 你在哪个空间里 {#relative}

若 $Y\subseteq X$ 沿用原度量，则 $Y$ 中的球为 $Y\cap B_X(y,r)$。因此**子空间**中的开集恰为 $Y\cap U$，其中 $U$ 在 $X$ 中开。要说明每个相对开集都能这样表示，可在其每个点处选取对应的大空间中的球，把这些球取并，再与 $Y$ 相交。

对 $A\subseteq X$，其**内部**由存在一个球完全包含于 $A$ 的中心点组成。其**闭包** $\overline A$ 由每个以之为中心的球都与 $A$ 相交的点组成。其**边界** $\partial A$ 上每个点的每个球都同时与 $A$ 和 $X\setminus A$ 相交。因此 $\partial A=\overline A\setminus\operatorname{int} A$。这些定义中的球也可换成开邻域。

::: example 端点的身份改变了
设 $A=[0,1)$，先在 $\R$ 中考察它，再在 $Y=[0,2]$ 中考察。在 $\R$ 中每个以零为中心的球都包含负数。在 $Y$ 中，球 $B_Y(0,1)$ 就等于 $A$。也可写成 $A=Y\cap(-1,1)$。

| 空间 | 内部 | 闭包 | 边界 |
|---|---|---|---|
| $\R$ | $(0,1)$ | $[0,1]$ | $\{0,1\}$ |
| $Y$ | $[0,1)$ | $[0,1]$ | $\{1\}$ |
```check
seg=Interval.Ropen(0,1)
holds(seg.interior==Interval.open(0,1))
same_set(seg.boundary,FiniteSet(0,1))
holds(Interval(0,2).intersect(Interval.open(-1,1))==seg)
```
:::

## 忘掉半径 {#topology}

集合 $X$ 上的**拓扑** $\mathcal T$ 是包含 $\varnothing,X$ 且对任意并、有限交封闭的一族子集。其成员称为开集。上面的证明说明每种度量都会给出拓扑。模块 3 中的三种距离给出相同的拓扑，因为任何一种度量的半径为 $r$ 的球都包含另外两种度量下同中心、半径为 $r/2$ 的球。

::: compute 枚举两点集上的拓扑
把两个点标为 a 和 b。可选择是否开放的集合只有两个单点集。对有限集合族，已包含空集和全集后，逐对检查并与交就够了。
```python
from itertools import product

for keep_a, keep_b in product([False, True], repeat=2):
    family = [set(), set("ab")]
    if keep_a:
        family.append({"a"})
    if keep_b:
        family.append({"b"})
    good = all((u | v) in family and (u & v) in family
               for u in family for v in family)
    print(keep_a, keep_b, good)
```
```output
False False True
False True True
True False True
True True True
```
四种选择都成立。只有最后一种能由两点集上的度量产生。取两点距离的一半为半径，就能说明每个单点集都是开集。
:::

## 练习 {#exercises}

:::: exercise 闭区间 {#ex-4-1} ★
求 $[-2,3]$ 在 $\R$ 中的边界，并说明该区间是闭集。
::: solution
补集 $(-\infty,-2)\cup(3,\infty)$ 是开集。每个端点的任意球都包含两个集合中的点。其余各点都能找到完全位于边界一侧的球。因此边界为 $\{-2,3\}$。
```check
same_set(Interval(-2,3).boundary,FiniteSet(-2,3))
```
:::
::::

:::: exercise 缺少的集合 {#ex-4-2} ★★
在 $X=\{a,b,c\}$ 上，从 $\varnothing,X,\{a,b\},\{b,c\}$ 出发。包含这些集合的最小拓扑是什么？
::: solution nocheck
两个二元集的交为 $\{b\}$，必须加入。它们的并为 $X$。新加入的单点集包含在两个二元集中，因此与它们分别取并或交都只会得到已有的集合。这五个集合组成所求拓扑。
:::
::::

:::: exercise 用点列刻画闭包 {#ex-4-3} ★★★
证明在度量空间中，$p\in\overline A$ 当且仅当存在 $A$ 中的点列趋于 $p$。
::: solution nocheck
由闭包条件，对每个 $B(p,1/n)$ 可取其中一点 $a_n\in A$。估计 $d(a_n,p)<1/n$ 说明其收敛。反过来，极限的每个球都包含点列的某个尾部，因而与 $A$ 相交。即使 $p$ 自身不在 $A$ 中，它也属于闭包。
:::
::::

## 自测 {#quiz}

```quiz

? 哪个操作总能保持开性？
- [ ] 可数交
- [x] 任意并
- [ ] 取补
> 包含该点的一个开集就能提供落在并集内的邻域。

? 在带通常子空间拓扑的 $[0,1]$ 中，哪个集合是开集？
- [x] $[0,1/2)$
- [ ] $\{0\}$
- [ ] $[0,1/2]$
> 把 $(-1,1/2)$ 与整个空间相交即可。

? 每个拓扑空间中哪些集合必定既开又闭？
- [ ] 所有单点集
- [ ] 所有有限子集
- [x] 空集与全集
> 二者由定义都是开集，而且互为补集。
```
